const CACHE_NAME = "nirman-zone-v3";
const urlsToCache = ["/", "/index.html", "/manifest.json", "/logo.jpg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : null))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);

  // একই ডোমেইনের JS, CSS, ছবি ইত্যাদি ক্যাশ-ফার্স্ট বা নেটওয়ার্ক-ফার্স্ট হিসেবে সেভ করবে
  if (reqUrl.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request).then((cachedRes) => {
        const fetchPromise = fetch(event.request)
          .then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              const resClone = networkRes.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, resClone);
              });
            }
            return networkRes;
          })
          .catch(() => cachedRes);

        return cachedRes || fetchPromise;
      })
    );
  }
});
