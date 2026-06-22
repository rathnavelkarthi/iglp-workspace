/**
 * LAMS Workspace — Service Worker
 * Strategy:
 *   /_next/static/** → Cache-first (content-addressed, safe to cache forever)
 *   /api/**          → Network-only (always fresh)
 *   navigation       → Network-first, fallback to cache, then offline shell
 *   everything else  → Stale-while-revalidate
 */

const CACHE_VERSION = "iglp-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGE_CACHE = `${CACHE_VERSION}-pages`;

// Pages to pre-cache on install (app shell)
const PRECACHE_PAGES = ["/login", "/app", "/admin"];

// ─── Install ──────────────────────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      .then((cache) =>
        // best-effort: some pages need auth so they may fail
        Promise.allSettled(PRECACHE_PAGES.map((url) => cache.add(url)))
      )
      .then(() => self.skipWaiting())
  );
});

// ─── Activate ─────────────────────────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("iglp-") && k !== STATIC_CACHE && k !== PAGE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ─── Fetch ────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin GET requests
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // API routes — always network, never cache
  if (url.pathname.startsWith("/api/")) {
    return; // let browser handle normally
  }

  // Next.js static chunks — cache-first (they're content-addressed with hash)
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Static public assets — cache-first
  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/favicon.ico" ||
    url.pathname.match(/\.(png|jpg|jpeg|gif|svg|webp|woff2?|ttf)$/)
  ) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Navigation requests — network-first, fallback to cached page, then offline shell
  if (request.mode === "navigate") {
    event.respondWith(networkFirstNav(request));
    return;
  }

  // Everything else — stale-while-revalidate
  event.respondWith(staleWhileRevalidate(request, PAGE_CACHE));
});

// ─── Strategies ───────────────────────────────────────────────────────────────

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("Offline", { status: 503 });
  }
}

async function networkFirstNav(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(PAGE_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    // Try exact cached URL first
    const cached = await caches.match(request);
    if (cached) return cached;

    // Try the closest parent page
    const url = new URL(request.url);
    const segments = url.pathname.split("/").filter(Boolean);
    while (segments.length > 0) {
      segments.pop();
      const fallback = await caches.match("/" + segments.join("/"));
      if (fallback) return fallback;
    }

    // Last resort: offline shell
    return offlineShell();
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  return cached ?? fetchPromise;
}

function offlineShell() {
  return new Response(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Offline · LAMS Workspace</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{min-height:100dvh;display:flex;align-items:center;justify-content:center;
      background:#071e3d;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:2rem}
    .dot{width:10px;height:10px;border-radius:50%;background:#10b981;
      box-shadow:0 0 12px #10b981;margin:0 auto 1.5rem}
    h1{font-size:1.5rem;font-weight:500;margin-bottom:.5rem}
    p{font-size:.9rem;color:rgba(255,255,255,.55);margin-bottom:1.5rem}
    button{background:#059669;color:#fff;border:none;padding:.625rem 1.25rem;
      border-radius:.375rem;font-size:.875rem;cursor:pointer}
    button:hover{background:#047857}
  </style>
</head>
<body>
  <div>
    <div class="dot"></div>
    <h1>You're offline</h1>
    <p>Check your connection and try again.</p>
    <button onclick="location.reload()">Retry</button>
  </div>
</body>
</html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
