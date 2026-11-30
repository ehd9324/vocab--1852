/* 편입영어 1,852 단어장 — 서비스 워커 (오프라인 지원) */
const CACHE = 'vocab1852-v8.11';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 문서 요청: 캐시 우선(즉시 실행) + 백그라운드 갱신
  if (req.mode === 'navigate') {
    // 이 서비스 워커는 자기 앱 문서만 가로챈다. /anki/ 처럼 하위 경로의 문서는
    // 네트워크로 그대로 넘겨 해당 페이지가 정상적으로 열리게 한다.
    const appPath = new URL(self.registration.scope).pathname;
    if (url.pathname !== appPath && url.pathname !== appPath + 'index.html') return;
    event.respondWith(
      caches.match('./index.html').then((hit) => hit || fetch(req))
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 그 외 자산: 캐시 우선, 없으면 네트워크 후 캐시
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
