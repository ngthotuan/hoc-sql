// Bản offline: tải sẵn mọi file của trang vào Cache Storage (service worker public/sw.js đọc từ đó).
// Danh sách file và phiên bản build nằm trong offline-manifest.json (src/integrations/offline.mjs sinh).
import { withBase } from './url';

export interface Manifest {
  version: string;
  files: { p: string; s: number }[];
}
const ASSETS = 'hoc-sql-assets';
const PAGES = 'hoc-sql-pages';
const KEY = 'offline';

export const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'caches' in window;

export function register() {
  if (!supported() || !import.meta.env.PROD) return;
  navigator.serviceWorker.register(withBase('/sw.js'), { scope: withBase('/') }).catch(() => {
    /* không đăng ký được (trình duyệt chặn…): trang vẫn chạy bình thường */
  });
}

export async function manifest(): Promise<Manifest> {
  const res = await fetch(withBase('/offline-manifest.json'), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Không tải được danh sách file (${res.status})`);
  return res.json();
}

/** Phiên bản đã tải offline gần nhất (null nếu chưa tải) */
export function savedVersion(): { version: string; at: string } | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

export const totalBytes = (m: Manifest) => m.files.reduce((a, f) => a + f.s, 0);
export const fmtMB = (b: number) => `${(b / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;

/** Tải mọi file; file _astro đã có trong cache thì bỏ qua (tên có hash, nội dung không đổi). */
export async function download(m: Manifest, onProgress: (done: number, total: number) => void, signal?: AbortSignal) {
  const assets = await caches.open(ASSETS);
  const pages = await caches.open(PAGES);
  const total = totalBytes(m);
  let done = 0;
  const queue = [...m.files];
  const keep = new Set<string>();
  async function worker() {
    for (let f = queue.shift(); f; f = queue.shift()) {
      signal?.throwIfAborted();
      const url = new URL(withBase('/' + f.p), location.href).href;
      const isAsset = f.p.startsWith('_astro/');
      if (isAsset) keep.add(url);
      if (!(isAsset && (await assets.match(url, { ignoreVary: true })))) {
        const res = await fetch(url, { cache: 'no-cache', signal });
        if (!res.ok) throw new Error(`Không tải được ${f.p} (${res.status})`);
        await (isAsset ? assets : pages).put(url, res);
      }
      done += f.s;
      onProgress(done, total);
    }
  }
  // 4 luồng song song: đủ nhanh mà không làm nghẽn mạng yếu
  await Promise.all(Array.from({ length: 4 }, worker));
  // Bỏ file _astro của các bản build cũ, không còn trang nào dùng
  for (const req of await assets.keys()) if (!keep.has(req.url)) await assets.delete(req);
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: m.version, at: new Date().toISOString() }));
  } catch {
    /* bỏ qua */
  }
}

export async function remove() {
  await caches.delete(ASSETS);
  await caches.delete(PAGES);
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* bỏ qua */
  }
}
