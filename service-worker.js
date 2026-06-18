const CACHE_NAME = 'app-cache-v1';
const DATA_CACHE_NAME = 'data-cache-v1';

// الملفات الأساسية التي تحتاجها ليفتح التطبيق بدون نت
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json'
];

// تثبيت السيرفس وركر وحفظ الملفات الثابتة
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
  self.skipWaiting();
});

// تفعيل السيرفس وركر وتنظيف الكاش القديم
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME && cache !== DATA_CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// إدارة الطلبات (الاستجابة من الكاش في حال عدم وجود نت)
self.addEventListener('fetch', (event) => {
  // إذا كان الطلب خاص برابط قوقل شيت (بيانات متغيرة)
  if (event.request.url.includes('spreadsheets.google.com') || event.request.url.includes('script.google.com')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // إذا نجح الطلب عبر النت، خذ نسخة منه واحفظها في كاش البيانات
          if (response.status === 200) {
            const responseClone = response.clone();
            caches.open(DATA_CACHE_NAME).then((cache) => {
              cache.put(event.request.url, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          // إذا فشل الاتصال بالنت (Offline)، جلب البيانات من الكاش فوراً
          return caches.match(event.request);
        })
    );
  } else {
    // للطلبات العادية (ملفات الموقع الثابتة)
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request);
      })
    );
  }
});