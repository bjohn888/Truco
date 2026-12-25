const CACHE = 'truco-v2';
const ARQUIVOS = ['./', 'index.html', 'icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('truco-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Com internet, abre a versão mais nova. Sem internet (ou lenta), abre a que está salva.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const salvo = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request.url, { cache: 'no-cache' }).then(r => {
      if (r.ok) c.put(e.request, r.clone());
      return r.ok || !salvo ? r : salvo;
    });
    if (!salvo) return rede;
    e.waitUntil(rede.catch(() => {}));
    const espera = new Promise(ok => setTimeout(() => ok(salvo), 2500));
    return Promise.race([rede.catch(() => salvo), espera]);
  })());
});
