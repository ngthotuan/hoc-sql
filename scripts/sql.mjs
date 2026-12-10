// Chạy nhanh câu SQL trên dataset để khảo sát dữ liệu khi viết hoặc duyệt bài.
//
//   node scripts/sql.mjs "SELECT * FROM customers WHERE city = 'Hà Nội';"
//   node scripts/sql.mjs --pg "SELECT CURRENT_DATE - joined_on FROM customers;"
//   node scripts/sql.mjs --dataset shop --file /đường/dẫn/query.sql
//   node scripts/sql.mjs --mysql "INSERT ... ON DUPLICATE KEY UPDATE ...; SELECT ...;"
//
// --mysql chạy trên MySQL thật trong Docker (bài mysql/* trình bày kết quả mẫu, phải lấy từ đây).
// Container mặc định "hoc-mysql" (đổi bằng biến HOC_MYSQL), tạo một lần:
//   docker run --name hoc-mysql -e MYSQL_ROOT_PASSWORD=hocsql -p 127.0.0.1:3306:3306 -d mysql:8.4
// Dataset nạp từ public/datasets/<tên>.mysql.sql. Đầu ra giống mysql client (-vv): có "Query OK, N rows affected",
// cảnh báo và lỗi in ngay sau câu gây ra, rồi chạy tiếp các câu sau (--force).
//
// Mỗi lần chạy dùng một database mới nạp từ dataset, nên câu lệnh sửa dữ liệu không ảnh hưởng lần sau.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(path.join(ROOT, 'package.json'));
const args = process.argv.slice(2);
const pg = args.includes('--pg');
const mysql = args.includes('--mysql');
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const ds = opt('--dataset') ?? 'shop';
const file = opt('--file');
const sql = file ? fs.readFileSync(file, 'utf8') : args.filter((a, i) => !a.startsWith('--') && !['--dataset', '--file'].includes(args[i - 1])).join(' ');
if (!sql.trim()) {
  console.error('Thiếu câu SQL. Ví dụ: node scripts/sql.mjs "SELECT * FROM products;"');
  process.exit(2);
}
if (mysql) runMysql();
const seed = ds.split('+').map((part) => fs.readFileSync(path.join(ROOT, 'public/datasets', `${part}.sql`), 'utf8')).join('\n');

function runMysql() {
  const { spawnSync } = require('node:child_process');
  const os = require('node:os');
  const container = process.env.HOC_MYSQL ?? 'hoc-mysql';
  // Database tên "shop" như trên máy người học (thông báo lỗi có tên database); khóa để các lần chạy song song không giẫm lên nhau.
  // "shop+shop-big": nạp lần lượt shop.mysql.sql rồi shop-big.mysql.sql vào cùng database "shop".
  const db = ds.split('+')[0].replace(/[^a-z0-9_]/gi, '_');
  const lock = path.join(os.tmpdir(), `hoc-mysql-${container}.lock`);
  const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  for (let waited = 0; ; waited += 200) {
    try { fs.mkdirSync(lock); break; } catch {
      if (Date.now() - fs.statSync(lock, { throwIfNoEntry: false })?.mtimeMs > 120000) fs.rmSync(lock, { recursive: true, force: true });
      else sleep(200);
    }
  }
  const release = () => fs.rmSync(lock, { recursive: true, force: true });
  // Gộp stderr vào stdout ngay trong container để lỗi hiện đúng chỗ, ngay sau câu gây lỗi.
  const client = (extra, input) =>
    spawnSync('docker', ['exec', '-i', container, 'sh', '-c', `mysql -uroot -phocsql --default-character-set=utf8mb4 ${extra} 2>&1`], { input, encoding: 'utf8' });
  const seedFiles = ds.split('+').map((part) => path.join(ROOT, 'public/datasets', `${part}.mysql.sql`));
  const missing = seedFiles.find((f) => !fs.existsSync(f));
  if (missing) {
    release();
    console.error(`Không có ${path.relative(ROOT, missing)}`);
    process.exit(2);
  }
  const seed = seedFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const load = client('', `DROP DATABASE IF EXISTS ${db}; CREATE DATABASE ${db}; USE ${db};\n${seed}`);
  if (load.error || load.status !== 0) {
    release();
    console.error(`Không nạp được dataset vào container "${container}" (xem ghi chú đầu file):\n${load.stdout ?? ''}${load.error ?? ''}`);
    process.exit(2);
  }
  const r = client(`--table -vv --show-warnings --force ${db}`, sql);
  client('', `DROP DATABASE ${db};`);
  release();
  // Bỏ "at line N" (chỉ có khi chạy từ file) để thông báo lỗi giống khi gõ trong mysql client.
  const clean = (t) =>
    realign(t.split('\n').filter((l) => !/Using a password on the command line|^Bye$/.test(l)))
      .map((l) => l.replace(/^(ERROR \d+ \(\w+\)) at line \d+:/, '$1:'))
      .join('\n');
  process.stdout.write(clean(r.stdout ?? ''));
  process.exit(r.status ?? 1);
}

// mysql client đo độ rộng cột theo byte nhưng chèn khoảng trắng theo ký tự, nên bảng có chữ tiếng Việt bị lệch.
// Vẽ lại mỗi bảng theo số ký tự; cột căn phải (số) giữ căn phải như mysql client.
function realign(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^\+[-+]+\+$/.test(lines[i])) { out.push(lines[i]); continue; }
    const block = [];
    while (i < lines.length && /^[+|]/.test(lines[i])) block.push(lines[i++]);
    i--;
    // Bỏ "| " đầu và " |" cuối rồi tách theo " | ": giữ nguyên khoảng trắng đệm của từng ô để biết ô căn phải.
    const rows = block.filter((l) => l.startsWith('|')).map((l) => l.slice(2, -2).split(' | '));
    // Bảng có ô nhiều dòng (SHOW CREATE TABLE) hoặc không đủ khung: giữ nguyên như mysql client in.
    const wellFormed = rows.length > 0 && block.length === rows.length + 3 && /^\+[-+]+\+$/.test(block.at(-1)) && rows.every((r) => r.length === rows[0].length);
    if (!wellFormed) { out.push(...block); continue; }
    const n = rows[0].length;
    const right = [...Array(n)].map((_, j) => rows.slice(1).some((r) => /^ +\S/.test(r[j] ?? '')));
    const cells = rows.map((r) => r.map((c) => c.trim()));
    const w = [...Array(n)].map((_, j) => Math.max(...cells.map((r) => [...(r[j] ?? '')].length)));
    const pad = (v, j, head) => (right[j] && !head ? ' '.repeat(w[j] - [...v].length) + v : v + ' '.repeat(w[j] - [...v].length));
    const border = '+' + w.map((x) => '-'.repeat(x + 2)).join('+') + '+';
    out.push(border, '| ' + cells[0].map((v, j) => pad(v, j, true)).join(' | ') + ' |', border);
    for (const r of cells.slice(1)) out.push('| ' + r.map((v, j) => pad(v, j, false)).join(' | ') + ' |');
    out.push(border);
  }
  return out;
}

function show(columns, rows) {
  const fmt = (v) => (v === null || v === undefined ? 'NULL' : v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'object' ? JSON.stringify(v) : String(v));
  const cells = rows.map((r) => r.map(fmt));
  const w = columns.map((c, i) => Math.max([...c].length, ...cells.map((r) => [...r[i]].length)));
  const line = (vals) => vals.map((v, i) => v + ' '.repeat(w[i] - [...v].length)).join(' | ');
  console.log(line(columns));
  console.log(w.map((n) => '-'.repeat(n)).join('-+-'));
  for (const r of cells) console.log(line(r));
  console.log(`(${rows.length} hàng)\n`);
}


// Chạy nhiều câu lệnh; câu nào có cột thì luôn có bảng kết quả, kể cả 0 hàng
// (db.exec() của sql.js bỏ qua kết quả rỗng). Giống hệt src/engines/sqlite.worker.ts.
function sqliteRun(db, sql) {
  const out = [];
  for (const stmt of db.iterateStatements(sql)) {
    const columns = stmt.getColumnNames();
    const rows = [];
    while (stmt.step()) rows.push(stmt.get());
    if (columns.length > 0) out.push({ columns, rows });
  }
  return out;
}


// Giống src/engines/postgres.worker.ts: VACUUM không chạy được trong exec nhiều câu, nên chạy từng câu.
const NO_TX = /cannot run inside a transaction block/;
const splitStatements = (sql) =>
  sql.split(/;[ \t]*(?:\r?\n|$)/).map((s) => s.trim()).filter((s) => s && !/^(--[^\n]*\n?\s*)*$/.test(s));
async function execAll(db, sql, opts) {
  try {
    return await db.exec(sql, opts);
  } catch (err) {
    if (!NO_TX.test(err.message)) throw err;
    const out = [];
    for (const stmt of splitStatements(sql)) out.push(...(await db.exec(stmt, opts)));
    return out;
  }
}

try {
  if (pg) {
    const { PGlite } = await import(require.resolve('@electric-sql/pglite'));
    const { unaccent } = await import(require.resolve('@electric-sql/pglite/contrib/unaccent'));
    const { btree_gist } = await import(require.resolve('@electric-sql/pglite/contrib/btree_gist'));
    const db = await PGlite.create({ extensions: { unaccent, btree_gist } });
    await db.exec(seed);
    const asText = (v) => v;
    const parsers = Object.fromEntries([1082, 1083, 1114, 1184, 1186, 1266, 114, 3802, 1000, 1005, 1007, 1009, 1014, 1015, 1016, 1021, 1022, 1115, 1182, 1185, 1187, 1231, 2951, 199, 3807].map((oid) => [oid, asText]));
    const out = await execAll(db, sql, { rowMode: 'array', parsers, onNotice: (n) => console.log(`${n.severity}: ${n.message}`) });
    let any = false;
    for (const r of out) {
      if (r.fields.length) { any = true; show(r.fields.map((f) => f.name), r.rows); }
      else if (r.affectedRows) console.log(`(${r.affectedRows} hàng bị thay đổi)\n`);
    }
    if (!any) console.log('(không có bảng kết quả)');
    await db.close();
  } else {
    const SQL = await require('sql.js')();
    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    db.exec(seed);
    const out = sqliteRun(db, sql);
    for (const r of out) show(r.columns, r.rows);
    if (!out.length) console.log(`(không có bảng kết quả; ${db.getRowsModified()} hàng bị thay đổi)`);
  }
} catch (e) {
  console.log(`LỖI: ${e.message}`);
  process.exit(1);
}
