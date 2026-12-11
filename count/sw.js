// CORE-X COUNT — Service Worker: עובד גם בלי רשת (מעטפת האפליקציה) + התראות Push
const CACHE = 'cxcount-v1.04';
const SHELL = ['./', 'index.html', 'qr.js', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('cxcount-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// קודם מהרשת (תמיד הגרסה האחרונה), ובלי רשת — מהזיכרון
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'CORE-X COUNT', body: e.data ? e.data.text() : '' }; }
  const urgent = d.t === 2 || d.t === 4 || d.t === 7 || d.tag && /-off$/.test(d.tag) && /מנותק/.test(d.title || '');
  e.waitUntil(self.registration.showNotification(d.title || 'CORE-X COUNT', {
    body: d.body || '', icon: d.icon || 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined,
    renotify: !!d.tag, requireInteraction: urgent, dir: 'rtl', lang: 'he', data: { site: d.site || '' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) { c.postMessage({ open: 'alerts', site: e.notification.data.site }); return c.focus(); }
    }
    return self.clients.openWindow('./?p=alerts');
  }));
});
