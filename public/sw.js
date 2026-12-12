// ArielMC™ CRM Service Worker (PWA lifecycle + Web Push Notifications)
const CACHE_NAME = 'arielmc-crm-static-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(['/manifest.json', '/icons/crm-192.png', '/icons/crm-512.png']).catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('arielmc-crm-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') return;

  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.json') {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res && res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
            }
            return res;
          })
      )
    );
  }
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'ArielMC™ CRM Alert',
    body: 'New B2B pipeline or lead update received.',
    url: '/',
    tag: 'arielmc-crm-alert',
    badgeCount: 1,
  };
  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        data = { ...data, ...parsed };
      }
    } catch {
      data.body = event.data.text() || data.body;
    }
  }

  const showPromise = self.registration.showNotification(data.title, {
    body: data.body,
    icon: '/icons/crm-192.png',
    badge: '/icons/crm-192.png',
    tag: data.tag,
    renotify: true,
    data: { url: data.url || '/' },
  });

  const badgePromise =
    typeof data.badgeCount === 'number' && self.navigator && 'setAppBadge' in self.navigator
      ? self.navigator.setAppBadge(data.badgeCount).catch(() => {})
      : Promise.resolve();

  event.waitUntil(Promise.all([showPromise, badgePromise]));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  const clearBadgePromise =
    self.navigator && 'clearAppBadge' in self.navigator
      ? self.navigator.clearAppBadge().catch(() => {})
      : Promise.resolve();

  const focusPromise = self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    });

  event.waitUntil(Promise.all([clearBadgePromise, focusPromise]));
});
