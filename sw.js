const CACHE = "weekly-board-v2";
const ASSETS = ["./manifest.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.hostname.endsWith("anthropic.com") ||
      url.hostname.endsWith("github.com") ||
      url.hostname.endsWith("googleapis.com") ||
      url.hostname.endsWith("google.com")) return;

  const isPage = e.request.mode === "navigate" || url.pathname.endsWith(".html");

  if (isPage) {
    // 페이지는 항상 새로 받는다. 실패했을 때만 캐시를 쓴다.
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
