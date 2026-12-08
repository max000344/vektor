const cacheName = 'vektor-shell-apricot-1'
const files = ['./','./index.html','./style.css','./model.js','./app.js','./views.js','./controls.js']
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName)
  await cache.addAll(files.map(path => new Request(path,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key !== cacheName && key.startsWith('vektor-shell-')) await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(cacheName)
    const key = event.request.mode === 'navigate' ? new URL('./index.html', self.registration.scope) : event.request
    return (await cache.match(key)) || Response.error()
  }))
})
