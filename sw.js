/* Service worker: يجعل التطبيق يعمل بدون إنترنت.
   غيّر رقم VERSION عند تعديل الأيقونات أو ملفات ثابتة أخرى لتحديثها عند المستخدمين. */
const VERSION = 'v1';
const CACHE = 'cost-tracker-' + VERSION;
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('cost-tracker-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;

  // الصفحة نفسها: الإنترنت أولاً (لتصل التحديثات)، ثم النسخة المخزنة عند انقطاعه
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('index.html', copy));
          return res;
        })
        .catch(async () => (await caches.match('index.html')) || (await caches.match('./')))
    );
    return;
  }

  // باقي الملفات (الأيقونات وغيرها): المخزن أولاً
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }))
  );
});
