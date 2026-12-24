self.FE_ICON = self.registration.scope + "icons/75-adaptive-192.png";
importScripts("./js/fe/push-sw.js"); // Follow-Up Engine reminders (push). Harmless until a person turns them on.
const CACHE = "seventy-five-v18-step5-bolt3-aligned75";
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
  "./css/brand-v3.css",
  "./fonts/archivo-var-latin.woff2",
  "./fonts/archivo-900-w125-latin.woff2",
  "./js/app.js",
  "./js/storage.js",
  "./js/dates.js",
  "./js/tasks.js",
  "./js/photos.js",
  "./js/workouts.js",
  "./js/rules.js",
  "./js/program.js",
  "./js/completion-card.js",
  "./js/i18n.js",
  "./js/readiness.js",
  "./js/sales.js",
  "./js/access.js",
  "./js/access-ui.js",
  "./css/fonts.css",
  "./fonts/anton-400-latin.woff2",
  "./fonts/lato-400-latin.woff2",
  "./fonts/lato-700-latin.woff2",
  "./fonts/lato-900-latin.woff2",
  "../../js/health-ack.js",
  "./manifest.webmanifest",
  "./icons/75-all-in.svg",
  "./icons/75-all-in-180.png",
  "./icons/75-all-in-192.png",
  "./icons/75-all-in-512.png",
  "./icons/75-adaptive.svg",
  "./icons/75-adaptive-180.png",
  "./icons/75-adaptive-192.png",
  "./icons/75-adaptive-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network first, so a safety or legal update shows up on the next load. The cache is only the offline fallback.
// Only this site's own files are handled; nothing else is requested or stored.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (!request.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
