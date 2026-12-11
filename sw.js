/* 화면은 먼저 네트워크에서 갱신하고, 공고 데이터는 오프라인 캐시하지 않습니다. */
var CACHE = 'gov-support-v19';
var ASSETS = ['./','./index.html','./css/style.css?v=20261211','./assets/brand/ci-logo.png','./assets/brand/master-character.png','./assets/brand/hansangha.jpg','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png',
  './js/config.js?v=20261209','./js/programs.js?v=20261209','./js/matcher.js?v=20261211-region','./js/announcements.js?v=20261211-purpose-filter','./js/app.js?v=20261211'];
self.addEventListener('install',function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate',function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('gov-support-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch',function (event) {
  var u = new URL(event.request.url);
  if (event.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.includes('/ai-note/') || u.pathname.includes('/data/')) return;
  // 앱 화면과 사전 지정한 정적 자산에만 적용합니다. 다른 사이트 경로는 건드리지 않습니다.
  var allowed = ASSETS.some(function (p) { return new URL(p,self.registration.scope).href === u.href; });
  if (!allowed && !(event.request.mode === 'navigate' && u.pathname === new URL(self.registration.scope).pathname)) return;
  event.respondWith(fetch(event.request,{cache:'no-cache'}).then(function (response) {
    if (response.ok) { var copy=response.clone(); event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.put(event.request,copy); })); }
    return response;
  }).catch(async function () {
    var cached=await caches.match(event.request);
    if (cached) return cached;
    if (event.request.mode === 'navigate') { var shell=await caches.match(new URL('./index.html',self.registration.scope).href); if (shell) return shell; }
    return Response.error();
  }));
});
