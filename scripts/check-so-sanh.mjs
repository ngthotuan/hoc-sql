// Chạy thật mọi ô của trang /so-sanh/ (src/data/so-sanh.ts) trên SQLite, PostgreSQL (PGlite) và MySQL (Docker),
// so giá trị cột kq của hàng đầu với giá trị ghi trong file. Mỗi ô chạy trên dataset shop mới.
//   node scripts/check-so-sanh.mjs          kiểm tra
//   node scripts/check-so-sanh.mjs --print  in kết quả thật của từng ô (để điền kq)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(path.join(ROOT, 'package.json'));
const print = process.argv.includes('--print');
const src = ts.transpileModule(fs.readFileSync(path.join(ROOT, 'src/data/so-sanh.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { rows } = await import('data:text/javascript,' + encodeURIComponent(src));
const syllabus = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'curriculum/syllabus.json'), 'utf8')).lessons.map((l) => l.id));
const seed = (f) => fs.readFileSync(path.join(ROOT, 'public/datasets', f), 'utf8');
const str = (v) => (v === null || v === undefined ? 'NULL' : v instanceof Date ? v.toISOString().slice(0, 10) : String(v));

const SQL = await require('sql.js')();
async function sqlite(cell) {
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON;');
  db.exec(seed('shop.sql'));
  try {
    if (cell.setup) db.exec(cell.setup);
    let kq;
    for (const st of db.iterateStatements(cell.sql)) {
      const cols = st.getColumnNames();
      if (st.step() && cols.includes('kq')) kq = str(st.getAsObject().kq);
    }
    return kq ?? '(không có kq)';
  } catch {
    return 'lỗi';
  } finally {
    db.close();
  }
}

const { PGlite } = await import(require.resolve('@electric-sql/pglite'));
async function postgres(cell) {
  const db = await PGlite.create();
  await db.exec(seed('shop.sql'));
  const asText = (v) => v;
  const parsers = Object.fromEntries([1082, 1114, 1184, 1186, 114, 3802].map((o) => [o, asText]));
  try {
    if (cell.setup) await db.exec(cell.setup);
    const out = await db.exec(cell.sql, { parsers });
    const r = out.reverse().find((x) => x.fields.some((f) => f.name === 'kq'));
    return r?.rows.length ? str(r.rows[0].kq) : '(không có kq)';
  } catch {
    return 'lỗi';
  } finally {
    await db.close();
  }
}

const container = process.env.HOC_MYSQL ?? 'hoc-mysql';
function mysql(cell) {
  const run = (args, input) =>
    spawnSync('docker', ['exec', '-i', container, 'mysql', '-uroot', '-phocsql', '--default-character-set=utf8mb4', ...args], { input, encoding: 'utf8' });
  const load = run([], `DROP DATABASE IF EXISTS so_sanh; CREATE DATABASE so_sanh; USE so_sanh;\n${seed('shop.mysql.sql')}\n${cell.setup ?? ''}`);
  if (load.status !== 0) throw new Error(`MySQL không nạp được dataset: ${load.stderr}`);
  const r = run(['--batch', 'so_sanh'], cell.sql);
  if (r.status !== 0) return 'lỗi';
  // --batch: mỗi bảng kết quả là dòng tên cột rồi các hàng; lấy bảng cuối có cột kq
  const lines = r.stdout.split('\n');
  let kq = '(không có kq)';
  lines.forEach((l, i) => {
    const cols = l.split('\t');
    if (cols.includes('kq') && lines[i + 1] !== undefined && lines[i + 1] !== '') kq = lines[i + 1].split('\t')[cols.indexOf('kq')];
  });
  return kq;
}

let bad = 0;
for (const row of rows) {
  for (const l of row.lessons) if (!syllabus.has(l)) { bad++; console.log(`✗ ${row.id}: bài ${l} không có trong syllabus`); }
  for (const [engine, fn] of [['sqlite', sqlite], ['postgres', postgres], ['mysql', mysql]]) {
    const cell = row.cells[engine];
    const got = await fn(cell);
    if (print) console.log(`${row.id.padEnd(14)} ${engine.padEnd(8)} ${got}`);
    else if (got !== cell.kq) { bad++; console.log(`✗ ${row.id} / ${engine}: ghi "${cell.kq}", chạy thật ra "${got}"`); }
  }
}
if (!print) console.log(bad ? `${bad} chỗ sai.` : `Tất cả ${rows.length * 3} ô đều đúng.`);
process.exit(bad ? 1 : 0);
