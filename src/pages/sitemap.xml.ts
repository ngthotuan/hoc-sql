// Sitemap cho máy tìm kiếm: trang chủ, trang lộ trình, mọi bài đã viết, trang tra cứu và so sánh.
// Cần địa chỉ tuyệt đối nên chỉ đầy đủ khi build với SITE_URL (CI); local dùng localhost.
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { tracks } from '../data/tracks';
import { urlOf, type Lesson } from '../lib/lessons';
import { withBase } from '../lib/url';

export async function GET({ site }: APIContext) {
  const origin = site ?? new URL('http://localhost:4321');
  const lessons: Lesson[] = await getCollection('lessons');
  const paths = [
    withBase('/'),
    ...tracks.map((t) => withBase(`/${t.id}/`)),
    ...lessons.map(urlOf).sort(),
    withBase('/tra-cuu/'),
    withBase('/so-sanh/'),
  ];
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((p) => `  <url><loc>${new URL(p, origin).href}</loc></url>`).join('\n') +
    '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
