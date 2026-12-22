/* Service Worker — منصة مسجد عبد الله بن عبيد
   يخزّن واجهة التطبيق (الصفحة، الخطوط، مكتبة التنسيق، الأيقونات) لتفتح بدون إنترنت.
   بيانات Supabase لا تمر عبر هذا الملف: المنصة نفسها تحفظ آخر نسخة من بيانات الحلقة في الجهاز
   وتحفظ التعديلات في قائمة انتظار ترفعها تلقائياً عند عودة الاتصال. */
const VERSION = 'obaid-shell-2026-12-09-v1';
const SHELL = ['/', '/index.html', '/manifest.json', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png'];
const CDN = [
  'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.2.4',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800;900&display=swap',
];
const CDN_HOSTS = /(^|\.)cdn\.jsdelivr\.net$|(^|\.)fonts\.googleapis\.com$|(^|\.)fonts\.gstatic\.com$/;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all([
      ...SHELL.map((u) => fetch(u, { cache: 'reload' }).then((r) => { if (r.ok) return cache.put(u, r); }).catch(() => {})),
      fetch(CDN[0], { mode: 'no-cors' }).then((r) => cache.put(CDN[0], r)).catch(() => {}),
      // ملف الخطوط وملفات الخط نفسها حتى يظهر خط Cairo بدون إنترنت من أول مرة
      fetch(CDN[1], { mode: 'cors' }).then(async (r) => {
        if (!r.ok) return;
        const css = await r.clone().text();
        await cache.put(CDN[1], r);
        const urls = [...new Set((css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || []))];
        await Promise.all(urls.map((u) => fetch(u, { mode: 'cors' }).then((fr) => { if (fr.ok) return cache.put(u, fr); }).catch(() => {})));
      }).catch(() => fetch(CDN[1], { mode: 'no-cors' }).then((r) => cache.put(CDN[1], r)).catch(() => {})),
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

// الصفحة: من الشبكة أولاً (لتصل التحديثات فوراً)، وعند انقطاعها من النسخة المخزنة
async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await Promise.race([fetch(req), timeout(7000)]);
    if (res && res.ok) {
      cache.put('/index.html', res.clone()).catch(() => {});
    }
    return res;
  } catch (e) {
    return (await cache.match('/index.html')) || (await cache.match('/')) || (await caches.match(req)) || Response.error();
  }
}

// الملفات الثابتة والخطوط: من النسخة المخزنة فوراً مع تحديثها في الخلفية
async function staleWhileRevalidate(event) {
  const req = event.request;
  const cache = await caches.open(VERSION);
  const cached = await cache.match(req);
  const update = fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  if (cached) { event.waitUntil(update); return cached; }
  return (await update) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  // بيانات Supabase وأي خدمة أخرى: تمر مباشرة دون تخزين
  if (/supabase\.(co|in)$/.test(url.hostname)) return;
  if (req.mode === 'navigate' && url.origin === self.location.origin) { event.respondWith(networkFirst(req)); return; }
  if (url.origin === self.location.origin || CDN_HOSTS.test(url.hostname)) { event.respondWith(staleWhileRevalidate(event)); }
});
