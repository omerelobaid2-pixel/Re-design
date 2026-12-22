import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Menu, X, Calendar, Award, Grid, LogOut, Users, BarChart3,
  FileCheck, Plus, Copy, AlertTriangle, Loader2, Eye, EyeOff,
  Trash2, RotateCcw, FastForward, Sparkles, ChevronRight, ChevronLeft,
  BookOpen, Brain, CheckCircle2, Clock, Compass, MessageCircle
} from 'lucide-react';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    },
  }
);

const DAY_NAMES = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

const STUDENT_SESSION_KEY = 'masjid_obaid_student_session';
const TEACHER_SESSION_KEY = 'masjid_obaid_teacher_session';
const LAST_TEACHER_EMAIL_KEY = 'masjid_obaid_last_teacher_email';
const LAST_STUDENT_PHONE_KEY = 'masjid_obaid_last_student_phone';
const STUDENT_SESSION_DAYS = 60;
const TEACHER_SESSION_DAYS = 30;

/* ==================== أدوات واتساب الذكية ==================== */
function formatWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('966')) return digits;
  if (digits.startsWith('05') && digits.length === 10) return `966${digits.slice(1)}`;
  if (digits.startsWith('5') && digits.length === 9) return `966${digits}`;
  if (digits.startsWith('0')) return `966${digits.slice(1)}`;
  return digits;
}

function openWhatsApp(phone, message = '') {
  const intl = formatWhatsAppPhone(phone);
  if (!intl) return false;
  const url = message
    ? `https://wa.me/${intl}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${intl}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

function buildAlertWhatsAppMessage(alert) {
  if (alert.type === 'غياب متكرر') {
    return `السلام عليكم ${alert.name}،\nافتقدناك في الحلقة مؤخراً (${alert.detail})، عسى المانع خيراً، ننتظرك في اللقاء القادم بإذن الله.`;
  }
  if (alert.type === 'كثرة اعتذارات') {
    return `السلام عليكم ${alert.name}،\nلاحظنا كثرة اعتذاراتك في هذه الدورة (${alert.detail})، يسّر الله أمورك، وإن احتجت نعدّل خطتك لتناسب ظروفك تواصل معي.`;
  }
  if (alert.type === 'استدراك متأخر') {
    return `السلام عليكم ${alert.name}،\nما شاء الله على حرصك على الإنجاز، نود مساعدتك في تنظيم وقتك لتقليل التأخر (${alert.detail})، هل نرتّب الخطة معاً؟`;
  }
  return `السلام عليكم ${alert.name}،\nبارك الله في همتك في الحفظ، نذكّرك بأهمية موازنة المراجعة معه (${alert.detail}) حتى يثبت محفوظك.`;
}

/* ==================== فهرس مصحف المدينة المدقّق (114 سورة مع صفحة البداية الدقيقة) ==================== */
const RAW_SURAHS = [
  [1, 'الفاتحة', 1, false, 1], [2, 'البقرة', 48, false, 2], [3, 'آل عمران', 27, false, 50], [4, 'النساء', 29.5, false, 77],
  [5, 'المائدة', 21.5, true, 106], [6, 'الأنعام', 23, false, 128], [7, 'الأعراف', 26, false, 151], [8, 'الأنفال', 10, false, 177],
  [9, 'التوبة', 21, false, 187], [10, 'يونس', 13.25, false, 208], [11, 'هود', 14.25, false, 221], [12, 'يوسف', 13.5, true, 235],
  [13, 'الرعد', 6.5, false, 249], [14, 'إبراهيم', 6.5, true, 255], [15, 'الحجر', 5.25, false, 262], [16, 'النحل', 14.75, false, 267],
  [17, 'الإسراء', 11.5, false, 282], [18, 'الكهف', 11.5, true, 293], [19, 'مريم', 7.25, false, 305], [20, 'طه', 9.5, true, 312],
  [21, 'الأنبياء', 10, false, 322], [22, 'الحج', 10, false, 332], [23, 'المؤمنون', 8, false, 342], [24, 'النور', 9.5, false, 350],
  [25, 'الفرقان', 7.5, true, 359], [26, 'الشعراء', 10, false, 367], [27, 'النمل', 8.5, false, 377], [28, 'القصص', 10.75, true, 385],
  [29, 'العنكبوت', 8, false, 396], [30, 'الروم', 6.5, true, 404], [31, 'لقمان', 4, false, 411], [32, 'السجدة', 3, false, 415],
  [33, 'الأحزاب', 10, false, 418], [34, 'سبأ', 6.5, false, 428], [35, 'فاطر', 5.5, true, 434], [36, 'يس', 5.75, false, 440],
  [37, 'الصافات', 7, false, 446], [38, 'ص', 5.5, false, 453], [39, 'الزمر', 8.75, true, 458], [40, 'غافر', 9.75, false, 467],
  [41, 'فصلت', 6, false, 477], [42, 'الشورى', 6.25, false, 483], [43, 'الزخرف', 6.75, false, 489], [44, 'الدخان', 3, false, 496],
  [45, 'الجاثية', 3.5, false, 499], [46, 'الأحقاف', 4.5, true, 502], [47, 'محمد', 4, false, 507], [48, 'الفتح', 4.5, false, 511],
  [49, 'الحجرات', 2.5, true, 515], [50, 'ق', 2.5, false, 518], [51, 'الذاريات', 2.75, true, 520], [52, 'الطور', 2.75, false, 523],
  [53, 'النجم', 2.5, false, 526], [54, 'القمر', 2.75, true, 528], [55, 'الرحمن', 3.25, false, 531], [56, 'الواقعة', 3, true, 534],
  [57, 'الحديد', 4.5, true, 537], [58, 'المجادلة', 3.25, false, 542], [59, 'الحشر', 3.5, true, 545], [60, 'الممتحنة', 2.5, false, 549],
  [61, 'الصف', 1.5, true, 551], [62, 'الجمعة', 1.5, false, 553], [63, 'المنافقون', 1.5, true, 554], [64, 'التغابن', 2, false, 556],
  [65, 'الطلاق', 2, false, 558], [66, 'التحريم', 2, false, 560], [67, 'الملك', 2.25, false, 562], [68, 'القلم', 2.25, false, 564],
  [69, 'الحاقة', 2, true, 566], [70, 'المعارج', 1.75, true, 568], [71, 'نوح', 1.5, true, 570], [72, 'الجن', 2, false, 572],
  [73, 'المزمل', 1.5, false, 574], [74, 'المدثر', 2, true, 575], [75, 'القيامة', 1.25, true, 577], [76, 'الإنسان', 1.75, true, 578],
  [77, 'المرسلات', 1.75, false, 580], [78, 'النبأ', 1.5, false, 582], [79, 'النازعات', 1.5, true, 583], [80, 'عبس', 1.25, false, 585],
  [81, 'التكوير', 0.75, false, 586], [82, 'الانفطار', 0.75, false, 587], [83, 'المطففين', 1.5, true, 587], [84, 'الانشقاق', 0.75, false, 589],
  [85, 'البروج', 1, false, 590], [86, 'الطارق', 0.5, false, 591], [87, 'الأعلى', 0.75, true, 591], [88, 'الغاشية', 0.75, false, 592],
  [89, 'الفجر', 1.25, false, 593], [90, 'البلد', 0.5, false, 594], [91, 'الشمس', 0.5, false, 595], [92, 'الليل', 0.75, false, 595],
  [93, 'الضحى', 0.4, false, 596], [94, 'الشرح', 0.3, false, 596], [95, 'التين', 0.3, false, 597], [96, 'العلق', 0.6, false, 597],
  [97, 'القدر', 0.25, false, 598], [98, 'البينة', 0.75, false, 598], [99, 'الزلزلة', 0.3, false, 599], [100, 'العاديات', 0.35, false, 599],
  [101, 'القارعة', 0.35, false, 600], [102, 'التكاثر', 0.25, false, 600], [103, 'العصر', 0.15, false, 601], [104, 'الهمزة', 0.25, false, 601],
  [105, 'الفيل', 0.2, false, 601], [106, 'قريش', 0.15, false, 602], [107, 'الماعون', 0.25, false, 602], [108, 'الكوثر', 0.15, false, 602],
  [109, 'الكافرون', 0.2, false, 603], [110, 'النصر', 0.15, false, 603], [111, 'المسد', 0.2, false, 603], [112, 'الإخلاص', 0.15, false, 604],
  [113, 'الفلق', 0.2, false, 604], [114, 'الناس', 0.2, false, 604],
];

const SURAHS = RAW_SURAHS.map(([n, name, pages, startsHalf, startPage]) => ({
  n,
  name,
  pages,
  startsHalf: Boolean(startsHalf),
  startPage,
}));

const JUZ_LIST = [
  { num: 1, name: 'البقرة 1' }, { num: 2, name: 'سيقول' }, { num: 3, name: 'تلك الرسل' },
  { num: 4, name: 'لن تنالوا' }, { num: 5, name: 'النساء' }, { num: 6, name: 'المائدة' },
  { num: 7, name: 'الأنعام' }, { num: 8, name: 'الأعراف' }, { num: 9, name: 'قال الملأ' },
  { num: 10, name: 'التوبة' }, { num: 11, name: 'يونس' }, { num: 12, name: 'هود' },
  { num: 13, name: 'يوسف' }, { num: 14, name: 'الحجر' }, { num: 15, name: 'الإسراء' },
  { num: 16, name: 'مريم' }, { num: 17, name: 'الأنبياء' }, { num: 18, name: 'المؤمنون' },
  { num: 19, name: 'الفرقان' }, { num: 20, name: 'النمل' }, { num: 21, name: 'العنكبوت' },
  { num: 22, name: 'الأحزاب' }, { num: 23, name: 'يس' }, { num: 24, name: 'الزمر' },
  { num: 25, name: 'فصلت' }, { num: 26, name: 'الأحقاف' }, { num: 27, name: 'الذاريات' },
  { num: 28, name: 'قد سمع' }, { num: 29, name: 'تبارك' }, { num: 30, name: 'عمّ' },
];

const EFFORT_OPTIONS = [
  { value: 0.5, label: '15–20 دقيقة (نصف جزء)' },
  { value: 1, label: '30 دقيقة (طاقة جزء)' },
  { value: 1.5, label: '45 دقيقة (جزء ونصف)' },
  { value: 2, label: 'ساعة واحدة (جزآن)' },
  { value: 2.5, label: 'ساعة وربع (جزآن ونصف)' },
  { value: 3, label: 'ساعة ونصف (3 أجزاء)' },
  { value: 3.5, label: 'ساعة و45 دقيقة (3.5 أجزاء)' },
  { value: 4, label: 'ساعتان (4 أجزاء)' },
];

const MEMO_AMOUNT_OPTIONS = [
  { value: 0.5, label: 'نصف وجه يومياً' },
  { value: 1, label: 'وجه واحد يومياً' },
  { value: 1.5, label: 'وجه ونصف يومياً' },
  { value: 2, label: 'وجهان يومياً' },
  { value: 3, label: '3 أوجه يومياً' },
];

const COMPASS_PACE_OPTIONS = [
  { value: 0, label: 'متوقف حالياً للتثبيت والمراجعة' },
  ...MEMO_AMOUNT_OPTIONS,
];

/* ==================== نظام الدورات المتصلة (20 يوم دراسة ثابت) ==================== */
const CYCLE_ANCHOR_UTC = Date.UTC(2026, 10, 1);

function isCompleted(status) {
  return status === 'green' || status === 'blue' || status === 'red';
}

function formatLocalDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayISO() {
  return formatLocalDate(new Date());
}

function getCycleIndexForDate(date = new Date()) {
  const curUTC = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.floor((curUTC - CYCLE_ANCHOR_UTC) / 86400000);
  return Math.max(0, Math.floor(diffDays / 28));
}

function getCycleDates(cycleIndex) {
  const anchor = new Date(2026, 10, 1);
  anchor.setDate(anchor.getDate() + cycleIndex * 28);
  const dates = [];
  for (let w = 1; w <= 4; w++) {
    for (let d = 0; d < 5; d++) {
      const dt = new Date(anchor);
      dt.setDate(anchor.getDate() + (w - 1) * 7 + d);
      dates.push({
        week_number: w,
        day_of_week: d,
        record_date: formatLocalDate(dt),
      });
    }
  }
  return dates;
}

function getCyclePlanLabel(cycleIndex) {
  return `cycle-${cycleIndex + 1}`;
}

function getDefaultActiveDate(cycleDates, todayISO) {
  if (cycleDates.some((d) => d.record_date === todayISO)) return todayISO;
  const past = [...cycleDates].reverse().find((d) => d.record_date <= todayISO);
  if (past) return past.record_date;
  return cycleDates[0]?.record_date || todayISO;
}

function calcCatchupStatus(recordDateStr) {
  const today = new Date(`${getTodayISO()}T00:00:00`);
  const rec = new Date(`${recordDateStr}T00:00:00`);
  const diffDays = Math.round((today - rec) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'green';
  if (diffDays === 1) return 'blue';
  return 'red';
}

function calcWeekPoints(records) {
  return records.reduce((sum, r) => {
    let p = 0;
    if (r.attendance === 'present') p += 1;
    if (isCompleted(r.memo_status)) p += 1;
    if (isCompleted(r.rev_status)) p += 1;
    return sum + p;
  }, 0);
}

function calcDayPoints(rec) {
  if (!rec) return 0;
  let p = 0;
  if (rec.attendance === 'present') p += 1;
  if (isCompleted(rec.memo_status)) p += 1;
  if (isCompleted(rec.rev_status)) p += 1;
  return p;
}

function statusMeta(status) {
  if (status === 'green') return { label: 'في وقته', cls: 'bg-[#4A5D4E] text-white' };
  if (status === 'blue') return { label: 'استدراك أمس', cls: 'bg-[#4A6B8A] text-white' };
  if (status === 'red') return { label: 'استدراك أقدم', cls: 'bg-[#A65353] text-white' };
  if (status === 'redo') return { label: 'يحتاج إعادة', cls: 'bg-rose-100 text-rose-800 border border-rose-300' };
  return { label: 'لم يُنجز', cls: 'bg-[#EFECE5] text-[#6B6256]' };
}

function formatSurahPagesLabel(pages) {
  if (Number.isInteger(pages)) return `${pages} ${pages >= 3 && pages <= 10 ? 'أوجه' : 'وجهاً'}`;
  return `${pages} وجه`;
}

/* ==================== محرك بوصلة الختمة الذكية الدقيق (604 صفحة) ==================== */
function calcMemorizedPagesFromSurah(surahIdx, startFace, direction) {
  const idx = Math.max(0, Math.min(SURAHS.length - 1, Number(surahIdx) || 0));
  const faceOffset = Math.max(0, (parseInt(startFace, 10) || 1) - 1);
  const surah = SURAHS[idx];

  if (direction === 'desc') {
    const nextSurah = SURAHS[idx + 1];
    const pagesAfter = nextSurah ? Math.max(0, 605 - nextSurah.startPage) : 0;
    return Math.min(604, Math.max(0, Math.round(pagesAfter + faceOffset)));
  }

  const pagesBefore = Math.max(0, surah.startPage - 1);
  return Math.min(604, Math.max(0, Math.round(pagesBefore + faceOffset)));
}

function pagesToJuz(pages) {
  const clamped = Math.max(0, Math.min(604, Number(pages) || 0));
  if (clamped >= 604) return 30;
  return Math.round((clamped / 604) * 30 * 10) / 10;
}

function juzToPages(juz) {
  const clamped = Math.max(0, Math.min(30, Number(juz) || 0));
  return Math.min(604, Math.round((clamped / 30) * 604));
}

function formatJuzDisplay(val) {
  const n = Math.round((Number(val) || 0) * 10) / 10;
  return Number.isInteger(n) ? String(n) : String(n);
}

function formatHijriMonthYear(date) {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-nu-latn', {
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return new Intl.DateTimeFormat('ar-SA-nu-latn', {
        month: 'long',
        year: 'numeric',
      }).format(date);
    }
  }
}

function formatCyclesArabic(n) {
  if (n <= 1) return 'دورة واحدة';
  if (n === 2) return 'دورتان';
  if (n <= 10) return `${n} دورات`;
  return `${n} دورة`;
}

function formatDaysArabic(n) {
  if (n <= 1) return 'يوم واحد';
  if (n === 2) return 'يومان';
  if (n <= 10) return `${n} أيام`;
  return `${n} يوماً`;
}

function formatSavedDuration(savedCalDays) {
  if (savedCalDays < 21) {
    return formatDaysArabic(Math.max(1, Math.round(savedCalDays)));
  }
  const months = Math.round(savedCalDays / 29.53);
  if (months <= 0) return `${Math.max(1, Math.round(savedCalDays / 7))} أسابيع`;
  if (months === 1) return 'شهراً واحداً';
  if (months === 2) return 'شهرين';
  if (months <= 10) return `${months} أشهر`;
  if (months === 11) return '11 شهراً';
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  const yearText = years === 1 ? 'سنة' : years === 2 ? 'سنتين' : `${years} سنوات`;
  if (remMonths === 0) return yearText;
  const remText =
    remMonths === 1
      ? 'وشهر'
      : remMonths === 2
      ? 'وشهرين'
      : remMonths <= 10
      ? `و${remMonths} أشهر`
      : `و${remMonths} شهراً`;
  return `${yearText} ${remText}`;
}

function loadCompassConfig(studentId) {
  try {
    const raw = localStorage.getItem(`masjid_obaid_compass_${studentId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      const memorizedJuz = Math.max(0, Math.min(30, Number(parsed.memorizedJuz) || 0));
      const memorizedPages =
        parsed.memorizedPages !== undefined
          ? Math.max(0, Math.min(604, Number(parsed.memorizedPages) || 0))
          : juzToPages(memorizedJuz);
      return {
        configured: Boolean(parsed.configured),
        memorizedJuz,
        memorizedPages,
        currentSurahIdx: parsed.currentSurahIdx !== undefined ? Number(parsed.currentSurahIdx) : null,
        direction: parsed.direction || 'desc',
        dailyMemoFaces: Math.max(0, Number(parsed.dailyMemoFaces ?? 1)),
        reviewKhatmahDays: Math.max(1, Number(parsed.reviewKhatmahDays) || 10),
      };
    }
  } catch {
    // تجاهل أي بيانات تالفة
  }
  return {
    configured: false,
    memorizedJuz: 0,
    memorizedPages: 0,
    currentSurahIdx: null,
    direction: 'desc',
    dailyMemoFaces: 1,
    reviewKhatmahDays: 10,
  };
}

function computeCompassData(config) {
  const memorizedPages = Math.max(0, Math.min(604, Number(config.memorizedPages) || 0));
  const memorizedJuz =
    config.memorizedPages !== undefined ? pagesToJuz(memorizedPages) : Math.max(0, Math.min(30, Number(config.memorizedJuz) || 0));
  const dailyMemoFaces = Math.max(0, Number(config.dailyMemoFaces) || 0);
  const reviewKhatmahDays = Math.max(1, Number(config.reviewKhatmahDays) || 10);
  const remainingFaces = Math.max(0, 604 - memorizedPages);
  const remainingJuz = Math.max(0, Number((30 - memorizedJuz).toFixed(1)));
  const percent = Math.round((memorizedPages / 604) * 100);
  const currentSurahName =
    config.currentSurahIdx !== null && SURAHS[config.currentSurahIdx]
      ? SURAHS[config.currentSurahIdx].name
      : null;

  if (!config.configured) {
    return {
      mode: 'unconfigured',
      memorizedJuz,
      memorizedPages,
      remainingFaces,
      remainingJuz,
      percent,
      currentSurahName,
      bannerText: 'بوصلة الختمة: اضغط لتحديد محفوظك ومعرفة موعد ختمتك المتوقع',
    };
  }

  if (remainingFaces === 0) {
    return {
      mode: 'hafiz',
      memorizedJuz: 30,
      memorizedPages: 604,
      remainingFaces: 0,
      remainingJuz: 0,
      percent: 100,
      currentSurahName,
      reviewKhatmahDays,
      bannerText: `هنيئاً لك حفظ المصحف — تُتمّ ختمة مراجعتك كل ${formatDaysArabic(reviewKhatmahDays)}`,
    };
  }

  if (dailyMemoFaces <= 0) {
    return {
      mode: 'consolidating',
      memorizedJuz,
      memorizedPages,
      remainingFaces,
      remainingJuz,
      percent,
      currentSurahName,
      reviewKhatmahDays,
      bannerText: `تركيزك الآن على التثبيت — تُتمّ ختمة المراجعة خلال ${formatDaysArabic(reviewKhatmahDays)}`,
    };
  }

  const studyDaysLeft = Math.ceil(remainingFaces / dailyMemoFaces);
  const cyclesLeft = Math.max(1, Math.ceil(studyDaysLeft / 20));
  const calDaysLeft = Math.ceil((studyDaysLeft / 5) * 7);

  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + calDaysLeft);
  const hijriLabel = formatHijriMonthYear(targetDate);

  const facesIntoCurrentJuz = memorizedPages % 20;
  const facesToFinishCurrentJuz = facesIntoCurrentJuz === 0 ? 20 : 20 - facesIntoCurrentJuz;
  const nextJuzStudyDays = Math.max(1, Math.ceil(facesToFinishCurrentJuz / dailyMemoFaces));

  const boostFaces = dailyMemoFaces + 0.5;
  const boostStudyDays = Math.ceil(remainingFaces / boostFaces);
  const boostCalDays = Math.ceil((boostStudyDays / 5) * 7);
  const boostDate = new Date();
  boostDate.setDate(boostDate.getDate() + boostCalDays);
  const boostHijriLabel = formatHijriMonthYear(boostDate);
  const savedCalDays = Math.max(0, calDaysLeft - boostCalDays);
  const savedText = formatSavedDuration(savedCalDays);

  if (remainingJuz <= 5) {
    return {
      mode: 'near',
      memorizedJuz,
      memorizedPages,
      remainingFaces,
      remainingJuz,
      percent,
      currentSurahName,
      dailyMemoFaces,
      studyDaysLeft,
      cyclesLeft,
      hijriLabel,
      nextJuzStudyDays,
      boostHijriLabel,
      savedCalDays,
      savedText,
      bannerText: `لم يبقَ إلا ${formatCyclesArabic(cyclesLeft)} — موعد ختمتك بإذن الله في ${hijriLabel}`,
    };
  }

  return {
    mode: 'regular',
    memorizedJuz,
    memorizedPages,
    remainingFaces,
    remainingJuz,
    percent,
    currentSurahName,
    dailyMemoFaces,
    studyDaysLeft,
    cyclesLeft,
    hijriLabel,
    nextJuzStudyDays,
    boostHijriLabel,
    savedCalDays,
    savedText,
    bannerText: `على هذا المنوال، تختم المصحف بإذن الله في ${hijriLabel}`,
  };
}

/* ==================== محرك معين الحفظ الذكي (بالترقيم النسبي للسور) ==================== */
function roundQ(n) {
  return Math.round(n * 100) / 100;
}

function formatFaceChunk(startNum, amount, pos, shiftedHalf) {
  const isHalfStart = Math.abs((pos - (shiftedHalf ? 0.5 : 0)) % 1 - 0.5) < 0.05;
  if (amount === 0.5) {
    return isHalfStart ? `تكملة ${startNum}` : `نصف ${startNum}`;
  }
  if (amount === 1) {
    return isHalfStart ? `نصف ${startNum} ونصف ${startNum + 1}` : `${startNum}`;
  }
  if (amount === 1.5) {
    return isHalfStart ? `نصف ${startNum} و${startNum + 1}` : `${startNum} ونصف`;
  }
  const endNum = startNum + Math.floor(amount) - 1;
  return `${startNum} - ${endNum}`;
}

function analyzeMemoProfile({ timeMins, strength, reviewLoad }) {
  const minsPerFace = strength === 'fast' ? 20 : strength === 'medium' ? 30 : 45;
  const loadFactor = reviewLoad === 'heavy' ? 0.72 : reviewLoad === 'medium' ? 0.9 : 1;
  const rawFaces = (timeMins / minsPerFace) * loadFactor;

  let suggestedAmount = 1;
  if (rawFaces < 0.75) suggestedAmount = 0.5;
  else if (rawFaces < 1.35) suggestedAmount = 1;
  else if (rawFaces < 1.85) suggestedAmount = 1.5;
  else suggestedAmount = 2;

  const suggestedHalfMode = strength === 'fast' && reviewLoad !== 'heavy' ? 'intensive' : 'comfortable';
  return { suggestedAmount, suggestedHalfMode };
}

function buildMemorizationPlan({ startSurahIdx, startFace, dailyAmount, direction, halfMode, daysCount = 20 }) {
  const stepDir = direction === 'desc' ? -1 : 1;
  let idx = Math.max(0, Math.min(SURAHS.length - 1, startSurahIdx));
  const firstSurah = SURAHS[idx];
  const clampedStart = Math.max(1, Math.min(Math.max(1, Math.ceil(firstSurah.pages)), parseInt(startFace, 10) || 1));

  let pos = clampedStart - 1;
  let shiftedHalf = false;
  if (clampedStart > 1 && firstSurah.startsHalf) {
    pos = clampedStart - 1.5;
    shiftedHalf = true;
  }

  const results = [];
  const touchedSurahs = new Set();
  let lastSurahName = firstSurah.name;
  let guard = 0;

  while (results.length < daysCount && idx >= 0 && idx < SURAHS.length && guard < 200) {
    guard += 1;
    const surah = SURAHS[idx];
    const rem = roundQ(surah.pages - pos);

    if (rem <= 0.05) {
      idx += stepDir;
      pos = 0;
      shiftedHalf = false;
      continue;
    }

    touchedSurahs.add(surah.name);
    lastSurahName = surah.name;

    if (pos === 0 && surah.pages <= dailyAmount * 0.72) {
      const batch = [surah];
      let sum = surah.pages;
      let nextIdx = idx + stepDir;

      while (nextIdx >= 0 && nextIdx < SURAHS.length) {
        const cand = SURAHS[nextIdx];
        if (cand.pages > dailyAmount * 0.72) break;
        if (sum + cand.pages > dailyAmount * 1.25 && sum >= dailyAmount * 0.6) break;
        batch.push(cand);
        touchedSurahs.add(cand.name);
        lastSurahName = cand.name;
        sum = roundQ(sum + cand.pages);
        nextIdx += stepDir;
        if (sum >= dailyAmount * 0.85) break;
      }

      if (batch.length === 1) results.push(`${batch[0].name} (كاملة)`);
      else if (batch.length === 2) results.push(`${batch[0].name} و${batch[1].name}`);
      else results.push(`${batch[0].name} ← ${batch[batch.length - 1].name}`);

      idx = nextIdx;
      pos = 0;
      shiftedHalf = false;
      continue;
    }

    if (pos === 0 && surah.startsHalf && dailyAmount === 1 && surah.pages > 1.5) {
      if (halfMode === 'comfortable') {
        results.push(`${surah.name} (1 — نصف وجه)`);
        pos = 0.5;
        shiftedHalf = true;
      } else {
        results.push(`${surah.name} (1 و 2 — وجه ونصف)`);
        pos = 1.5;
        shiftedHalf = true;
      }
      continue;
    }

    const faceNum = shiftedHalf ? Math.floor(pos + 0.5) + 1 : Math.floor(pos) + 1;

    if (rem <= dailyAmount + 0.05) {
      if (pos === 0) {
        results.push(`${surah.name} (كاملة)`);
      } else if (rem <= 0.65 && dailyAmount >= 1) {
        results.push(`${surah.name} (${faceNum} — نصف وجه إلى آخر السورة)`);
      } else {
        results.push(`${surah.name} (${faceNum} إلى آخر السورة)`);
      }
      idx += stepDir;
      pos = 0;
      shiftedHalf = false;
      continue;
    }

    const leftAfter = roundQ(rem - dailyAmount);
    const chunkText = formatFaceChunk(faceNum, dailyAmount, pos, shiftedHalf);

    if (leftAfter < 0.45) {
      results.push(`${surah.name} (${chunkText} إلى آخر السورة)`);
      idx += stepDir;
      pos = 0;
      shiftedHalf = false;
    } else if (leftAfter <= 0.65 && halfMode === 'intensive') {
      results.push(`${surah.name} (${chunkText} ونصف إلى آخر السورة)`);
      idx += stepDir;
      pos = 0;
      shiftedHalf = false;
    } else {
      results.push(`${surah.name} (${chunkText})`);
      pos = roundQ(pos + dailyAmount);
    }
  }

  const filledDays = results.length;
  while (results.length < daysCount) results.push('');

  return {
    days: results,
    filledDays,
    totalApproxFaces: roundQ(filledDays * dailyAmount),
    surahsCount: touchedSurahs.size,
    lastSurahName,
  };
}

/* ==================== محرك معين المراجعة الذكي (وحدات الجهد) ==================== */
function getCeilingForJuzCount(count) {
  if (count <= 5) return { ideal: Math.min(5, Math.max(3, count)), max: 7 };
  if (count <= 10) return { ideal: Math.min(7, Math.max(5, Math.ceil(count * 0.75))), max: 9 };
  if (count <= 15) return { ideal: 8, max: 10 };
  if (count <= 20) return { ideal: 10, max: 12 };
  return { ideal: 10, max: 14 };
}

function snapEffort(val) {
  const snapped = Math.round(val * 2) / 2;
  return Math.max(0.5, Math.min(4, snapped));
}

function getEffortLabel(val) {
  return EFFORT_OPTIONS.find((o) => o.value === val)?.label || `${val} وحدة`;
}

function analyzeReviewMap(juzMap) {
  const entries = Object.entries(juzMap).map(([num, level]) => ({
    num: Number(num),
    level,
    name: JUZ_LIST.find((j) => j.num === Number(num))?.name || `الجزء ${num}`,
  }));
  const totalJuz = entries.length;
  const easyCount = entries.filter((e) => e.level === 'easy').length;
  const medCount = entries.filter((e) => e.level === 'medium').length;
  const hardCount = entries.filter((e) => e.level === 'hard').length;
  const totalEffort = roundQ(easyCount * 1 + medCount * 1.5 + hardCount * 2);
  const ceiling = getCeilingForJuzCount(Math.max(1, totalJuz));
  const suggestedEffort = totalJuz > 0 ? snapEffort(totalEffort / ceiling.ideal) : 1;

  return { entries, totalJuz, easyCount, medCount, hardCount, totalEffort, ceiling, suggestedEffort };
}

function buildSmartReviewPlan({ juzMap, dailyEffort, hasNewMemo, order = 'desc', daysCount = 20 }) {
  const stats = analyzeReviewMap(juzMap);
  if (stats.totalJuz === 0) return null;

  const sorted = [...stats.entries].sort((a, b) => (order === 'desc' ? b.num - a.num : a.num - b.num));

  const hardQueue = [];
  const medQueue = [];
  const easyQueue = [];

  sorted.forEach((item) => {
    const tag = `جزء ${item.name}`;
    if (item.level === 'hard') {
      if (dailyEffort >= 1) {
        hardQueue.push({ label: `${tag} (نصف 1)`, effort: 1 });
        hardQueue.push({ label: `${tag} (نصف 2)`, effort: 1 });
      } else {
        for (let q = 1; q <= 4; q++) {
          hardQueue.push({ label: `${tag} (ربع ${q})`, effort: 0.5 });
        }
      }
    } else if (item.level === 'medium') {
      if (dailyEffort >= 1.5) {
        medQueue.push({ label: tag, effort: 1.5 });
      } else {
        medQueue.push({ label: `${tag} (نصف 1)`, effort: 0.75 });
        medQueue.push({ label: `${tag} (نصف 2)`, effort: 0.75 });
      }
    } else {
      easyQueue.push({ tag, rem: 1 });
    }
  });

  const popEasy = (want) => {
    if (easyQueue.length === 0) return null;
    const head = easyQueue[0];
    if (want >= 0.99 && head.rem >= 0.99) {
      easyQueue.shift();
      return { label: head.tag, effort: 1 };
    }
    if (want >= 0.49) {
      if (head.rem >= 0.99) {
        head.rem = 0.5;
        return { label: `${head.tag} (نصف 1)`, effort: 0.5 };
      } else {
        easyQueue.shift();
        return { label: `${head.tag} (نصف 2)`, effort: 0.5 };
      }
    }
    return null;
  };

  const khatmahDaysList = [];
  let guard = 0;

  while ((hardQueue.length > 0 || medQueue.length > 0 || easyQueue.length > 0) && guard < 60) {
    guard += 1;
    let cap = dailyEffort;
    const parts = [];

    if (hardQueue.length > 0 && hardQueue[0].effort <= cap + 0.05) {
      const h = hardQueue.shift();
      parts.push(h.label);
      cap = roundQ(cap - h.effort);
    } else if (medQueue.length > 0 && medQueue[0].effort <= cap + 0.05) {
      const m = medQueue.shift();
      parts.push(m.label);
      cap = roundQ(cap - m.effort);
    }

    while (cap >= 0.49 && easyQueue.length > 0) {
      const popped = popEasy(cap);
      if (!popped) break;
      parts.push(popped.label);
      cap = roundQ(cap - popped.effort);
    }

    while (cap >= 0.74 && medQueue.length > 0 && medQueue[0].effort <= cap + 0.25) {
      const m = medQueue.shift();
      parts.push(m.label);
      cap = roundQ(cap - m.effort);
    }
    while (cap >= 0.49 && hardQueue.length > 0 && hardQueue[0].effort <= cap + 0.05) {
      const h = hardQueue.shift();
      parts.push(h.label);
      cap = roundQ(cap - h.effort);
    }

    if (parts.length === 0) {
      if (medQueue.length > 0) parts.push(medQueue.shift().label);
      else if (hardQueue.length > 0) parts.push(hardQueue.shift().label);
      else if (easyQueue.length > 0) parts.push(popEasy(0.5).label);
    }

    khatmahDaysList.push(parts.join(' + '));
  }

  const khatmahLen = khatmahDaysList.length;
  const fullCycleDays = [];
  for (let i = 0; i < daysCount; i++) {
    const posInKhatmah = i % khatmahLen;
    const khatmahNum = Math.floor(i / khatmahLen) + 1;
    const prefix = posInKhatmah === 0 && khatmahLen < daysCount ? `[ختمة ${khatmahNum}] ` : '';
    fullCycleDays.push(`${prefix}${khatmahDaysList[posInKhatmah]}`);
  }

  const hardRatio = stats.hardCount / stats.totalJuz;
  const { ideal, max } = stats.ceiling;
  let status = 'ideal';
  if (khatmahLen > max) status = 'danger';
  else if (khatmahLen > ideal) status = 'warning';

  const alerts = [];
  if (hardRatio >= 0.4 && hasNewMemo) {
    alerts.push(
      `نسبة الأجزاء الصعبة مرتفعة (${stats.hardCount} من ${stats.totalJuz}). نصيحة تربوية: استشر معلمك في تخفيف أو تعليق الحفظ الجديد هذه الدورة (20 يوماً) وتوجيه الوقت لترميم الصعب.`
    );
  }
  if (khatmahLen > max) {
    alerts.push(
      `الوقت المختار يطيل الختمة إلى ${khatmahLen} يوماً (أعلى من السقف الآمن ${max} أيام لمحفوظك) مما يعرّض المحفوظ للتفلت؛ يُنصح برفع وقت المراجعة إلى «${getEffortLabel(stats.suggestedEffort)}».`
    );
  }

  const roadmap =
    stats.hardCount > 0
      ? 'خريطة التدرج: في هذه الدورة نُفكّك الصعب إلى أنصاف مقترنة بالسهل؛ وفي الدورة القادمة نرقّي الصعب إلى مستوى «الوسط» فتقصر مدة الختمة تلقائياً.'
      : stats.medCount > 0
      ? 'خريطة التدرج: ثبّت أجزاء «الوسط» في هذه الدورة، وفي الدورة القادمة ادمجها ضمن مسار «السهل» لزيادة عدد ختماتك.'
      : 'محفوظك متماسك ما شاء الله! حافظ على وتيرة التكرار السريع وركّز على ضبط المتشابهات.';

  return {
    stats,
    khatmahLen,
    khatmahsPerCycle: Number((daysCount / khatmahLen).toFixed(1)),
    status,
    alerts,
    roadmap,
    days: fullCycleDays,
  };
}

/* ==================== إدارة زر الرجوع في الجوال ==================== */
function useMobileBackHandler(isOverlayOpen, onCloseOverlay) {
  const [exitHint, setExitHint] = useState(false);
  const overlayRef = useRef(isOverlayOpen);
  const closeRef = useRef(onCloseOverlay);
  const lastBackRef = useRef(0);

  useEffect(() => {
    overlayRef.current = isOverlayOpen;
    closeRef.current = onCloseOverlay;
  }, [isOverlayOpen, onCloseOverlay]);

  useEffect(() => {
    window.history.pushState({ appGuard: true }, '');

    const handlePopState = () => {
      if (overlayRef.current) {
        closeRef.current();
        return;
      }
      const now = Date.now();
      if (now - lastBackRef.current < 2000) {
        window.history.back();
      } else {
        lastBackRef.current = now;
        setExitHint(true);
        window.history.pushState({ appGuard: true }, '');
        setTimeout(() => setExitHint(false), 2000);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const pushOverlay = (name) => {
    if (window.history.state?.overlay) {
      window.history.replaceState({ overlay: name }, '');
    } else {
      window.history.pushState({ overlay: name }, '');
    }
  };

  const closeViaUI = () => {
    if (window.history.state?.overlay) {
      window.history.back();
    } else {
      closeRef.current();
    }
  };

  return { exitHint, pushOverlay, closeViaUI };
}

/* ==================== التطبيق الرئيسي وإدارة الجلسات ==================== */
export default function App() {
  const [role, setRole] = useState(null);
  const [studentUser, setStudentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        const teacherRaw =
          localStorage.getItem(TEACHER_SESSION_KEY) ||
          sessionStorage.getItem(TEACHER_SESSION_KEY);

        const { data: sessionData } = await supabase.auth.getSession();
        let activeAuthSession = sessionData?.session || null;

        if (teacherRaw) {
          const parsed = JSON.parse(teacherRaw);
          const isValidTime = !parsed.expiresAt || Date.now() < parsed.expiresAt;

          if (isValidTime) {
            if (!activeAuthSession) {
              const { data: refreshed } = await supabase.auth.refreshSession();
              activeAuthSession = refreshed?.session || null;
            }
            if (activeAuthSession) {
              if (mounted) {
                setRole('teacher');
                setCheckingSession(false);
              }
              return;
            }
          } else {
            localStorage.removeItem(TEACHER_SESSION_KEY);
            sessionStorage.removeItem(TEACHER_SESSION_KEY);
            await supabase.auth.signOut();
          }
        } else if (activeAuthSession) {
          const hasStudentSaved =
            localStorage.getItem(STUDENT_SESSION_KEY) ||
            sessionStorage.getItem(STUDENT_SESSION_KEY);
          if (!hasStudentSaved) {
            const expiresAt = Date.now() + TEACHER_SESSION_DAYS * 24 * 60 * 60 * 1000;
            localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify({ role: 'teacher', expiresAt }));
            if (mounted) {
              setRole('teacher');
              setCheckingSession(false);
            }
            return;
          }
        }

        const studentRaw =
          localStorage.getItem(STUDENT_SESSION_KEY) ||
          sessionStorage.getItem(STUDENT_SESSION_KEY);

        if (studentRaw) {
          const parsed = JSON.parse(studentRaw);
          if (parsed.student?.id && parsed.expiresAt && Date.now() < parsed.expiresAt) {
            const { data: activeStudent } = await supabase
              .from('students')
              .select('id, full_name, phone')
              .eq('id', parsed.student.id)
              .eq('is_active', true)
              .maybeSingle();

            if (activeStudent) {
              if (mounted) {
                setStudentUser(activeStudent);
                setRole('student');
                setCheckingSession(false);
              }
              return;
            }
          }
          localStorage.removeItem(STUDENT_SESSION_KEY);
          sessionStorage.removeItem(STUDENT_SESSION_KEY);
        }
      } catch {
        // الحفاظ على الجلسة عند انقطاع الشبكة اللحظي
      }
      if (mounted) setCheckingSession(false);
    };

    restoreSession();

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem(TEACHER_SESSION_KEY);
        sessionStorage.removeItem(TEACHER_SESSION_KEY);
        setRole((prev) => (prev === 'teacher' ? null : prev));
      } else if (event === 'TOKEN_REFRESHED' && session) {
        const hasTeacher =
          localStorage.getItem(TEACHER_SESSION_KEY) ||
          sessionStorage.getItem(TEACHER_SESSION_KEY);
        if (hasTeacher) setRole('teacher');
      }
    });

    return () => {
      mounted = false;
      authSub?.subscription?.unsubscribe();
    };
  }, []);

  const handleStudentLogin = (student, remember) => {
    const safeStudent = { id: student.id, full_name: student.full_name, phone: student.phone };
    const expiresAt = Date.now() + STUDENT_SESSION_DAYS * 24 * 60 * 60 * 1000;
    const payload = JSON.stringify({ student: safeStudent, expiresAt });

    try {
      if (student.phone) localStorage.setItem(LAST_STUDENT_PHONE_KEY, student.phone);
    } catch {}

    localStorage.removeItem(TEACHER_SESSION_KEY);
    sessionStorage.removeItem(TEACHER_SESSION_KEY);
    localStorage.removeItem(STUDENT_SESSION_KEY);
    sessionStorage.removeItem(STUDENT_SESSION_KEY);

    if (remember) localStorage.setItem(STUDENT_SESSION_KEY, payload);
    else sessionStorage.setItem(STUDENT_SESSION_KEY, payload);

    setStudentUser(safeStudent);
    setRole('student');
  };

  const handleTeacherLogin = (remember, emailUsed) => {
    const expiresAt = Date.now() + TEACHER_SESSION_DAYS * 24 * 60 * 60 * 1000;
    const payload = JSON.stringify({ role: 'teacher', expiresAt });

    try {
      if (emailUsed) localStorage.setItem(LAST_TEACHER_EMAIL_KEY, emailUsed);
    } catch {}

    localStorage.removeItem(STUDENT_SESSION_KEY);
    sessionStorage.removeItem(STUDENT_SESSION_KEY);
    localStorage.removeItem(TEACHER_SESSION_KEY);
    sessionStorage.removeItem(TEACHER_SESSION_KEY);

    if (remember) localStorage.setItem(TEACHER_SESSION_KEY, payload);
    else sessionStorage.setItem(TEACHER_SESSION_KEY, payload);

    setRole('teacher');
  };

  const handleLogout = async () => {
    if (role === 'teacher') await supabase.auth.signOut();
    localStorage.removeItem(STUDENT_SESSION_KEY);
    sessionStorage.removeItem(STUDENT_SESSION_KEY);
    localStorage.removeItem(TEACHER_SESSION_KEY);
    sessionStorage.removeItem(TEACHER_SESSION_KEY);
    setRole(null);
    setStudentUser(null);
  };

  if (checkingSession) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#F8F4ED] text-[#5C5449] gap-2">
        <Loader2 size={24} className="animate-spin text-[#4A5D4E]" />
        <span className="text-xs font-bold">جاري التحقق من الدخول...</span>
      </div>
    );
  }

  if (!role) {
    return (
      <LoginScreen
        onStudentLogin={handleStudentLogin}
        onTeacherLogin={handleTeacherLogin}
      />
    );
  }

  if (role === 'student') {
    return <StudentDashboard student={studentUser} onLogout={handleLogout} />;
  }

  return <TeacherDashboard onLogout={handleLogout} />;
}

/* ==================== شاشة الدخول الموحدة (متوافقة مع البصمة وبصمة الوجه) ==================== */
function LoginScreen({ onStudentLogin, onTeacherLogin }) {
  const [tab, setTab] = useState('student');
  const [phone, setPhone] = useState(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('p');
      if (fromUrl) return fromUrl.trim();
      return localStorage.getItem(LAST_STUDENT_PHONE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(LAST_TEACHER_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  // الإخفاء الافتراضي لكلمة مرور المعلم يسمح للجوال بعرض الحفظ والدخول بالبصمة وبصمة الوجه تلقائياً
  const [hidePass, setHidePass] = useState(true);
  const [numericPassPad, setNumericPassPad] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitStudent = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { data, error: err } = await supabase.rpc('verify_student_login', {
      p_phone: phone.trim(),
      p_pin: pin.trim(),
    });
    setLoading(false);
    if (err || !data || data.length === 0) {
      setError('رقم الجوال أو رمز الدخول غير صحيح');
      return;
    }
    onStudentLogin(data[0], rememberMe);
  };

  const submitTeacher = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const cleanEmail = email.trim();
    const { error: err } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    setLoading(false);
    if (err) {
      setError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      return;
    }
    onTeacherLogin(rememberMe, cleanEmail);
  };

  return (
    <div className="h-screen flex items-center justify-center bg-[#F8F4ED] p-4">
      <div className="w-full max-w-sm bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl p-6 shadow-sm">
        <div className="text-center mb-5">
          <h1 className="text-lg font-extrabold text-[#38332C]">منصة مسجد عبد الله بن عبيد</h1>
          <p className="text-xs text-[#7D7467] mt-1">متابعة الحفظ والمراجعة اليومية</p>
        </div>

        <div className="grid grid-cols-2 bg-[#EFECE5] p-1 rounded-xl mb-5 text-xs font-bold">
          <button
            type="button"
            onClick={() => { setTab('student'); setError(''); }}
            className={`py-2 rounded-lg transition ${tab === 'student' ? 'bg-[#FDFBF7] text-[#38332C] shadow-xs' : 'text-[#7D7467]'}`}
          >
            دخول الطالب
          </button>
          <button
            type="button"
            onClick={() => { setTab('teacher'); setError(''); }}
            className={`py-2 rounded-lg transition ${tab === 'teacher' ? 'bg-[#FDFBF7] text-[#38332C] shadow-xs' : 'text-[#7D7467]'}`}
          >
            دخول المعلم
          </button>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-center">
            {error}
          </div>
        )}

        {tab === 'student' ? (
          <form onSubmit={submitStudent} className="space-y-3">
            <div>
              <label htmlFor="student-phone" className="block text-xs font-bold text-[#5C5449] mb-1">رقم الجوال</label>
              <input
                id="student-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XXXXXXXX"
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5DDD0] rounded-xl outline-none focus:border-[#4A5D4E]"
              />
            </div>
            <div>
              <label htmlFor="student-pin" className="block text-xs font-bold text-[#5C5449] mb-1">الرمز الرباعي (PIN)</label>
              <input
                id="student-pin"
                name="pin"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={4}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1234"
                className="w-full px-3 py-2.5 text-base font-bold text-center tracking-[0.4em] bg-white border border-[#E5DDD0] rounded-xl outline-none focus:border-[#4A5D4E]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#4A5D4E] rounded"
              />
              <span>حفظ دخولي على هذا الجهاز ({STUDENT_SESSION_DAYS} يوماً)</span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#4A5D4E] text-white text-sm font-bold hover:bg-[#3E4F42] transition flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              دخول
            </button>
          </form>
        ) : (
          <form onSubmit={submitTeacher} autoComplete="on" className="space-y-3">
            <div>
              <label htmlFor="teacher-email" className="block text-xs font-bold text-[#5C5449] mb-1">البريد الإلكتروني</label>
              <input
                id="teacher-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5DDD0] rounded-xl outline-none focus:border-[#4A5D4E]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="teacher-password" className="text-xs font-bold text-[#5C5449]">رمز الدخول / كلمة المرور</label>
                <button
                  type="button"
                  onClick={() => setNumericPassPad(!numericPassPad)}
                  className="text-[11px] font-bold text-[#4A5D4E] bg-[#EFECE5] px-2 py-0.5 rounded-md"
                >
                  {numericPassPad ? 'تبديل للوحة الحروف (أ ب)' : 'تبديل للوحة الأرقام (123)'}
                </button>
              </div>
              <div className="relative">
                <input
                  id="teacher-password"
                  name="password"
                  type={hidePass ? 'password' : 'text'}
                  inputMode={numericPassPad ? 'numeric' : 'text'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5DDD0] rounded-xl outline-none focus:border-[#4A5D4E]"
                />
                <button
                  type="button"
                  onClick={() => setHidePass(!hidePass)}
                  className="absolute left-3 top-2.5 text-[#7D7467]"
                  title={hidePass ? 'إظهار' : 'إخفاء'}
                >
                  {hidePass ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#4A5D4E] rounded"
              />
              <span>حفظ دخولي على هذا الجهاز ({TEACHER_SESSION_DAYS} يوماً)</span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#4A5D4E] text-white text-sm font-bold hover:bg-[#3E4F42] transition flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              دخول المعلم
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ==================== لوحة الطالب ==================== */
function StudentDashboard({ student, onLogout }) {
  const todayISO = getTodayISO();
  const currentCycleIndex = useMemo(() => getCycleIndexForDate(), []);
  const [cycleIndex, setCycleIndex] = useState(currentCycleIndex);

  const cycleDates = useMemo(() => getCycleDates(cycleIndex), [cycleIndex]);
  const cycleLabel = getCyclePlanLabel(cycleIndex);
  const startDate = cycleDates[0].record_date;
  const endDate = cycleDates[cycleDates.length - 1].record_date;

  const defaultWeek = useMemo(() => {
    const active = getDefaultActiveDate(cycleDates, todayISO);
    return cycleDates.find((d) => d.record_date === active)?.week_number || 1;
  }, [cycleDates, todayISO]);

  const [selectedWeek, setSelectedWeek] = useState(defaultWeek);
  const [records, setRecords] = useState([]);
  const [plan, setPlan] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [draftRows, setDraftRows] = useState([]);
  const [savedSnapshot, setSavedSnapshot] = useState({});
  const [submittingPlan, setSubmittingPlan] = useState(false);
  const [selectedHeatmapDate, setSelectedHeatmapDate] = useState(null);
  const [toast, setToast] = useState('');

  // إعدادات بوصلة الختمة الذكية الدقيقة
  const [compassConfig, setCompassConfig] = useState(() => loadCompassConfig(student.id));
  const compassData = useMemo(() => computeCompassData(compassConfig), [compassConfig]);

  useEffect(() => {
    setCompassConfig(loadCompassConfig(student.id));
  }, [student.id]);

  const updateCompassConfig = (patch) => {
    setCompassConfig((prev) => {
      const next = { ...prev, ...patch, configured: true };
      try {
        localStorage.setItem(`masjid_obaid_compass_${student.id}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // تبويب المعينين داخل نافذة الجدول: null | 'memo' | 'advisor'
  const [plannerTool, setPlannerTool] = useState(null);

  // إعدادات معين الحفظ الذكي
  const [memoSurahIdx, setMemoSurahIdx] = useState(66);
  const [memoStartFace, setMemoStartFace] = useState('1');
  const [memoTimeMins, setMemoTimeMins] = useState(30);
  const [memoStrength, setMemoStrength] = useState('medium');
  const [memoReviewLoad, setMemoReviewLoad] = useState('medium');
  const [memoDailyAmount, setMemoDailyAmount] = useState(1);
  const [userPickedMemoAmount, setUserPickedMemoAmount] = useState(false);
  const [memoDirection, setMemoDirection] = useState('desc');
  const [memoHalfMode, setMemoHalfMode] = useState('comfortable');

  // إعدادات معين المراجعة الذكي
  const [juzMap, setJuzMap] = useState({});
  const [rangeFrom, setRangeFrom] = useState('21');
  const [rangeTo, setRangeTo] = useState('30');
  const [revHasNewMemo, setRevHasNewMemo] = useState(true);
  const [revOrder, setRevOrder] = useState('desc');
  const [revDailyEffort, setRevDailyEffort] = useState(1.5);
  const [userPickedEffort, setUserPickedEffort] = useState(false);

  const memoProfile = useMemo(
    () => analyzeMemoProfile({ timeMins: memoTimeMins, strength: memoStrength, reviewLoad: memoReviewLoad }),
    [memoTimeMins, memoStrength, memoReviewLoad]
  );

  useEffect(() => {
    if (!userPickedMemoAmount) {
      setMemoDailyAmount(memoProfile.suggestedAmount);
      setMemoHalfMode(memoProfile.suggestedHalfMode);
    }
  }, [memoProfile.suggestedAmount, memoProfile.suggestedHalfMode, userPickedMemoAmount]);

  const memoPreview = useMemo(
    () =>
      buildMemorizationPlan({
        startSurahIdx: Number(memoSurahIdx),
        startFace: memoStartFace,
        dailyAmount: parseFloat(memoDailyAmount) || 1,
        direction: memoDirection,
        halfMode: memoHalfMode,
        daysCount: 20,
      }),
    [memoSurahIdx, memoStartFace, memoDailyAmount, memoDirection, memoHalfMode]
  );

  const reviewStats = useMemo(() => analyzeReviewMap(juzMap), [juzMap]);

  useEffect(() => {
    if (!userPickedEffort && reviewStats.totalJuz > 0) {
      setRevDailyEffort(reviewStats.suggestedEffort);
    }
  }, [reviewStats.suggestedEffort, reviewStats.totalJuz, userPickedEffort]);

  const reviewProposal = useMemo(() => {
    if (reviewStats.totalJuz === 0) return null;
    return buildSmartReviewPlan({
      juzMap,
      dailyEffort: revDailyEffort,
      hasNewMemo: revHasNewMemo,
      order: revOrder,
      daysCount: 20,
    });
  }, [juzMap, revDailyEffort, revHasNewMemo, revOrder, reviewStats.totalJuz]);

  useEffect(() => {
    setSelectedWeek(defaultWeek);
  }, [cycleIndex, defaultWeek]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const { exitHint, pushOverlay, closeViaUI } = useMobileBackHandler(
    Boolean(modal || menuOpen),
    () => {
      if (modal) {
        setModal(null);
        setPlannerTool(null);
      } else if (menuOpen) {
        setMenuOpen(false);
      }
    }
  );

  const toggleMenu = () => {
    if (menuOpen) closeViaUI();
    else {
      setMenuOpen(true);
      pushOverlay('menu');
    }
  };

  const openModalFromMenu = (name) => {
    setMenuOpen(false);
    setPlannerTool(null);
    if (name === 'heatmap') {
      setSelectedHeatmapDate(getDefaultActiveDate(cycleDates, todayISO));
    }
    setModal(name);
    pushOverlay(name);
  };

  const openCompassModal = () => {
    setMenuOpen(false);
    setModal('compass');
    pushOverlay('compass');
  };

  const loadData = async () => {
    setLoading(true);
    const { data: planData } = await supabase
      .from('monthly_plans')
      .select('*')
      .eq('student_id', student.id)
      .eq('month_label', cycleLabel)
      .maybeSingle();

    setPlan(planData);

    const { data: recData } = await supabase
      .from('daily_records')
      .select('*')
      .eq('student_id', student.id)
      .gte('record_date', startDate)
      .lte('record_date', endDate)
      .order('record_date', { ascending: true });

    const list = recData || [];
    setRecords(list);

    const snap = {};
    const mapped = cycleDates.map((d) => {
      const existing = list.find((r) => r.record_date === d.record_date);
      const memoTarget = existing?.memo_target || '';
      const revTarget = existing?.rev_target || '';
      snap[d.record_date] = { memo_target: memoTarget, rev_target: revTarget };
      return {
        ...d,
        id: existing?.id,
        memo_target: memoTarget,
        rev_target: revTarget,
      };
    });
    setDraftRows(mapped);
    setSavedSnapshot(snap);

    const { data: allStudents } = await supabase.from('students').select('id, full_name').eq('is_active', true);
    const { data: allRecs } = await supabase
      .from('daily_records')
      .select('student_id, week_number, record_date, attendance, memo_status, rev_status')
      .gte('record_date', startDate)
      .lte('record_date', endDate);

    const board = (allStudents || []).map((st) => {
      const stWeek = (allRecs || []).filter((r) => r.student_id === st.id && r.week_number === selectedWeek);
      return { id: st.id, name: st.full_name, points: calcWeekPoints(stWeek) };
    }).sort((a, b) => b.points - a.points);
    setLeaderboard(board);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [student.id, cycleIndex, selectedWeek]);

  const hasPlanChanges = useMemo(() => {
    return draftRows.some((row) => {
      const saved = savedSnapshot[row.record_date] || { memo_target: '', rev_target: '' };
      return row.memo_target.trim() !== saved.memo_target.trim() || row.rev_target.trim() !== saved.rev_target.trim();
    });
  }, [draftRows, savedSnapshot]);

  const planAlreadySent = Boolean(plan && (plan.status === 'pending' || plan.status === 'approved') && !hasPlanChanges);

  const currentWeekRecords = useMemo(() => {
    return cycleDates
      .filter((d) => d.week_number === selectedWeek)
      .map((d) => {
        const existing = records.find((r) => r.record_date === d.record_date);
        return (
          existing || {
            ...d,
            id: null,
            attendance: 'pending',
            memo_target: '',
            rev_target: '',
            memo_status: 'pending',
            rev_status: 'pending',
          }
        );
      });
  }, [cycleDates, records, selectedWeek]);

  const weekPoints = calcWeekPoints(currentWeekRecords);

  const redoItems = useMemo(() => {
    const items = [];
    records.forEach((r) => {
      if (r.memo_status === 'redo') {
        items.push({ id: `${r.id}-m`, day: DAY_NAMES[r.day_of_week], date: r.record_date, kind: 'الحفظ', target: r.memo_target });
      }
      if (r.rev_status === 'redo') {
        items.push({ id: `${r.id}-r`, day: DAY_NAMES[r.day_of_week], date: r.record_date, kind: 'المراجعة', target: r.rev_target });
      }
    });
    return items;
  }, [records]);

  const toggleTask = async (rec, field) => {
    const statusField = field === 'memo' ? 'memo_status' : 'rev_status';
    const timeField = field === 'memo' ? 'memo_completed_at' : 'rev_completed_at';
    const nextStatus = isCompleted(rec[statusField]) ? 'pending' : calcCatchupStatus(rec.record_date);

    if (rec.id) {
      const prevStatus = rec[statusField];
      setRecords((prev) => prev.map((r) => (r.id === rec.id ? { ...r, [statusField]: nextStatus } : r)));
      const { error } = await supabase
        .from('daily_records')
        .update({
          [statusField]: nextStatus,
          [timeField]: isCompleted(nextStatus) ? new Date().toISOString() : null,
        })
        .eq('id', rec.id);

      if (error) {
        setRecords((prev) => prev.map((r) => (r.id === rec.id ? { ...r, [statusField]: prevStatus } : r)));
        showToast('تعذر حفظ التعديل، حاول مرة أخرى');
      }
    } else {
      const { data: inserted, error } = await supabase
        .from('daily_records')
        .upsert(
          {
            student_id: student.id,
            week_number: rec.week_number,
            day_of_week: rec.day_of_week,
            record_date: rec.record_date,
            [statusField]: nextStatus,
            [timeField]: isCompleted(nextStatus) ? new Date().toISOString() : null,
          },
          { onConflict: 'student_id,record_date' }
        )
        .select()
        .single();

      if (error) showToast('تعذر حفظ التعديل، حاول مرة أخرى');
      else if (inserted) setRecords((prev) => [...prev, inserted]);
    }
  };

  const applySmartMemo = () => {
    setDraftRows((prev) => prev.map((row, i) => ({ ...row, memo_target: memoPreview.days[i] || '' })));
    const exactPages = calcMemorizedPagesFromSurah(Number(memoSurahIdx), memoStartFace, memoDirection);
    updateCompassConfig({
      memorizedPages: exactPages,
      memorizedJuz: pagesToJuz(exactPages),
      currentSurahIdx: Number(memoSurahIdx),
      direction: memoDirection,
      dailyMemoFaces: parseFloat(memoDailyAmount) || 1,
    });
    setPlannerTool(null);
    showToast('تم تفريغ خطة معين الحفظ وتحديث بوصلة الختمة بدقة السورة');
  };

  const cycleJuzDifficulty = (num) => {
    setUserPickedEffort(false);
    setJuzMap((prev) => {
      const cur = prev[num];
      const next = { ...prev };
      if (!cur) next[num] = 'easy';
      else if (cur === 'easy') next[num] = 'medium';
      else if (cur === 'medium') next[num] = 'hard';
      else delete next[num];
      return next;
    });
  };

  const applyJuzRange = () => {
    const a = Math.max(1, Math.min(30, parseInt(rangeFrom, 10) || 1));
    const b = Math.max(1, Math.min(30, parseInt(rangeTo, 10) || 30));
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    setUserPickedEffort(false);
    setJuzMap((prev) => {
      const next = { ...prev };
      for (let i = low; i <= high; i++) {
        if (!next[i]) next[i] = 'easy';
      }
      return next;
    });
  };

  const applySmartReview = () => {
    if (!reviewProposal) return;
    setDraftRows((prev) => prev.map((row, i) => ({ ...row, rev_target: reviewProposal.days[i] || '' })));
    const reviewPages = juzToPages(reviewStats.totalJuz);
    const shouldRaiseProgress = !compassConfig.configured || reviewPages > (compassConfig.memorizedPages || 0);
    const patch = {
      reviewKhatmahDays: reviewProposal.khatmahLen,
      dailyMemoFaces: revHasNewMemo ? (compassConfig.dailyMemoFaces || 1) : 0,
    };
    if (shouldRaiseProgress) {
      patch.memorizedPages = reviewPages;
      patch.memorizedJuz = reviewStats.totalJuz;
    }
    updateCompassConfig(patch);
    setPlannerTool(null);
    showToast('تم تفريغ خطة معين المراجعة وتحديث بوصلة الختمة');
  };

  const submitCyclePlan = async () => {
    if (planAlreadySent || submittingPlan) return;
    setSubmittingPlan(true);
    const { data: upsertedPlan } = await supabase
      .from('monthly_plans')
      .upsert(
        { student_id: student.id, month_label: cycleLabel, status: 'pending', submitted_at: new Date().toISOString() },
        { onConflict: 'student_id,month_label' }
      )
      .select()
      .single();

    if (upsertedPlan) {
      const rowsToSave = draftRows.map((d) => ({
        plan_id: upsertedPlan.id,
        student_id: student.id,
        week_number: d.week_number,
        day_of_week: d.day_of_week,
        record_date: d.record_date,
        memo_target: d.memo_target,
        rev_target: d.rev_target,
      }));
      const { error } = await supabase
        .from('daily_records')
        .upsert(rowsToSave, { onConflict: 'student_id,record_date' });
      if (error) {
        setSubmittingPlan(false);
        showToast('تعذر حفظ الجدول، حاول مرة أخرى');
        return;
      }
    }
    setSubmittingPlan(false);
    showToast('تم إرسال الجدول للمعلم بنجاح');
    await loadData();
  };

  const attLabel = { present: 'حاضر', excused: 'معتذر', absent: 'غائب', pending: 'لم يُرصد بعد' };
  const selectedSurahObj = SURAHS[Number(memoSurahIdx)] || SURAHS[66];
  const isMemoOverloaded = Number(memoDailyAmount) > memoProfile.suggestedAmount;

  const selectedHeatmapInfo = useMemo(() => {
    if (!selectedHeatmapDate) return null;
    const dayObj = cycleDates.find((d) => d.record_date === selectedHeatmapDate);
    if (!dayObj) return null;
    const rec = records.find((r) => r.record_date === selectedHeatmapDate);
    return { dayObj, rec };
  }, [selectedHeatmapDate, cycleDates, records]);

  const compassBarStyle =
    compassData.mode === 'near' || compassData.mode === 'hafiz'
      ? 'bg-[#E9F1EB] border-[#4A5D4E] text-[#253529]'
      : compassData.mode === 'consolidating'
      ? 'bg-[#EDF3F8] border-[#C5D6E4] text-[#283E52]'
      : 'bg-[#FDFBF7] border-[#E5DDD0] text-[#4A433B]';

  return (
    <div className="h-screen flex flex-col bg-[#F8F4ED] max-w-xl mx-auto p-3 overflow-hidden">
      <header className="flex items-center justify-between bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl px-4 py-2.5 shrink-0">
        <div>
          <h1 className="text-sm font-extrabold text-[#38332C]">{student.full_name}</h1>
          <p className="text-xs text-[#6B6256] font-bold">
            الدورة {cycleIndex + 1} • {weekPoints} / 15 نقطة
          </p>
        </div>
        <button
          onClick={toggleMenu}
          className="relative p-2 rounded-xl bg-[#EFECE5] text-[#4A433B]"
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
          {(plan?.status === 'needs_revision' || redoItems.length > 0) && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-600" />
          )}
        </button>
      </header>

      <div className="flex items-center justify-between mt-2 px-2 py-1.5 bg-[#FDFBF7] border border-[#E5DDD0] rounded-xl text-xs font-bold text-[#38332C] shrink-0">
        <button
          onClick={() => {
            if (selectedWeek > 1) setSelectedWeek((w) => w - 1);
            else if (cycleIndex > 0) {
              setCycleIndex((c) => c - 1);
              setSelectedWeek(4);
            }
          }}
          disabled={cycleIndex === 0 && selectedWeek === 1}
          className="p-1 rounded-lg bg-[#EFECE5] disabled:opacity-35"
          title="الأسبوع السابق"
        >
          <ChevronRight size={15} />
        </button>
        <div className="flex items-center gap-2">
          <span>الدورة {cycleIndex + 1} • الأسبوع {selectedWeek} / 4</span>
          {(cycleIndex !== currentCycleIndex || selectedWeek !== defaultWeek) && (
            <button
              onClick={() => {
                setCycleIndex(currentCycleIndex);
                setSelectedWeek(defaultWeek);
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-[#4A5D4E]/15 text-[#4A5D4E]"
            >
              الحالي
            </button>
          )}
        </div>
        <button
          onClick={() => {
            if (selectedWeek < 4) setSelectedWeek((w) => w + 1);
            else {
              setCycleIndex((c) => c + 1);
              setSelectedWeek(1);
            }
          }}
          className="p-1 rounded-lg bg-[#EFECE5]"
          title="الأسبوع التالي"
        >
          <ChevronLeft size={15} />
        </button>
      </div>

      {redoItems.length > 0 && (
        <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs shrink-0">
          <div className="flex items-center gap-1.5 font-bold mb-1">
            <RotateCcw size={14} /> تنبيه من المعلم: لديك ({redoItems.length}) مهمة تحتاج إعادة تسميع
          </div>
          <div className="space-y-0.5 text-[11px]">
            {redoItems.slice(0, 3).map((item) => (
              <div key={item.id}>
                • {item.kind} ليوم {item.day} ({item.date}){item.target ? `: ${item.target}` : ''}
              </div>
            ))}
          </div>
        </div>
      )}

      {menuOpen && (
        <div className="mt-2 bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl p-2 grid grid-cols-2 gap-2 shrink-0 text-xs font-bold">
          <button onClick={() => openModalFromMenu('plan')} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F8F4ED]">
            <Calendar size={15} /> جدول الدورة (20 يوماً)
          </button>
          <button onClick={() => openModalFromMenu('leaderboard')} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F8F4ED]">
            <Award size={15} /> لوحة الشرف
          </button>
          <button onClick={() => openModalFromMenu('heatmap')} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F8F4ED]">
            <Grid size={15} /> خريطة الإنجاز (20 يوماً)
          </button>
          <button onClick={onLogout} className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 text-rose-700">
            <LogOut size={15} /> تسجيل الخروج
          </button>
        </div>
      )}

      <main className="flex-1 flex flex-col gap-2 my-2 overflow-y-auto">
        {loading ? (
          <div className="text-center text-xs text-[#7D7467] my-auto">جاري التحميل...</div>
        ) : (
          currentWeekRecords.map((rec) => {
            const isToday = rec.record_date === todayISO;
            return (
              <div
                key={rec.record_date}
                className={`rounded-xl p-2.5 transition ${
                  isToday
                    ? 'bg-[#E9F1EB] border-2 border-[#36493A] shadow-md ring-2 ring-[#4A5D4E]/20'
                    : 'bg-[#FDFBF7] border border-[#E5DDD0]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`font-extrabold ${isToday ? 'text-[#253529]' : 'text-[#38332C]'}`}>
                      {DAY_NAMES[rec.day_of_week]}
                    </span>
                    <span className={`text-[11px] ${isToday ? 'text-[#3D5242] font-bold' : 'text-[#8A8072]'}`}>
                      {rec.record_date}
                    </span>
                    {isToday && (
                      <span className="px-2 py-0.5 rounded-md bg-[#36493A] text-white text-[10px] font-extrabold shadow-xs">
                        اليوم
                      </span>
                    )}
                  </div>
                  <span className={`text-[11px] font-bold ${isToday ? 'text-[#36493A]' : 'text-[#7D7467]'}`}>
                    {rec.attendance === 'pending' ? 'قادم' : attLabel[rec.attendance]}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {[
                    { field: 'memo', label: 'حفظ', target: rec.memo_target, stVal: rec.memo_status },
                    { field: 'rev', label: 'مراجعة', target: rec.rev_target, stVal: rec.rev_status },
                  ].map(({ field, label, target, stVal }) => {
                    const done = isCompleted(stVal);
                    const isRedo = stVal === 'redo';
                    return (
                      <div
                        key={field}
                        className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border ${
                          isRedo
                            ? 'bg-rose-50 border-rose-300'
                            : isToday
                            ? 'bg-white/90 border-[#C8D8CC]'
                            : 'bg-[#F8F4ED] border-transparent'
                        }`}
                      >
                        <div className="text-[11px] text-[#4A433B] leading-tight min-w-0 break-words">
                          <b>{label}:</b> {target || '—'}
                          {isRedo && (
                            <span className="mr-1 inline-block px-1 rounded bg-rose-600 text-white text-[9px] font-bold">
                              إعادة
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => toggleTask(rec, field)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold shrink-0 ${
                            done ? statusMeta(stVal).cls : 'bg-[#EFECE5] text-[#5C5449]'
                          }`}
                        >
                          {done ? '✓' : 'تم'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </main>

      <button
        type="button"
        onClick={openCompassModal}
        className={`w-full mb-1 px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition shrink-0 ${compassBarStyle}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Compass size={15} className="shrink-0 opacity-85" />
          <span className="text-[11px] font-bold leading-snug truncate">
            {compassData.bannerText}
          </span>
        </div>
        <span className="text-[10px] font-extrabold opacity-75 shrink-0">التفاصيل</span>
      </button>

      <footer className="text-center text-[10px] text-[#7D7467] py-0.5 shrink-0">
        🟢 في وقته &nbsp;•&nbsp; 🔵 استدراك أمس &nbsp;•&nbsp; 🔴 استدراك أقدم
      </footer>

      {(exitHint || toast) && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 bg-[#38332C] text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg z-50 max-w-[92%] text-center">
          {toast || 'اضغط رجوع مرة أخرى للخروج'}
        </div>
      )}

      {/* نافذة تفاصيل بوصلة الختمة الذكية */}
      {modal === 'compass' && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-3 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto p-4 space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-[#E5DDD0]">
              <div className="flex items-center gap-1.5">
                <Compass size={17} className="text-[#4A5D4E]" />
                <h2 className="font-extrabold text-sm text-[#38332C]">بوصلة الختمة الذكية</h2>
              </div>
              <button onClick={closeViaUI}><X size={18} /></button>
            </div>

            <div className="bg-[#F8F4ED] p-3 rounded-xl border border-[#E5DDD0] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#38332C]">
                <span>إنجازك من القرآن الكريم</span>
                <span className="text-[#4A5D4E]">
                  {formatJuzDisplay(compassData.memorizedJuz)} / 30 جزء ({compassData.percent}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#E5DDD0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#4A5D4E] rounded-full transition-all duration-300"
                  style={{ width: `${compassData.percent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-[#6B6256] font-bold">
                <span>{compassData.memorizedPages} / 604 صفحة</span>
                {compassData.currentSurahName && (
                  <span>الواصل حالياً: سورة {compassData.currentSurahName}</span>
                )}
              </div>
            </div>

            {compassData.mode === 'hafiz' ? (
              <div className="p-3 rounded-xl bg-[#E9F1EB] border border-[#4A5D4E] text-xs text-[#253529] space-y-1">
                <div className="font-extrabold">هنيئاً لك إتمام حفظ كتاب الله!</div>
                <p className="text-[11px] leading-relaxed">
                  أنت في مرحلة الإتقان والتعاهد؛ على وتيرة مراجعتك الحالية تُتمّ ختمة مراجعة كاملة كل <b>{formatDaysArabic(compassData.reviewKhatmahDays)}</b>.
                </p>
              </div>
            ) : compassData.mode === 'consolidating' ? (
              <div className="p-3 rounded-xl bg-[#EDF3F8] border border-[#C5D6E4] text-xs text-[#283E52] space-y-1">
                <div className="font-extrabold">مرحلة التثبيت والمراجعة المركّزة</div>
                <p className="text-[11px] leading-relaxed">
                  تركيزك الآن على ضبط محفوظك ({formatJuzDisplay(compassData.memorizedJuz)} جزءاً) بختمة مراجعة كل <b>{formatDaysArabic(compassData.reviewKhatmahDays)}</b>، ومتى استأنفت الحفظ الجديد ستظهر لك بوصلة الختمة تلقائياً.
                </p>
              </div>
            ) : compassData.mode === 'regular' || compassData.mode === 'near' ? (
              <div className="space-y-2 text-xs">
                <div
                  className={`p-3 rounded-xl border space-y-1 ${
                    compassData.mode === 'near'
                      ? 'bg-[#E9F1EB] border-[#4A5D4E] text-[#253529]'
                      : 'bg-[#F8F4ED] border-[#E5DDD0] text-[#38332C]'
                  }`}
                >
                  <div className="text-[11px] opacity-80">
                    {compassData.mode === 'near'
                      ? `اقتربت من خط النهاية (المتبقي ${formatCyclesArabic(compassData.cyclesLeft)} فقط)`
                      : 'الموعد المتوقع لختم المصحف بإذن الله'}
                  </div>
                  <div className="text-base font-extrabold text-[#36493A]">{compassData.hijriLabel}</div>
                  <div className="text-[11px] text-[#5C5449]">
                    المحطة القريبة: تُتمّ الجزء الحالي خلال <b>{formatDaysArabic(compassData.nextJuzStudyDays)}</b> حفظ فعلي.
                  </div>
                </div>

                {compassData.savedCalDays >= 7 && (
                  <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
                    <b>أثر الزيادة اليسيرة:</b> لو زدت <b>نصف وجه</b> فقط يومياً ستُبكّر ختمتك بمقدار <b>{compassData.savedText}</b> لتختم بإذن الله في <b>{compassData.boostHijriLabel}</b>.
                  </div>
                )}
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-[#EFECE5] text-[11px] text-[#5C5449] text-center">
                حدّد السورة التي وصلت إليها أو عدد أجزائك المحفوظة بالأسفل ليحسب التطبيق موعد ختمتك بالهجري.
              </div>
            )}

            <div className="bg-[#F8F4ED] p-3 rounded-xl border border-[#E5DDD0] space-y-2.5 text-xs">
              <div>
                <label className="block font-bold text-[#38332C] mb-1">تحديد دقيق بالسورة التي وصلت إليها:</label>
                <div className="grid grid-cols-12 gap-1.5">
                  <select
                    value={compassConfig.currentSurahIdx ?? ''}
                    onChange={(e) => {
                      if (e.target.value === '') return;
                      const sIdx = Number(e.target.value);
                      const exactPages = calcMemorizedPagesFromSurah(sIdx, 1, compassConfig.direction || 'desc');
                      updateCompassConfig({
                        currentSurahIdx: sIdx,
                        memorizedPages: exactPages,
                        memorizedJuz: pagesToJuz(exactPages),
                      });
                    }}
                    className="col-span-7 p-2 rounded-lg bg-white border border-[#E5DDD0] text-[11px] font-bold"
                  >
                    <option value="">اختر السورة...</option>
                    {SURAHS.map((s, i) => (
                      <option key={s.n} value={i}>{s.n}. {s.name}</option>
                    ))}
                  </select>
                  <select
                    value={compassConfig.direction || 'desc'}
                    onChange={(e) => {
                      const dir = e.target.value;
                      if (compassConfig.currentSurahIdx !== null) {
                        const exactPages = calcMemorizedPagesFromSurah(compassConfig.currentSurahIdx, 1, dir);
                        updateCompassConfig({
                          direction: dir,
                          memorizedPages: exactPages,
                          memorizedJuz: pagesToJuz(exactPages),
                        });
                      } else {
                        updateCompassConfig({ direction: dir });
                      }
                    }}
                    className="col-span-5 p-2 rounded-lg bg-white border border-[#E5DDD0] text-[10px] font-bold"
                  >
                    <option value="desc">من الناس للبقرة</option>
                    <option value="asc">من البقرة للناس</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E5DDD0]/70">
                <label className="font-bold text-[#38332C]">أو عدّل عدد الأجزاء يدوياً:</label>
                <input
                  type="number"
                  step="0.5"
                  inputMode="decimal"
                  min="0"
                  max="30"
                  value={compassData.memorizedJuz}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(30, parseFloat(e.target.value) || 0));
                    updateCompassConfig({
                      memorizedJuz: val,
                      memorizedPages: juzToPages(val),
                      currentSurahIdx: null,
                    });
                  }}
                  className="w-20 p-1.5 rounded-lg bg-white border border-[#E5DDD0] text-center font-extrabold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#38332C] mb-1">مقدار حفظك اليومي المعتاد:</label>
                <select
                  value={compassConfig.dailyMemoFaces}
                  onChange={(e) => updateCompassConfig({ dailyMemoFaces: parseFloat(e.target.value) })}
                  className="w-full p-2 rounded-lg bg-white border border-[#E5DDD0] text-xs font-bold"
                >
                  {COMPASS_PACE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={closeViaUI}
              className="w-full py-2.5 rounded-xl bg-[#4A5D4E] text-white text-xs font-bold"
            >
              حفظ وإغلاق
            </button>
          </div>
        </div>
      )}

      {/* نافذة كتابة الجدول (20 يوماً) + معين الحفظ الذكي + معين المراجعة الذكي */}
      {modal === 'plan' && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-2.5 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col p-3.5">
            <div className="flex justify-between items-center pb-2.5 border-b border-[#E5DDD0] shrink-0">
              <div>
                <h2 className="font-extrabold text-sm text-[#38332C]">
                  {plannerTool === 'memo'
                    ? 'معين الحفظ الذكي'
                    : plannerTool === 'advisor'
                    ? 'معين المراجعة الذكي'
                    : `جدول الدورة ${cycleIndex + 1} (20 يوماً)`}
                </h2>
                <p className="text-[10px] text-[#7D7467]">{startDate} ← {endDate}</p>
              </div>
              <div className="flex items-center gap-2">
                {plannerTool && (
                  <button
                    type="button"
                    onClick={() => setPlannerTool(null)}
                    className="px-2.5 py-1 rounded-lg bg-[#EFECE5] text-[#38332C] text-[11px] font-bold"
                  >
                    العودة للجدول
                  </button>
                )}
                <button onClick={closeViaUI}><X size={18} /></button>
              </div>
            </div>

            {!plannerTool && plan?.status === 'needs_revision' && plan.teacher_note && (
              <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 shrink-0">
                <b>ملاحظة المعلم:</b> {plan.teacher_note}
              </div>
            )}

            {!plannerTool && (
              <>
                <div className="grid grid-cols-2 gap-2.5 mt-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPlannerTool('memo')}
                    className="p-3.5 rounded-2xl bg-[#EEF4EF] border border-[#C7D8CB] text-right flex flex-col gap-1.5 hover:border-[#4A5D4E] transition shadow-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#4A5D4E] text-white flex items-center justify-center">
                      <BookOpen size={17} />
                    </div>
                    <div className="font-extrabold text-xs text-[#2B3D2F]">معين الحفظ الذكي</div>
                    <p className="text-[10px] text-[#556B59] leading-relaxed">
                      يقترح مقدار حفظك حسب وقتك وقدرتك ويوزّع السور بالترقيم النسبي
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlannerTool('advisor')}
                    className="p-3.5 rounded-2xl bg-[#EDF3F8] border border-[#C5D6E4] text-right flex flex-col gap-1.5 hover:border-[#4A6B8A] transition shadow-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#4A6B8A] text-white flex items-center justify-center">
                      <Brain size={17} />
                    </div>
                    <div className="font-extrabold text-xs text-[#283E52]">معين المراجعة الذكي</div>
                    <p className="text-[10px] text-[#4E6880] leading-relaxed">
                      يوازن الأجزاء الصعبة والسهلة بوحدات الجهد حسب وقتك المتاح
                    </p>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 my-3 pl-1">
                  {[1, 2, 3, 4].map((w) => (
                    <div key={w} className="bg-[#F8F4ED] p-2.5 rounded-xl border border-[#E5DDD0]">
                      <h3 className="text-xs font-bold text-[#4A5D4E] mb-2">الأسبوع {w}</h3>
                      <div className="space-y-1.5">
                        {draftRows.filter((d) => d.week_number === w).map((row) => (
                          <div key={row.record_date} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                            <span className="col-span-2 font-bold text-[11px]">{DAY_NAMES[row.day_of_week]}</span>
                            <input
                              value={row.memo_target}
                              onChange={(e) => setDraftRows((prev) => prev.map((x) => x.record_date === row.record_date ? { ...x, memo_target: e.target.value } : x))}
                              placeholder="الحفظ..."
                              className="col-span-5 p-1.5 rounded-lg bg-white border border-[#E5DDD0] text-[11px]"
                            />
                            <input
                              value={row.rev_target}
                              onChange={(e) => setDraftRows((prev) => prev.map((x) => x.record_date === row.record_date ? { ...x, rev_target: e.target.value } : x))}
                              placeholder="المراجعة..."
                              className="col-span-5 p-1.5 rounded-lg bg-white border border-[#E5DDD0] text-[11px]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  disabled={planAlreadySent || submittingPlan}
                  onClick={submitCyclePlan}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold shrink-0 flex items-center justify-center gap-1.5 transition ${
                    planAlreadySent
                      ? plan?.status === 'approved'
                        ? 'bg-[#E5EFE7] text-[#3B5240] border border-[#C4D9C8] cursor-not-allowed'
                        : 'bg-[#EFECE5] text-[#6B6256] border border-[#DDD4C5] cursor-not-allowed'
                      : plan?.status === 'needs_revision'
                      ? 'bg-[#A65353] text-white hover:bg-[#924545]'
                      : 'bg-[#4A5D4E] text-white hover:bg-[#3E4F42]'
                  }`}
                >
                  {submittingPlan && <Loader2 size={14} className="animate-spin" />}
                  {planAlreadySent ? (
                    plan?.status === 'approved' ? (
                      <>
                        <CheckCircle2 size={15} /> الجدول معتمد من المعلم
                      </>
                    ) : (
                      <>
                        <Clock size={15} /> تم إرسال الجدول — بانتظار اعتماد المعلم
                      </>
                    )
                  ) : plan?.status === 'needs_revision' ? (
                    'إرسال الجدول بعد التعديل للمعلم'
                  ) : plan && hasPlanChanges ? (
                    'إرسال التعديلات الجديدة للمعلم'
                  ) : (
                    'اعتماد جدول الدورة (20 يوماً) وإرساله للمعلم'
                  )}
                </button>
              </>
            )}

            {/* أداة 1: معين الحفظ الذكي */}
            {plannerTool === 'memo' && (
              <div className="flex-1 overflow-y-auto space-y-3 mt-3 pl-0.5 text-xs">
                <div className="bg-[#F8F4ED] p-3 rounded-xl border border-[#E5DDD0] space-y-2">
                  <div className="font-extrabold text-[#38332C]">1. نقطة بداية الحفظ</div>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-8">
                      <label className="block text-[10px] font-bold text-[#5C5449] mb-1">السورة</label>
                      <select
                        value={memoSurahIdx}
                        onChange={(e) => { setMemoSurahIdx(e.target.value); setMemoStartFace('1'); }}
                        className="w-full p-2 rounded-lg bg-white border border-[#E5DDD0] text-xs font-bold"
                      >
                        {SURAHS.map((s, i) => (
                          <option key={s.n} value={i}>
                            {s.n}. {s.name} ({formatSurahPagesLabel(s.pages)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-4">
                      <label className="block text-[10px] font-bold text-[#5C5449] mb-1">الوجه بالسورة</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max={Math.max(1, Math.ceil(selectedSurahObj.pages))}
                        value={memoStartFace}
                        onChange={(e) => setMemoStartFace(e.target.value)}
                        className="w-full p-2 rounded-lg bg-white border border-[#E5DDD0] text-xs font-bold text-center"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold pt-1">
                    <button
                      type="button"
                      onClick={() => setMemoDirection('desc')}
                      className={`py-1.5 rounded-lg border ${memoDirection === 'desc' ? 'bg-[#4A5D4E] text-white border-[#4A5D4E]' : 'bg-white text-[#5C5449] border-[#E5DDD0]'}`}
                    >
                      من الناس للبقرة
                    </button>
                    <button
                      type="button"
                      onClick={() => setMemoDirection('asc')}
                      className={`py-1.5 rounded-lg border ${memoDirection === 'asc' ? 'bg-[#4A5D4E] text-white border-[#4A5D4E]' : 'bg-white text-[#5C5449] border-[#E5DDD0]'}`}
                    >
                      من البقرة للناس
                    </button>
                  </div>
                </div>

                <div className="bg-[#F8F4ED] p-3 rounded-xl border border-[#E5DDD0] space-y-2.5">
                  <div className="font-extrabold text-[#38332C]">2. وقتك وقدرتك اليومية للحفظ الجديد</div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#5C5449] mb-1">الوقت المتاح يومياً للحفظ الجديد فقط:</label>
                    <div className="grid grid-cols-4 gap-1 text-[11px] font-bold">
                      {[
                        { v: 15, l: '15 د' },
                        { v: 30, l: '30 د' },
                        { v: 45, l: '45 د' },
                        { v: 60, l: 'ساعة+' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() => { setMemoTimeMins(opt.v); setUserPickedMemoAmount(false); }}
                          className={`py-1.5 rounded-lg border ${memoTimeMins === opt.v ? 'bg-[#4A5D4E] text-white border-[#4A5D4E]' : 'bg-white text-[#5C5449] border-[#E5DDD0]'}`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#5C5449] mb-1">سرعة تثبيتك للحفظ الجديد:</label>
                    <div className="grid grid-cols-3 gap-1 text-[11px] font-bold">
                      {[
                        { v: 'slow', l: 'يحتاج تكراراً' },
                        { v: 'medium', l: 'متوسط' },
                        { v: 'fast', l: 'سريع الحفظ' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() => { setMemoStrength(opt.v); setUserPickedMemoAmount(false); }}
                          className={`py-1.5 rounded-lg border ${memoStrength === opt.v ? 'bg-[#4A5D4E] text-white border-[#4A5D4E]' : 'bg-white text-[#5C5449] border-[#E5DDD0]'}`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#5C5449] mb-1">حجم مراجعتك اليومية حالياً:</label>
                    <div className="grid grid-cols-3 gap-1 text-[11px] font-bold">
                      {[
                        { v: 'light', l: 'خفيفة' },
                        { v: 'medium', l: 'متوسطة' },
                        { v: 'heavy', l: 'ثقيلة (جزآن+)' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() => { setMemoReviewLoad(opt.v); setUserPickedMemoAmount(false); }}
                          className={`py-1.5 rounded-lg border ${memoReviewLoad === opt.v ? 'bg-[#4A5D4E] text-white border-[#4A5D4E]' : 'bg-white text-[#5C5449] border-[#E5DDD0]'}`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="block text-[10px] font-bold text-[#5C5449] mb-1">المقدار اليومي المعتمد:</label>
                      <select
                        value={memoDailyAmount}
                        onChange={(e) => { setUserPickedMemoAmount(true); setMemoDailyAmount(parseFloat(e.target.value)); }}
                        className="w-full p-2 rounded-lg bg-white border border-[#E5DDD0] text-[11px] font-bold"
                      >
                        {MEMO_AMOUNT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}{opt.value === memoProfile.suggestedAmount ? ' ★ مقترح' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#5C5449] mb-1">نصف الوجه (أول/آخر السورة):</label>
                      <select
                        value={memoHalfMode}
                        onChange={(e) => setMemoHalfMode(e.target.value)}
                        className="w-full p-2 rounded-lg bg-white border border-[#E5DDD0] text-[11px] font-bold"
                      >
                        <option value="comfortable">مريح (إفراد النصف)</option>
                        <option value="intensive">مكثف (دمج 1.5 وجه)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border space-y-1.5 text-[11px] ${
                    isMemoOverloaded
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                  }`}
                >
                  <div className="flex items-center justify-between font-extrabold">
                    <span className="flex items-center gap-1">
                      {isMemoOverloaded ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                      إنجاز الدورة المتوقع: ~{memoPreview.totalApproxFaces} وجهاً
                    </span>
                    <span className="text-[10px]">حتى سورة {memoPreview.lastSurahName}</span>
                  </div>

                  {isMemoOverloaded ? (
                    <div className="font-bold leading-relaxed">
                      • المقدار المختار أكبر من وقتك المتاح وقدرتك الحالية؛ يقترح المعين الاكتفاء بـ «{MEMO_AMOUNT_OPTIONS.find((o) => o.value === memoProfile.suggestedAmount)?.label}» لضمان متانة الحفظ.
                    </div>
                  ) : (
                    <div className="leading-relaxed">
                      • خطة متوازنة تغطي {memoPreview.surahsCount} {memoPreview.surahsCount === 1 ? 'سورة' : 'سور'} خلال 20 يوماً دون إرهاق.
                    </div>
                  )}

                  <div className="text-[10px] opacity-90 pt-1 border-t border-black/10 leading-relaxed">
                    نصيحة التثبيت: اربط الوجه الجديد بالوجه الذي قبله 5 مرات قبل التسميع، وأعد قراءته غيباً قبل النوم.
                  </div>
                </div>

                <div className="bg-[#F8F4ED] p-2.5 rounded-xl border border-[#E5DDD0] text-[11px] space-y-1 text-[#4A433B]">
                  <div className="font-bold text-[#38332C]">معاينة أول 3 أيام من خطة الحفظ:</div>
                  {memoPreview.days.slice(0, 3).map((txt, idx) => (
                    <div key={idx}>• <b>{DAY_NAMES[idx]}:</b> {txt || '—'}</div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={applySmartMemo}
                  className="w-full py-2.5 rounded-xl bg-[#4A5D4E] text-white text-xs font-bold"
                >
                  اعتماد خطة الحفظ في جدول الـ 20 يوماً
                </button>
              </div>
            )}

            {/* أداة 2: معين المراجعة الذكي */}
            {plannerTool === 'advisor' && (
              <div className="flex-1 overflow-y-auto space-y-3 mt-3 pl-0.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[#38332C] flex items-center gap-1">
                    <Brain size={14} className="text-[#4A6B8A]" /> 1. حدد محفوظك وصنّف الصعوبة بالنقر
                  </span>
                  {reviewStats.totalJuz > 0 && (
                    <button
                      type="button"
                      onClick={() => { setJuzMap({}); setUserPickedEffort(false); }}
                      className="text-[10px] text-rose-700 font-bold underline"
                    >
                      مسح الكل
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 bg-[#F8F4ED] p-2 rounded-xl border border-[#E5DDD0] text-[11px]">
                  <span className="font-bold text-[#5C5449] shrink-0">تحديد سريع: من</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="30"
                    value={rangeFrom}
                    onChange={(e) => setRangeFrom(e.target.value)}
                    className="w-11 p-1 text-center font-bold bg-white border border-[#E5DDD0] rounded"
                  />
                  <span className="font-bold text-[#5C5449]">إلى</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="30"
                    value={rangeTo}
                    onChange={(e) => setRangeTo(e.target.value)}
                    className="w-11 p-1 text-center font-bold bg-white border border-[#E5DDD0] rounded"
                  />
                  <button
                    type="button"
                    onClick={applyJuzRange}
                    className="mr-auto px-3 py-1 rounded-lg bg-[#4A5D4E] text-white font-bold"
                  >
                    إضافة
                  </button>
                </div>

                <div className="text-[10px] text-[#5C5449] flex flex-wrap items-center gap-2">
                  <span>انقر على الجزء لتبديل مستواه:</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#4A5D4E] text-white font-bold">أخضر: سهل</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#B08946] text-white font-bold">أصفر: وسط</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#A65353] text-white font-bold">أحمر: صعب</span>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {JUZ_LIST.map((j) => {
                    const lv = juzMap[j.num];
                    const cls =
                      lv === 'easy'
                        ? 'bg-[#4A5D4E] text-white border-[#4A5D4E]'
                        : lv === 'medium'
                        ? 'bg-[#B08946] text-white border-[#B08946]'
                        : lv === 'hard'
                        ? 'bg-[#A65353] text-white border-[#A65353]'
                        : 'bg-white text-[#5C5449] border-[#E5DDD0]';
                    return (
                      <button
                        key={j.num}
                        type="button"
                        onClick={() => cycleJuzDifficulty(j.num)}
                        className={`p-1.5 rounded-lg border text-center leading-tight transition ${cls}`}
                      >
                        <div className="text-[9px] opacity-75">{j.num}</div>
                        <div className="text-[10px] font-extrabold truncate">{j.name}</div>
                      </button>
                    );
                  })}
                </div>

                {reviewStats.totalJuz > 0 && reviewProposal && (
                  <>
                    <div className="bg-[#F8F4ED] p-3 rounded-xl border border-[#E5DDD0] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] font-bold text-[#38332C]">2. وقتك اليومي للمراجعة:</label>
                        <select
                          value={revDailyEffort}
                          onChange={(e) => {
                            setUserPickedEffort(true);
                            setRevDailyEffort(parseFloat(e.target.value));
                          }}
                          className="p-1.5 rounded-lg bg-white border border-[#E5DDD0] text-[11px] font-bold"
                        >
                          {EFFORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}{opt.value === reviewStats.suggestedEffort ? ' ★ مقترح' : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <label className="flex items-center gap-1.5 font-bold text-[#5C5449] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={revHasNewMemo}
                            onChange={(e) => setRevHasNewMemo(e.target.checked)}
                            className="accent-[#4A5D4E]"
                          />
                          لدي حفظ جديد يومياً
                        </label>
                        <div className="flex gap-1 text-[10px] font-bold">
                          <button
                            type="button"
                            onClick={() => setRevOrder('desc')}
                            className={`px-2 py-1 rounded ${revOrder === 'desc' ? 'bg-[#4A6B8A] text-white' : 'bg-[#EFECE5]'}`}
                          >
                            من عمّ للبقرة
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevOrder('asc')}
                            className={`px-2 py-1 rounded ${revOrder === 'asc' ? 'bg-[#4A6B8A] text-white' : 'bg-[#EFECE5]'}`}
                          >
                            من البقرة لعمّ
                          </button>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`p-3 rounded-xl border space-y-1.5 text-[11px] ${
                        reviewProposal.status === 'danger'
                          ? 'bg-rose-50 border-rose-300 text-rose-900'
                          : reviewProposal.status === 'warning'
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                      }`}
                    >
                      <div className="flex items-center justify-between font-extrabold">
                        <span className="flex items-center gap-1">
                          {reviewProposal.status === 'ideal' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                          مدة الختمة: {reviewProposal.khatmahLen} أيام ({reviewProposal.khatmahsPerCycle} ختمة في الدورة)
                        </span>
                        <span className="text-[10px]">
                          {reviewStats.totalJuz} جزء • {reviewStats.totalEffort} وحدة جهد
                        </span>
                      </div>

                      {reviewProposal.alerts.map((msg, i) => (
                        <div key={i} className="leading-relaxed font-bold">• {msg}</div>
                      ))}

                      {revDailyEffort !== reviewStats.suggestedEffort && reviewProposal.status === 'danger' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRevDailyEffort(reviewStats.suggestedEffort);
                            setUserPickedEffort(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#4A6B8A] text-white text-[10px] font-bold"
                        >
                          تطبيق الوقت المقترح ({getEffortLabel(reviewStats.suggestedEffort)})
                        </button>
                      )}

                      <div className="text-[10px] opacity-90 pt-1 border-t border-black/10 leading-relaxed">
                        {reviewProposal.roadmap}
                      </div>
                    </div>

                    <div className="bg-[#F8F4ED] p-2.5 rounded-xl border border-[#E5DDD0] text-[11px] space-y-1 text-[#4A433B]">
                      <div className="font-bold text-[#38332C]">معاينة أول 3 أيام من خطة المراجعة:</div>
                      {reviewProposal.days.slice(0, 3).map((txt, idx) => (
                        <div key={idx}>• <b>{DAY_NAMES[idx]}:</b> {txt}</div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={applySmartReview}
                      className="w-full py-2.5 rounded-xl bg-[#4A6B8A] text-white text-xs font-bold"
                    >
                      اعتماد خطة المراجعة في جدول الـ 20 يوماً
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {modal === 'leaderboard' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-sm p-4">
            <div className="flex justify-between items-center pb-2 mb-3 border-b border-[#E5DDD0]">
              <h2 className="font-bold text-sm">لوحة الشرف (الدورة {cycleIndex + 1} • أ{selectedWeek})</h2>
              <button onClick={closeViaUI}><X size={18} /></button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {leaderboard.map((st, idx) => (
                <div key={st.id} className={`flex justify-between p-2.5 rounded-xl text-xs ${st.id === student.id ? 'bg-[#4A5D4E] text-white font-bold' : 'bg-[#F8F4ED]'}`}>
                  <span>{idx + 1}. {st.name}</span>
                  <span>{st.points} / 15</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* خريطة الإنجاز التفاعلية مع بطاقة تفاصيل اليوم المختار */}
      {modal === 'heatmap' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-sm p-4">
            <div className="flex justify-between items-center pb-2 mb-2 border-b border-[#E5DDD0]">
              <div>
                <h2 className="font-bold text-sm">خريطة الإنجاز (الدورة {cycleIndex + 1})</h2>
                <p className="text-[10px] text-[#7D7467]">اضغط على أي يوم لعرض تفاصيله</p>
              </div>
              <button onClick={closeViaUI}><X size={18} /></button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {cycleDates.map((d) => {
                const r = records.find((x) => x.record_date === d.record_date);
                const bothDone = r && isCompleted(r.memo_status) && isCompleted(r.rev_status);
                const hasRedo = r && (r.memo_status === 'redo' || r.rev_status === 'redo');
                const isSelected = selectedHeatmapDate === d.record_date;

                let color = 'bg-[#EFECE5] text-[#7D7467]';
                if (hasRedo) {
                  color = 'bg-rose-100 text-rose-800 border border-rose-300';
                } else if (bothDone) {
                  color =
                    r.memo_status === 'green' && r.rev_status === 'green'
                      ? 'bg-[#4A5D4E] text-white'
                      : r.memo_status === 'red' || r.rev_status === 'red'
                      ? 'bg-[#A65353] text-white'
                      : 'bg-[#4A6B8A] text-white';
                }

                return (
                  <button
                    key={d.record_date}
                    type="button"
                    onClick={() => setSelectedHeatmapDate(d.record_date)}
                    className={`h-11 rounded-lg flex flex-col items-center justify-center text-[10px] font-bold transition ${color} ${
                      isSelected ? 'ring-2 ring-[#38332C] ring-offset-1 scale-[1.03]' : ''
                    }`}
                  >
                    <span>{DAY_NAMES[d.day_of_week]}</span>
                    <span>أ{d.week_number}</span>
                  </button>
                );
              })}
            </div>

            {selectedHeatmapInfo && (
              <div className="mt-3 p-3 rounded-xl bg-[#F8F4ED] border border-[#E5DDD0] text-xs space-y-1.5">
                <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-1.5">
                  <span className="font-extrabold text-[#38332C]">
                    {DAY_NAMES[selectedHeatmapInfo.dayObj.day_of_week]} ({selectedHeatmapInfo.dayObj.record_date})
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#4A5D4E]/15 text-[#4A5D4E] text-[11px] font-extrabold">
                    {calcDayPoints(selectedHeatmapInfo.rec)} / 3 نقاط
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#5C5449] font-bold">الحضور:</span>
                  <span className="font-bold text-[#38332C]">
                    {attLabel[selectedHeatmapInfo.rec?.attendance || 'pending']}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#4A433B] break-words">
                    <b>الحفظ:</b> {selectedHeatmapInfo.rec?.memo_target || '—'}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${statusMeta(selectedHeatmapInfo.rec?.memo_status || 'pending').cls}`}>
                    {statusMeta(selectedHeatmapInfo.rec?.memo_status || 'pending').label}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#4A433B] break-words">
                    <b>المراجعة:</b> {selectedHeatmapInfo.rec?.rev_target || '—'}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${statusMeta(selectedHeatmapInfo.rec?.rev_status || 'pending').cls}`}>
                    {statusMeta(selectedHeatmapInfo.rec?.rev_status || 'pending').label}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== لوحة المعلم ==================== */
function TeacherDashboard({ onLogout }) {
  const todayISO = getTodayISO();
  const currentCycleIndex = useMemo(() => getCycleIndexForDate(), []);
  const [cycleIndex, setCycleIndex] = useState(currentCycleIndex);

  const cycleDates = useMemo(() => getCycleDates(cycleIndex), [cycleIndex]);
  const cycleLabel = getCyclePlanLabel(cycleIndex);
  const startDate = cycleDates[0].record_date;
  const endDate = cycleDates[cycleDates.length - 1].record_date;
  const defaultDate = useMemo(() => getDefaultActiveDate(cycleDates, todayISO), [cycleDates, todayISO]);

  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [plans, setPlans] = useState([]);
  const [filter, setFilter] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [modal, setModal] = useState(null);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [revisionNote, setRevisionNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [showShiftPanel, setShowShiftPanel] = useState(false);
  const [shiftDays, setShiftDays] = useState(1);
  const [shiftDirection, setShiftDirection] = useState('forward');
  const [shiftingPlan, setShiftingPlan] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setSelectedDate(defaultDate);
  }, [cycleIndex, defaultDate]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const { exitHint, pushOverlay, closeViaUI } = useMobileBackHandler(
    Boolean(modal || selectedStudent),
    () => {
      if (selectedStudent) {
        setSelectedStudent(null);
        setShowShiftPanel(false);
      } else if (modal) {
        setModal(null);
        setConfirmDeleteId(null);
      }
    }
  );

  const openModal = (name) => {
    setConfirmDeleteId(null);
    setModal(name);
    pushOverlay(name);
  };

  const openStudentModal = (st) => {
    setShowShiftPanel(false);
    setShiftDays(1);
    setShiftDirection('forward');
    setSelectedStudent(st);
    pushOverlay(`student-${st.id}`);
  };

  const loadAll = async () => {
    const [{ data: st }, { data: rc }, { data: pl }] = await Promise.all([
      supabase.from('students').select('*').eq('is_active', true).order('full_name'),
      supabase.from('daily_records').select('*').gte('record_date', startDate).lte('record_date', endDate).order('record_date', { ascending: true }),
      supabase.from('monthly_plans').select('*').eq('month_label', cycleLabel),
    ]);
    setStudents(st || []);
    setRecords(rc || []);
    setPlans(pl || []);
  };

  useEffect(() => { loadAll(); }, [cycleIndex]);

  const selectedDateIdx = Math.max(0, cycleDates.findIndex((d) => d.record_date === selectedDate));
  const selectedDayInfo = cycleDates[selectedDateIdx] || cycleDates[0];
  const activeWeekNum = selectedDayInfo.week_number;

  const alerts = useMemo(() => {
    const list = [];
    students.forEach((st) => {
      const stRecs = records.filter((r) => r.student_id === st.id);
      const absentByDay = {};
      stRecs.filter((r) => r.attendance === 'absent').forEach((r) => {
        absentByDay[r.day_of_week] = (absentByDay[r.day_of_week] || 0) + 1;
      });
      Object.entries(absentByDay).forEach(([dayIdx, count]) => {
        if (count >= 2) {
          list.push({ studentId: st.id, name: st.full_name, phone: st.phone, type: 'غياب متكرر', detail: `تكرر غيابه ${count} مرات يوم ${DAY_NAMES[dayIdx]}` });
        }
      });
      const excuses = stRecs.filter((r) => r.attendance === 'excused').length;
      if (excuses >= 3) {
        list.push({ studentId: st.id, name: st.full_name, phone: st.phone, type: 'كثرة اعتذارات', detail: `سجّل ${excuses} اعتذارات في هذه الدورة` });
      }
      const lateCount = stRecs.filter((r) => r.memo_status === 'red' || r.rev_status === 'red').length;
      if (lateCount >= 3) {
        list.push({ studentId: st.id, name: st.full_name, phone: st.phone, type: 'استدراك متأخر', detail: `${lateCount} مهام أُنجزت بتأخر أكثر من يوم` });
      }
      const memoDone = stRecs.filter((r) => isCompleted(r.memo_status)).length;
      const revDone = stRecs.filter((r) => isCompleted(r.rev_status)).length;
      if (memoDone - revDone >= 3) {
        list.push({ studentId: st.id, name: st.full_name, phone: st.phone, type: 'فجوة مراجعة', detail: `أنجز ${memoDone} حفظ مقابل ${revDone} مراجعة فقط` });
      }
    });
    return list;
  }, [students, records]);

  const alertStudentIds = new Set(alerts.map((a) => a.studentId));
  const visibleStudents = filter === 'alert' ? students.filter((s) => alertStudentIds.has(s.id)) : students;

  const setAttendance = async (studentId, status) => {
    const existing = records.find((r) => r.student_id === studentId && r.record_date === selectedDate);
    if (existing) {
      const nextStatus = existing.attendance === status ? 'pending' : status;
      setRecords((prev) => prev.map((r) => (r.id === existing.id ? { ...r, attendance: nextStatus } : r)));
      await supabase.from('daily_records').update({ attendance: nextStatus }).eq('id', existing.id);
      return;
    }

    const { data: created, error } = await supabase
      .from('daily_records')
      .upsert(
        {
          student_id: studentId,
          week_number: selectedDayInfo.week_number,
          day_of_week: selectedDayInfo.day_of_week,
          record_date: selectedDate,
          attendance: status,
        },
        { onConflict: 'student_id,record_date' }
      )
      .select()
      .single();

    if (error) showToast('تعذر الحفظ، حاول مرة أخرى');
    else if (created) setRecords((prev) => [...prev, created]);
  };

  const markAllPresent = async () => {
    if (visibleStudents.length === 0) return;
    const rowsToUpsert = visibleStudents.map((st) => {
      const existing = records.find((r) => r.student_id === st.id && r.record_date === selectedDate);
      return {
        student_id: st.id,
        week_number: existing?.week_number ?? selectedDayInfo.week_number,
        day_of_week: existing?.day_of_week ?? selectedDayInfo.day_of_week,
        record_date: selectedDate,
        attendance: 'present',
      };
    });

    const { data: saved, error } = await supabase
      .from('daily_records')
      .upsert(rowsToUpsert, { onConflict: 'student_id,record_date' })
      .select();

    if (error) {
      showToast('تعذر الحفظ، حاول مرة أخرى');
      return;
    }

    if (saved) {
      const savedMap = new Map(saved.map((r) => [`${r.student_id}-${r.record_date}`, r]));
      setRecords((prev) => {
        const updated = prev.map((r) => savedMap.get(`${r.student_id}-${r.record_date}`) || r);
        const existingKeys = new Set(prev.map((r) => `${r.student_id}-${r.record_date}`));
        const newlyAdded = saved.filter((r) => !existingKeys.has(`${r.student_id}-${r.record_date}`));
        return [...updated, ...newlyAdded];
      });
    }
  };

  const teacherSetTaskStatus = async (rec, field, nextStatus) => {
    const statusField = field === 'memo' ? 'memo_status' : 'rev_status';
    const timeField = field === 'memo' ? 'memo_completed_at' : 'rev_completed_at';
    const prevStatus = rec[statusField];

    setRecords((prev) => prev.map((r) => (r.id === rec.id ? { ...r, [statusField]: nextStatus } : r)));
    const { error } = await supabase
      .from('daily_records')
      .update({ [statusField]: nextStatus, [timeField]: null })
      .eq('id', rec.id);

    if (error) {
      setRecords((prev) => prev.map((r) => (r.id === rec.id ? { ...r, [statusField]: prevStatus } : r)));
      showToast('تعذر التحديث، حاول مرة أخرى');
    } else if (nextStatus === 'redo') {
      showToast('تم إلغاء الإتمام وإرسال إشعار «يحتاج إعادة» للطالب');
    } else {
      showToast('تم إلغاء تنبيه الإعادة');
    }
  };

  const shiftStudentPlan = async (studentId, rawDays, direction) => {
    const daysCount = Math.max(1, parseInt(rawDays, 10) || 1);
    setShiftingPlan(true);

    const existingByDate = new Map(
      records.filter((r) => r.student_id === studentId).map((r) => [r.record_date, r])
    );

    const missingDays = cycleDates
      .filter((d) => !existingByDate.has(d.record_date))
      .map((d) => ({ ...d, student_id: studentId }));

    let allStRecs = [...existingByDate.values()];
    if (missingDays.length > 0) {
      const { data: created } = await supabase
        .from('daily_records')
        .upsert(missingDays, { onConflict: 'student_id,record_date' })
        .select();
      if (created) allStRecs = [...allStRecs, ...created];
    }

    allStRecs.sort((a, b) => a.record_date.localeCompare(b.record_date));

    const uncompleted = allStRecs.filter(
      (r) => !isCompleted(r.memo_status) && !isCompleted(r.rev_status)
    );

    if (uncompleted.length <= daysCount) {
      setShiftingPlan(false);
      showToast(`المتبقي غير المنجز في الدورة (${uncompleted.length}) يوم فقط؛ اختر عدداً أصغر`);
      return;
    }

    const originalTargets = uncompleted.map((r) => ({
      memo_target: r.memo_target || '',
      rev_target: r.rev_target || '',
    }));

    const updates = uncompleted.map((rec, idx) => {
      if (direction === 'forward') {
        if (idx < daysCount) {
          return { id: rec.id, memo_target: '', rev_target: '', memo_status: 'pending', rev_status: 'pending' };
        }
        return {
          id: rec.id,
          memo_target: originalTargets[idx - daysCount].memo_target,
          rev_target: originalTargets[idx - daysCount].rev_target,
          memo_status: rec.memo_status,
          rev_status: rec.rev_status,
        };
      } else {
        if (idx + daysCount >= uncompleted.length) {
          return { id: rec.id, memo_target: '', rev_target: '', memo_status: 'pending', rev_status: 'pending' };
        }
        return {
          id: rec.id,
          memo_target: originalTargets[idx + daysCount].memo_target,
          rev_target: originalTargets[idx + daysCount].rev_target,
          memo_status: rec.memo_status,
          rev_status: rec.rev_status,
        };
      }
    });

    await Promise.all(
      updates.map((u) =>
        supabase
          .from('daily_records')
          .update({
            memo_target: u.memo_target,
            rev_target: u.rev_target,
            memo_status: u.memo_status,
            rev_status: u.rev_status,
          })
          .eq('id', u.id)
      )
    );

    await loadAll();
    setShowShiftPanel(false);
    setShiftingPlan(false);
    showToast(
      direction === 'forward'
        ? `تم ترحيل الخطة للأمام بمقدار ${daysCount} يوم`
        : `تم تقريب الخطة للخلف بمقدار ${daysCount} يوم`
    );
  };

  const addStudent = async (e) => {
    e.preventDefault();
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    const { data: created } = await supabase
      .from('students')
      .insert({ full_name: newName.trim(), phone: newPhone.trim(), pin_code: pin })
      .select()
      .single();

    if (created) {
      const datesAll = cycleDates.map((d) => ({ ...d, student_id: created.id }));
      await supabase.from('daily_records').upsert(datesAll, { onConflict: 'student_id,record_date' });
      setNewName('');
      setNewPhone('');
      loadAll();
    }
  };

  const deleteStudent = async (studentId) => {
    setDeletingId(studentId);
    await supabase.from('daily_records').delete().eq('student_id', studentId);
    await supabase.from('monthly_plans').delete().eq('student_id', studentId);
    const { error } = await supabase.from('students').delete().eq('id', studentId);
    if (error) {
      await supabase.from('students').update({ is_active: false }).eq('id', studentId);
    }
    setConfirmDeleteId(null);
    setDeletingId(null);
    loadAll();
  };

  const updatePlanStatus = async (planId, status) => {
    await supabase.from('monthly_plans').update({ status, teacher_note: status === 'needs_revision' ? revisionNote : null }).eq('id', planId);
    setRevisionNote('');
    loadAll();
  };

  const buildStudentInviteText = (st) => {
    const baseUrl = window.location.origin;
    const quickLink = `${baseUrl}/?p=${encodeURIComponent(st.phone)}`;
    return `السلام عليكم ${st.full_name}،\nهذه بيانات دخولك لمنصة مسجد عبد الله بن عبيد:\nرابط الدخول السريع: ${quickLink}\nرقم الجوال: ${st.phone}\nرمز الدخول: ${st.pin_code}`;
  };

  const copyStudentInvite = (st) => {
    navigator.clipboard.writeText(buildStudentInviteText(st));
    showToast('تم نسخ رابط الدخول المباشر وبيانات الطالب');
  };

  const sendStudentInviteWhatsApp = (st) => {
    if (!openWhatsApp(st.phone, buildStudentInviteText(st))) {
      showToast('رقم جوال الطالب غير صالح');
    }
  };

  const daySummary = useMemo(() => {
    const dayRecs = records.filter((r) => r.record_date === selectedDate);
    return {
      present: dayRecs.filter((r) => r.attendance === 'present').length,
      excused: dayRecs.filter((r) => r.attendance === 'excused').length,
      absent: dayRecs.filter((r) => r.attendance === 'absent').length,
    };
  }, [records, selectedDate]);

  const pendingPlans = plans.filter((p) => p.status === 'pending');

  return (
    <div className="h-screen flex flex-col bg-[#F8F4ED] max-w-4xl mx-auto p-3 overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl px-3.5 py-2 shrink-0">
        <h1 className="text-sm font-extrabold text-[#38332C]">لوحة المعلم • مسجد عبد الله بن عبيد</h1>
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <button onClick={() => openModal('analytics')} className="px-2.5 py-1.5 rounded-xl bg-[#EFECE5] text-[#38332C] flex items-center gap-1">
            <BarChart3 size={14} /> التحليلات ({alerts.length})
          </button>
          <button onClick={() => openModal('plans')} className="px-2.5 py-1.5 rounded-xl bg-[#EFECE5] text-[#38332C] flex items-center gap-1">
            <FileCheck size={14} /> الجداول ({pendingPlans.length})
          </button>
          <button onClick={() => openModal('students')} className="px-2.5 py-1.5 rounded-xl bg-[#EFECE5] text-[#38332C] flex items-center gap-1">
            <Users size={14} /> الطلاب
          </button>
          <button onClick={onLogout} className="p-1.5 rounded-xl bg-rose-50 text-rose-700" title="خروج">
            <LogOut size={15} />
          </button>
        </div>
      </header>

      <div className="flex items-center justify-between mt-2 px-2.5 py-1.5 bg-[#FDFBF7] border border-[#E5DDD0] rounded-xl text-xs font-bold text-[#38332C] shrink-0">
        <button
          disabled={cycleIndex === 0 && selectedDateIdx <= 0}
          onClick={() => {
            if (selectedDateIdx > 0) setSelectedDate(cycleDates[selectedDateIdx - 1].record_date);
            else if (cycleIndex > 0) {
              const prevDates = getCycleDates(cycleIndex - 1);
              setCycleIndex(cycleIndex - 1);
              setSelectedDate(prevDates[prevDates.length - 1].record_date);
            }
          }}
          className="p-1 rounded-lg bg-[#EFECE5] disabled:opacity-35"
          title="اليوم السابق"
        >
          <ChevronRight size={16} />
        </button>

        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          <span className="px-1.5 py-0.5 rounded bg-[#4A6B8A]/15 text-[#4A6B8A] text-[10px]">
            الدورة {cycleIndex + 1}
          </span>
          <span>{DAY_NAMES[selectedDayInfo.day_of_week]}</span>
          <span className="text-[#7D7467]">{selectedDate}</span>
          <span className="px-1.5 py-0.5 rounded bg-[#EFECE5] text-[10px] text-[#5C5449]">
            أ{activeWeekNum}
          </span>
          {selectedDate === todayISO ? (
            <span className="px-2 py-0.5 rounded bg-[#36493A] text-white text-[10px]">اليوم</span>
          ) : (
            <button
              onClick={() => {
                setCycleIndex(currentCycleIndex);
                setSelectedDate(getDefaultActiveDate(getCycleDates(currentCycleIndex), todayISO));
              }}
              className="px-1.5 py-0.5 rounded bg-[#4A5D4E] text-white text-[10px]"
            >
              اليوم
            </button>
          )}
        </div>

        <button
          onClick={() => {
            if (selectedDateIdx < cycleDates.length - 1) setSelectedDate(cycleDates[selectedDateIdx + 1].record_date);
            else {
              const nextDates = getCycleDates(cycleIndex + 1);
              setCycleIndex(cycleIndex + 1);
              setSelectedDate(nextDates[0].record_date);
            }
          }}
          className="p-1 rounded-lg bg-[#EFECE5]"
          title="اليوم التالي"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 my-2 px-1 text-xs shrink-0">
        <div className="flex gap-1.5">
          <button onClick={() => setFilter('all')} className={`px-2.5 py-1 rounded-lg font-bold ${filter === 'all' ? 'bg-[#4A5D4E] text-white' : 'bg-[#EFECE5] text-[#5C5449]'}`}>
            الكل ({students.length})
          </button>
          <button onClick={() => setFilter('alert')} className={`px-2.5 py-1 rounded-lg font-bold ${filter === 'alert' ? 'bg-[#A65353] text-white' : 'bg-[#EFECE5] text-[#5C5449]'}`}>
            يحتاج متابعة ({alertStudentIds.size})
          </button>
        </div>

        <div className="flex items-center gap-3 font-bold text-[#5C5449]">
          <span>حاضر: {daySummary.present}</span>
          <span>معتذر: {daySummary.excused}</span>
          <span>غائب: {daySummary.absent}</span>
        </div>

        <button onClick={markAllPresent} className="px-3 py-1.5 rounded-lg bg-[#4A5D4E] text-white font-bold whitespace-nowrap shrink-0">
          تحديد الكل حاضر
        </button>
      </div>

      <main className="flex-1 bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl overflow-y-auto overflow-x-hidden">
        <div className="grid grid-cols-12 bg-[#EFECE5]/70 px-3 py-2 text-[11px] font-bold text-[#5C5449] sticky top-0">
          <div className="col-span-4">الطالب</div>
          <div className="col-span-5 text-center">حضور {DAY_NAMES[selectedDayInfo.day_of_week]}</div>
          <div className="col-span-3 text-left">النقاط (من 15)</div>
        </div>
        {visibleStudents.map((st) => {
          const stRecs = records.filter((r) => r.student_id === st.id);
          const dayRec = stRecs.find((r) => r.record_date === selectedDate);
          const pts = calcWeekPoints(stRecs.filter((r) => r.week_number === activeWeekNum));
          const att = dayRec?.attendance || 'pending';
          const showDayTasks =
            dayRec && (isCompleted(dayRec.memo_status) || isCompleted(dayRec.rev_status) || dayRec.memo_status === 'redo' || dayRec.rev_status === 'redo');

          return (
            <div key={st.id} className="px-3 py-2.5 border-t border-[#E5DDD0]/60 text-xs">
              <div className="grid grid-cols-12 items-center">
                <button onClick={() => openStudentModal(st)} className="col-span-4 text-right font-bold text-[#38332C] hover:text-[#4A5D4E] underline-offset-2 hover:underline">
                  {st.full_name}
                </button>
                <div className="col-span-5 flex justify-center gap-1">
                  {[
                    { k: 'present', l: 'حاضر', c: 'bg-[#4A5D4E] text-white' },
                    { k: 'excused', l: 'معتذر', c: 'bg-[#B08946] text-white' },
                    { k: 'absent', l: 'غائب', c: 'bg-[#A65353] text-white' },
                  ].map((opt) => (
                    <button
                      key={opt.k}
                      onClick={() => setAttendance(st.id, opt.k)}
                      title={att === opt.k ? 'اضغط مرة أخرى للتراجع' : opt.l}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition ${att === opt.k ? opt.c : 'bg-[#EFECE5] text-[#6B6256]'}`}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
                <div className="col-span-3 text-left font-extrabold text-[#4A5D4E]">{pts} / 15</div>
              </div>

              {showDayTasks && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2 pt-1.5 border-t border-[#E5DDD0]/40 text-[10px]">
                  {[
                    { field: 'memo', label: 'الحفظ', stVal: dayRec.memo_status },
                    { field: 'rev', label: 'المراجعة', stVal: dayRec.rev_status },
                  ].map(({ field, label, stVal }) => {
                    if (!isCompleted(stVal) && stVal !== 'redo') return null;
                    const meta = statusMeta(stVal);
                    return (
                      <div key={field} className="flex items-center gap-1 bg-[#F8F4ED] border border-[#E5DDD0] rounded-lg px-2 py-0.5">
                        <span className="font-bold text-[#5C5449]">{label}:</span>
                        <span className={`px-1.5 py-0.5 rounded font-bold ${meta.cls}`}>{meta.label}</span>
                        {stVal === 'redo' ? (
                          <button
                            onClick={() => teacherSetTaskStatus(dayRec, field, 'pending')}
                            className="text-[#5C5449] underline font-bold mr-0.5"
                          >
                            إلغاء
                          </button>
                        ) : (
                          <button
                            onClick={() => teacherSetTaskStatus(dayRec, field, 'redo')}
                            className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold hover:bg-rose-600 hover:text-white transition"
                            title="إلغاء تم وإرسال تنبيه يحتاج إعادة"
                          >
                            <RotateCcw size={10} /> إعادة
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </main>

      {(exitHint || toast) && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 bg-[#38332C] text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg z-50 whitespace-nowrap">
          {toast || 'اضغط رجوع مرة أخرى للخروج'}
        </div>
      )}

      {/* بطاقة جدول الطالب مع زر واتساب مباشر */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col p-4">
            <div className="flex justify-between items-center pb-2 border-b border-[#E5DDD0] gap-2">
              <h2 className="font-bold text-sm truncate">جدول: {selectedStudent.full_name} (الدورة {cycleIndex + 1})</h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openWhatsApp(selectedStudent.phone, `السلام عليكم ${selectedStudent.full_name}، `)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 hover:bg-emerald-700 transition"
                  title="مراسلة الطالب عبر واتساب"
                >
                  <MessageCircle size={13} /> واتساب
                </button>
                <button
                  type="button"
                  onClick={() => setShowShiftPanel(!showShiftPanel)}
                  className="px-2.5 py-1 rounded-lg bg-[#4A6B8A]/15 text-[#4A6B8A] text-[11px] font-bold flex items-center gap-1"
                >
                  <FastForward size={13} /> ترحيل
                </button>
                <button onClick={closeViaUI}><X size={18} /></button>
              </div>
            </div>

            {showShiftPanel && (
              <div className="mt-2 p-3 rounded-xl bg-[#EFECE5]/80 border border-[#E5DDD0] space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShiftDirection('forward')}
                    className={`py-1.5 rounded-lg font-bold ${shiftDirection === 'forward' ? 'bg-[#4A6B8A] text-white' : 'bg-white text-[#5C5449] border border-[#E5DDD0]'}`}
                  >
                    ترحيل للأمام (تأجيل)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShiftDirection('backward')}
                    className={`py-1.5 rounded-lg font-bold ${shiftDirection === 'backward' ? 'bg-[#4A6B8A] text-white' : 'bg-white text-[#5C5449] border border-[#E5DDD0]'}`}
                  >
                    تقريب للخلف (تراجع)
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setShiftDays(d)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold text-xs ${Number(shiftDays) === d ? 'bg-[#4A5D4E] text-white' : 'bg-white text-[#5C5449] border border-[#E5DDD0]'}`}
                    >
                      {d === 5 ? 'أسبوع (5)' : `${d}`}
                    </button>
                  ))}
                  <div className="flex items-center gap-1 mr-auto bg-white border border-[#E5DDD0] rounded-lg px-2 py-1">
                    <span className="text-[11px] text-[#7D7467]">عدد الأيام:</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="19"
                      value={shiftDays}
                      onChange={(e) => setShiftDays(e.target.value)}
                      className="w-12 text-center font-bold text-xs outline-none"
                    />
                  </div>
                </div>

                <button
                  disabled={shiftingPlan}
                  onClick={() => shiftStudentPlan(selectedStudent.id, shiftDays, shiftDirection)}
                  className="w-full py-2 rounded-lg bg-[#4A5D4E] text-white font-bold flex items-center justify-center gap-1.5"
                >
                  {shiftingPlan && <Loader2 size={14} className="animate-spin" />}
                  {shiftDirection === 'forward'
                    ? `ترحيل للأمام بمقدار ${shiftDays || 1} يوم`
                    : `تقريب للخلف بمقدار ${shiftDays || 1} يوم`}
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-3 mt-3 pl-1">
              {[1, 2, 3, 4].map((w) => (
                <div key={w} className="bg-[#F8F4ED] p-3 rounded-xl border border-[#E5DDD0]">
                  <h3 className="text-xs font-bold text-[#4A5D4E] mb-2">الأسبوع {w}</h3>
                  <div className="space-y-2">
                    {cycleDates.filter((d) => d.week_number === w).map((d) => {
                      const r = records.find((x) => x.student_id === selectedStudent.id && x.record_date === d.record_date);
                      return (
                        <div key={d.record_date} className="bg-[#FDFBF7] p-2.5 rounded-xl border border-[#E5DDD0]/80 text-xs space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-extrabold text-[#38332C]">{DAY_NAMES[d.day_of_week]}</span>
                            <span className="text-[#8A8072]">{d.record_date}</span>
                          </div>

                          {[
                            {
                              field: 'memo',
                              label: 'الحفظ',
                              target: r?.memo_target,
                              stVal: r?.memo_status || 'pending',
                              rowCls: 'bg-[#EEF4EF] border-[#D4E2D7]',
                              badgeCls: 'bg-[#4A5D4E] text-white',
                            },
                            {
                              field: 'rev',
                              label: 'المراجعة',
                              target: r?.rev_target,
                              stVal: r?.rev_status || 'pending',
                              rowCls: 'bg-[#EDF3F8] border-[#D1DFEB]',
                              badgeCls: 'bg-[#4A6B8A] text-white',
                            },
                          ].map(({ field, label, target, stVal, rowCls, badgeCls }) => {
                            const meta = statusMeta(stVal);
                            return (
                              <div key={field} className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border ${rowCls}`}>
                                <div className="flex items-start gap-1.5 min-w-0">
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${badgeCls}`}>{label}</span>
                                  <span className="whitespace-normal break-words text-[#38332C] text-[11px] leading-relaxed">
                                    {target || '—'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${meta.cls}`}>{meta.label}</span>
                                  {r && isCompleted(stVal) && (
                                    <button
                                      onClick={() => teacherSetTaskStatus(r, field, 'redo')}
                                      className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-bold flex items-center gap-0.5 hover:bg-rose-600 hover:text-white transition"
                                      title="إلغاء الإتمام وطلب إعادة"
                                    >
                                      <RotateCcw size={10} /> إعادة
                                    </button>
                                  )}
                                  {r && stVal === 'redo' && (
                                    <button
                                      onClick={() => teacherSetTaskStatus(r, field, 'pending')}
                                      className="px-1.5 py-0.5 rounded bg-[#EFECE5] text-[#5C5449] text-[10px] font-bold"
                                    >
                                      إلغاء
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* نافذة التحليلات والتنبيهات مع زر واتساب ورسالة تربوية جاهزة */}
      {modal === 'analytics' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col p-4">
            <div className="flex justify-between items-center pb-2 border-b border-[#E5DDD0]">
              <h2 className="font-bold text-sm">التحليلات والتنبيهات (الدورة {cycleIndex + 1})</h2>
              <button onClick={closeViaUI}><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 mt-3">
              {alerts.length === 0 ? (
                <p className="text-xs text-center text-[#7D7467] py-6">لا توجد تنبيهات حالياً — الأداء مستقر.</p>
              ) : (
                alerts.map((a, i) => (
                  <div key={i} className="p-3 rounded-xl bg-[#F8F4ED] border border-[#E5DDD0] text-xs space-y-2">
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-[#A65353]">
                        <AlertTriangle size={14} /> {a.name} — {a.type}
                      </div>
                      <p className="text-[#5C5449] mt-1">{a.detail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openWhatsApp(a.phone, buildAlertWhatsAppMessage(a))}
                      className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-700 transition"
                    >
                      <MessageCircle size={13} /> مراسلة الطالب عبر واتساب برسالة جاهزة
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* نافذة اعتماد الجداول */}
      {modal === 'plans' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col p-4">
            <div className="flex justify-between items-center pb-2 border-b border-[#E5DDD0]">
              <h2 className="font-bold text-sm">اعتماد الجداول ({pendingPlans.length})</h2>
              <button onClick={closeViaUI}><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4 mt-3 pl-1">
              {pendingPlans.length === 0 ? (
                <p className="text-xs text-center text-[#7D7467] py-6">لا توجد جداول بانتظار الاعتماد في الدورة {cycleIndex + 1}.</p>
              ) : (
                pendingPlans.map((pl) => {
                  const st = students.find((s) => s.id === pl.student_id);
                  const plRecs = records.filter((r) => r.student_id === pl.student_id);
                  return (
                    <div key={pl.id} className="bg-[#F8F4ED] p-3 rounded-2xl border border-[#E5DDD0] space-y-3">
                      <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-2">
                        <h3 className="font-extrabold text-sm text-[#38332C]">{st?.full_name}</h3>
                        <span className="text-[11px] font-bold text-[#7D7467]">الدورة {cycleIndex + 1}</span>
                      </div>

                      {[1, 2, 3, 4].map((w) => (
                        <div key={w} className="space-y-2">
                          <div className="text-xs font-extrabold text-[#4A5D4E] px-1">الأسبوع {w}</div>
                          <div className="space-y-2">
                            {cycleDates.filter((d) => d.week_number === w).map((d) => {
                              const r = plRecs.find((x) => x.record_date === d.record_date);
                              return (
                                <div key={d.record_date} className="bg-[#FDFBF7] p-2.5 rounded-xl border border-[#E5DDD0] space-y-1.5">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-extrabold text-[#38332C]">{DAY_NAMES[d.day_of_week]}</span>
                                    <span className="text-[#8A8072]">{d.record_date}</span>
                                  </div>

                                  <div className="flex items-start gap-2 bg-[#EEF4EF] border border-[#D4E2D7] rounded-lg px-2.5 py-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-[#4A5D4E] text-white text-[10px] font-bold shrink-0">
                                      الحفظ
                                    </span>
                                    <span className="text-[11px] text-[#2B3D2F] font-medium leading-relaxed break-words">
                                      {r?.memo_target || '—'}
                                    </span>
                                  </div>

                                  <div className="flex items-start gap-2 bg-[#EDF3F8] border border-[#D1DFEB] rounded-lg px-2.5 py-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-[#4A6B8A] text-white text-[10px] font-bold shrink-0">
                                      المراجعة
                                    </span>
                                    <span className="text-[11px] text-[#283E52] font-medium leading-relaxed break-words">
                                      {r?.rev_target || '—'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      <input
                        value={revisionNote}
                        onChange={(e) => setRevisionNote(e.target.value)}
                        placeholder="ملاحظة للطالب في حال طلب التعديل..."
                        className="w-full p-2.5 text-xs bg-white border border-[#E5DDD0] rounded-xl"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => updatePlanStatus(pl.id, 'approved')} className="flex-1 py-2.5 rounded-xl bg-[#4A5D4E] text-white text-xs font-bold">
                          اعتماد الجدول
                        </button>
                        <button onClick={() => updatePlanStatus(pl.id, 'needs_revision')} className="flex-1 py-2.5 rounded-xl bg-[#A65353] text-white text-xs font-bold">
                          طلب تعديل
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* نافذة إدارة الطلاب والرموز مع زر واتساب المباشر */}
      {modal === 'students' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50">
          <div className="bg-[#FDFBF7] border border-[#E5DDD0] rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col p-4">
            <div className="flex justify-between items-center pb-2 border-b border-[#E5DDD0]">
              <h2 className="font-bold text-sm">إدارة الطلاب والرموز</h2>
              <button onClick={closeViaUI}><X size={18} /></button>
            </div>
            <form onSubmit={addStudent} className="flex gap-1.5 my-3">
              <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="اسم الطالب" className="flex-1 p-2 text-xs bg-white border border-[#E5DDD0] rounded-lg" />
              <input required type="tel" inputMode="numeric" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="الجوال" className="w-28 p-2 text-xs bg-white border border-[#E5DDD0] rounded-lg" />
              <button className="px-3 py-2 rounded-lg bg-[#4A5D4E] text-white text-xs font-bold"><Plus size={15} /></button>
            </form>
            <div className="flex-1 overflow-y-auto space-y-1.5">
              {students.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#F8F4ED] text-xs">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{st.full_name}</div>
                    <div className="text-[11px] text-[#7D7467]">{st.phone} • الرمز: <b>{st.pin_code}</b></div>
                  </div>
                  {confirmDeleteId === st.id ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        disabled={deletingId === st.id}
                        onClick={() => deleteStudent(st.id)}
                        className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                      >
                        {deletingId === st.id ? '...' : 'تأكيد'}
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg bg-[#EFECE5] text-[#4A433B] text-[11px] font-bold"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => sendStudentInviteWhatsApp(st)}
                        className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
                        title="إرسال بيانات الدخول عبر واتساب"
                      >
                        <MessageCircle size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => copyStudentInvite(st)}
                        className="p-1.5 rounded-lg bg-[#EFECE5] text-[#4A433B]"
                        title="نسخ رابط الدخول السريع والبيانات"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(st.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-700"
                        title="حذف الطالب"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
