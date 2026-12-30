/* ============================================================
   SERVICE WORKER — Taller de Pedritoo (independiente)
============================================================ */
const VERSION = "pedritoo-v3";

const SHELL_CACHE = VERSION + "-shell";
const RUNTIME_CACHE = VERSION + "-runtime";

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./script.js",
  "./style.css",
  "./manifest.json"
];

/* ---------- Instalación: precachear shell ---------- */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => {
      return cache.addAll(SHELL_ASSETS).catch((err) => {
        console.warn("[SW] Algunos assets no se pudieron precachear:", err);
      });
    })
  );
  self.skipWaiting();
});

/* ---------- Activación: limpiar cachés viejas ---------- */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      );
    }).then(() => self.clients.claim())
  );
});

/* ---------- Fetch: network-first para datos, cache-first para shell ---------- */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // No interceptar peticiones de Firebase / terceros críticos
  if (
    url.hostname.includes("firebase") ||
    url.hostname.includes("gstatic.com") ||
    url.hostname.includes("googleapis.com") ||
    url.hostname.includes("google.com")
  ) {
    return;
  }

  // Imágenes del catálogo: cache-first con fallback a network
  if (/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp.ok) {
            const clone = resp.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(req, clone));
          }
          return resp;
        }).catch(() => cached);
      })
    );
    return;
  }

  // Shell (HTML/JS/CSS): network-first con fallback a caché
  if (
    req.mode === "navigate" ||
    /\.(html|js|css|json)$/i.test(url.pathname)
  ) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const clone = resp.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, clone));
          }
          return resp;
        })
        .catch(() => {
          return caches.match(req).then((cached) => {
            if (cached) return cached;
            if (req.mode === "navigate") return caches.match("./index.html");
            return new Response("Offline", { status: 503 });
          });
        })
    );
    return;
  }

  // Resto: network con fallback a caché
  event.respondWith(
    fetch(req).catch(() => caches.match(req))
  );
});

/* ---------- Mensajes desde la página ---------- */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});