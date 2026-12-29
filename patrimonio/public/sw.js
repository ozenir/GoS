// Abre sem internet: guarda os arquivos do app (nunca os dados, que ficam no armazenamento do navegador).
// VERSAO e ARQUIVOS são preenchidos por scripts/netlify.mjs.
const VERSAO = 'dev';
const ARQUIVOS = [];
const CACHE = `patrimonio-${VERSAO}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(ARQUIVOS.map((a) => c.add(a)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('patrimonio-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/v1/')) return;
  if (e.request.mode === 'navigate') {
    // Página: sempre a versão publicada mais nova; a guardada só entra sem conexão ou com o servidor desligado.
    const saved = () => caches.match('/');
    e.respondWith(fetch(e.request).then(async (r) => (r.status >= 500 ? (await saved()) || r : r), saved));
  } else {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
  }
});
