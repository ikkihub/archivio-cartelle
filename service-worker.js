
const CACHE_NAME = "grande-gioco-offline-v2";

const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./service-worker.js",
  "./ocr/tesseract.min.js",
  "./ocr/worker.min.js",
  "./ocr/lang/eng.traineddata",
  "./ocr/core/tesseract-core.wasm.js",
  "./ocr/core/tesseract-core-simd.wasm.js",
  "./ocr/core/tesseract-core-lstm.wasm.js",
  "./ocr/core/tesseract-core-simd-lstm.wasm.js",
  "./ocr/core/tesseract-core.wasm",
  "./ocr/core/tesseract-core-simd.wasm",
  "./ocr/core/tesseract-core-lstm.wasm",
  "./ocr/core/tesseract-core-simd-lstm.wasm"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(FILES.map(async file => {
      try {
        const response = await fetch(file);
        if (!response.ok) throw new Error(file);
        await cache.put(file, response);
      } catch (error) {
        console.warn("File non disponibile:", file);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => k.startsWith("grande-gioco-") && k !== CACHE_NAME)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);
    if (cached) return cached;

    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    } catch {
      return new Response("Risorsa non disponibile offline", {
        status: 503
      });
    }
  })());
});
