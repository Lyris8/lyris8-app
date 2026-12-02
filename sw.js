// Lyris8 offline helper. Keeps the app's own files, and the piano recordings once they have
// played, on the phone, so the app also opens without internet.
var CACHE = 'lyris8-v1';
var APP_FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(APP_FILES); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname.endsWith('goatcounter.com')) return;   // visit counter: always sent straight to GoatCounter, never saved
  function keep(res) { if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); } return res; }
  if (url.origin === location.origin) {
    // the app itself: newest version when online, saved copy when offline
    // (if GitHub answers with an error page, the saved copy is used instead)
    function saved() { return caches.match(req).then(function (m) { return m || caches.match('./index.html'); }); }
    e.respondWith(fetch(req).then(function (res) {
      if (!res.ok) return saved().then(function (m) { return m || res; });
      return keep(res);
    }).catch(saved));
  } else {
    // piano recordings: saved copy first, download only once
    e.respondWith(caches.match(req).then(function (m) { return m || fetch(req).then(keep); }));
  }
});
