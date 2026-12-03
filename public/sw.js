/* NEET TRACKER PWA Offline Cache & Push Notification Service Worker */

const CACHE_NAME = 'neet-compass-v3';
const BASE = (() => {
  try {
    const scopePath = new URL(self.registration.scope).pathname;
    return scopePath.endsWith('/') ? scopePath : `${scopePath}/`;
  } catch {
    return '/Neet-1.0/';
  }
})();
const APP_SHELL = [BASE, `${BASE}index.html`, `${BASE}manifest.json`];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => undefined);
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          const shell = (await caches.match(`${BASE}index.html`)) || (await caches.match(BASE));
          if (shell) return shell;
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
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || payload.body,
        tag: parsed.tag || payload.tag,
        page: parsed.page || payload.page,
      };
    } catch {
      const text = event.data.text();
      if (text) {
        payload.body = text;
      }
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      renotify: true,
      data: { page: payload.page },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetPage = event.notification?.data?.page || 'home';
  const scopeUrl = self.registration.scope || BASE;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'NEET_NAVIGATE', page: targetPage });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        const url = new URL(scopeUrl);
        url.searchParams.set('page', targetPage);
        return self.clients.openWindow(url.toString());
      }
      return undefined;
    })
  );
});
