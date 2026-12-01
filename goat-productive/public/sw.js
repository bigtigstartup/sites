/*
  SERVICE WORKER (deixa o app instalável e funcionando sem internet)
  - Página principal (index.html): tenta a internet primeiro; sem internet, usa a cópia guardada.
  - Arquivos do app (JS, CSS, ícones): usa a cópia guardada; se não tiver, baixa e guarda.
  Seus DADOS não passam por aqui: eles ficam no banco do navegador.
*/
const CACHE = 'goat-v1'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './icone-192.png'])))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  // Apaga caches de versões antigas
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))))
  self.clients.claim()
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone()
          caches.open(CACHE).then((c) => c.put('./index.html', copia))
          return res
        })
        .catch(() => caches.match('./index.html')),
    )
    return
  }

  e.respondWith(
    caches.match(req).then(
      (guardado) =>
        guardado ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copia = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copia))
          }
          return res
        }),
    ),
  )
})
