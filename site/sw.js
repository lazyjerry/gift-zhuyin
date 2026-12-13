// Service worker：讓工具可安裝、離線可用。只快取網站本身的靜態檔，不碰使用者輸入。
// 檔案沒有內容雜湊，所以一律 Network First：上線時拿最新版並更新快取，離線時才回快取。
// 新增或改名靜態檔時，更新 PRECACHE 並調高 VERSION。
const VERSION = "3";
const CACHE = `gift-zhuyin-${VERSION}`;
const PRECACHE = [
  "/",
  "/install",
  "/app.js",
  "/config.js",
  "/lib/labels.js",
  "/install.js",
  "/app.css",
  "/lib/initials.js",
  "/jerry-ui.css",
  "/jerry-ui.js",
  "/jerry.png",
  "/data/initials-dict.txt",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/favicon-32.png",
];
// Pages 會把 /index.html、/install.html 轉到不帶副檔名的網址，頁面一律用轉址後的路徑當快取鍵。
const PAGE_ALIASES = { "/index.html": "/", "/install.html": "/install" };
// precache 時的請求沒有 Origin 等標頭；回應若帶 Vary 會讓之後的 module script 請求比對不到。
const MATCH = { ignoreSearch: true, ignoreVary: true };

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("gift-zhuyin-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const path = new URL(request.url).pathname;
  const key = request.mode === "navigate" ? PAGE_ALIASES[path] ?? path : request;
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) (await caches.open(CACHE)).put(key, response.clone());
    return response;
  } catch {
    const fallback = request.mode === "navigate" ? await caches.match("/", MATCH) : undefined;
    return (await caches.match(key, MATCH)) ?? fallback ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(request));
});
