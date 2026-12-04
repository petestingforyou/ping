
const CACHE_NAME = "estrella-cache-v1";

const ARCHIVOS = [
    "/ping/cd/",
    "/ping/cd/index.html",
    "/ping/cd/estilos.css",
    "/ping/cd/app.js",
    "/ping/cd/manifest.json",
    "/ping/cd/iconos/icon-192.png",
    "/ping/cd/iconos/icon-512.png"
];

// Instalar y guardar los archivos principales
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(ARCHIVOS);
        })
    );

    self.skipWaiting();
});

// Activar y limpiar versiones anteriores de Estrella
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("estrella-cache-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );
        })
    );

    self.clients.claim();
});

// Cargar desde Internet y utilizar la caché si no hay conexión
self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        (async () => {
            try {
                const respuesta = await fetch(event.request);

                if (respuesta.ok && respuesta.status === 200) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(
                        event.request,
                        respuesta.clone()
                    );
                }

                return respuesta;

            } catch (error) {
                const guardado = await caches.match(event.request);

                if (guardado) {
                    return guardado;
                }

                if (event.request.mode === "navigate") {
                    const inicio = await caches.match(
                        "/ping/cd/index.html"
                    );

                    if (inicio) return inicio;
                }

                return new Response(
                    "Recurso no disponible sin conexión",
                    { status: 503 }
                );
            }
        })()
    );
});
