// Service Worker (öffentlich, enthält keine Daten): schneller Start/Offline aus dem Zwischenspeicher + Push-Empfang.
// Die App-Datei bleibt verschlüsselt im Speicher; Daten kommen weiter nur über GitHub (nicht hier zwischengespeichert).
const SPEICHER = 'buttler-v1';
const DATEIEN = ['./', 'index.html', 'app.json', 'manifest.webmanifest', 'icon.png', 'logo.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== SPEICHER).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
// Eigene Seiten: erst Netz (immer neueste App), ohne Netz aus dem Speicher. Fremde Adressen (GitHub-API) nicht anfassen.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const kopie = r.clone(); caches.open(SPEICHER).then((c) => c.put(e.request.url.split('?')[0], kopie)); }
    return r;
  }).catch(() => caches.match(e.request.url.split('?')[0]).then((r) => r || caches.match('./'))));
});

self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { b: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.t || 'Buttler', { body: d.b || '', tag: d.tag || undefined, icon: 'icon.png', badge: 'icon.png', data: { url: './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const offen = l.find((c) => c.url.startsWith(self.registration.scope));
    return offen ? offen.focus() : self.clients.openWindow('./');
  }));
});
