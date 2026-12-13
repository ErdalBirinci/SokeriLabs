// The cache name is filled in at build time from a hash of the build output
// (see vite.config.ts). A new build therefore gets a new cache, and the activate
// handler deletes every other one — which is what makes the offline copy roll
// without anyone remembering to edit a version number.
const CACHE = 'sokeri-labs-__BUILD_HASH__'
const BASE = self.registration.scope
const SHELL = [BASE, `${BASE}manifest.webmanifest`, `${BASE}icon.svg`]

// Navigations are network-first so a returning visitor always sees the current HTML;
// the cache is only a fallback offline. Each page is stored under its own path, so a
// visit to privacy.html cannot overwrite the cached home page.
const pageKey = (request) => {
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  return url.href
}

// GitHub Pages has answered with a 0-byte document while the deployment was
// published (scripts/check-publish.mjs tells the deploy to try again). A blank
// page is worse than an old page, so an empty answer is never stored and never
// shown in place of a copy this worker already has.
const isEmpty = (response) => response.headers.get('content-length') === '0'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok && isEmpty(response)) {
            const cache = await caches.open(CACHE)
            const fallback = (await cache.match(pageKey(request))) || (await cache.match(BASE))
            if (fallback) return fallback
            return response
          }
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(pageKey(request), copy))
          }
          return response
        })
        .catch(async () => {
          const cache = await caches.open(CACHE)
          return (await cache.match(pageKey(request))) || (await cache.match(BASE)) || Response.error()
        }),
    )

    return
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && !isEmpty(response)) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
