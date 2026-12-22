/**
 * Writes dist/sitemap.xml after a build: the fixed pages plus every published meeting and album, read from the
 * public API. Usage: SITE_URL=https://your-domain node scripts/build-sitemap.mjs  (API_URL defaults to the local API)
 */
import { writeFileSync, mkdirSync } from 'node:fs';

const SITE = (process.env.SITE_URL || 'https://www.example.org').replace(/\/$/, '');
const API = (process.env.API_URL || 'http://127.0.0.1:8081/api/v1').replace(/\/$/, '');
// The public website is one page; meetings and albums also have their own pages.
const fixed = ['/'];

async function all(path) {
  const out = [];
  for (let page = 0; page < 100; page++) {
    const r = await fetch(`${API}${path}${path.includes('?') ? '&' : '?'}page=${page}&size=48`).then((x) => x.json()).catch(() => null);
    if (!r?.data) break;
    out.push(...r.data.items);
    if (r.data.last) break;
  }
  return out;
}

const meetings = await all('/public/meetings?filter=all');
const albums = await all('/public/albums');
const urls = [
  ...fixed.map((p) => ({ loc: SITE + p })),
  ...meetings.map((m) => ({ loc: `${SITE}/meetings/${m.slug}`, lastmod: m.startsAt?.slice(0, 10) })),
  ...albums.map((a) => ({ loc: `${SITE}/gallery/${a.slug}`, lastmod: a.date })),
];
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
  .map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
  .join('\n')}\n</urlset>\n`;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/sitemap.xml', xml);
console.log(`sitemap.xml: ${urls.length} addresses (${meetings.length} meetings, ${albums.length} albums)`);
