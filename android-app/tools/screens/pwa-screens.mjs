// Screenshots of the website at a phone's size, for comparing the Android app against it screen by
// screen. Run by .github/workflows/android-screens.yml with the site served from pwa-website/.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] || 'shots/pwa';
mkdirSync(out, { recursive: true });
const base = process.env.PWA_URL || 'http://127.0.0.1:8080/';

// Each scene starts from a fresh home page, then clicks its way to the screen.
const scenes = [
  ['01-home', []],
  ['02-duas-all', ['[data-advanced-filter="all"]']],
  ['03-duas-morning', ['.advanced-bottom-nav [data-advanced-filter="morning"]']],
  ['04-duas-moods', ['.advanced-bottom-nav [data-advanced-filter="moods"]']],
  ['05-duas-favourites', ['.advanced-bottom-nav [data-advanced-filter="favourites"]']],
  ['06-dua-reader', ['[data-advanced-filter="all"]', '#duaList [data-open="0"]']],
  ['07-dua-reader-2', ['[data-advanced-filter="all"]', '#duaList [data-open="1"]']],
  ['08-quran', ['[data-content-mode="quran"]']],
  ['09-quran-juz', ['[data-content-mode="quran"]', '#quranByJuz']],
  ['10-surah-fatiha', ['[data-content-mode="quran"]', '.surah-row[data-surah="1"]']],
  ['11-surah-baqarah', ['[data-content-mode="quran"]', '.surah-row[data-surah="2"]']],
  ['12-hadith', ['[data-content-mode="hadith"]'], 4000],
  ['13-ask', ['[data-content-mode="ask"]']],
  ['14-prayer', ['[data-content-group="worship"]']],
  ['15-qibla', ['[data-content-group="worship"]', '#worshipSubnav [data-content-mode="qibla"]']],
  ['16-tasbih', ['[data-content-group="worship"]', '#worshipSubnav [data-content-mode="tasbih"]']],
  ['17-calendar', ['[data-content-group="worship"]', '#worshipSubnav [data-content-mode="calendar"]']],
  ['18-settings', ['#settingsButton']],
];

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
for (const theme of ['dark', 'light']) {
  for (const [name, clicks, settle] of scenes) {
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      colorScheme: theme, serviceWorkers: 'block', reducedMotion: 'reduce',
      // Makkah, so prayer times, qibla and the calendar have something to show.
      geolocation: { latitude: 21.4225, longitude: 39.8262 }, permissions: ['geolocation'], timezoneId: 'Asia/Riyadh',
    });
    await ctx.addInitScript((t) => {
      localStorage.setItem('fortress_onboarding_seen', '99');
      localStorage.setItem('darkMode', t === 'dark' ? 'true' : 'false');
      localStorage.setItem('installPromptDismissed', String(Date.now()));
    }, theme);
    const page = await ctx.newPage();
    try {
      await page.goto(base, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      for (const selector of clicks) {
        await page.click(selector, { timeout: 8000 });
        await page.waitForTimeout(900);
      }
      if (settle) await page.waitForTimeout(settle);
      // Hide the install banner, which the app has no counterpart for.
      await page.addStyleTag({ content: '.install-banner,[class*="install"]{display:none!important}' });
      await page.screenshot({ path: `${out}/${name}-${theme}.png` });
      await page.screenshot({ path: `${out}/${name}-${theme}-full.png`, fullPage: true });
    } catch (e) {
      console.log(`${name}-${theme}: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
}
await browser.close();
