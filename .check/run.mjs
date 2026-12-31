import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { start } from './server.mjs';
const OUT = new URL('./out/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
await start(8123);
const HOST = 'http://test.fortressofmuslim.org:8123';
const browser = await chromium.launch({ channel: 'chrome', args: ['--host-resolver-rules=MAP test.fortressofmuslim.org 127.0.0.1', `--unsafely-treat-insecure-origin-as-secure=${HOST}`] });
const say = (...a) => console.log('CHECK', ...a);
async function open({ width = 412, height = 915, dark = false, root = 16, seen = null, sw = 'block' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: sw, hasTouch: true, reducedMotion: 'reduce' });
  await context.addInitScript(({ dark, root, seen }) => {
    if (localStorage.getItem('darkMode') === null) localStorage.setItem('darkMode', String(dark));
    if (seen !== null) localStorage.setItem('fortress_onboarding_seen', seen);
    if (root !== 16) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${root}px`; });
  }, { dark, root, seen });
  const page = await context.newPage();
  page.on('pageerror', (e) => say('PAGEERROR', e.message));
  await page.goto(HOST + '/'); await page.waitForTimeout(1500);
  return page;
}
const hidden = (page) => page.evaluate(() => document.querySelector('#onboarding').hidden);
await Promise.all(Object.entries({ light: {}, dark: { dark: true }, small: { width: 360, height: 640 }, large: { width: 360, height: 740, root: 24, dark: true }, huge: { width: 360, height: 640, root: 32 }, landscape: { width: 915, height: 412 }, desk: { width: 1280, height: 800 } }).map(async ([name, o]) => {
  const page = await open(o);
  const titles = [];
  for (let i = 0; i < 12 && !(await hidden(page)); i += 1) {
    const m = await page.evaluate(() => { const c = document.querySelector('.onboarding-card'); const r = c.getBoundingClientRect(); const wide = [...c.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > r.right + 1 || b.left < r.left - 1); }).filter((e) => !e.closest('svg')).map((e) => e.className); return { title: document.querySelector('#onboardingTitle').textContent, top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, scroll: c.scrollHeight - c.clientHeight, wide, action: document.querySelector('#onboardingAction').hidden ? null : document.querySelector('#onboardingAction').textContent, aria: document.querySelector('#onboardingVisual').getAttribute('aria-hidden') }; });
    titles.push(m); say(name, i + 1, JSON.stringify(m));
    await page.screenshot({ path: `${OUT}${name}-${i + 1}.png` });
    if (m.scroll > 0) { await page.evaluate(() => { document.querySelector('.onboarding-card').scrollTop = 9999; }); await page.screenshot({ path: `${OUT}${name}-${i + 1}-end.png` }); }
    await page.click('#onboardingNext');
  }
  await page.context().close();

  const files = titles.flatMap((t, i) => [`${name}-${i + 1}.png`, ...(t.scroll > 0 ? [`${name}-${i + 1}-end.png`] : [])]);
  const sheet = await browser.newPage({ viewport: { width: 1660, height: 600 } });
  await sheet.setContent(`<body style="margin:8px;display:flex;flex-wrap:wrap;gap:8px;background:#888">${files.map((f) => `<img style="width:${name === 'landscape' || name === 'desk' ? 530 : 320}px" src="data:image/png;base64,${readFileSync(OUT + f).toString('base64')}">`).join('')}`);
  await sheet.waitForTimeout(500);
  const jpg = await sheet.screenshot({ fullPage: true, type: 'jpeg', quality: 72 });
  const b64 = jpg.toString('base64'); for (let i = 0; i * 50000 < b64.length; i += 1) console.log(`SHEET ${name} ${i} ${b64.slice(i * 50000, (i + 1) * 50000)}`);

}));
{
  const page = await open({ seen: '2' });
  say('seen: hidden', await hidden(page));
  await page.click('#settingsButton'); await page.click('[data-settings-toggle="about"]'); await page.click('#replayOnboardingButton');
  say('replay: hidden', await hidden(page));
  await page.click('[data-onboarding-dot="5"]'); await page.click('#onboardingAction'); await page.waitForTimeout(500);
  say('open others', page.url());
}
await new Promise((r) => setTimeout(r, 1500));
process.exit(0);
