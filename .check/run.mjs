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
const checks = {};
export const over = (page, within = 'body') => page.evaluate((within) => {
  const w = document.documentElement.clientWidth;
  const bad = [];
  for (const el of document.querySelector(within).querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.right > w + 1 || r.left < -1) bad.push(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(' ')[0]} ${Math.round(r.left)}..${Math.round(r.right)}`);
  }
  return { scroll: document.documentElement.scrollWidth - w, bad: bad.slice(0, 5) };
}, within);
const NO_EN = { fortress_quran: JSON.stringify({ translation: false }) };

checks.S1 = async () => {
  for (const slow of [0, 40, 150]) {
    delays.clear();
    const seen = {};
    for (let i = 0; i < 8; i += 1) {
      delays.set('quran/index.json', slow * (i % 2));
      const page = await open('/quran/18/50');
      const at = new URL(page.url()).pathname;
      seen[at] = (seen[at] ?? 0) + 1;
      await page.context().close();
    }
    say(`S1 slow ${slow}`, seen);
  }
  delays.clear();
};
checks.S5 = async () => {
  await pool([[16, 360], [16, 390], [20, 360], [24, 360], [24, 412], [16, 275], [24, 275], [32, 360]].flatMap((s) => [41, 2, 32].map((n) => [...s, n])), async ([root, width, surah]) => {
      const page = await open(`/quran/${surah}/1`, { root, width, prefs: NO_EN });
      say(`S5 ${root}/${width} s${surah}`, await over(page, '#quranReader'));
      if (surah === 41) await page.screenshot({ path: `${OUT}s5-${root}-${width}.png` });
      await page.context().close();
  });
};
checks.S6 = async () => {
  await pool(['true', 'false'].flatMap((dark) => [['home', '/'], ['quran', '/quran/18/50'], ['list', '/', '[data-content-mode="quran"]'], ['hadith', '/', '[data-content-mode="hadith"]'], ['ask', '/', '[data-content-mode="ask"]'],
      ['prayer', '/', '[data-content-group="worship"]'], ['tasbih', '/', '[data-tool="tasbih"]'], ['calendar', '/', '[data-tool="calendar"]'], ['settings', '/', '#settingsButton'], ['tour', '/', null], ['simple', '/', null], ['others', '/others']].map((s) => [dark, ...s])), async ([dark, name, path, act]) => {
      const page = await open(path, { width: 390, height: 844, seen: name !== 'tour', prefs: { darkMode: dark, ...(name === 'simple' ? { advancedUi: 'false' } : {}), fortress_quran: JSON.stringify({ lastRead: { surah: 18, ayah: 50 } }) } });
      if (act?.includes('data-tool')) { await page.click('[data-content-mode="others"]'); }
      if (act) { await page.click(act); await page.waitForTimeout(500); }
      if (name === 'settings') await page.evaluate(() => document.querySelectorAll('.settings-panel').forEach((p) => { p.hidden = false; }));
      const low = await page.evaluate(() => {
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
        const lum = (c) => c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const out = {};
        for (const el of document.querySelectorAll('body *')) {
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
          const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
          let bg = null; let picture = false; const stack = [];
          for (let p = el; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage !== 'none' && p !== document.body && p !== document.documentElement) picture = true; const c = rgba(s.backgroundColor); if (c[3] > 0) stack.push(c); if (c[3] >= 0.99) break; }
          if (picture) continue;
          bg = [255, 255, 255]; if (document.documentElement.classList.contains('dark')) bg = [8, 11, 13];
          for (const c of stack.reverse()) bg = bg.map((v, i) => v * (1 - c[3]) + c[i] * c[3]);
          const f = rgba(getComputedStyle(el).color); const fg = bg.map((v, i) => v * (1 - f[3]) + f[i] * f[3]);
          const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x); const ratio = (a + 0.05) / (b + 0.05);
          if (ratio < 4.5 && !el.disabled && !el.closest(':disabled')) out[`${el.tagName.toLowerCase()}.${String(el.className).trim().replace(/ /g, '.')}<${String(el.parentElement.className).trim().split(' ')[0]} "${el.textContent.trim().slice(0, 18)}"`] = ratio.toFixed(2);
        }
        return Object.entries(out).slice(0, 8);
      });
      say(`S6 ${dark === 'true' ? 'dark' : 'light'} ${name}`, low);
      await page.screenshot({ path: `${OUT}s6-${dark === 'true' ? 'dark' : 'light'}-${name}.png` });
      await page.context().close();
  });
};
const only = (process.env.ONLY ?? '').split(',').filter(Boolean);
const extra = await import('./more.mjs').catch((e) => { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; return { default: () => {} }; });
for (const add of Object.values(extra)) add?.({ pool, checks, open, over, say, OUT, HOST, control, delays, log, overrides, launch, browser });
for (const [name, run] of Object.entries(checks)) {
  if (only.length && !only.includes(name)) continue;
  overrides.clear(); delays.clear(); control.down = false;
  try { await run(); } catch (error) { say(`${name} FAILED`, String(error.stack).slice(0, 900)); }
}
process.exit(0);
