const CACHE_NAME = 'neet-tracker-pwa-v6';
const FALLBACK_PAGE = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>NEET TRACKER</title><style>body{font-family:system-ui,sans-serif;background:#0B1930;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}main{max-width:28rem}h1{font-size:1.6rem}p{line-height:1.6;color:#d7e2f4}</style><main><h1>NEET TRACKER is offline</h1><p>Reconnect to the internet to load uncached app resources.</p></main>`;

function scopePath() {
  const path = new URL(self.registration.scope).pathname;
  return path.endsWith('/') ? path : `${path}/`;
}

function publicShell() {
  const base = scopePath();
  return [
    base,
    `${base}index.html`,
    `${base}manifest.json`,
    `${base}icons/icon-192-v2-0-1.png`,
    `${base}icons/icon-512-v2-0-1.png`,
    `${base}icons/icon-512-maskable-v2-0-1.png`,
    `${base}icons/neet-tracker-logo-v2-0-1.png`,
  ];
}

function isCacheablePublicRequest(request, url) {
  if (request.method !== 'GET' || url.origin !== self.location.origin) return false;
  if (!url.pathname.startsWith(scopePath())) return false;
  if (url.search || request.headers.has('authorization') || request.headers.has('cookie')) return false;
  if (url.pathname.endsWith('/service-worker.js') || url.pathname.endsWith('/sw.js')) return false;
  if (url.pathname.startsWith(`${scopePath()}api/`)) return false;
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(publicShell().map((url) => cache.add(url).catch(() => undefined)));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const {request} = event;
  const url = new URL(request.url);
  if (!isCacheablePublicRequest(request, url)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const base = scopePath();
          const shellIndex = (await caches.match(`${base}index.html`)) || (await caches.match(base));
          if (shellIndex) return shellIndex;
          return new Response(FALLBACK_PAGE, {
            status: 503,
            headers: {'Content-Type': 'text/html; charset=utf-8'},
          });
        }
        return Response.error();
      })
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'NEET TRACKER Reminder',
    body: 'Time to check your study targets and due revisions.',
    tag: 'neet-tracker-push',
    page: 'home',
  };
  if (event.data) {
    try {
      const data = event.data.json();
      payload = {...payload, ...data, title: data.title || payload.title, body: data.body || payload.body};
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }
  event.waitUntil(self.registration.showNotification(payload.title, {
    body: payload.body,
    tag: payload.tag,
    renotify: true,
    data: {page: payload.page},
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetPage = event.notification?.data?.page || 'home';
  event.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then((clients) => {
    for (const client of clients) {
      if ('focus' in client) {
        client.postMessage({type: 'NEET_NAVIGATE', page: targetPage});
        return client.focus();
      }
    }
    if (self.clients.openWindow) {
      const url = new URL(scopePath(), self.location.origin);
      url.searchParams.set('page', targetPage);
      return self.clients.openWindow(url.toString());
    }
    return undefined;
  }));
});
