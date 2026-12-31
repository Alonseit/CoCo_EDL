const CACHE_NAME = 'zerobudget-v0.8.10';

// Archivos estáticos a cachear para modo offline
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting(); // Fuerza la instalación inmediata
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((cache) => cache !== CACHE_NAME)
          .map((cache) => caches.delete(cache))
      );
    })
  );
  self.clients.claim(); // Toma el control de los clientes abiertos sin necesidad de recargar
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Ignorar peticiones a APIs dinámicas (GitHub, divisas y cripto), no-GET o esquemas no HTTP(S)
  if (
    request.method !== 'GET' ||
    !request.url.startsWith('http') ||
    request.url.includes('api.github.com') ||
    request.url.includes('api.frankfurter.app') ||
    request.url.includes('api.coingecko.com')
  ) {
    return;
  }

  // Estrategia Network-First: Intenta ir a la red, si falla (offline), devuelve la caché
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(request))
  );
});
