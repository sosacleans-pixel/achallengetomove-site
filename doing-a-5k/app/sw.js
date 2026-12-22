importScripts("./js/fe/push-sw.js"); // Follow-Up Engine reminders (push). Harmless until a person turns them on.
const CACHE = "doing-a-5k-v30-step5-bolt3-logos2";
const ASSETS = [
  "./js/fe/adapter.js",
  "./js/fe/api.js",
  "./js/fe/apps-copy.json",
  "./js/fe/apps.json",
  "./js/fe/boot.js",
  "./js/fe/card.js",
  "./js/fe/copy.en.json",
  "./js/fe/copy.es.json",
  "./js/fe/copy.js",
  "./js/fe/engine.js",
  "./js/fe/main.js",
  "./js/fe/push-sw.js",
  "./js/fe/push.js",
  "./js/fe/strings.js",
  "./js/fe/sync.js",
  "./js/fe/ui.js",
  "./js/fe/util.js",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./",
  "./index.html",
  "./css/app.css",
  "./js/app.js",
  "./js/plan.js",
  "./js/halfPlan.js",
  "./js/coachData.js",
  "./js/coachStrength.js",
  "./js/storage.js",
  "./js/timer.js",
  "./js/strength.js",
  "./js/strength-timer.js",
  "./manifest.webmanifest",
  "./css/ladder.css",
  "./css/brand-v3.css",
  "./fonts/barlow-condensed-900-italic-latin.woff2",
  "./fonts/barlow-400-latin.woff2",
  "./fonts/barlow-600-latin.woff2",
  "./fonts/barlow-700-latin.woff2",
  "./js/ladder/ui.js",
  "./js/ladder/engine.js",
  "./js/ladder/scheduler.js",
  "./js/ladder/checkout.js",
  "./js/ladder/dates.js",
  "./js/ladder/gifts.js",
  "./js/ladder/config.js",
  "./js/ladder/copy.js",
  "./js/ladder/server.js",
  "./js/ladder/net.js",
  "./data/outline/index.json",
  "./data/outline/walk-to-5k-2x.json",
  "./data/outline/walk-to-5k-3x.json",
  "./data/outline/walk-to-5k-4x.json",
  "./data/outline/walk-to-5k-5x.json",
  "./data/outline/5k-faster-2x.json",
  "./data/outline/5k-faster-3x.json",
  "./data/outline/5k-faster-4x.json",
  "./data/outline/5k-faster-5x.json",
  "./data/outline/10k-2x.json",
  "./data/outline/10k-3x.json",
  "./data/outline/10k-4x.json",
  "./data/outline/10k-5x.json",
  "/styles.css",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/* Cache only this app's own public files, only good answers. Paid plan files never pass through here: they come from
 * the ladder-plan function on supabase.co (another origin, ignored below) and live only in the signed-in user's own
 * browser storage. Anything that carries an Authorization header is also left alone. */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/doing-a-5k/app/")) return;
  if (req.headers.has("authorization")) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
