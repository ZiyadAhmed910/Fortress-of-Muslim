export default function add({ checks, open, over, say, OUT, log, pool }) {
  const answer = async (page) => { await page.waitForTimeout(500); await page.click('.qz-option >> nth=0'); await page.waitForTimeout(500); };
  checks.QHOME = async () => {
    const from = log.length;
    const page = await open('/others/quiz', { height: 740 }); await page.waitForSelector('.qz-topic'); await page.waitForTimeout(1500);
    say('QHOME fetched', log.slice(from).filter((u) => /quiz|surah-art|viewer|others\//.test(u)));
    const at = log.length;
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
    await page.waitForTimeout(500);
    say('QHOME after scrolling', { more: log.slice(at).filter((u) => /surah-art/.test(u)).length, blank: await page.evaluate(() => [...document.querySelectorAll('.qz-topic img')].filter((i) => !i.naturalWidth).length) });
    await page.screenshot({ path: `${OUT}q-home-16-360.png`, fullPage: true });
    await page.context().close();
  };
  checks.QTEXT = async () => {
    const cut = (page) => page.evaluate(() => [...document.querySelectorAll('.qz-topic, .qz-mode, .qz-ages label')].filter((el) => { const b = el.getBoundingClientRect(); return [...el.querySelectorAll('strong, small, span')].some((x) => { if (x.matches('.qz-sr, .qz-sr *')) return false; const r = x.getBoundingClientRect(); return r.top < b.top - 1 || r.bottom > b.bottom + 1 || r.right > b.right + 1 || x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline'; }); }).map((el) => el.textContent.trim().slice(0, 30)));
    await pool([[16, 360], [16, 320], [16, 390], [20, 360], [24, 360], [24, 412], [32, 360], [32, 412], [16, 1280], [24, 1280], [16, 760]], async ([root, width]) => {
      const page = await open('/others/quiz', { root, width, height: 800 }); await page.waitForSelector('.qz-topic');
      say(`QTEXT home ${root}/${width}`, { ...(await over(page, '.qz')), cut: await cut(page), wide: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) });
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}q-home-${root}-${width}.png`, fullPage: true });
      say(`QTEXT tiles ${root}/${width}`, await page.evaluate(() => [...document.querySelectorAll('.qz-topic')].slice(0, 5).map((t) => { const b = t.getBoundingClientRect(); const i = t.querySelector('img').getBoundingClientRect(); const l = t.querySelector('.qz-topic-label').getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)} picture ${Math.round(i.width)}x${Math.round(i.height)} words ${Math.round(l.height)} at ${Math.round(b.bottom - l.bottom)}`; })));
      for (const path of ['daily', 'match', 'clock']) { await page.goto(`${new URL(page.url()).origin}/others/quiz/${path}`); await page.waitForSelector('.qz-prompt'); await page.waitForTimeout(400); say(`QTEXT ${path} ${root}/${width}`, await over(page, '.qz')); }
      await page.context().close();
    });
  };
  checks.QPLAY = async () => {
    const page = await open('/others/quiz/daily', { width: 360, height: 640 }); await page.waitForSelector('.qz-option');
    const twice = async (selector) => {
      const target = page.locator(selector).last();
      await target.evaluate((el) => { if (!el.closest('.qz-sheet')) el.scrollIntoView({ block: 'center', behavior: 'instant' }); }); await page.waitForTimeout(120);
      const b = await target.boundingBox(); const x = b.x + b.width / 2; const y = b.y + b.height / 2;
      await page.touchscreen.tap(x, y); await page.waitForTimeout(140); await page.touchscreen.tap(x, y); await page.waitForTimeout(520);
      return page.evaluate(() => `${document.querySelector('.qz-count')?.textContent ?? 'results'} ${document.querySelector('.qz-sheet')?.hidden === false ? 'answered' : 'asking'}`);
    };
    await page.waitForTimeout(500);
    const steps = [];
    for (let i = 0; i < 5; i += 1) {
      steps.push(await twice('.qz-option'));
      if (i === 1) say('QPLAY explanation', (await page.textContent('.qz-why')).length > 5);
      steps.push(await twice('.qz-next'));
      if (i === 2) { await page.reload(); await page.waitForSelector('.qz-option'); await page.waitForTimeout(500); steps.push(`reload: ${await page.textContent('.qz-count')}`); }
    }
    say('QPLAY double taps', steps);
    await page.waitForSelector('.qz-recap');
    await page.evaluate(() => document.querySelectorAll('.qz-recap').forEach((d) => { d.open = true; }));
    await page.waitForTimeout(600);
    say('QPLAY results', { ...(await over(page, '.qz')), clues: await page.locator('.qz-recap .qz-picture, .qz-recap .qz-arabic').count(), said: await page.locator('.qz-recap summary .qz-sr').allTextContents() });
    await page.screenshot({ path: `${OUT}q-results.png`, fullPage: true });
    await page.context().close();
  };
  checks.QPICTURE = async () => {
    // Beat the clock with a picture open, the app put away and brought back.
    const page = await open('/others/quiz', { width: 390 }); await page.waitForSelector('.qz-mode');
    let found = false;
    for (let i = 0; i < 12 && !found; i += 1) {
      await page.goto(`${new URL(page.url()).origin}/others/quiz/clock`); await page.waitForSelector('.qz-option');
      found = await page.locator('.qz-picture').count() > 0;
      for (let k = 0; k < 6 && !found; k += 1) { await page.keyboard.press('a'); await page.waitForTimeout(1650); found = await page.locator('.qz-picture').count() > 0; }
    }
    await page.click('.qz-picture'); await page.waitForSelector('dialog.pv'); await page.waitForTimeout(400);
    const left = () => page.textContent('.qz-clock-left');
    const before = await left();
    await page.evaluate(() => { for (const hidden of [true, false]) { Object.defineProperty(document, 'hidden', { value: hidden, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } });
    await page.waitForTimeout(3000);
    const after = await left();
    await page.keyboard.press('Escape'); await page.waitForTimeout(2500);
    say('QPICTURE clock', { found, before, after, closed: await left(), url: new URL(page.url()).pathname });
    await page.context().close();
  };
  checks.QMATCH = async () => {
    const page = await open('/others/quiz/match'); await page.waitForSelector('.qz-tile');
    const seen = [];
    for (let i = 0; i < 6; i += 1) {
      const id = await page.evaluate(() => document.querySelector('.qz-tile[data-side="left"]:not(:disabled)').dataset.id);
      for (const side of ['left', 'right']) { await page.focus(`.qz-tile[data-side="${side}"][data-id="${id}"]`); await page.keyboard.press('Enter'); }
      await page.waitForTimeout(i === 4 ? 1000 : 100);
      seen.push(await page.evaluate(() => document.activeElement.className.split(' ')[0]));
    }
    say('QMATCH focus after each pair', seen);
    await page.context().close();
    const wide = await open('/others/quiz/listen', { width: 390 }); await wide.waitForSelector('.qz-play');
    for (let i = 0; i < 6; i += 1) { await answer(wide); await wide.click('.qz-next'); }
    await wide.waitForSelector('.qz-recap'); await wide.evaluate(() => document.querySelectorAll('.qz-recap').forEach((d) => { d.open = true; }));
    say('QMATCH listen results', await wide.locator('.qz-recap .qz-play').count());
    await wide.screenshot({ path: `${OUT}q-listen.png` });
    await wide.context().close();
  };
}
