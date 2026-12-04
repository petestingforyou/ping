

const CACHE_NAME = "estrella-v1";

const ARCHIVOS = [
  "/ping/cd/",
  "/ping/cd/index.html",
  "/ping/cd/estilos.css",
  "/ping/cd/app.js",
  "/ping/cd/manifest.json",
  "/ping/cd/iconos/icon-192.png",
  "/ping/cd/iconos/icon-512.png"
];

// Instalación y almacenamiento inicial
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ARCHIVOS);
    })
  );

  self.skipWaiting();
});

// Activación y limpieza de versiones anteriores
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
    })
  );

  self.clients.claim();
});

// Responder utilizando la caché cuando no haya Internet
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok) {
          const copia = response.clone();

          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, copia);
          });
        }

        return response;
      })
      .catch(async () => {
        const guardado = await caches.match(event.request);

        if (guardado) return guardado;

        if (event.request.mode === "navigate") {
          return caches.match("/ping/cd/index.html");
        }

        return new Response("Recurso no disponible sin conexión", {
          status: 503
        });
      })
  );
});
