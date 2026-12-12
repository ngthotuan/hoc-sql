// Chạy lại mọi khung <MySQL> của lộ trình mysql trên MySQL thật (Docker) và so với kết quả mẫu trong bài.
//   node scripts/check-mysql-lessons.mjs              mọi bài
//   node scripts/check-mysql-lessons.mjs 06 13        chỉ các bài này
//   node scripts/check-mysql-lessons.mjs --diff       in khác biệt đầy đủ
//
// Mỗi bài bắt đầu từ shop sạch; các khung chạy nối tiếp theo thứ tự trong bài, mỗi khung một phiên client
// (như cách lấy kết quả mẫu bằng scripts/sql.mjs --mysql), nên bảng/index khung trước tạo vẫn còn ở khung sau.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cleanMysqlOutput } from './lib/mysql-output.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'src/content/lessons/mysql');
const container = process.env.HOC_MYSQL ?? 'hoc-mysql';
const args = process.argv.slice(2);
const showDiff = args.includes('--diff');
const only = args.filter((a) => !a.startsWith('--'));

function client(sql, { user = 'root', password = 'hocsql', db = 'shop' } = {}) {
  const r = spawnSync(
    'docker',
    ['exec', '-i', container, 'sh', '-c', `mysql -u${user} -p'${password}' --default-character-set=utf8mb4 --table -vv --show-warnings --force ${db} 2>&1`],
    { input: sql, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
  );
  if (r.error) throw r.error;
  return r.stdout;
}

/** Bỏ phần mysql -vv in lại câu lệnh (giữa hai dòng "--------------"), dòng trống thừa,
 *  "Database changed" (chỉ in khi gõ tay) và Note 1003 của EXPLAIN (câu đã viết lại, bài không in). */
function normalize(text, estimate = false) {
  const lines = cleanMysqlOutput(text).split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === '--------------') {
      i++;
      while (i < lines.length && lines[i] !== '--------------') i++;
      continue;
    }
    if (lines[i] === 'Database changed' || lines[i].startsWith('Note (Code 1003):')) continue;
    out.push(lines[i].replace(/\s+$/, ''));
  }
  return (estimate ? maskEstimates(out) : out).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** check="estimate": thay giá trị cột rows, filtered của mọi bảng EXPLAIN bằng "~". */
function maskEstimates(lines) {
  let cols = [];
  return lines.map((l) => {
    if (!l.startsWith('|')) return l;
    const cells = l.slice(1, -1).split('|');
    if (cells.some((c) => c.trim() === 'rows')) {
      cols = cells.map((c, i) => (['rows', 'filtered'].includes(c.trim()) ? i : -1)).filter((i) => i >= 0);
      return l;
    }
    return '|' + cells.map((c, i) => (cols.includes(i) && /^\s*[\d.]+\s*$/.test(c) ? ' ~ ' : c)).join('|') + '|';
  }).map((l) => (/^\+[-+]+\+$/.test(l) ? '+-+' : l)).map((l) => (l.startsWith('|') ? l.replace(/ +/g, ' ') : l));
}

function blocks(file) {
  const src = fs.readFileSync(file, 'utf8');
  return [...src.matchAll(/<MySQL([^>]*)>([\s\S]*?)<\/MySQL>/g)].map((m) => {
    const attrs = m[1];
    const sql = /```sql[^\n]*\n([\s\S]*?)```/.exec(m[2])?.[1] ?? '';
    const expected = /```text[^\n]*\n([\s\S]*?)```/.exec(m[2])?.[1];
    const title = /title="([^"]*)"/.exec(attrs)?.[1] ?? '';
    const line = src.slice(0, m.index).split('\n').length;
    const check = /check="(\w+)"/.exec(attrs)?.[1];
    return { sql, expected, title, line, check };
  });
}

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.mdx') && (!only.length || only.some((o) => f.startsWith(o)))).sort();
let bad = 0;
let total = 0;
let skipped = 0;
for (const f of files) {
  const text = fs.readFileSync(path.join(DIR, f), 'utf8');
  // Dataset: shop, cộng mọi file datasets/*.mysql.sql mà bài nhắc tới (link tải hoặc lệnh docker cp/nạp)
  const known = new Set(fs.readdirSync(path.join(ROOT, 'public/datasets')));
  const extra = new Set([...text.matchAll(/\b([\w-]+\.mysql\.sql)\b/g)].map((m) => m[1]).filter((x) => known.has(x) && x !== 'shop.mysql.sql'));
  const seeds = ['shop.mysql.sql', ...extra];
  const seed = seeds.map((s) => fs.readFileSync(path.join(ROOT, 'public/datasets', s), 'utf8')).join('\n');
  const load = (create) => {
    const r = spawnSync('docker', ['exec', '-i', container, 'sh', '-c', `mysql -uroot -phocsql --default-character-set=utf8mb4 2>&1`], {
      input: `${create ? 'DROP DATABASE IF EXISTS shop; CREATE DATABASE shop; ' : ''}USE shop;\n${seed}`,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    if (r.status !== 0) throw new Error(`Không nạp được dataset vào container "${container}":\n${r.stdout}`);
  };
  const list = blocks(path.join(DIR, f));
  // Bài cài đặt: khung đầu tự tạo database shop, người học nạp dữ liệu bằng lệnh docker ngay sau đó
  const createsShop = /^\s*CREATE DATABASE shop;\s*$/.test(list[0]?.sql ?? '');
  client('DROP DATABASE IF EXISTS shop; DROP DATABASE IF EXISTS shop2;', { db: '' });
  if (!createsShop) load(true);
  const passwords = {};
  for (const [n, b] of list.entries()) {
    if (b.expected === undefined) continue;
    total++;
    if (b.check === 'skip') {
      skipped++;
      continue;
    }
    // Chốt an toàn: khung đổi cấu hình server (replication, read-only…) dành cho container khác trong bài,
    // chạy lên container kiểm tra sẽ làm hỏng nó. Bắt buộc ghi check="skip".
    if (/\b(SET\s+(GLOBAL|PERSIST)|CHANGE\s+REPLICATION|START\s+REPLICA|STOP\s+REPLICA|RESET\s+(REPLICA|BINARY|MASTER)|PURGE\s+BINARY|SHUTDOWN)\b/i.test(b.sql)) {
      bad++;
      console.log(`✗ ${f}:${b.line}: khung đổi cấu hình server; thêm check="skip" (không chạy được trên container kiểm tra).`);
      continue;
    }
    for (const m of b.sql.matchAll(/CREATE USER '([^']+)'@'[^']*' IDENTIFIED BY '([^']+)'/g)) passwords[m[1]] = m[2];
    const user = /kết nối bằng (\w+)/.exec(b.title)?.[1] ?? 'root';
    // bao_cao (bài 15) kết nối không chọn database: bài nói rõ `mysql … shop` báo ERROR 1044 với user này
    const db = createsShop && n === 0 ? '' : user === 'bao_cao' ? '' : 'shop';
    const got = normalize(client(b.sql, user === 'root' ? { db } : { user, password: passwords[user], db }), b.check === 'estimate');
    if (createsShop && n === 0) load(false);
    const want = normalize(b.expected, b.check === 'estimate');
    if (got === want) continue;
    bad++;
    const gl = got.split('\n');
    const wl = want.split('\n');
    const k = wl.findIndex((l, i) => l !== gl[i]);
    console.log(`✗ ${f}:${b.line}${b.title ? ` (${b.title})` : ''}\n    bài:  ${wl[k] ?? '(hết)'}\n    thật: ${gl[k] ?? '(hết)'}`);
    if (showDiff) console.log('--- bài\n' + want + '\n--- thật\n' + got + '\n');
  }
}
// Dọn user/database các bài tạo ra
client(`DROP DATABASE IF EXISTS shop; DROP DATABASE IF EXISTS shop2; DROP USER IF EXISTS 'web_shop'@'%', 'bao_cao'@'%', 'repl'@'%'; DROP ROLE IF EXISTS 'doc_bao_cao';`, { db: '' });
const ran = total - skipped;
console.log(
  (bad ? `${bad}/${ran} khung lệch kết quả mẫu.` : `Tất cả ${ran} khung khớp kết quả mẫu.`) +
    (skipped ? ` Bỏ qua ${skipped} khung có check="skip".` : ''),
);
process.exit(bad ? 1 : 0);
