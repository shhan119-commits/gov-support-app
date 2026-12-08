/* 오프라인 캐시 서비스 워커. 파일을 수정하면 CACHE 버전 값을 올려 주세요. */
var CACHE = 'gov-support-v18';
var ASSETS = [
  './',
  './index.html',
  './assets/brand/ci-logo.png',
  './assets/brand/master-character.png',
  './assets/brand/hansangha.jpg',
  './css/style.css',
  './js/config.js',
  './js/programs.js',
  './js/matcher.js',
  './js/announcements.js',
  './js/app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return;
  if (new URL(event.request.url).pathname.indexOf('/ai-note/') !== -1) return; /* 복습 사이트는 캐시하지 않음 */
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(event.request, copy); });
        }
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
