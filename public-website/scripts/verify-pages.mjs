/**
 * Checks the one-page public website in a real browser, without touching the database.
 *   npm run dev (in another terminal), then: node scripts/verify-pages.mjs [outDir] [width] [height] [--fixtures]
 *
 * Without --fixtures it uses the live API as it is (sections show their "not published yet" states).
 * With --fixtures, requests to /api/v1/public are answered with fixture data (clearly labelled "Fixture") and photos
 * with a generated test image, so sections with content, the photo viewer and detail pages can be checked.
 * It also checks every navigation link, the old page addresses, the forms, sideways overflow, that the entrance runs
 * straight into the hero with no empty screen, and that the closing
 * "Your Voice Has a Place Here" band still has its original look.
 */
import { chromium } from 'playwright';
import zlib from 'node:zlib';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const FIXTURES = process.argv.includes('--fixtures');
const out = args[0] || 'test-results/verify';
const width = +(args[1] || 1440), height = +(args[2] || 900);
const SITE = 'http://127.0.0.1:5180';
mkdirSync(out, { recursive: true });
const tag = `${width}${FIXTURES ? '-fx' : ''}`;

// The closing band as it looked before the one-page change (recorded 2026-12-21). It must not change.
const CLOSING = {
  backgroundImage: 'radial-gradient(50% 90% at 50% 120%, rgba(120, 160, 220, 0.22), rgba(0, 0, 0, 0) 70%), linear-gradient(rgb(12, 26, 49), rgb(7, 16, 31))',
  backgroundColor: 'rgba(0, 0, 0, 0)',
  color: 'rgb(255, 255, 255)',
  title: 'rgb(255, 255, 255)',
  button: ['rgb(255, 255, 255)', 'rgb(7, 16, 31)'],
};

function png(w, h, hue) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = (hue + x / w * 80) % 255; raw[i + 1] = 90 + y / h * 80; raw[i + 2] = 140 + x / w * 60; } }
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const IMG = png(600, 420, 20);
const ok = (data) => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data, message: 'ok' }) });
const photo = (n) => ({ id: `p${n}`, url: `/gallery/images/p${n}/file`, caption: n % 2 ? `Fixture caption ${n}` : null });
const soon = new Date(Date.now() + 5 * 864e5).toISOString();
const meeting = (i, upcoming) => ({ slug: `fixture-meeting-${i}`, number: 40 + i, title: `Club meeting ${40 + i}`, theme: `Fixture theme ${i}`, type: i === 2 ? 'SPECIAL' : 'REGULAR', upcoming, startsAt: upcoming ? soon : `2026-1${i % 2}-0${i + 1}T04:30:00Z`, endsAt: null, venue: 'Fixture venue', description: 'Fixture description.', coverUrl: '/gallery/images/c1/file', albumSlug: 'fixture-album-1' });
const albums = [1, 2, 3].map((i) => ({ slug: `fixture-album-${i}`, title: `Fixture album ${i}`, date: `2026-1${i % 2}-1${i}`, category: ['MEETING', 'SPECIAL_EVENT', 'LEADERSHIP'][i - 1], description: 'Fixture.', coverUrl: `/gallery/images/a${i}/file`, photoCount: 6, meetingSlug: 'fixture-meeting-1' }));
const routes = {
  '/public/settings': { values: {} },
  '/public/stats': null,
  '/public/council': null,
  '/public/council/past': [],
  '/public/meetings/next': meeting(1, true),
  '/public/photos/latest': [{ ...photo(1), albumSlug: 'fixture-album-1', albumTitle: 'Fixture album 1' }],
  '/public/meetings': { items: [meeting(1, true), meeting(2, false), meeting(3, false)], page: 0, size: 6, total: 3, last: true },
  '/public/meetings/fixture-meeting-1': { meeting: meeting(1, true), highlights: 'Fixture highlights.', announcements: null, specialGuests: null, photos: [1, 2, 3].map(photo) },
  '/public/albums': { items: albums, page: 0, size: 6, total: 3, last: true },
  '/public/albums/fixture-album-1': { album: albums[0], photos: [1, 2, 3, 4, 5, 6].map(photo) },
};

const b = await chromium.launch({ args: ['--use-angle=metal'] });
const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
if (FIXTURES) {
  await ctx.route('**/api/v1/**', (r) => {
    const path = new URL(r.request().url()).pathname.replace('/api/v1', '');
    if (path.endsWith('/file') || path.endsWith('/photo')) return r.fulfill({ status: 200, contentType: 'image/png', body: IMG });
    if (r.request().method() === 'GET' && path in routes) return r.fulfill(ok(routes[path]));
    return r.continue();
  });
}
const results = [];
const problems = [];
const page = await ctx.newPage();
page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource/.test(m.text()) && problems.push(`console: ${m.text()}`));
const wait = (ms) => page.waitForTimeout(ms);
const sweep = async () => { await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } }); await wait(600); };

await page.goto(SITE + '/'); await wait(2500);
await sweep();
if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) problems.push('horizontal overflow on the page');

// The entrance runs straight into "Find Your Voice": when the light has filled the screen, the headline is in view
{
  const span = await page.evaluate(() => document.querySelector('.entry').offsetHeight - innerHeight);
  let seen = null;
  for (let y = 0; y <= span; y += Math.round(height / 8)) {
    await page.evaluate((y) => scrollTo(0, y), y); await wait(120);
    const r = await page.evaluate(() => ({ white: +getComputedStyle(document.querySelector('.entry__white')).opacity, title: document.querySelector('.home-hero__title').getBoundingClientRect().top }));
    if (r.white >= 0.99) { seen = r; break; }
  }
  const inView = seen && seen.title < height * 0.85;
  results.push(`entrance -> hero: headline at ${seen ? Math.round(seen.title) : '?'}px when the light fills the screen (viewport ${height}px): ${!!inView}`);
  if (!inView) problems.push('empty screen between the entrance and the hero');
  await page.evaluate(() => scrollTo(0, 0)); await wait(400);
}

// Section order
const order = await page.evaluate(() => [...document.querySelectorAll('main > section[id]')].map((s) => s.id));
results.push(`sections in order: ${order.join(', ')}`);
if (order.join() !== 'home,about,leadership,meetings,gallery,join,contact') problems.push(`unexpected section order: ${order}`);

// Screenshot each section
for (const id of order) {
  const el = page.locator(`#${id}`);
  await el.scrollIntoViewIfNeeded(); await wait(500);
  await el.screenshot({ path: `${out}/one-${tag}-${id}.png` });
}

// Navigation: every link scrolls to its section and becomes the active one
const isDesktop = width >= 1024;
for (const [id, label] of [['about', 'About Us'], ['leadership', 'Leadership Team'], ['meetings', 'Meetings'], ['gallery', 'Gallery'], ['join', 'Join Our Club'], ['contact', 'Contact'], ['home', 'Home']]) {
  if (!isDesktop) { await page.getByRole('button', { name: 'Menu' }).click(); await wait(400); }
  await page.locator(isDesktop ? '.site-nav__links' : '.site-menu').getByRole('link', { name: label, exact: true }).click();
  await wait(2400); // long smooth scrolls (past the entrance on a phone) take up to about 1.6 s
  const r = await page.evaluate((id) => ({ top: Math.round(document.getElementById(id).getBoundingClientRect().top), hash: location.hash, current: document.querySelector('.site-nav [aria-current="location"]')?.textContent?.trim() ?? null }), id);
  const fine = Math.abs(r.top - 72) < 30 && r.hash === `#${id}`;
  results.push(`nav "${label}": section top ${r.top}px, address ${r.hash}, active "${r.current ?? 'none'}"${fine ? '' : '  <-- CHECK'}`);
  if (!fine) problems.push(`nav "${label}" did not land on #${id}`);
  if (isDesktop && r.current !== label) problems.push(`nav "${label}" is not marked active (got ${r.current})`);
}

// Contact is merged into the closing band, which keeps its original look (background, white title, light button)
const closing = await page.locator('section.closing').evaluate((e) => { const c = getComputedStyle(e); const b = getComputedStyle(e.querySelector('.btn'));
  return { backgroundImage: c.backgroundImage, backgroundColor: c.backgroundColor, color: c.color, title: getComputedStyle(e.querySelector('h2')).color, button: [b.backgroundColor, b.color] }; });
const same = JSON.stringify(closing) === JSON.stringify(CLOSING);
const merged = await page.evaluate(() => document.querySelectorAll('section.closing').length === 1 && document.querySelector('section.closing')?.id === 'contact');
results.push(`"Your Voice Has a Place Here" background unchanged: ${same}; merged with Contact into one section: ${merged}`);
if (!merged) problems.push('Contact and the closing band are not one section');
if (!same) problems.push(`closing band changed: ${JSON.stringify(closing)}`);
await page.locator('section.closing').scrollIntoViewIfNeeded(); await wait(1200);
await page.locator('section.closing').screenshot({ path: `${out}/one-${tag}-closing.png` });

// Forms: client checks and focus
await page.locator('#join').getByRole('button', { name: 'Register as a Guest' }).click();
results.push(`guest form: ${await page.locator('#join [role="alert"]').count()} messages on empty submit, focus on "${await page.evaluate(() => document.activeElement?.getAttribute('name'))}"`);
await page.locator('#contact').getByRole('button', { name: 'Send Message', exact: true }).click();
results.push(`contact form: ${await page.locator('#contact [role="alert"]').count()} messages on empty submit, focus on "${await page.evaluate(() => document.activeElement?.getAttribute('name'))}"`);

// Gallery: placeholders or the in-page viewer
if (FIXTURES) {
  await page.locator('#gallery').getByRole('button', { name: /Open the album Fixture album 1/ }).click(); await wait(900);
  await page.keyboard.press('ArrowRight'); await wait(400);
  results.push(`gallery viewer: ${await page.getByRole('dialog').getAttribute('aria-label')}`);
  await page.screenshot({ path: `${out}/one-${tag}-viewer.png` });
  await page.keyboard.press('Escape'); await wait(300);
  if (await page.getByRole('dialog').count()) problems.push('gallery viewer did not close on Escape');
} else {
  results.push(`gallery slideshow slides (placeholders until photos are published): ${await page.locator('#gallery .slideshow__slide').count()}`);
}
results.push(`leadership showcase: ${await page.locator('#leadership .officer__profile').count()} people`);

// Headings are centred; no member sign-in anywhere; the footer has no logo or club name mark; the nav has the call to action
const pub = await page.evaluate(() => ({
  centred: [...document.querySelectorAll('.section-intro')].every((h) => getComputedStyle(h).textAlign === 'center'),
  // only the heading is centred: the leads and the sections' own content stay left-aligned
  contentLeft: [...document.querySelectorAll('.section-lead, .prose, .officer__text, .schedule-facts, .benefits, .contact-closing__grid')].every((e) => getComputedStyle(e).textAlign !== 'center'),
  controls: document.querySelectorAll('.play-toggle, .carousel-btn, .carousel-controls, .skills-show button, .slideshow button:not(.slideshow__open), .officer button:not(.officer__dot)').length,
  attendButton: [...document.querySelectorAll('#meetings a, #meetings button')].some((a) => /as a guest/i.test(a.textContent ?? '')),
  skillsCentred: (() => { const s = document.querySelector('.skills-show').getBoundingClientRect(), c = document.querySelector('#about .container').getBoundingClientRect(); return Math.abs((s.left + s.right) / 2 - (c.left + c.right) / 2) < 2; })(),
  mottoLines: document.querySelectorAll('.motto__line').length,
  headingPx: Math.round(parseFloat(getComputedStyle(document.querySelector('.section-intro__title')).fontSize)),
  login: [...document.querySelectorAll('a, button')].filter((a) => /log ?in|sign ?in/i.test(a.textContent ?? '') || /\/login/.test(a.getAttribute('href') ?? '')).length,
  footerMark: document.querySelectorAll('.site-footer img, .site-footer__mark').length,
  cta: document.querySelector('.site-nav__cta')?.textContent ?? null,
}));
results.push(`headings centred: ${pub.centred} (${pub.headingPx}px); content below left-aligned: ${pub.contentLeft}; skills centred: ${pub.skillsCentred}; motto lines: ${pub.mottoLines}; "Attend as a guest" in Meetings: ${pub.attendButton}; animation controls: ${pub.controls}; sign-in links: ${pub.login}; footer logo/name: ${pub.footerMark}; nav button: "${pub.cta}"`);
if (!pub.centred || !pub.contentLeft || !pub.skillsCentred || pub.mottoLines !== 3 || pub.attendButton || pub.controls || pub.login || pub.footerMark || pub.cta !== 'Join Our Next Meeting') problems.push('headings, sign-in removal, footer or nav button not as requested');
const ctaHref = await page.locator('.site-nav__cta').getAttribute('href');
results.push(`"Join Our Next Meeting" -> ${ctaHref} (the dashboard; followed end to end by verify-integration.mjs)`);
if (!ctaHref || /upcoming-meetings/.test(ctaHref) || !/^https?:\/\//.test(ctaHref)) problems.push('"Join Our Next Meeting" does not lead to the dashboard');

// Leadership: one profile at a time, role and duties on the left and the same person's photograph on the right
{
  const prof = () => page.evaluate(() => {
    const on = document.querySelector('.officer__profile[data-state="on"]');
    if (!on) return null;
    const t = on.querySelector('.officer__text').getBoundingClientRect(), ph = on.querySelector('.officer__photo').getBoundingClientRect();
    return { role: on.querySelector('.officer__role').textContent, name: on.querySelector('.officer__name').textContent, photo: on.querySelector('[role="img"], img')?.getAttribute('aria-label') ?? on.querySelector('img')?.getAttribute('alt'), duties: on.querySelectorAll('.officer__duties li').length, textLeft: t.right <= ph.left + 1, stacked: ph.bottom <= t.top + 1 };
  });
  await page.locator('.officer').scrollIntoViewIfNeeded(); await wait(1500);
  const a = await prof(); await wait(6000); const c = await prof();
  const layoutOk = a && (width >= 896 ? a.textLeft : a.stacked);
  const samePerson = a && a.photo.includes(a.name) && c && c.photo.includes(c.name);
  results.push(`leadership: "${a?.role}" ${a?.name}, ${a?.duties} duties, ${width >= 896 ? 'text left of photo' : 'photo above text'}: ${!!layoutOk}; same person both sides: ${!!samePerson}; next after 6 s: "${c?.role}" ${c?.name}`);
  if (!layoutOk || !samePerson || !a.duties || a.name === c?.name) problems.push('leadership profile layout or rotation is wrong');

  // The dots: centred under the showcase; a click shows that member at once (both sides), forwards or backwards,
  // the active dot follows, and the automatic rotation carries on from the chosen member
  const dots = page.locator('.officer__dot');
  const active = () => page.evaluate(() => [...document.querySelectorAll('.officer__dot')].findIndex((d) => d.hasAttribute('aria-current')));
  const centred = await page.evaluate(() => { const d = document.querySelector('.officer__dots').getBoundingClientRect(), c = document.querySelector('#leadership .container').getBoundingClientRect(), last = [...document.querySelectorAll('.officer__dot')].map((e) => e.getBoundingClientRect()); const mid = (last[0].left + last[last.length - 1].right) / 2; return Math.abs(mid - (c.left + c.right) / 2) < 3 && d.top > document.querySelector('.officer__stage').getBoundingClientRect().bottom - 1; });
  await dots.nth(5).click(); await wait(1400);
  const five = await prof(); const fiveDot = await active();
  await dots.nth(1).click(); await wait(1400);
  const one = await prof(); const oneDot = await active();
  await page.mouse.move(2, 2); await wait(5000);
  const resumed = await prof(); const resumedDot = await active();
  const dotsOk = centred && five?.name === (await dots.nth(5).getAttribute('aria-label')).split(', ').pop() && fiveDot === 5 && five.photo.includes(five.name)
    && oneDot === 1 && one?.photo.includes(one.name) && resumedDot === 2 && resumed?.photo.includes(resumed.name);
  results.push(`leadership dots: ${await dots.count()}, centred below: ${centred}; dot 6 -> ${five?.name}; dot 2 -> ${one?.name}; then on its own -> ${resumed?.name} (dot ${resumedDot + 1}): ${dotsOk}`);
  if (!dotsOk) problems.push('leadership dots do not work as expected');
}

// Nothing about maps remains, the home facts carry no meeting time, and the meeting-format block is gone
const leftovers = await page.evaluate(() => ({
  maps: document.querySelectorAll('.home-frame, canvas, a[href*="google.com/maps"], a[href*="openstreetmap"]').length - document.querySelectorAll('.entry canvas').length,
  homeTime: /Thursday|10:00/.test(document.querySelector('#home')?.textContent ?? ''),
  flow: /How our meetings work/i.test(document.body.textContent ?? ''),
  imageSlot: !!document.querySelector('#join .image-slot'),
}));
results.push(`maps left: ${leftovers.maps}; meeting time on Home: ${leftovers.homeTime}; "How our meetings work": ${leftovers.flow}; image space under Register: ${leftovers.imageSlot}`);
if (leftovers.maps || leftovers.homeTime || leftovers.flow || !leftovers.imageSlot) problems.push('a removed item is still on the page, or the image space is missing');

// The three animations move on their own, each at its own pace, with no controls and no pause on hover
const sample = () => page.evaluate(() => ({
  skills: String([...document.querySelectorAll('.skills-show__item')].findIndex((e) => e.dataset.state === 'on')),
  person: String([...document.querySelectorAll('.officer__profile')].findIndex((e) => e.dataset.state === 'on')),
  slide: document.querySelector('.slideshow__caption .slideshow__title')?.textContent ?? '',
}));
for (const [sel, ms, key, label] of [['.skills-show', 4200, 'skills', 'skills showcase'], ['.officer', 6400, 'person', 'leadership showcase'], ['.slideshow', 5800, 'slide', 'gallery slideshow']]) {
  await page.locator(sel).scrollIntoViewIfNeeded();
  const box = await page.locator(sel).boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 200)); await wait(300);
  const a = await sample(); await wait(ms); const b2 = await sample();
  const moved = a[key] !== b2[key];
  results.push(`${label} moved on its own within ${ms} ms, even with the pointer over it: ${moved}`);
  if (!moved) problems.push(`${label} did not move`);
}
await page.mouse.move(2, 2);

// Earlier page addresses lead to their section
for (const [from, id] of [['/about', 'about'], ['/executive-council', 'leadership'], ['/meetings', 'meetings'], ['/gallery', 'gallery'], ['/join-us', 'join'], ['/contact', 'contact']]) {
  await page.goto(SITE + from); await wait(2600);
  const r = await page.evaluate((id) => ({ path: location.pathname + location.hash, top: Math.round(document.getElementById(id)?.getBoundingClientRect().top ?? -1) }), id);
  const fine = r.path === `/#${id}` && Math.abs(r.top - 72) < 60;
  results.push(`${from} -> ${r.path} (section top ${r.top}px)${fine ? '' : '  <-- CHECK'}`);
  if (!fine) problems.push(`${from} did not lead to #${id}`);
}

// Detail pages still work (fixtures only)
if (FIXTURES) {
  for (const path of ['/meetings/fixture-meeting-1', '/gallery/fixture-album-1']) {
    await page.goto(SITE + path); await wait(1500);
    results.push(`${path}: "${await page.locator('h1').first().textContent()}"`);
    await page.screenshot({ path: `${out}/one-${tag}${path.replace(/\//g, '_')}.png`, fullPage: true });
  }
  await page.getByRole('link', { name: 'Gallery' }).first().click(); await wait(1800);
  results.push(`back from album -> ${await page.evaluate(() => location.pathname + location.hash)}`);
}

// Reduced motion: nothing moves by itself
{
  const rctx = await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  await rp.goto(SITE + '/#leadership'); await rp.waitForTimeout(2500);
  // with reduced motion the profiles still change, but nothing slides: no transforms on the profile in view
  const still = () => rp.evaluate(() => { const on = document.querySelector('.officer__profile[data-state="on"]'); return { who: on?.querySelector('.officer__name')?.textContent, moved: [on?.querySelector('.officer__text'), on?.querySelector('.officer__photo')].some((e) => e && getComputedStyle(e).transform !== 'none') }; });
  const before = await still();
  await rp.waitForTimeout(6500);
  const after = await still();
  results.push(`reduced motion: profiles change (${before.who} -> ${after.who}) without movement: ${!before.moved && !after.moved}`);
  if (before.moved || after.moved) problems.push('movement despite reduced motion');
  await rctx.close();
}

console.log(results.join('\n'));
console.log(problems.length ? `\nProblems:\n${problems.join('\n')}` : '\nNo problems found.');
await b.close();
process.exit(problems.length ? 1 : 0);
