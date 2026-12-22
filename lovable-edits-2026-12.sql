-- تحديثات منصة مسجد عبد الله بن عبيد (فرع lovable-edits)
-- شغّل هذا الملف في Supabase → SQL Editor قبل دمج الفرع (آمن لإعادة التشغيل).
-- الأقسام 1–6 لا تحذف أي بيانات. القسم 7 يحذف نهائياً فقط الطلاب المحذوفين سابقاً (المخفيين is_active = false)
-- وسجلاتهم، والسجلات اليتيمة التي لا يقابلها طالب. الطلاب الحاليون وسجلاتهم لا تُمس.

-- 1) إعدادات جديدة في جدول الإعدادات
alter table public.platform_settings add column if not exists calendar_type text not null default 'hijri';
alter table public.platform_settings add column if not exists cycle_start_mode text not null default 'calendar_month';
-- sandbox_mode = «وضع التعديل المفتوح» (أُبقي الاسم في القاعدة للتوافق)
alter table public.platform_settings add column if not exists sandbox_mode boolean not null default false;

-- 2) خانة «المراجعة الكبرى» في السجلات اليومية (المراجعة الحالية rev_* تصبح «المراجعة الصغرى»)
alter table public.daily_records add column if not exists major_target text not null default '';
alter table public.daily_records add column if not exists major_status text not null default 'pending';
alter table public.daily_records add column if not exists major_completed_at timestamptz null;
alter table public.daily_records add column if not exists major_remediation_note text not null default '';
alter table public.daily_records add column if not exists major_rem_followed boolean not null default false;

-- 3) جدول الأيام المجمّدة (student_id فارغ = تجميد للحلقة كلها)
create table if not exists public.frozen_days (
  id text primary key default gen_random_uuid()::text,
  student_id text null,
  freeze_date date not null,
  scope text not null default 'both',
  reason text not null default '',
  created_at timestamptz not null default now()
);
-- scope: both = اليوم كاملاً، أو خانات مفصولة بفاصلة من memo / rev / major (مثل: memo,major)
alter table public.frozen_days drop constraint if exists frozen_days_scope_check;
alter table public.frozen_days add constraint frozen_days_scope_check
  check (scope = 'both' or scope ~ '^(memo|rev|major)(,(memo|rev|major))*$');
create index if not exists frozen_days_date_idx on public.frozen_days (freeze_date);

-- نفس طريقة الوصول الحالية لبقية الجداول (سيُشدَّد الأمان في المرحلة الثانية)
alter table public.frozen_days enable row level security;
drop policy if exists "frozen_days_all" on public.frozen_days;
create policy "frozen_days_all" on public.frozen_days for all using (true) with check (true);
grant select, insert, update, delete on public.frozen_days to anon, authenticated;


-- 4) نظام احتساب لوحة الشرف (أسبوعي من 20 / شهري من 80)
alter table public.platform_settings add column if not exists leaderboard_mode text not null default 'weekly';

-- تحديث ذاكرة واجهة Supabase لتتعرّف على الأعمدة الجديدة فوراً
notify pgrst, 'reload schema';

-- 5) إدارة المعلمين من داخل المنصة (الإعدادات ← إدارة المعلمين) والدخول برمز المعلم
create table if not exists public.teachers (
  id text primary key default gen_random_uuid()::text,
  full_name text not null,
  circle_name text not null default '',
  access_code text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists teachers_access_code_key on public.teachers (access_code);
-- نفس طريقة الوصول الحالية لبقية الجداول (سيُشدَّد الأمان في المرحلة الثانية)
alter table public.teachers enable row level security;
drop policy if exists "teachers_all" on public.teachers;
create policy "teachers_all" on public.teachers for all using (true) with check (true);
grant select, insert, update, delete on public.teachers to anon, authenticated;

notify pgrst, 'reload schema';

-- 6) دخول المعلمين بالبريد وكلمة المرور + شارة «المعلم الأساسي»
alter table public.teachers add column if not exists email text;
alter table public.teachers add column if not exists is_primary boolean not null default false;
alter table public.teachers alter column access_code drop not null;
create unique index if not exists teachers_email_key on public.teachers (lower(email)) where email is not null;
-- لو لا يوجد معلم أساسي: أقدم معلم يصبح أساسياً
update public.teachers set is_primary = true
where id = (select id from public.teachers order by created_at limit 1)
  and not exists (select 1 from public.teachers where is_primary);

-- تأكيد بريد المعلم تلقائياً عند إنشاء حسابه (حتى يدخل فوراً دون رسالة تأكيد)
create or replace function public.auto_confirm_teacher_email()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  if new.email_confirmed_at is null and exists (select 1 from public.teachers t where lower(t.email) = lower(new.email)) then
    new.email_confirmed_at := now();
  end if;
  return new;
end $$;
drop trigger if exists auto_confirm_teacher_email on auth.users;
create trigger auto_confirm_teacher_email before insert on auth.users
  for each row execute function public.auto_confirm_teacher_email();
update auth.users set email_confirmed_at = now()
where email_confirmed_at is null and lower(email) in (select lower(email) from public.teachers where email is not null);

-- (لا نحذف حسابات الدخول من Auth تلقائياً حفاظاً على الأمان؛ المعلم المحذوف لو أُعيد بنفس البريد يدخل بكلمة مروره القديمة)
drop trigger if exists delete_teacher_auth_user on public.teachers;
drop function if exists public.delete_teacher_auth_user();

-- 7) الحذف النهائي للطلاب + الحذف المتسلسل (ON DELETE CASCADE) + تنظيف البيانات العالقة
do $$
declare
  r record;
  sid_type text;
  hidden_cond text := 'false';
begin
  -- شروط «الطالب المخفي» حسب الأعمدة الموجودة فعلاً
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='students' and column_name='is_active') then
    hidden_cond := hidden_cond || ' or is_active is false';
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='students' and column_name='is_deleted') then
    hidden_cond := hidden_cond || ' or is_deleted is true';
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='students' and column_name='archived') then
    hidden_cond := hidden_cond || ' or archived is true';
  end if;

  -- أ) حذف سجلات الطلاب المخفيين ثم صفوفهم (في كل جدول فيه عمود student_id)
  -- (جداول المنصة المعروفة + أي جدول مربوط بجدول الطلاب بمفتاح أجنبي فقط، حتى لا يُمس جدول آخر)
  for r in
    select c.table_name from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'student_id' and c.table_name <> 'students'
      and (c.table_name in ('daily_records', 'monthly_plans', 'frozen_days')
           or exists (select 1 from pg_constraint con where con.contype = 'f' and con.confrelid = 'public.students'::regclass
                      and con.conrelid = format('public.%I', c.table_name)::regclass))
  loop
    execute format('delete from public.%I where student_id is not null and student_id::text in (select id::text from public.students where %s)', r.table_name, hidden_cond);
    -- ب) السجلات اليتيمة: student_id لا يقابله طالب
    execute format('delete from public.%I where student_id is not null and student_id::text not in (select id::text from public.students)', r.table_name);
  end loop;
  execute format('delete from public.students where %s', hidden_cond);

  -- ج) تحويل كل المفاتيح الأجنبية التي تشير لجدول الطلاب إلى ON DELETE CASCADE
  for r in
    select con.conname, con.conrelid::regclass as tbl, pg_get_constraintdef(con.oid) as def
    from pg_constraint con
    where con.contype = 'f' and con.confrelid = 'public.students'::regclass and con.confdeltype <> 'c'
  loop
    begin
      -- نحذف شرط الحذف القديم ثم نضع ON DELETE CASCADE بعد REFERENCES مباشرة (مع الحفاظ على ON UPDATE و DEFERRABLE)
      execute format('alter table %s drop constraint %I, add constraint %I %s', r.tbl, r.conname, r.conname,
        regexp_replace(
          regexp_replace(r.def, '\s+ON DELETE (CASCADE|RESTRICT|NO ACTION|SET NULL|SET DEFAULT)(\s*\([^)]*\))?', '', 'i'),
          '(REFERENCES\s+\S+\s*\([^)]*\)(\s+MATCH\s+\w+)?(\s+ON UPDATE (CASCADE|RESTRICT|NO ACTION|SET NULL|SET DEFAULT))?)',
          '\1 ON DELETE CASCADE', 'i'));
    exception when others then
      raise notice 'تعذّر تحويل المفتاح % في % إلى حذف متسلسل: %', r.conname, r.tbl, sqlerrm;
    end;
  end loop;

  -- د) إضافة مفتاح أجنبي متسلسل للجداول التي ليس لها مفتاح (عند تطابق نوع العمود)
  select data_type into sid_type from information_schema.columns where table_schema='public' and table_name='students' and column_name='id';
  for r in
    select c.table_name from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'student_id' and c.table_name in ('daily_records', 'monthly_plans', 'frozen_days') and c.data_type = sid_type
      and not exists (
        select 1 from pg_constraint con
        where con.contype = 'f' and con.confrelid = 'public.students'::regclass
          and con.conrelid = format('public.%I', c.table_name)::regclass)
  loop
    begin
      execute format('alter table public.%I add constraint %I foreign key (student_id) references public.students(id) on delete cascade',
        r.table_name, r.table_name || '_student_id_fkey');
    exception when others then
      raise notice 'تعذّر إضافة المفتاح الأجنبي إلى %: %', r.table_name, sqlerrm;
    end;
  end loop;
end $$;

-- صلاحية الحذف من واجهة المنصة (نفس طريقة الوصول الحالية، سيُشدَّد الأمان في المرحلة الثانية)
-- تُضاف سياسة حذف فقط للجداول المفعّل فيها RLS وليس فيها سياسة تسمح بالحذف
do $$
declare t text;
begin
  foreach t in array array['students', 'daily_records', 'monthly_plans', 'frozen_days'] loop
    execute format('grant delete on public.%I to anon, authenticated', t);
    if (select relrowsecurity from pg_class where oid = format('public.%I', t)::regclass)
       and not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and cmd in ('DELETE', 'ALL')) then
      execute format('create policy %I on public.%I for delete using (true)', t || '_delete', t);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
