// Online: fetch the newest version and save it. Offline or slow: use the saved copy.
const CACHE = "backgammon-v2";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"];
const WAIT_MS = 2500;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("backgammon-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const fresh = fetch(req.url, { cache: "no-cache" }).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(req.url, res.clone());
    return res;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith((async () => {
    const saved = await caches.match(req, { ignoreSearch: true });
    if (!saved) return fresh;
    const timeout = new Promise((resolve) => setTimeout(resolve, WAIT_MS));
    const res = await Promise.race([fresh.catch(() => null), timeout]);
    return res && res.ok ? res : saved;
  })());
});
