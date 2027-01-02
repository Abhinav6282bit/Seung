/* global self, clients */
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'SEUNG Taekwondo Academy', body: event.data ? event.data.text() : '' };
  }

  const title = payload.title || 'SEUNG Taekwondo Academy';
  const options = {
    body: payload.body || 'You have a new academy alert.',
    icon: payload.icon || '/icons/icon-192.png',
    badge: payload.badge || '/icons/icon-192.png',
    tag: payload.tag || 'seung-alert',
    renotify: true,
    silent: false,
    vibrate: [200, 100, 200, 100, 200],
    data: { url: payload.url || '/' },
    timestamp: payload.timestamp || Date.now(),
  };

  event.waitUntil(
    self.registration.showNotification(title, options).then(() =>
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
        for (const client of windowClients) {
          client.postMessage({ type: 'SEUNG_PUSH_RECEIVED', payload });
        }
      })
    )
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          client.postMessage({ type: 'SEUNG_PUSH_CLICKED', payload: event.notification?.data || {} });
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
      return null;
    })
  );
});
