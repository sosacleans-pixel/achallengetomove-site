importScripts("./js/fe/push-sw.js"); // Follow-Up Engine reminders (push). Harmless until a person turns them on.
const CACHE = "wf-plan-cache-v12-step5-bolt3-logos3";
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
  "./css/brand-v3.css",
  "./fonts/gloock-400-latin.woff2",
  "./fonts/dm-sans-var-latin.woff2",
  "./js/app.js",
  "./js/storage.js",
  "./js/gate.js",
  "./js/net.js",
  "./js/calories.js",
  "./js/foodList.js",
  "./js/compliance.js",
  "./js/meals.js",
  "./js/mealTime.js",
  "./js/masterFood.js",
  "./js/planGenerator.js",
  "./js/grocery.js",
  "./js/eatChipsUi.js",
  "./js/macroGroups.js",
  "./js/macroPickerUi.js",
  "./js/clearKitchen.js",
  "./js/grocery-links.js",
  "./js/grocerySheet.js",
  "./manifest.webmanifest",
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

/* Only this app's own public files are cached, and only good answers. Content (guide, food database, meals) comes from
 * the wf-content function on supabase.co after sign-in: it is a POST on another origin, never handled here, and it
 * lives only in the signed-in user's own browser storage. Any request carrying an Authorization header, any other
 * origin and anything under /auth/ is left alone. */
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has("authorization")) return;
  if (url.pathname.includes("/auth/") || url.pathname.includes("/functions/")) return;
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetched;
    })
  );
});
