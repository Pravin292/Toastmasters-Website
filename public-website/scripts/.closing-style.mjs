import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=metal'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://127.0.0.1:5180/'); await p.waitForTimeout(2500);
const el = p.locator('section.closing', { hasText: 'Your Voice Has a Place Here' });
await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
const s = await el.evaluate((e) => { const c = getComputedStyle(e); const t = e.querySelector('h2'); const ct = getComputedStyle(t); const btn = getComputedStyle(e.querySelector('.btn'));
  return { backgroundImage: c.backgroundImage, backgroundColor: c.backgroundColor, color: c.color, paddingTop: c.paddingTop, textAlign: c.textAlign,
    title: [ct.color, ct.fontFamily, ct.fontSize], button: [btn.backgroundColor, btn.color] }; });
console.log(JSON.stringify(s, null, 1));
await el.screenshot({ path: process.argv[2] });
await b.close();
