// Chỉ mục tìm kiếm, sinh lúc build: mỗi mục (phần mở đầu, ## và ###) của mỗi bài là một hàng.
// Ô tìm kiếm (src/components/Search.astro) tải file này ở lần mở đầu tiên.
import { getCollection, render } from 'astro:content';
import syllabus from '../../curriculum/syllabus.json';
import { trackById } from '../data/tracks';
import { trackOf, urlOf, type Lesson } from '../lib/lessons';
import { withBase } from '../lib/url';
import { rows as compareRows } from '../data/so-sanh';

export interface SearchRow {
  /** đường dẫn (kèm #mục) */
  u: string;
  /** tên bài */
  t: string;
  /** tên mục, rỗng với phần mở đầu */
  h: string;
  /** tên lộ trình */
  k: string;
  /** chữ của mục, đã bỏ code và thẻ component */
  x: string;
}

/** Bỏ cú pháp Markdown/MDX, giữ chữ đọc được. */
function plain(md: string) {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*|>#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET() {
  const introduces = new Map<string, string[]>();
  for (const l of syllabus.lessons as { id: string; introduces?: string[] }[]) introduces.set(l.id, l.introduces ?? []);

  const lessons: Lesson[] = await getCollection('lessons');
  lessons.sort((a, b) => a.id.localeCompare(b.id));
  const rows: SearchRow[] = [];

  for (const lesson of lessons) {
    const { headings } = await render(lesson);
    const anchors = headings.filter((h) => h.depth === 2 || h.depth === 3);
    const url = urlOf(lesson);
    const track = trackById(trackOf(lesson))!.name;
    const t = lesson.data.title;

    // Cắt thân bài theo tiêu đề ##/###, bỏ khối code và dòng thẻ component
    const sections: { h: string; slug: string; lines: string[] }[] = [
      { h: '', slug: '', lines: [lesson.data.description, (introduces.get(lesson.id) ?? []).join(' ')] },
    ];
    let fence = false;
    let n = 0;
    for (const line of (lesson.body ?? '').split('\n')) {
      if (/^\s*```/.test(line)) {
        fence = !fence;
        continue;
      }
      if (fence) continue;
      const m = /^(##|###) (.+)$/.exec(line);
      if (m) {
        const a = anchors[n++];
        sections.push({ h: a?.text ?? plain(m[2]), slug: a?.slug ?? '', lines: [] });
        continue;
      }
      if (/^\s*<\/?[A-Za-z]/.test(line)) continue;
      sections.at(-1)!.lines.push(line);
    }
    for (const s of sections) {
      rows.push({ u: s.slug ? `${url}#${s.slug}` : url, t, h: s.h, k: track, x: plain(s.lines.join(' ')) });
    }
  }

  // Trang so sánh: mỗi việc một hàng; chữ gồm câu giải thích và tên hàm/từ khóa trong các câu SQL
  // (để tìm STRING_AGG, DATEDIFF… cũng ra). Tên trang không chứa "SQLite"/"MySQL" để không lấn kết quả bài học.
  const COMMON = new Set(['SELECT', 'FROM', 'WHERE', 'AND', 'INTO', 'VALUES', 'LIMIT', 'NULL', 'NOT', 'TEXT', 'INT', 'INTEGER', 'KEY', 'PRIMARY', 'TABLE', 'CREATE']);
  for (const r of compareRows) {
    const words = new Set(
      Object.values(r.cells)
        .flatMap((c) => c.sql.match(/\b[A-Z][A-Z_]{2,}\b|->>|\|\|/g) ?? [])
        .filter((w) => !COMMON.has(w)),
    );
    rows.push({ u: withBase(`/so-sanh/#${r.id}`), t: 'So sánh ba hệ quản trị', h: r.topic, k: 'So sánh', x: `${r.gist} ${[...words].join(' ')}` });
  }
  rows.push({
    u: withBase('/tra-cuu/'),
    t: 'Tra cứu từ khóa',
    h: '',
    k: 'Tra cứu',
    x: 'Bảng tra mọi từ khóa, hàm và câu lệnh SQL trong khóa học, kèm link tới bài dạy nó.',
  });
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
}
