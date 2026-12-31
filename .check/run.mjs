import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { control, delays, log, overrides, start } from './server.mjs';
const OUT = new URL('./out/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
await start(8123);
const HOST = 'http://test.fortressofmuslim.org:8123';
const launch = (args = []) => chromium.launch({ channel: 'chrome', args: ['--host-resolver-rules=MAP test.fortressofmuslim.org 127.0.0.1', `--unsafely-treat-insecure-origin-as-secure=${HOST}`, ...args] });
const say = (name, value) => console.log(`CHECK ${name}: ${typeof value === 'string' ? value : JSON.stringify(value)}`);
const browser = await launch();
async function open(path, { width = 360, height = 740, root = 16, prefs = {}, sw = 'block', seen = true, reducedMotion } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: sw, hasTouch: true, reducedMotion });
  await context.addInitScript(({ prefs, seen, root }) => {
    if (seen) localStorage.setItem('fortress_onboarding_seen', '999');
    for (const [k, v] of Object.entries(prefs)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    if (root !== 16) new MutationObserver((_, me) => { if (document.documentElement) { document.documentElement.style.fontSize = `${root}px`; } }).observe(document, { childList: true, subtree: false });
    document.addEventListener('DOMContentLoaded', () => { if (root !== 16) document.documentElement.style.fontSize = `${root}px`; });
  }, { prefs, seen, root });
  const page = await context.newPage();
  page.on('pageerror', (error) => say('PAGEERROR', `${path} ${error.message}`));
  await page.goto(HOST + path);
  await page.waitForTimeout(700);
  return page;
}
export async function pool(items, run, size = 6) { const queue = [...items]; await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await run(queue.shift()); })); }

const module = (page) => page.evaluate(() => document.querySelector('script[src*="app.js"]')?.src.split('?v=')[1]);
const saved = (page) => page.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async (k) => [k, (await (await caches.open(k)).keys()).length]))));
const looks = (page) => page.evaluate(() => ({ title: document.querySelector('#screenTitle')?.textContent, ready: Boolean(window.__fortressAppReady), fallback: getComputedStyle(document.getElementById('bootFallback')).display, tiles: document.querySelectorAll('.advanced-card').length, loading: document.body.innerText.includes('Loading...') }));
async function update(name, to, build) {
  control.down = false; control.site = 'live'; control.build = null;
  let page = await open('/', { sw: 'allow', width: 390 }); await page.waitForTimeout(6000);
  await page.goto(HOST + '/'); await page.waitForTimeout(800);
  say(`${name} starts on`, await module(page));
  await page.click('#settingsButton'); await page.click('[data-settings-toggle="quran"]'); await page.waitForTimeout(400); await page.click('#quranDownloadButton');
  await page.waitForFunction(() => /Saved/.test(document.getElementById('quranDownloadButton').textContent), null, { timeout: 90000 });
  await page.evaluate(() => localStorage.setItem('fortress_check', 'kept'));
  say(`${name} saved`, await saved(page));
  control.site = to; control.build = build;
  const context = page.context();
  await page.goto(HOST + '/'); await page.waitForSelector('#updateBanner.visible', { timeout: 30000 });
  await page.close(); await new Promise((r) => setTimeout(r, 1500));
  control.down = true;
  page = await context.newPage(); page.on('requestfailed', (r) => { if (/\.js/.test(r.url())) say(`${name} missing`, r.url().replace(HOST, '').split('?')[0]); });
  await page.goto(HOST + '/'); await page.waitForTimeout(11500);
  say(`${name} NO CONNECTION`, [await module(page), await looks(page)]);
  return page;
}
const checks = {
  async before() { const page = await update('live to live', 'live', 'build-later');
    await page.click('#bootFallbackReload').catch((e) => say('live button', String(e).slice(0, 80))); await page.waitForTimeout(3000); say('live to live after Reload app, offline', page.url());
    control.down = false; await page.goto(HOST + '/reset-check').catch(() => {}); await page.waitForTimeout(1500); say('live to live saved after', await saved(page).catch((e) => String(e).slice(0, 80))); await page.context().close(); },
  async after() { const page = await update('live to fixed', 'fixed', null);
    say('live to fixed saved', await saved(page));
    await page.goto(HOST + '/quran/2/255'); await page.waitForTimeout(1500); say('live to fixed surah offline', [await looks(page), await page.evaluate(() => document.querySelectorAll('.ayah').length), await page.evaluate(() => localStorage.getItem('fortress_check'))]);
    await page.goto(HOST + '/'); await page.waitForTimeout(1000);
    const show = () => page.evaluate(() => { const el = document.getElementById('bootFallback'); el.hidden = false; el.style.display = 'flex'; });
    await show(); await page.click('#bootFallbackReload'); await page.waitForTimeout(1500); say('fixed Reload app offline', [await page.textContent('#bootFallbackText'), await saved(page)]);
    control.down = false; await show(); await page.click('#bootFallbackReload'); await page.waitForTimeout(9000); say('fixed Reload app online', [page.url(), await looks(page), await saved(page)]);
    await page.goto(HOST + '/reset.html'); await page.waitForTimeout(9000); say('fixed reset page', [page.url(), await looks(page), await saved(page)]);
    await page.context().close(); },
};
for (const [name, run] of Object.entries(checks)) { try { await run(); } catch (error) { say(`${name} FAILED`, String(error.stack).slice(0, 700)); } }
process.exit(0);
