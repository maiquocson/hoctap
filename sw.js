// Service worker: network-first cho mọi thứ (luôn lấy bản mới khi có mạng, không cần đổi version
// mỗi lần cập nhật), tự dùng bản đã lưu khi mất mạng hoặc mạng quá chậm.
const CACHE = 'hoctap-v14';
const NETWORK_TIMEOUT_MS = 4000;
const SCOPE = new URL(self.registration.scope);
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'config.json', 'css/app.css',
  'js/main.js', 'js/router.js', 'js/dom.js', 'js/data.js', 'js/rng.js', 'js/quiz-engine.js',
  'js/storage.js', 'js/mailer.js', 'js/views/lesson.js', 'js/views/quiz.js', 'js/views/figure.js', 'js/views/scene.js', 'js/views/writing.js', 'js/views/translation.js', 'js/views/puzzle.js', 'js/views/reveal.js', 'js/vocab.js', 'js/speech.js', 'js/views/listen.js', 'js/views/video.js', 'js/views/hint-buddy.js',
  'icons/icon.svg', 'icons/buddy.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'data/catalog.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Network-first: one network request; after NETWORK_TIMEOUT_MS fall back to cache if we have it. */
async function networkFirst(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const network = fetch(request, { cache: 'no-cache' }).then((response) => {
    if (response.ok) {
      // Cache in the background; a cache failure must not break a good response.
      event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
    }
    return response;
  });
  network.catch(() => {}); // avoid unhandled rejection when cache answered first
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS, null));
  try {
    const first = await Promise.race([network, timeout]);
    if (first) return first;
    const cached = await cache.match(request, { ignoreSearch: true });
    return cached || network; // slow network: use cache, else keep waiting
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (url.pathname.startsWith(SCOPE.pathname + 'api/')) return; // gửi mail: luôn đi thẳng lên server
  event.respondWith(networkFirst(event));
});
