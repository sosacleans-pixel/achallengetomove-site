importScripts("./js/fe/push-sw.js"); // Follow-Up Engine reminders (push). Harmless until a person turns them on.
/* Service worker for the 5K to Half Marathon app. Network first, so a change to sales.js (the sales switch) or the app
   always reaches people on their next visit; the cache is only for opening offline. The plan file is fetched from the
   server by the app (a different origin) and is not handled here. */
const CACHE = "half-marathon-v6-step5-bolt3-roadlogo1";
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
  "./",
  "./index.html",
  "./css/app.css",
  "./css/fonts.css",
  "./css/brand-v3.css",
  "./fonts/instrument-serif-400-italic-latin.woff2",
  "./fonts/instrument-serif-400-latin.woff2",
  "./fonts/instrument-sans-var-latin.woff2",
  "./fonts/anton-400-latin.woff2",
  "./fonts/lato-400-latin.woff2",
  "./fonts/lato-700-latin.woff2",
  "./fonts/lato-900-latin.woff2",
  "./js/sales.js",
  "./js/main.js",
  "./js/app.js",
  "./js/access.js",
  "./js/access-ui.js",
  "./js/i18n.js",
  "./js/schedule.js",
  "./js/halfPlan.js",
  "./js/coachData.js",
  "./js/coachStrength.js",
  "./js/storage.js",
  "./js/timer.js",
  "./js/strength-timer.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "/styles.css",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/5k-to-half-marathon/app/") && url.pathname !== "/styles.css") return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
