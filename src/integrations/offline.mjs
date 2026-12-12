// Sau khi build: liệt kê mọi file trong dist vào offline-manifest.json (để nút "Tải về để học offline"
// tải sẵn), và ghi phiên bản build vào sw.js để trình duyệt nhận service worker mới sau mỗi lần deploy.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SKIP = new Set(['sw.js', 'offline-manifest.json', 'sitemap.xml']);

export default function offline() {
  return {
    name: 'hoc-sql-offline',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = [];
        const walk = (d) => {
          for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const full = path.join(d, e.name);
            if (e.isDirectory()) walk(full);
            else files.push(path.relative(root, full).split(path.sep).join('/'));
          }
        };
        walk(root);
        const hash = crypto.createHash('sha256');
        const list = files
          .filter((f) => !SKIP.has(f))
          .sort()
          .map((f) => {
            const buf = fs.readFileSync(path.join(root, f));
            hash.update(f).update(buf);
            // Trang: "basics/02-select/index.html" → "basics/02-select/" (đường dẫn người học mở)
            const p = f === 'index.html' ? '' : f.endsWith('/index.html') ? f.slice(0, -'index.html'.length) : f;
            return { p, s: buf.length };
          });
        const version = hash.digest('hex').slice(0, 12);
        fs.writeFileSync(path.join(root, 'offline-manifest.json'), JSON.stringify({ version, files: list }));
        const sw = path.join(root, 'sw.js');
        fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('__BUILD_VERSION__', version));
        const mb = (list.reduce((a, f) => a + f.s, 0) / 1e6).toFixed(1);
        logger.info(`offline-manifest.json: ${list.length} file, ${mb} MB, phiên bản ${version}`);
      },
    },
  };
}
