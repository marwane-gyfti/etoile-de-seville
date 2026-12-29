// Modèle du service worker. VERSION et FICHIERS sont remplis par scripts/precache.mjs.
const VERSION = '__VERSION__'
const FICHIERS = __FICHIERS__
const PREFIXE = 'etoile-de-seville:'
const CACHE = PREFIXE + VERSION
const absolue = (u) => new URL(u, self.registration.scope).href

async function installer() {
  const cache = await caches.open(CACHE)
  await Promise.all(FICHIERS.map(async ({ url, hash }) => {
    const r = await fetch(absolue(url), { cache: 'reload' })
    const corps = await r.arrayBuffer()
    const recu = [...new Uint8Array(await crypto.subtle.digest('SHA-256', corps))].map((x) => x.toString(16).padStart(2, '0')).join('')
    // Un seul fichier absent ou périmé, et toute l'installation est refusée : l'ancienne version reste.
    if (!r.ok || recu !== hash) throw new Error('Fichier inattendu : ' + url)
    await cache.put(absolue(url), new Response(corps, { headers: { 'content-type': r.headers.get('content-type') || '' } }))
  }))
}
self.addEventListener('install', (e) => e.waitUntil(installer()))
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIXE) && k !== CACHE) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('message', (e) => { if (e.data === 'installer') self.skipWaiting() })
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  e.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const cle = request.mode === 'navigate' ? absolue('index.html') : request.url
    return (await cache.match(cle, { ignoreSearch: true })) || fetch(request)
  })())
})
