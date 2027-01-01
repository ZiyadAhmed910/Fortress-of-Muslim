import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const DIST = new URL('../pwa-website/dist/', import.meta.url).pathname;
const read = (f) => readFileSync(DIST + f, 'utf8');
const hash = (t) => createHash('sha256').update(t).digest('hex').slice(0, 10);
export default function add({ checks, open, over, say, OUT, HOST, control, delays, log, overrides, pool, browser }) {
  checks.S7 = async () => {
    const good = read('data/quran/surah-32.json');
    const old = JSON.stringify((() => { const s = JSON.parse(good); s.ayahs[2].en = 'OLD TEXT'; return s; })());
    const versions = JSON.parse(read('data/quran/versions.json'));
    overrides.set('/data/quran/surah-32.json', old);
    overrides.set('/data/quran/versions.json', JSON.stringify({ ...versions, 'surah-32.json': hash(old) }));
    const page = await open('/quran/32/3', { sw: 'allow' });
    await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(1500);
    say('S7 install data requests', log.filter((u) => u.includes('/data/quran/')));
    await page.goto(`${HOST}/quran/32/3`); await page.waitForTimeout(800);
    say('S7 controlled', await page.evaluate(() => Boolean(navigator.serviceWorker.controller)));
    await page.click('#settingsButton'); await page.click('[data-settings-toggle="quran"]'); await page.waitForTimeout(500);
    await page.click('#quranDownloadButton');
    await page.waitForFunction(() => document.getElementById('quranDownloadButton').textContent === 'Saved', null, { timeout: 60000 });
    const state = () => page.evaluate(async () => { const c = await caches.open('fortress-quran-v1'); const k = (await c.keys()).map((r) => r.url.split('/data/quran/')[1]); return { files: k.length, list: k.includes('versions.json'), text: document.querySelector('#ayah-32-3 .ayah-english')?.textContent.slice(0, 40), saved32: (await (await c.match('/data/quran/surah-32.json'))?.json())?.ayahs[2].en.slice(0, 20) }; });
    say('S7 saved', await state());
    const reload = async (label, wait = 5000) => { const from = log.length; const t = Date.now(); await page.goto(`${HOST}/quran/32/3`); const first = await page.waitForSelector('#ayah-32-3'); say(`${label} first text`, `${Date.now() - t} ms, ${(await page.textContent('#ayah-32-3 .ayah-english')).slice(0, 30)}`); await page.waitForTimeout(wait); say(label, { requests: log.slice(from).filter((u) => u.includes('/data/')), ...(await state()) }); };
    // Someone from before this release: no list kept.
    await page.evaluate(async () => (await caches.open('fortress-quran-v1')).delete('/data/quran/versions.json'));
    overrides.delete('/data/quran/surah-32.json'); overrides.delete('/data/quran/versions.json');
    control.down = true; await reload('S7 while the site cannot be reached', 3000); control.down = false;
    await reload('S7 first launch after the correction');
    await reload('S7 next launch', 3000);
    await page.context().setOffline(true); control.down = true;
    await reload('S7 offline', 1500);
    await page.goto(`${HOST}/quran/114/1`); await page.waitForTimeout(700);
    say('S7 offline 114', await page.evaluate(() => document.querySelectorAll('#quranReader .ayah').length));
    await page.context().close();
  };
  checks.WEIGHT = async () => {
    const page = await open('/', { sw: 'allow' }); await page.waitForTimeout(5000);
    say('WEIGHT requests on first visit', log.length);
    say('WEIGHT quran files', log.filter((u) => u.includes('/data/quran/')));
    await page.context().close();
  };
}
export function names({ checks, open, over, say, OUT, HOST, log, delays, pool }) {
  checks.N = async () => {
    await pool([[16, 360], [16, 390], [32, 360], [32, 390], [24, 360], [16, 275], [16, 1280], [32, 1280]], async ([root, width]) => {
      for (const path of ['', '/al-qabid', '/ar-rahman', '/about']) {
        const page = await open(`/others/99-names${path}`, { root, width });
        const slide = await page.evaluate(() => { window.scrollTo(50, 0); const x = window.scrollX; return x; });
        const r = await over(page, '.others-feature'); r.bad = r.bad.filter((b) => !/rosette|path|circle|o-chip/.test(b));
        say(`N8 ${root}/${width} ${path || 'wall'}`, { slide, ...r });
        if (width === 360) await page.screenshot({ path: `${OUT}n-${root}-${path.slice(1) || 'wall'}.png`, fullPage: path !== '' });
        await page.context().close();
      }
    });
    const page = await open('/others', { width: 390 });
    let from = log.length;
    await page.click('[data-other="99-names"]'); await page.waitForTimeout(1500);
    say('N2 wall downloads', log.slice(from).map((u) => u.split('?')[0]));
    from = log.length; delays.set('details-3', 1200);
    await page.click('[data-n99-open="21"]'); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}n6.png` });
    say('N6 at 0.3 s', await page.evaluate(() => document.querySelector('.n99-page').innerText.slice(0, 80)));
    await page.waitForTimeout(1500); say('N2 name downloads', log.slice(from).map((u) => u.split('?')[0]));
    const sizes = () => page.evaluate(() => Object.fromEntries(['.n99-about', '.n99-translit', '.n99-dua > p:nth-of-type(3)', '.n99-own p', '.n99-own small', '.n99-source', '.n99-quote p:nth-of-type(2)'].map((s) => [s, getComputedStyle(document.querySelector(s)).fontSize])));
    say('N4 normal', await sizes()); await page.evaluate(() => document.documentElement.style.setProperty('--font-scale', '1.5')); say('N4 at 1.5', await sizes());
    await page.goBack(); await page.waitForTimeout(300);
    await page.click('[data-n99-filter="mercy"]'); await page.click('.n99-hero-source'); await page.waitForTimeout(1200);
    say('N9 went to', page.url()); await page.goBack(); await page.waitForTimeout(1500);
    say('N9 back', await page.evaluate(() => [location.pathname, document.querySelector('.n99-count')?.textContent, document.querySelector('[data-n99-filter="mercy"]')?.getAttribute('aria-pressed')]));
    await page.click('[data-n99-about]'); await page.waitForTimeout(600);
    say('N10 focus', await page.evaluate(() => document.activeElement.textContent.slice(0, 40)));
    await page.context().close();
  };
}

export function wide({ checks, open, over, say, OUT }) {
  checks.WIDE = async () => {
    for (const [root, width] of [[32, 360], [32, 390]]) {
      const page = await open('/others/99-names', { root, width });
      say(`WIDE ${root}/${width}`, await page.evaluate(() => { const w = document.documentElement.clientWidth; const out = []; for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width && r.right > w + 1) { let clip = false; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') { clip = true; break; } if (!clip) out.push(`${el.tagName}.${el.className?.baseVal ?? el.className} ${Math.round(r.left)}..${Math.round(r.right)}`); } } return [w, document.documentElement.scrollWidth, out.slice(0, 8)]; }));
      await page.context().close();
    }
  };
}
export function smaller({ checks, open, over, say, OUT, HOST, delays, control, log, pool }) {
  checks.S8 = async () => {
    await pool([[16, 360], [16, 390], [20, 360], [24, 360], [24, 412], [24, 275], [16, 275], [32, 360]], async ([root, width]) => {
      for (const [path, prefs] of [['/quran/18/50', {}], ['/hisn/chapter27', {}], ['/others', {}]]) {
        const page = await open(path, { root, width, prefs });
        const r = await over(page, path === '/others' ? '#othersHome' : 'main');
        const strip = await page.evaluate(() => [...document.querySelectorAll('.reader-controls')].filter((e) => e.offsetWidth).map((e) => { const b = [...e.children].map((c) => c.getBoundingClientRect()); return `strip ${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)} buttons ${Math.round(b[0].left)}..${Math.round(b.at(-1).right)} ${b[0].width.toFixed(1)}x${b[0].height.toFixed(1)}`; }));
        const inner = path === '/others' ? await page.evaluate(() => [...document.querySelectorAll('.others-tile, .others-tool')].filter((t) => t.scrollWidth > t.clientWidth + 1 && !t.matches('.others-tile') || [...t.querySelectorAll('strong,small,span')].some((s) => s.getBoundingClientRect().right > t.getBoundingClientRect().right + 1)).map((t) => t.innerText.slice(0, 20))) : [];
        say(`S8 S10 ${root}/${width} ${path}`, { ...r, strip, inner });
        if ([24, 16].includes(root) && width === 360) await page.screenshot({ path: `${OUT}s8-${root}-${path.split('/')[1]}.png` });
        await page.context().close();
      }
    });
    for (const root of [16, 24, 32]) {
      const page = await open('/', { root, width: 1280, height: 900 });
      say(`S10 desktop ${root}`, await page.evaluate(() => { const n = document.querySelector('.content-mode-switch').getBoundingClientRect(); const b = document.querySelector('[data-content-mode="others"]').getBoundingClientRect(); return [Math.round(n.left), Math.round(n.right), Math.round(b.left), Math.round(b.right)]; }));
      await page.context().close();
    }
  };
  checks.S9 = async () => {
    await pool([[16, 360, 640], [24, 360, 640], [32, 360, 640], [24, 360, 480], [16, 1280, 800]], async ([root, width, height]) => {
      const page = await open('/', { root, width, height, seen: false });
      const out = [];
      for (let i = 0; i < 9; i += 1) {
        out.push(await page.evaluate(() => { const c = document.querySelector('.onboarding-card').getBoundingClientRect(); const b = document.getElementById('onboardingNext').getBoundingClientRect(); return c.top >= 0 && c.bottom <= innerHeight && b.bottom <= innerHeight && b.top >= 0 ? 'ok' : `card ${Math.round(c.top)}..${Math.round(c.bottom)} next ${Math.round(b.top)}..${Math.round(b.bottom)}`; }));
        if (i === 0) await page.screenshot({ path: `${OUT}s9-${root}-${height}.png` });
        if (await page.evaluate(() => document.getElementById('onboarding').hidden)) break;
        await page.click('#onboardingNext');
      }
      say(`S9 ${root}/${width}x${height}`, out);
      await page.context().close();
    });
  };
  checks.S12 = async () => {
    const page = await open('/others', { width: 390 });
    const at = () => page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return `${e.tagName}#${e.id} ${e.dataset.other ?? ''} visible-ring:${e.matches(':focus-visible')} outline:${s.outlineStyle}`; });
    await page.tap('[data-other="99-names"]'); await page.waitForTimeout(900); say('S12 tapped open', await at());
    await page.tap('#backButton'); await page.waitForTimeout(500); say('S12 tapped back', await at());
    await page.focus('[data-other="how-to-pray"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); say('S12 keyed open', await at());
    await page.goBack(); await page.waitForTimeout(500); say('S12 browser back', await at());
    await page.context().close();
  };
  checks.S13 = async () => {
    delays.set('surah-2.json', 900); delays.set('quran/index.json', 300);
    let page = await open('/', { width: 390 });
    await page.click('[data-content-mode="quran"]'); await page.waitForTimeout(700); await page.click('[data-surah="2"]'); await page.waitForTimeout(1300);
    await page.reload({ waitUntil: 'commit' }); await page.waitForFunction(() => document.querySelector('.is-surah')); await page.goBack(); await page.waitForTimeout(2200);
    say('S13 back during load', await page.evaluate(() => [location.pathname, document.getElementById('quranReader').hidden, document.getElementById('screenTitle').textContent]));
    await page.context().close(); delays.clear();
    page = await open('/', { width: 390 });
    await page.click('[data-content-mode="quran"]'); await page.waitForTimeout(400);
    await page.evaluate(async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)); const c = (s) => document.querySelector(s).click(); c('[data-surah="112"]'); await w(300); c('#backButton'); await w(60); c('[data-surah="113"]'); await w(60); c('#backButton'); await w(400); });
    say('S14 fast', await page.evaluate(() => [location.pathname, document.getElementById('quranReader').hidden]));
    await page.focus('[data-surah="112"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); say('S15 enter', new URL(page.url()).pathname);
    await page.goBack(); await page.waitForTimeout(300); await page.focus('[data-surah="113"]'); await page.keyboard.press('Space'); await page.waitForTimeout(500); say('S15 space', new URL(page.url()).pathname);
    await page.context().close();
    page = await open('/hisn/chapter27', { width: 390 });
    await page.click('#settingsButton'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    say('S16', await page.evaluate(() => [document.querySelector('#settingsDialog').open, document.getElementById('app').classList.contains('is-reader'), location.pathname]));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400); say('S16 second', await page.evaluate(() => document.getElementById('app').classList.contains('is-reader')));
    say('S18', await page.evaluate(() => [...document.querySelectorAll('[aria-current="page"]')].map((b) => b.innerText.trim())));
    await page.context().close();
    for (const path of ['/bukhari/book1/%', '/bukhari/book1/%.pdf', '/quran/%/1', '/%E0%A4%A']) { const r = await (await fetch(`http://127.0.0.1:8123${path}`)); say(`S17 ${path}`, r.status); }
  };
  checks.HADITH = async () => {
    const page = await open('/', { width: 390, sw: 'allow' }); await page.waitForTimeout(2500); await page.reload(); await page.waitForTimeout(500);
    await page.context().setOffline(true); control.down = true;
    await page.click('[data-content-mode="hadith"]'); await page.waitForTimeout(500); say('HADITH offline', await page.evaluate(() => document.getElementById('hadithList').innerText));
    await page.context().setOffline(false); control.down = false;
    await page.route('**/v1/**', (route) => { const u = route.request().url(); const h = { id: 'h1', title: 'Sahih al-Bukhari 1', displayNumber: '1', canonicalUrl: 'https://fortressofmuslim.org/bukhari/book1/1', collection: { slug: 'bukhari', title: 'Sahih al-Bukhari' }, book: { number: '1', title: 'Revelation' }, chapter: null, narrator: null, grade: null, verificationStatus: 'verified', segments: [{ kind: 'translation', text: 'Deeds' }] };
      route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: u.includes('collections') ? { data: [] } : /hadith\?/.test(u) ? { data: [h], pagination: { nextCursor: null }, meta: { total: 1 } } : { data: h } }); });
    await page.click('[data-content-mode="quran"]'); await page.click('[data-content-mode="hadith"]'); await page.waitForTimeout(900);
    say('HADITH back online', await page.evaluate(() => document.getElementById('hadithList').innerText.slice(0, 60)));
    await page.click('[data-hadith-id]'); await page.waitForTimeout(400); say('HADITH open', new URL(page.url()).pathname);
    await page.click('[data-close-hadith]'); await page.waitForTimeout(400); say('HADITH closed', new URL(page.url()).pathname);
    await page.context().close();
  };
}

export function update({ checks, open, say, HOST, control, log }) {
  checks.S21 = async () => {
    const page = await open('/', { sw: 'allow', width: 390 });
    await page.evaluate(() => { window.__mark = 1; });
    await page.waitForTimeout(9000);
    say('S22 first visit kept, and controlled', await page.evaluate(() => [window.__mark === 1, Boolean(navigator.serviceWorker.controller)]));
    const context = page.context();
    control.build = 'build-next';
    await page.goto(`${HOST}/`); await page.waitForTimeout(9000);
    say('S21 update offered', await page.evaluate(async () => [document.getElementById('updateBanner').classList.contains('visible'), await caches.keys()]));
    await page.close(); await new Promise((r) => setTimeout(r, 1500));
    control.down = true; const from = log.length;
    const again = await context.newPage(); const errors = [];
    again.on('requestfailed', (r) => errors.push(r.url().replace(HOST, '')));
    await again.goto(`${HOST}/`); await again.waitForTimeout(2500);
    say('S21 no connection after an update', await again.evaluate(async () => [document.querySelector('script[type=module]').src.split('?')[1], document.querySelector('.home-grid, .simple-home, #homeView')?.innerText.slice(0, 60), document.body.innerText.includes('Loading...')]));
    say('S21 failed requests', errors); say('S21 asked for', log.slice(from).slice(0, 10));
    for (const mode of ['quran', 'prayerTimes', 'others']) { await again.click(`[data-mode="${mode}"]`).catch((e) => say('S21 click', String(e).slice(0, 80))); await again.waitForTimeout(500); say(`S21 ${mode}`, await again.evaluate(() => document.querySelector('#screenTitle').textContent)); }
    control.down = false; control.build = null; await context.close();
    const p2 = await open('/', { sw: 'allow', width: 390 }); await p2.waitForTimeout(6000);
    control.build = 'build-next2'; await p2.goto(`${HOST}/`); await p2.waitForSelector('#updateBanner.visible', { timeout: 20000 });
    await p2.click('#updateBanner button').catch(() => {}); await p2.waitForTimeout(3000);
    say('S22 pressing Update still moves to it', await p2.evaluate(() => document.querySelector('script[type=module]').src.split('?')[1]));
    control.build = null; await p2.context().close();
  };
}
export function pages({ checks, open, say, HOST, control }) {
  checks.PAGES = async () => {
    const page = await open('/', { sw: 'allow', width: 390 }); await page.waitForTimeout(6000);
    await page.goto(`${HOST}/privacy.html`); await page.waitForTimeout(800); await page.goto(`${HOST}/`); await page.waitForTimeout(800);
    say('PAGES app after the privacy page', await page.title());
    control.down = true;
    for (const path of ['/class', '/privacy.html', '/']) { await page.goto(HOST + path); await page.waitForTimeout(500); say(`PAGES offline ${path}`, await page.evaluate(() => `${document.title} | ${document.querySelector('h1').innerText} | ${document.body.innerText.slice(0, 90)}`)); }
    control.down = false; await page.context().close();
  };
}
export function links({ checks, open, say, over, HOST }) {
  checks.S23 = async () => {
    const page = await open('/hisn/chapter28', { width: 360 });
    const part = () => page.evaluate(() => [location.pathname, document.querySelector('#partCount').textContent, document.querySelector('#screenTitle').textContent]);
    for (let i = 0; i < 12 && (i < 3 || !(await page.$('#duaContent a.link'))); i += 1) { await page.click('#nextButton'); await page.waitForTimeout(80); }
    say('S23 at', await part());
    await page.click('#duaContent a.link'); await page.waitForTimeout(900); say('S23 opened', await part());
    await page.goBack(); await page.waitForTimeout(500); say('S23 phone Back', await part());
    await page.click('#duaContent a.link'); await page.waitForTimeout(900); await page.click('#backButton'); await page.waitForTimeout(600); say('S23 app Back', await part());
    const canonical = () => page.evaluate(() => [location.pathname, document.querySelector('link[rel=canonical]').href]);
    await page.goto(`${HOST}/others`); await page.waitForTimeout(700); await page.click('[data-other="99-names"]'); await page.waitForTimeout(1200); say('S24', await canonical());
    await page.click('[data-n99-open="21"]'); await page.waitForTimeout(900); say('S24 inside', await canonical());
    await page.goBack(); await page.waitForTimeout(500); say('S24 back', await canonical());
    await page.context().close();
    const big = await open('/quran/18/50', { root: 32, width: 360 }); await big.waitForTimeout(800); say('BIG 18:50', await over(big)); await big.context().close();
    for (const p of ['/quran/18/50', '/hisn/chapter27', '/others/99-names']) { const r = await fetch(`http://127.0.0.1:8123${p}`); const t = await r.text(); say(`SERVED ${p}`, [r.status, t.match(/<h1[^>]*>[^<]*/)?.[0], t.includes('id="prerender"')]); }
  };
}
export function reloadApp({ checks, open, say, HOST, control }) {
  checks.S27 = async () => {
    const page = await open('/quran/32/1', { sw: 'allow', width: 390 }); await page.waitForTimeout(6000);
    await page.goto(`${HOST}/quran/112/1`); await page.waitForTimeout(1500); await page.goto(`${HOST}/quran/32/1`); await page.waitForTimeout(1500);
    const saved = () => page.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async (k) => [k.replace(/build-.*/, 'build'), (await (await caches.open(k)).keys()).length]))));
    say('S27 before', await saved());
    const show = () => page.evaluate(() => { const el = document.getElementById('bootFallback'); el.hidden = false; el.style.display = 'flex'; });
    await show(); control.down = true; await page.click('#bootFallbackReload'); await page.waitForTimeout(1500);
    say('S27 no connection', [await page.textContent('#bootFallbackText'), await saved(), page.url()]);
    await page.screenshot({ path: 'x.png' }).catch(() => {});
    await page.goto(`${HOST}/quran/32/1`); await page.waitForTimeout(1200); say('S27 still opens offline', await page.textContent('#screenTitle'));
    control.down = false; await show(); await page.click('#bootFallbackReload'); await page.waitForTimeout(8000);
    say('S27 connected', [page.url(), await page.textContent('#screenTitle'), await saved()]);
    await page.context().close();
  };
}
export function roundTwo({ checks, open, say, HOST, control, OUT }) {
  checks.R2 = async () => {
    const page = await open('/', { sw: 'allow', width: 412, height: 800 }); await page.waitForTimeout(5000);
    const back = () => page.evaluate(() => getComputedStyle(document.getElementById('backButton')).visibility);
    await page.click('[data-advanced-filter="morning"]'); await page.waitForTimeout(300); say('S28 list', await back());
    for (const m of ['quran', 'hadith', 'ask']) { await page.click(`[data-content-mode="${m}"]`); await page.waitForTimeout(300); say(`S28 ${m}`, await back()); }
    await page.click('[data-content-mode="duas"]'); await page.waitForTimeout(200); say('S28 back on the list', [await back(), await page.textContent('#screenTitle')]);
    await page.click('#backButton'); await page.waitForTimeout(200); say('S28 closed', [await back(), await page.textContent('#screenTitle')]);
    control.down = true; await page.click('#settingsButton'); await page.click('[data-settings-toggle="quran"]'); await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector('input[value="indopak"]').click()); await page.waitForTimeout(700);
    say('S30', await page.evaluate(() => { const t = document.getElementById('toast'); const r = t.getBoundingClientRect(); const s = getComputedStyle(t); return [t.textContent, s.opacity, [r.x, r.y, r.width, r.height].map(Math.round), t.matches(':popover-open'), document.querySelector('dialog[open]')?.id]; }));
    say('S30 sample saved', await page.evaluate(async () => Boolean(await caches.match('/assets/quran-indopak-sample.svg'))));
    await page.waitForTimeout(6000); say('S30 gone', await page.evaluate(() => getComputedStyle(document.getElementById('toast')).opacity));
    control.down = false; await page.context().close();
    for (const [root, width] of [[16, 360], [16, 412], [24, 412], [24, 360], [32, 412]]) {
      const p = await open('/', { root, width });
      say(`S31 ${root}/${width}`, await p.evaluate(() => [...document.querySelectorAll('.advanced-card')].filter((c) => { const a = c.querySelector('.advanced-card-count').getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(c.querySelector('.advanced-card-title')); return [...r.getClientRects()].some((b) => a.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top); }).length + ' covered, height ' + Math.round(document.querySelectorAll('.advanced-card')[1].getBoundingClientRect().height)));
      await p.context().close();
    }
    const t = await open('/', { width: 915, height: 412 }); await t.click('[data-content-group="worship"]'); await t.waitForTimeout(300); await t.click('#worshipSubnav [data-content-mode="tasbih"]'); await t.waitForTimeout(500);
    say('S33', await t.evaluate(() => { const b = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }; return { count: b('#tasbihCount'), ring: b('.tasbih-progress-ring'), area: b('#tasbihTapArea'), bar: b('#worshipSubnav'), scroll: document.documentElement.scrollHeight }; }));
    await t.context().close();
    const h = await open('/', { width: 390 }); await h.click('[data-content-mode="hadith"]'); await h.waitForTimeout(1500); say('S32', await h.evaluate(() => document.getElementById('hadithHome').innerText.slice(0, 160)));
    await h.context().close();
  };
}
export function roundThree({ checks, open, say, HOST, log, control, OUT }) {
  checks.S35 = async () => {
    let page = await open('/', { sw: 'allow', width: 390 }); await page.waitForTimeout(6000);
    for (const id of ['99-names', 'tajweed', 'how-to-pray', 'quiz']) { await page.goto(`${HOST}/others/${id}`); await page.waitForTimeout(3000); }
    await page.goto(`${HOST}/quran/112/1`); await page.waitForTimeout(1200);
    await page.click('#settingsButton'); await page.click('[data-settings-toggle="quran"]'); await page.waitForTimeout(400);
    await page.click('input[name=quranScript][value=indopak]', { force: true }); await page.waitForTimeout(2500);
    await page.goto(`${HOST}/quran/112/1`); await page.waitForTimeout(1500);
    say('S35 before', await page.evaluate(() => [document.querySelectorAll('.ayah-arabic.is-indopak').length, document.querySelector('script[type=module]').src.split('?')[1]]));
    const context = page.context(); control.build = 'build-next'; const from = log.length;
    await page.goto(`${HOST}/`); await page.waitForSelector('#updateBanner.visible', { timeout: 30000 });
    say('S35 fetched by the update', [...new Set(log.slice(from).filter((u) => /others\/|on-demand/.test(u)).map((u) => u.split('?')[0].split('/').slice(-2).join('/')))].length);
    say('S35 quiz fetched', log.slice(from).filter((u) => /others\/quiz/.test(u)));
    say('S35 duas fetched', log.slice(from).filter((u) => /duas\.json/.test(u)));
    await page.close(); await new Promise((r) => setTimeout(r, 1500)); control.down = true;
    page = await context.newPage();
    for (const id of ['99-names', '99-names/al-ghaffar', 'tajweed', 'how-to-pray', 'how-to-pray/wudu', 'how-to-pray/prayer/sujud']) {
      await page.goto(`${HOST}/others/${id}`); await page.waitForTimeout(1500);
      say(`S35 offline ${id}`, await page.evaluate(() => [document.querySelector('script[type=module]').src.split('?')[1], document.querySelector('#screenTitle').textContent, document.querySelector('.others-problem h2')?.textContent ?? 'open', [...document.querySelectorAll('#othersFeature img')].filter((i) => i.complete && !i.naturalWidth).length]));
    }
    await page.goto(`${HOST}/quran/112/1`); await page.waitForTimeout(1500);
    say('S35 offline IndoPak', await page.evaluate(() => [document.querySelectorAll('.ayah-arabic.is-indopak').length, document.querySelectorAll('.ayah').length]));
    say('S35 stores', await page.evaluate(() => caches.keys()));
    control.down = false; control.build = null; await context.close();
  };
  checks.S37 = async () => {
    for (const p of ['/quran/93', '/quran/93/', '/quran/115']) { const r = await fetch(`http://127.0.0.1:8123${p}`, { redirect: 'manual' }); say(`S37 ${p}`, [r.status, r.headers.get('location')]); }
    const page = await open('/others/how-to-pray/wudu', { width: 1280, height: 800 }); await page.waitForTimeout(1500);
    const tab = await page.$('[data-content-mode="others"]'); say('S38 tab visible', await tab.isVisible());
    await tab.evaluate((el) => el.click()); await page.waitForTimeout(500); say('S38', await page.evaluate(() => [location.pathname, document.querySelector('#othersMenu').hidden]));
    await page.goBack(); await page.waitForTimeout(900); say('S38 back', await page.evaluate(() => [location.pathname, document.querySelector('#screenTitle').textContent])); await page.context().close();
  };
  checks.FEAT = async () => {
    const page = await open('/others/99-names', { width: 390 }); await page.waitForTimeout(1500);
    for (const q of ['کریم', 'Rehman', 'Dhul Jalal wal Ikram', 'love', 'zzz']) { await page.fill('input[type=search]:visible', q); await page.waitForTimeout(300); say(`N ${q}`, await page.evaluate(() => [...document.querySelectorAll('[data-n99-open]')].filter((e) => e.offsetParent).slice(0, 4).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 30)))); }
    await page.goto(`${HOST}/others/how-to-pray/times/dhuhr/2/tashahhud`); await page.waitForTimeout(1200); say('P16', await page.evaluate(() => [document.querySelector('#othersFeature h2').textContent, [...document.querySelectorAll('.o-note')].map((e) => e.textContent)]));
    await page.goto(`${HOST}/others/quiz`); await page.waitForTimeout(1500);
    const begun = () => page.evaluate(() => [document.querySelector('[name=qz-age]:checked').value, document.querySelector('.qz-start').textContent]);
    const one = async () => { await page.goto(`${HOST}/others/quiz/daily`); await page.waitForTimeout(1500); await page.click('.qz-option'); await page.waitForTimeout(300); await page.goto(`${HOST}/others/quiz`); await page.waitForTimeout(1200); };
    await one(); say('Q17 adult', await begun());
    await page.click('[name=qz-age][value=junior]', { force: true }); await one(); say('Q17 junior', await begun());
    await page.click('[name=qz-age][value=adult]', { force: true }); await page.waitForTimeout(300); say('Q17 adult again', await begun());
    await page.goto(`${HOST}/others/quiz/daily`); await page.waitForTimeout(1200);
    for (let i = 0; i < 4; i += 1) { await page.waitForTimeout(800); await page.click('.qz-option'); await page.waitForTimeout(800); if (i < 3) await page.click('.qz-next'); }
    await page.goto(`${HOST}/others/quiz`); await page.waitForTimeout(1200); say('Q18 left at the last explanation', [await begun(), await page.textContent('.qz-streak')]);
    await page.context().close();
  };
  checks.BACKUP = async () => {
    const page = await open('/quran/112/1', { width: 390 }); await page.waitForTimeout(1200);
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.evaluate(() => localStorage.setItem('fortress_quiz_v1', '{"age":"teen"}'));
    await page.click('#settingsButton'); await page.click('[data-settings-toggle="data"]'); await page.waitForTimeout(400);
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.click('#exportDataButton')]);
    const file = await download.path(); const text = (await import('node:fs')).readFileSync(file, 'utf8'); say('BACKUP export', [download.suggestedFilename(), Object.keys(JSON.parse(text))]);
    await page.evaluate(() => localStorage.removeItem('fortress_quiz_v1'));
    await page.setInputFiles('#importDataInput', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await page.waitForTimeout(1500);
    say('BACKUP import', [await page.evaluate(() => [localStorage.getItem('fortress_quiz_v1'), document.querySelector('#toast')?.textContent]), errors]);
    say('BACKUP fetched once', log.filter((u) => u.includes('backup.js'))); await page.context().close();
  };
  checks.FOUR = async () => {
    let page = await open('/', { sw: 'allow', width: 390 }); await page.waitForTimeout(6000);
    for (const id of ['99-names', 'how-to-pray', 'tajweed']) { await page.goto(`${HOST}/others/${id}`); await page.waitForTimeout(2500); }
    const stored = () => page.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async (k) => [k, (await (await caches.open(k)).keys()).length]))));
    say('S41 before', await stored());
    for (const how of ['button', 'page']) {
      if (how === 'button') { await page.goto(`${HOST}/`); await page.waitForTimeout(800); await page.evaluate(() => { const el = document.getElementById('bootFallback'); el.hidden = false; el.style.display = 'flex'; }); await page.click('#bootFallbackReload'); } else await page.goto(`${HOST}/reset.html`);
      await page.waitForTimeout(8000); say(`S41 after the ${how}`, await stored());
      control.down = true;
      for (const id of ['99-names/al-ghaffar', 'tajweed', 'how-to-pray/wudu']) { await page.goto(`${HOST}/others/${id}`); await page.waitForTimeout(1200); say(`S41 offline ${id}`, await page.evaluate(() => [document.querySelector('#screenTitle').textContent, document.querySelector('.others-problem h2')?.textContent ?? 'open'])); }
      control.down = false;
    }
    await page.context().close();
    for (const root of [16, 24, 32]) for (const width of [360, 412, 1280]) for (const ch of [26, 85]) { const p = await open(`/hisn/chapter${ch}`, { root, width }); await p.waitForTimeout(500);
      say(`S43 ${root}/${width}/${ch}`, await p.evaluate(() => { const b = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
        const h = document.querySelector('#duaTitle'); const c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(h).font; const long = Math.max(...h.textContent.split(/[ ]/).map((w) => c.measureText(w).width));
        return { title: b('#duaTitle'), longest: Math.round(long), star: b('#readerFavouriteButton'), pdf: b('#readerPdfButton'), over: document.documentElement.scrollWidth - innerWidth }; }));
      if (ch === 85 && width === 412) await p.screenshot({ path: `${OUT}/s43-${root}.png` }); await p.context().close(); }
  };
  checks.S42 = async () => {
    const d = await open('/hisn/chapter28', { width: 390 }); await d.waitForTimeout(1500);
    const session = () => d.evaluate(() => [navigator.mediaSession.playbackState, navigator.mediaSession.metadata?.title ?? null]);
    await d.click('[data-dua-track]'); await d.waitForTimeout(700); say('S42 pressed', await session()); await d.click('#nextButton'); await d.waitForTimeout(500); say('S42 next part', await session());
    await d.goto(`${HOST}/`); await d.waitForTimeout(600); await d.fill('#searchInput', 'istikhara').catch((e) => say('search', String(e).slice(0, 80))); await d.waitForTimeout(500); say('S44 search', await d.evaluate(() => [...document.querySelectorAll('#duaList > *')].slice(0, 3).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 90))));
    await d.context().close();
  };
}
