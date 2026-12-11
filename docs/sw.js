// Service worker: caches the app shell so it opens quickly, and shows reminder notifications.
// API requests always go to the network (your data lives on the server on your computer).
const CACHE = 'ielts-coach-v3:' + self.registration.scope;
const SHELL = ['./', 'index.html', 'css/app.css', 'css/refresh.css', 'fonts/manrope.woff2', 'fonts/newsreader.woff2', 'images/study-desk.webp', 'js/app.js', 'js/api.js', 'js/ui.js', 'js/speech.js', 'js/tasks.js', 'icon.svg', 'manifest.webmanifest'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k === 'ielts-coach-v2' || (k.startsWith('ielts-coach-') && k.endsWith(':' + self.registration.scope) && k !== CACHE)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(e.request, { cache: 'no-cache' });
      if (response.ok) {
        try { await cache.put(e.request, response.clone()); } catch { /* Serve the response if storage is unavailable. */ }
      }
      return response;
    } catch {
      const saved = await cache.match(e.request);
      if (saved) return saved;
      if (e.request.mode === 'navigate') {
        const shell = await cache.match(new URL('index.html', self.registration.scope));
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const link = e.notification.data?.link || '#/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { c.navigate?.(new URL(link, self.registration.scope).href); return c.focus(); } }
    return self.clients.openWindow(new URL(link, self.registration.scope).href);
  }));
});
