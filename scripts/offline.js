/* global self, VERSION, FILES, caches, URL, fetch, Request */
const prefix = "da-poshlo-ono:" + self.registration.scope + ":";
const cacheName = prefix + VERSION;
const urls = FILES.map((file) => new URL(file, self.registration.scope).href);
const home = new URL("index.html", self.registration.scope).href;
async function ensureShell() {
  const cache = await caches.open(cacheName);
  const present = new Set((await cache.keys()).map((req) => req.url));
  const missing = urls.filter((url) => !present.has(url));
  if (missing.length)
    await cache.addAll(
      missing.map((url) => new Request(url, { cache: "reload" })),
    );
  const saved = new Set((await cache.keys()).map((req) => req.url));
  return urls.every((url) => saved.has(url));
}
self.addEventListener("install", (event) => event.waitUntil(ensureShell()));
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
self.addEventListener("message", (event) => {
  if (event.data !== "check-shell" || !event.ports[0]) return;
  event.waitUntil(
    ensureShell()
      .catch(() => false)
      .then((ok) => event.ports[0].postMessage(ok)),
  );
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const target = new URL(event.request.url);
  if (event.request.mode === "navigate") target.search = "";
  const url = target.href === self.registration.scope ? home : target.href;
  if (!urls.includes(url)) return;
  event.respondWith(
    (async () => {
      const saved = await caches
        .open(cacheName)
        .then((cache) => cache.match(url))
        .catch(() => undefined);
      return saved || fetch(event.request);
    })(),
  );
});
