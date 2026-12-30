/* LUDEX — service worker v0.9.14 fix1
   Prioridad: que la app SIEMPRE abra, con o sin conexión, aunque la red esté "conectada" pero no responda.
   - La portada y los recursos se sirven desde la caché (offline-first); la red solo se usa en segundo plano.
   - Las respuestas con redirección se guardan "limpias": un navegador no puede abrir una navegación con una respuesta redirigida.
   - Recuerda cambiar CACHE_NAME en cada versión para que los usuarios reciban la actualización. */
const CACHE_NAME = "ludex-shell-v0914-fix1";
const CACHE_PREFIX = "ludex-shell-";
const CRITICAL = ["./index.html", "./styles.css", "./app.js", "./data.js", "./account.js", "./sync.js", "./config.js", "./cloud.js", "./marketplace.js", "./marketplace.css", "./manifest.webmanifest"];
const OPTIONAL = ["./assets/logo/helmet-mark.png", "./assets/logo/ludex-logo.png", "./icons/icon-192-v2.png", "./icons/icon-512-v2.png", "./icons/apple-touch-icon-v2.png"];

const timeout = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
async function clean(r) {
  return r.redirected ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r;
}
async function fetchClean(url, ms) {
  const r = await fetch(new Request(url, { cache: "reload" }), { signal: timeout(ms) });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
  return clean(r);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await Promise.all(CRITICAL.map(async (u) => cache.put(u, await fetchClean(u, 25000))));
      await Promise.all(OPTIONAL.map(async (u) => { try { await cache.put(u, await fetchClean(u, 25000)); } catch (_) {} }));
    } catch (e) {
      await caches.delete(CACHE_NAME); // instalación incompleta: no dejar una caché a medias; se conserva la versión anterior
      throw e;
    }
    await self.skipWaiting();
  })());
});
self.addEventListener("message", (event) => { if (event.data === "skip") self.skipWaiting(); });
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Conservar una caché anterior como respaldo: si falta un recurso en la nueva,
    // asset() puede recuperar la última copia funcional antes de recurrir a la red.
    const previous = keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).sort().reverse();
    await Promise.all(previous.slice(1).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function shell(req) {
  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match("./index.html");
  if (hit) return hit;
  try {
    const r = await fetchClean(req.url, 8000);
    cache.put("./index.html", r.clone());
    return r;
  } catch (_) {
    return new Response("LUDEX necesita abrirse una vez con Internet para guardarse en tu teléfono. Inténtalo de nuevo cuando tengas conexión.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}
async function asset(req) {
  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  // Si un recurso falta en la caché actual, reutiliza la última copia anterior antes de ir a red.
  const oldKeys = (await caches.keys()).filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).sort().reverse();
  for (const key of oldKeys) {
    const oldCache = await caches.open(key);
    const oldHit = await oldCache.match(req, { ignoreSearch: true });
    if (oldHit) return oldHit;
  }
  try {
    const r = await fetch(req, { signal: timeout(10000) });
    if (r.ok && r.type === "basic" && !r.redirected) await cache.put(req, r.clone());
    return r;
  } catch (_) {
    return Response.error();
  }
}
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (req.mode === "navigate" && /\.html$/.test(u.pathname) && !/\/index\.html$/.test(u.pathname)) return; // otras páginas (panel, pruebas) van directo a la red
  event.respondWith(req.mode === "navigate" ? shell(req) : asset(req));
});
