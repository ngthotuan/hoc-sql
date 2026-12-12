// Service worker của Học SQL. Không có framework, không precache lúc cài đặt.
//  - _astro/* (tên file có hash, không bao giờ đổi nội dung): lấy từ cache trước, chưa có thì tải rồi giữ lại.
//    Nhờ vậy engine PostgreSQL (~5 MB) và SQLite chỉ tải một lần.
//  - Mọi file khác (trang HTML, dataset, chỉ mục tìm kiếm…): lấy từ mạng trước như bình thường,
//    giữ một bản trong cache; mất mạng thì dùng bản đó.
//  - Nút "Tải về để học offline" ở trang chủ ghi thẳng vào hai cache này (xem src/lib/offline.ts).
// Phiên bản build (ghi lúc build bởi src/integrations/offline.mjs) chỉ để trình duyệt nhận ra sw.js đã đổi.
const VERSION = '__BUILD_VERSION__';
const ASSETS = 'hoc-sql-assets';
const PAGES = 'hoc-sql-pages';
const SCOPE = new URL(self.registration.scope);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const isAsset = (url) => url.pathname.startsWith(SCOPE.pathname + '_astro/');

async function cacheFirst(req) {
  const cache = await caches.open(ASSETS);
  // ignoreVary: font và module script gửi kèm Origin; bản đã lưu (tải không có Origin) vẫn dùng được
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function networkFirst(req, isPage) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
    if (hit) return hit;
    if (isPage) return offlinePage();
    throw err;
  }
}

function offlinePage() {
  const home = SCOPE.pathname;
  const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Đang không có mạng | Học SQL</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:36rem;margin:3rem auto;padding:0 1rem;color:#18212f;background:#f1f4f8}
@media (prefers-color-scheme:dark){body{color:#e6ebf1;background:#10161f}a{color:#8fb0ff}}</style>
<h1>Đang không có mạng</h1>
<p>Trang này chưa được lưu trên máy nên chưa mở được khi offline. Các trang bạn đã mở trước đó vẫn xem được.</p>
<p>Để học hoàn toàn không cần mạng, khi có mạng hãy vào <a href="${home}">trang chủ</a> và bấm “Tải về để học offline”.</p></html>`;
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (isAsset(url)) e.respondWith(cacheFirst(req));
  else e.respondWith(networkFirst(req, req.mode === 'navigate'));
});

// Cho trang hỏi phiên bản service worker đang chạy
self.addEventListener('message', (e) => {
  if (e.data === 'version') e.source?.postMessage({ version: VERSION });
});
