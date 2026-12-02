// Guarda o app no aparelho para funcionar sem internet (o sinal no evento costuma ser ruim).
// Ao publicar uma versão nova, troque o número abaixo.
const CACHE = 'ccxp26-mapa-v5';
const CORE = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/data.js', 'js/app.js', 'manifest.webmanifest', 'assets/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url); const same = url.origin === location.origin;
  // Sala ao vivo (banco em tempo real) e qualquer outro domínio que não seja o dos logos: não mexe.
  if ((req.headers.get('accept') || '').includes('text/event-stream') || url.pathname.includes('/__rtdb/')) return;
  if (!same && url.hostname !== 'www.google.com' && !url.hostname.endsWith('.gstatic.com')) return;
  // Arquivos do app: responde do cache na hora e atualiza em segundo plano.
  // Logos (outro domínio): tenta a rede e guarda o que conseguir, para rever offline.
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreSearch: same });
    const net = fetch(req, same ? { cache: 'no-cache' } : undefined).then((res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; });
    if (hit) { net.catch(() => {}); return hit; }
    return net.catch(() => (req.mode === 'navigate' ? cache.match('index.html') : Response.error()));
  }));
});
