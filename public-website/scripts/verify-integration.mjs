/**
 * The platform end to end in a real browser, against the real API and database (development only):
 *   website → Join Our Next Meeting → the club dashboard (rathinam-frontend): its welcome, then its sign-in page;
 *   website guest registration and contact form → API → database → email.
 * Email is checked through a local SMTP sink that saves each message as a file (MAIL_SINK_DIR); nothing is delivered.
 *   MAIL_SINK_DIR=/path/to/mailbox EXPECT_RECIPIENT=<APP_NOTIFY_EMAIL> node scripts/verify-integration.mjs
 * Each run adds two clearly named "Integration check" submissions to the development database.
 */
import { chromium } from 'playwright';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE = process.env.SITE_URL ?? 'http://127.0.0.1:5180';
const API = process.env.API_URL ?? 'http://127.0.0.1:8081/api/v1';
const SINK = process.env.MAIL_SINK_DIR;
if (!SINK) { console.error('Set MAIL_SINK_DIR to the local SMTP sink folder.'); process.exit(2); }

const run = Date.now().toString(36);
const results = [], problems = [];
const check = (ok, label) => { results.push(`${ok ? 'ok  ' : 'FAIL'} ${label}`); if (!ok) problems.push(label); };
const mails = () => readdirSync(SINK).filter((f) => f.endsWith('.eml')).sort((a, b) => parseInt(a) - parseInt(b));
const waitMail = async (before, ms = 8000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { const m = mails(); if (m.length > before) return readFileSync(join(SINK, m[m.length - 1]), 'utf8'); await new Promise((r) => setTimeout(r, 200)); }
  return null;
};
const header = (raw, name) => {
  const head = raw.split(/\r?\n\r?\n/)[0].replace(/\r?\n[ \t]+/g, ' ');
  const line = head.split(/\r?\n/).find((l) => l.toLowerCase().startsWith(name.toLowerCase() + ':'));
  return line ? line.slice(name.length + 1).trim() : null;
};
const decodeSubject = (s) => (s ?? '').replace(/=\?UTF-8\?([BQ])\?([^?]*)\?=\s*/gi, (_, enc, text) =>
  enc.toUpperCase() === 'B' ? Buffer.from(text, 'base64').toString('utf8') : decodeURIComponent(text.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/gi, '%$1')));

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));

// 1. Join Our Next Meeting -> the club's own dashboard (rathinam-frontend): its welcome, then its sign-in page
await page.goto(SITE + '/#home'); await page.waitForTimeout(2500);
const href = await page.locator('.site-nav__cta').getAttribute('href');
await page.locator('.site-nav__cta').click();
await page.waitForURL((u) => u.origin === new URL(href).origin, { timeout: 15000 }).catch(() => {});
check(new URL(page.url()).origin === new URL(href).origin, `"Join Our Next Meeting" opens the dashboard ${href} in the same tab (landed on ${page.url()})`);
check(await page.locator('.welcome3d').waitFor({ timeout: 15000 }).then(() => true, () => false), 'the dashboard\'s own welcome plays');
await page.locator('.welcome3d-skip').click();
check(await page.locator('h1.auth-title', { hasText: 'Welcome Back' }).first().waitFor({ timeout: 15000 }).then(() => true, () => false), `then its sign-in page (${page.url()})`);
await page.screenshot({ path: 'test-results/verify/integration-dashboard.png' });
// Its own routes, opened or refreshed directly, still go through its sign-in (vercel.json does the same in production)
for (const path of ['/meetings', '/dashboard', '/website']) {
  await page.goto(new URL(path, href).href);
  if (await page.locator('.welcome3d-skip').waitFor({ timeout: 8000 }).then(() => true, () => false)) await page.locator('.welcome3d-skip').click();
  const ok = await page.locator('h1.auth-title', { hasText: 'Welcome Back' }).first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  check(ok && /\/login$/.test(page.url()), `dashboard ${path} opened directly -> its sign-in (${page.url()})`);
}
await page.reload();
check(await page.locator('h1.auth-title', { hasText: 'Welcome Back' }).first().waitFor({ timeout: 20000 }).then(() => true, () => false) || await page.locator('.welcome3d').count() > 0, 'refreshing /login works');
check((await fetch(new URL('/meetings', href)).then((r) => r.text())).includes('<div id="root">'), 'the dashboard server answers its own routes with the app (no 404)');
const expected = process.env.EXPECT_RECIPIENT; // the API's APP_NOTIFY_EMAIL (kept out of the repository)
let before, mail;

// 2. Guest registration from the website
await page.goto(SITE + '/#join'); await page.waitForTimeout(2500);
before = mails().length;
const g = page.locator('#join form').first();
await g.locator('[name="fullName"]').fill(`Integration check W ${run}`);
await g.locator('[name="email"]').fill(`integration.w.${run}@example.org`);
await g.locator('[name="phone"]').fill('+91 90000 00002');
await g.locator('[name="department"]').fill('Mechanical Engineering');
await g.locator('[name="yearOfStudy"]').selectOption('First year');
await g.locator('[name="consent"]').check();
await g.getByRole('button', { name: 'Register as a Guest' }).click();
check(await page.locator('#join .form__done').waitFor({ timeout: 8000 }).then(() => true, () => false), 'website: guest registration confirmed to the visitor');
mail = await waitMail(before);
check(!!mail && decodeSubject(header(mail, 'Subject')) === 'New Guest Registration – Rathinam Toastmasters Club', `website guest: subject "${decodeSubject(header(mail ?? '', 'Subject'))}"`);
check(!!mail && (!expected || (header(mail, 'X-Sink-Rcpt') ?? '').includes(expected)), `addressed to ${header(mail ?? '', 'X-Sink-Rcpt')}${expected ? '' : ' (set EXPECT_RECIPIENT to check it)'}`);
check(!!mail && header(mail, 'Reply-To')?.includes(`integration.w.${run}@example.org`), `website guest: club email received, Reply-To the guest (${header(mail ?? '', 'Reply-To')})`);
check(!!mail && mail.includes('Mechanical Engineering'), 'website guest: the email carries the submitted details');

// 3. Contact form from the website
before = mails().length;
const c = page.locator('#contact form').first();
await c.locator('[name="fullName"]').fill(`Integration check C ${run}`);
await c.locator('[name="email"]').fill(`integration.c.${run}@example.org`);
await c.locator('[name="subject"]').selectOption('MEETING_INFO');
await c.locator('[name="message"]').fill(`Checking the contact form end to end (${run}).`);
await c.getByRole('button', { name: 'Send Message' }).click();
check(await page.locator('#contact .form__done').waitFor({ timeout: 8000 }).then(() => true, () => false), 'website: contact message confirmed to the visitor');
mail = await waitMail(before);
check(!!mail && decodeSubject(header(mail, 'Subject')) === '[Website Enquiry] – Meeting information', `contact: subject "${decodeSubject(header(mail ?? '', 'Subject'))}"`);
check(!!mail && header(mail, 'Reply-To')?.includes(`integration.c.${run}@example.org`), 'contact: Reply-To is the visitor');

// 4. Nothing private is public
for (const p of ['/site/admin/guest-registrations', '/site/admin/contact-enquiries', '/site/admin/email-settings']) {
  const s = (await fetch(API + p)).status;
  check(s === 401, `GET ${p} without sign-in -> ${s}`);
}
const pub = await (await fetch(API + '/public/meetings?filter=upcoming')).text();
check(!/onlineLink|meetingLink|internalNotes|email_status|delivery/i.test(pub), 'public meetings carry no private fields');

check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
console.log(results.join('\n'));
console.log(problems.length ? `\n${problems.length} problem(s).` : '\nNo problems found.');
await b.close();
process.exit(problems.length ? 1 : 0);
