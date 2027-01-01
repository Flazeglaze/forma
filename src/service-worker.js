/* Forma service worker.
 * The Vite build copies this file to dist/sw.js and fills in the two
 * placeholders from the built files. Do not edit dist/sw.js by hand.
 *
 * Every URL is relative to the registration scope, so the cache works from a
 * GitHub Pages project subfolder (/forma/) or from a domain root (/).
 *
 * The worker never skips the wait on its own. A new version installs while
 * the old one is still in charge and waits. The app shows a notice when an
 * update is waiting; a tap on that notice sends SKIP_WAITING, the new worker
 * takes over, and the page reloads. Without a tap, the new worker activates
 * after every tab and window of the old version closes. Open pages stay on
 * one build, and the old cache is kept until no page needs it.
 */
const CACHE_PREFIX = 'forma-shell-';
const CACHE_NAME = `${CACHE_PREFIX}__FORMA_SW_VERSION__`;
const PRECACHE_URLS = __FORMA_PRECACHE__;

const SCOPE = new URL(self.registration.scope);
const INDEX_URL = new URL('./index.html', SCOPE).href;

function isInScope(url) {
  return url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(
        PRECACHE_URLS.map(
          (url) => new Request(new URL(url, SCOPE).href, { cache: 'reload' }),
        ),
      ),
    ),
  );
});

// Only the update notice in the app sends this message, after the user taps
// it. The page reloads on controllerchange, once the new worker is in charge.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!isInScope(url)) return;

  // Page loads inside the scope get the cached app shell, so the app opens
  // offline at ./ and at ./index.html.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(INDEX_URL);
        return cached || fetch(request);
      }),
    );
    return;
  }

  // Every built file is precached. Any other request goes to the network.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      return cached || fetch(request);
    }),
  );
});
