import { withBase } from '../lib/url';

export interface ResultSet {
  columns: string[];
  rows: unknown[][];
}

export type Request =
  | { id: number; type: 'exec'; sql: string }
  | { id: number; type: 'reset'; dataset: string };

export type Response =
  | { id: number; ok: true; results: ResultSet[]; changes: number; ms: number; notices?: string[] }
  | { id: number; ok: false; error: string; notices?: string[] };

// `name` có thể ghép nhiều file bằng "+" (ví dụ "shop+shop-pg"): nạp lần lượt theo thứ tự.
export async function fetchDataset(name: string): Promise<string> {
  const parts = await Promise.all(
    name.split('+').map(async (part) => {
      const res = await fetch(withBase(`/datasets/${part}.sql`));
      if (!res.ok) throw new Error(`Không tải được dataset "${part}" (HTTP ${res.status})`);
      return res.text();
    }),
  );
  return parts.join('\n');
}
