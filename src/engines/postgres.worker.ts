/// <reference lib="webworker" />
// PostgreSQL thật (PGlite) chạy trong Web Worker. Chỉ trang thuộc lộ trình
// PostgreSQL mới tạo worker này, nên các trang khác không tải ~3 MB của nó.
import { PGlite } from '@electric-sql/pglite';
import { fetchDataset, type Request, type Response } from './protocol';

let db: PGlite | null = null;

// VACUUM (và vài lệnh khác) không chạy được trong transaction ngầm của một lần exec nhiều câu.
// Gặp lỗi đó thì chạy lại từng câu một (câu trong bài luôn kết thúc bằng ";" ở cuối dòng).
const NO_TX = /cannot run inside a transaction block/;
const splitStatements = (sql: string) =>
  sql.split(/;[ \t]*(?:\r?\n|$)/).map((s) => s.trim()).filter((s) => s && !/^(--[^\n]*\n?\s*)*$/.test(s));

// Trả ngày giờ (date, time, timestamp, timestamptz, interval, timetz), json/jsonb và mảng đúng dạng chữ
// PostgreSQL hiển thị (`{a,b}`, `{"k": 1}`), thay vì đổi sang Date/object/array của JavaScript
// (Date mất giờ và múi giờ, mảng và JSON hiện theo cú pháp JavaScript).
const asText = (v: string) => v;
const TEXT_OIDS = [1082, 1083, 1114, 1184, 1186, 1266, 114, 3802, 1000, 1005, 1007, 1009, 1014, 1015, 1016, 1021, 1022, 1115, 1182, 1185, 1187, 1231, 2951, 199, 3807];
const parsers = Object.fromEntries(TEXT_OIDS.map((oid) => [oid, asText]));

async function reset(dataset: string) {
  const seed = await fetchDataset(dataset);
  await db?.close();
  db = await PGlite.create();
  await db.exec(seed);
}

async function exec(sql: string) {
  if (!db) throw new Error('Database chưa sẵn sàng');
  let out;
  try {
    out = await db.exec(sql, { rowMode: 'array', parsers });
  } catch (err) {
    if (!(err instanceof Error && NO_TX.test(err.message))) throw err;
    out = [];
    for (const stmt of splitStatements(sql)) out.push(...(await db.exec(stmt, { rowMode: 'array', parsers })));
  }
  let changes = 0;
  const results = out
    .filter((r) => {
      changes += r.affectedRows ?? 0;
      return r.fields.length > 0;
    })
    .map((r) => ({ columns: r.fields.map((f) => f.name), rows: r.rows as unknown[][] }));
  return { results, changes };
}

self.onmessage = async (e: MessageEvent<Request>) => {
  const msg = e.data;
  const t0 = performance.now();
  let reply: Response;
  try {
    if (msg.type === 'reset') {
      await reset(msg.dataset);
      reply = { id: msg.id, ok: true, results: [], changes: 0, ms: performance.now() - t0 };
    } else {
      const { results, changes } = await exec(msg.sql);
      reply = { id: msg.id, ok: true, results, changes, ms: performance.now() - t0 };
    }
  } catch (err) {
    reply = { id: msg.id, ok: false, error: err instanceof Error ? err.message : String(err) };
  }
  self.postMessage(reply);
};
