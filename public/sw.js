// Cache only first-party public static assets. Never cache authenticated routes,
// arbitrary same-origin API responses, auth pages or HTML app documents.
const CACHE_PREFIX = "spl-leadx-static-";
const CACHE_NAME = CACHE_PREFIX + "v2";
const APP_SHELL = [
  "/offline.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/spl-leadx-icon-192.png",
  "/icons/spl-leadx-icon-512.png"
];

function privateRoute(path) {
  return /^\/(?:app|admin|staff|api|login|register|partner-login|verify-email|forgot-password|reset-password|security)(?:\/|$)/.test(path);
}

function publicStatic(request, url) {
  if (url.search) return false;
  if (APP_SHELL.includes(url.pathname)) return true;
  // Vite emits content-hashed static bundles; do not cache requests for
  // unrelated resources or same-origin responses with unknown contents.
  return url.pathname.startsWith("/assets/") &&
    ["script", "style", "font", "image"].includes(request.destination);
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then((cache) => cache.addAll(APP_SHELL))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((names) =>
    Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)))
  ).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || privateRoute(url.pathname)) return;
  if (request.mode === "navigate") {
    // No navigated HTML is inserted into Cache Storage.
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match("/offline.html")) || Response.error();
    }));
    return;
  }
  if (!publicStatic(request, url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === "basic" &&
        !/text\/html/i.test(response.headers.get("content-type") || "") &&
        !/\b(?:no-store|private)\b/i.test(response.headers.get("cache-control") || "")) {
      // For static assets only. A storage quota failure must not fail navigation.
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  })());
});
