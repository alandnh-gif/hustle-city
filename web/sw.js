/* Merkt sich das Spiel, damit es schneller startet und auch ohne Internet geht. Neue Version: zuerst das Netz, dann der Speicher. */
const C = 'rustcrown-v10';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('rustcrown-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const merk = r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; };
  if (u.pathname.includes('/daten/')) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(merk))); else e.respondWith(fetch(e.request).then(merk).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
