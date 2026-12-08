// Service Worker: sorgt dafür, dass Sudoku auch ohne Internet startet.
// Bei jedem Update der App: VERSION hochzählen (z. B. 'sudoku-v2').
const VERSION = 'sudoku-v3';
const DATEIEN = ['./', './index.html', './manifest.webmanifest', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Erst Netz (max. 3 Sekunden), sonst die gespeicherte Kopie
const mitZeitlimit = (p, ms) => new Promise((ok, fehler) => {
  const t = setTimeout(() => fehler(new Error('Zeitlimit')), ms);
  p.then(r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); fehler(e); });
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    mitZeitlimit(fetch(e.request), 3000)
      .then(antwort => {
        if (antwort.ok) { const kopie = antwort.clone(); caches.open(VERSION).then(c => c.put(e.request, kopie)); }
        return antwort;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
