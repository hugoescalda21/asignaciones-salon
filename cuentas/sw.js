// App de Cuentas: guarda lo necesario para abrir rápido. Siempre intenta primero la versión de internet
// (así cada cambio publicado se ve enseguida) y usa la copia guardada solo si no hay conexión.
const CACHE_NAME = 'cuentas-v1';
const ASSETS = ['./', './index.html', './estilo.css', '../cuentas.js', './S-24-S.pdf', './manifest-cuentas.json', './icon-192-cuentas.png', './icon-512-cuentas.png'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('cuentas-') && k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(fetch(req).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
});
