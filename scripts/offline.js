/* global self, VERSION, FILES, caches, URL, fetch */
const prefix = "da-poshlo-ono:" + self.registration.scope + ":";
const cacheName = prefix + VERSION;
const urls = FILES.map((file) => new URL(file, self.registration.scope).href);
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(urls))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url =
    event.request.url === self.registration.scope
      ? new URL("index.html", self.registration.scope).href
      : event.request.url;
  if (!urls.includes(url)) return;
  event.respondWith(
    caches
      .open(cacheName)
      .then(async (cache) => (await cache.match(url)) || fetch(event.request)),
  );
});
