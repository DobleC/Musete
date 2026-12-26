const CACHE_NAME = "musete-pwa-v6";

const IS_TAURI_WEBVIEW =
  self.location.hostname === "tauri.localhost" ||
  self.location.protocol === "tauri:" ||
  self.location.protocol === "asset:";

const BASE_PATH = new URL("./", self.location.href).pathname.replace(/\/$/, "");

function withBase(assetPath) {
  return `${BASE_PATH}${assetPath}`;
}

const SUITS = ["oros", "copas", "espadas", "bastos"];
const RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

const CARD_ASSETS = [
  "/cards/reverso.svg",
  ...SUITS.flatMap((suit) => RANKS.map((rank) => `/cards/${suit}_${rank}.svg`)),
];

const FONT_ASSETS = [
  "/fonts/fraunces-latin-wght-normal.woff2",
  "/fonts/source-sans-3-latin-wght-normal.woff2",
  "/fonts/ibm-plex-mono-latin-600-normal.woff2",
];

const CORE_ASSETS = [
  "/index.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/favicon.ico",
  ...FONT_ASSETS,
  ...CARD_ASSETS,
].map(withBase);

self.addEventListener("install", (event) => {
  if (IS_TAURI_WEBVIEW) {
    self.skipWaiting();
    return;
  }
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  if (IS_TAURI_WEBVIEW) {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .then(() => self.registration.unregister())
    );
    return;
  }
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isCacheableStaticResponse(pathname, response) {
  if (!response || response.status !== 200 || response.type !== "basic") {
    return false;
  }
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (
    (pathname.endsWith(".js") ||
      pathname.endsWith(".css") ||
      pathname.endsWith(".svg") ||
      pathname.endsWith(".woff2")) &&
    contentType.includes("text/html")
  ) {
    return false;
  }
  return true;
}

function isImmutableOrStaticAsset(pathname) {
  return (
    pathname.startsWith(withBase("/assets/")) ||
    pathname.startsWith(withBase("/cards/")) ||
    pathname.startsWith(withBase("/fonts/")) ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".ico")
  );
}

function storeInCache(event, request, response) {
  const copy = response.clone();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
  );
}

if (!IS_TAURI_WEBVIEW) {
  self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (
      url.pathname.startsWith(withBase("/ws")) ||
      url.pathname.startsWith(withBase("/api/")) ||
      url.pathname.startsWith(withBase("/privacy")) ||
      url.pathname === withBase("/sw.js")
    ) {
      return;
    }

    const isNavigation = request.mode === "navigate";

    if (!isNavigation && isImmutableOrStaticAsset(url.pathname)) {
      event.respondWith(
        caches.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((response) => {
            if (isCacheableStaticResponse(url.pathname, response)) {
              storeInCache(event, request, response);
            }
            return response;
          });
        })
      );
      return;
    }

    const fetchPromise = isNavigation
      ? fetch(request, { cache: "no-cache" })
      : fetch(request);

    event.respondWith(
      fetchPromise
        .then((response) => {
          if (isCacheableStaticResponse(url.pathname, response)) {
            storeInCache(event, request, response);
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (isNavigation) {
              return caches
                .match(withBase("/index.html"))
                .then((idx) => idx || Response.error());
            }
            return Response.error();
          })
        )
    );
  });
}
