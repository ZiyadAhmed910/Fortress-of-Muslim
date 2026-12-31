export default function add({ checks, open, over, say, OUT, pool, log }) {
  const G = '/others/how-to-pray';
  checks.FIT = async () => {
    await pool([[16, 360], [16, 412], [24, 360], [32, 360], [32, 412], [24, 275], [16, 275], [16, 1280]].flatMap((s) => ['', '/times/dhuhr', '/times/dhuhr/3/ruku', '/prayer/after', '/before', '/wudu', '/prayer/surah'].map((p) => [...s, p])), async ([root, width, p]) => {
      const page = await open(G + p, { root, width });
      await page.waitForSelector('.others-feature > *');
      const r = await over(page, '.others-feature');
      const cut = await page.evaluate(() => [...document.querySelectorAll('.others-feature button, .others-feature dd, .others-feature strong')].filter((b) => b.scrollWidth > b.clientWidth + 1 && getComputedStyle(b).display !== 'inline').map((b) => b.textContent.trim().slice(0, 14)));
      if (r.scroll > 0 || r.bad.length || cut.length) say(`FIT ${root}/${width} ${p || 'home'}`, { ...r, cut });
      if (width === 360 || root === 32) await page.screenshot({ path: `${OUT}pray-${root}-${width}-${p.replace(/\//g, '_') || 'home'}.png` });
      await page.context().close();
    });
    say('FIT', 'done');
  };
  checks.SIDE = async () => {
    await pool([[915, 412], [568, 320], [640, 400], [800, 360], [1280, 720]].flatMap((s) => ['/prayer/sujud', '/prayer/salam'].map((p) => [...s, p])), async ([width, height, p]) => {
      const page = await open(G + p, { width, height });
      await page.waitForSelector('.pray-text h2');
      await page.waitForTimeout(400);
      say(`SIDE ${width}x${height} ${p}`, await page.evaluate(() => { const b = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }; return { header: b('.topbar'), figure: b('.pray-figure'), bar: b('.pray-bar'), h2: b('.pray-text h2') }; }));
      if (width < 1000) { await page.evaluate(() => window.scrollTo(0, 200)); await page.waitForTimeout(200); say(`SIDE scrolled ${width}x${height} ${p}`, await page.evaluate(() => { const b = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }; return { header: b('.topbar'), figure: b('.pray-figure'), bar: b('.pray-bar') }; })); }
      await page.screenshot({ path: `${OUT}side-${width}-${p.split('/')[2]}.png` });
      await page.context().close();
    });
  };
  checks.WALK = async () => {
    const page = await open(`${G}/times/dhuhr`, { width: 390 });
    await page.click('.pray-rakah:nth-of-type(3) .pray-thumb >> nth=1');
    const seen = [];
    for (let i = 0; i < 30 && await page.$('.pray-step'); i += 1) {
      seen.push(`${new URL(page.url()).pathname.split('dhuhr/')[1]} [${await page.textContent('#screenSubtitle')}]`);
      await page.click('.pray-bar button:last-child');
    }
    say('WALK', seen); say('WALK end', page.url());
    await page.goBack(); await page.waitForTimeout(300); say('WALK back', page.url());
    await page.goto(new URL(`${G}/times/anything`, page.url()).href); await page.waitForTimeout(700);
    say('WALK anything', [page.url(), Boolean(await page.$('.pray-home'))]);
    await page.goto(new URL(`${G}/prayer`, page.url()).href); await page.waitForTimeout(700);
    await page.click('#settingsButton'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
    say('WALK arrows in settings', page.url()); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.goto(new URL(`${G}/prayer/after`, page.url()).href); await page.waitForTimeout(900);
    say('WALK after', await page.$$eval('.pray-words', (c) => c.map((x) => x.innerText.replace(/\n+/g, ' / ').slice(0, 260))));
    await page.goto(new URL(`${G}/prayer/surah`, page.url()).href); await page.waitForTimeout(900);
    say('WALK surah', await page.$$eval('.pray-ayahs li', (c) => c.map((x) => x.querySelector('.pray-translit')?.textContent)));
    await page.screenshot({ path: `${OUT}surah.png`, fullPage: true });
    say('WALK link', await page.$$eval('.pray-text .pray-link', (l) => l.map((a) => a.href)));
    await page.context().close();
    const off = await open(G, { sw: 'allow' }); await off.evaluate(() => navigator.serviceWorker.ready); await off.waitForTimeout(1500);
    await off.goto(new URL(`${G}`, off.url()).href); await off.waitForTimeout(2500);
    say('WALK saved', await off.evaluate(async () => (await (await caches.open('fortress-quran-v1')).keys()).map((r) => r.url.split('/').pop())));
    await off.context().close();
  };
}
