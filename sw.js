/* Guarda la aplicación para abrirla sin conexión. Con conexión, siempre pide primero la última versión. */
const CAJA = 'cpbv-1', BASE = ['./', 'manifest.webmanifest', 'iconos/icono-192.png', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('cpbv-') && k !== CAJA).map(k => caches.delete(k)))).then(() => clients.claim())));
const guarda = (q, r) => { if (r && (r.ok || r.type === 'opaque')) { const k = r.clone(); caches.open(CAJA).then(c => c.put(q, k)); } return r; };
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || u.origin === location.origin && /\/(vendor|iconos)\//.test(u.pathname)) return e.respondWith(caches.match(q).then(r => r || fetch(q).then(x => guarda(q, x))));
  if (u.origin === location.origin) { const llave = q.mode === 'navigate' ? './' : q; e.respondWith(fetch(q.url, { cache: 'no-cache' }).then(r => guarda(llave, r)).catch(() => caches.match(llave))); }
});
