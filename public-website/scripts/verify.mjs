/**
 * Checks the public website's entrance in a real browser (Chromium with the Metal GPU on macOS).
 * Builds nothing itself: run `npm run build` first. Screenshots go to test-results/verify/.
 *   node scripts/verify.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const BASE = 'http://127.0.0.1:4180';
const OUT = 'test-results/verify';
mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn('npx', ['vite', 'preview', '--port', '4180', '--strictPort'], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) {
  try { if ((await fetch(BASE)).ok) break; } catch {}
  await wait(250);
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu-rasterization'] });
const problems = [];
const results = [];

async function open(name, viewport, extra = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: extra.dpr ?? 1, isMobile: !!extra.mobile, hasTouch: !!extra.mobile, reducedMotion: extra.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`[${name}] ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`[${name}] ${e.message}`));
  await page.goto(BASE + '/' + (extra.query ?? ''));
  return { ctx, page };
}

const loaded = (page) => page.waitForFunction(() => document.documentElement.dataset.hero && document.documentElement.dataset.hero !== 'loading', null, { timeout: 30000 });
const span = (page) => page.evaluate(() => document.querySelector('.entry').offsetHeight - innerHeight);
const scrollTo = async (page, f) => {
  const s = await span(page);
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(s * f));
  await wait(1300);
};

/** Frame pacing while the page scrolls steadily through the entrance (a real wheel, as a visitor would). */
async function pacingWhileScrolling(page, seconds) {
  await page.evaluate(() => {
    window.__frames = [];
    const tick = (t) => { window.__frames.push(t); if (window.__frames.length < 2000) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const steps = Math.round(seconds * 20);
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, 40); await wait(50); }
  return page.evaluate(() => {
    const t = window.__frames;
    const gaps = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b);
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    return { fps: +(1000 / avg).toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), worst: +gaps[gaps.length - 1].toFixed(1), long: gaps.filter((g) => g > 34).length };
  });
}

// ── Desktop ────────────────────────────────────────────────────────────
{
  const { ctx, page } = await open('desktop', { width: 1440, height: 900 });
  await wait(300);
  await page.screenshot({ path: `${OUT}/desktop-0-loader.png` });
  const navHidden = await page.evaluate(() => getComputedStyle(document.querySelector('.site-nav')).opacity === '0');
  results.push(`navigation hidden during the preloader: ${navHidden}`);
  const t0 = Date.now();
  await loaded(page);
  results.push(`preloader finished after ${Date.now() - t0} ms`);
  await wait(700);
  await page.screenshot({ path: `${OUT}/desktop-1-letters.png` });
  await wait(2200);
  await page.screenshot({ path: `${OUT}/desktop-2-hero.png` });
  const title = await page.evaluate(() => {
    const chars = [...document.querySelectorAll('.entry__char')];
    return { letters: chars.length, visible: chars.every((c) => +getComputedStyle(c).opacity > 0.99), font: getComputedStyle(document.querySelector('.entry__title')).fontFamily, label: document.querySelector('.entry__title').getAttribute('aria-label') };
  });
  results.push(`title "${title.label}": ${title.letters} letters, all revealed ${title.visible}, font ${title.font}`);
  await page.mouse.move(720, 450);
  const r = await pacingWhileScrolling(page, 5);
  results.push(`pacing while scrolling into the light: ${r.fps} fps, p95 ${r.p95} ms, worst ${r.worst} ms, frames over 34 ms: ${r.long}`);
  for (const [f, n] of [[0.25, '3-flight'], [0.5, '4-near-light'], [0.62, '5-into-light'], [0.8, '6-main-rising'], [1.0, '7-main']]) {
    await scrollTo(page, f);
    await page.screenshot({ path: `${OUT}/desktop-${n}.png` });
  }
  const hero = await page.evaluate(() => document.documentElement.dataset.hero);
  results.push(`after the entrance the navigation is in its light state: ${hero === 'light'}`);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await wait(800);
  await page.screenshot({ path: `${OUT}/desktop-8-end.png` });
  // The scroll cue takes the visitor to the main page.
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(900);
  await page.getByRole('button', { name: 'Scroll up' }).click();
  await wait(2200);
  const inMain = await page.evaluate(() => document.querySelector('.home-hero').getBoundingClientRect().top < innerHeight);
  results.push(`"Scroll up" takes the visitor to the main page: ${inMain}`);
  await ctx.close();
}

// ── Phone ──────────────────────────────────────────────────────────────
{
  const { ctx, page } = await open('phone', { width: 390, height: 844 }, { dpr: 2, mobile: true });
  await loaded(page);
  await wait(3000);
  await page.screenshot({ path: `${OUT}/phone-1-hero.png` });
  for (const [f, n] of [[0.45, '2-flight'], [1.0, '3-main']]) {
    await scrollTo(page, f);
    await page.screenshot({ path: `${OUT}/phone-${n}.png` });
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  results.push(`phone: no sideways scrolling ${!overflow}`);
  await ctx.close();
}

// ── Reduced motion and no WebGL ────────────────────────────────────────
for (const [name, extra] of [['reduced', { reduced: true }], ['nowebgl', { query: '?webgl=0' }]]) {
  const { ctx, page } = await open(name, { width: 1280, height: 800 }, extra);
  await loaded(page);
  await wait(1800);
  await page.screenshot({ path: `${OUT}/${name}-1-hero.png` });
  await scrollTo(page, 1.0);
  await page.screenshot({ path: `${OUT}/${name}-2-main.png` });
  results.push(`${name}: entrance and main page render`);
  await ctx.close();
}

await browser.close();
server.kill();
console.log(results.join('\n'));
console.log(problems.length ? `\nConsole problems:\n${problems.join('\n')}` : '\nNo console errors.');
process.exit(problems.length ? 1 : 0);
