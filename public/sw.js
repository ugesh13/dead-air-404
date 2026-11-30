// Harrow Point Relay service worker: keeps the station reachable offline.
// Pages are network-first (so the live 404 status is always what you see
// online); the shell and stills are cached for when the signal drops.
const VERSION = "hpr-v5";
const LOST = "/__lost-signal"; // any unknown path; cached as the offline 404 page
const SHELL = [
  "/", "/about", "/log", "/privacy", "/favicon.svg",
  "/assets/css/station.css?v=6",
  "/assets/js/dead-air.js?v=6", "/assets/js/freq.js", "/assets/js/fragments.js", "/assets/js/sound.js", "/assets/js/lobby.js?v=6", "/assets/js/i18n.js",
  "/assets/fonts/bebas-neue.woff2", "/assets/fonts/special-elite.woff2",
  "/assets/img/beat-1.webp", "/assets/img/beat-2.webp", "/assets/img/beat-3.webp",
  "/assets/img/beat-4.webp", "/assets/img/beat-5.webp", "/assets/img/beat-6.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // "reload" skips the HTTP cache, so a new version never precaches old files.
    await cache.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
    const lost = await fetch(LOST); // answers 404 on purpose
    await cache.put(LOST, lost);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/assets/video/")) return; // range requests: let the network handle them

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => (await caches.match(req, { ignoreSearch: true })) || caches.match(LOST))
    );
    return;
  }

  event.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && url.pathname.startsWith("/assets/")) {
      const cache = await caches.open(VERSION);
      cache.put(req, res.clone());
    }
    return res;
  })());
});
