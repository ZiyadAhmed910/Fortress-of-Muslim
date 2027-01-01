import { els } from '../dom.js';
import { keepDownloads } from '../offline-library.js';
import { loadPrefs } from '../quran.js';
import { CACHES } from '../storage.js';
import { toast } from '../utils.js';

// Settings > Quran > Offline Quran: saves every surah on the device, and says how many are saved. Fetched
// when that section is opened, so that it is not part of what every visitor downloads.
const SURAHS = Array.from({ length: 114 }, (_, i) => i + 1);
// How many surah files the download keeps in flight -- the same reasoning as the audio download's
// window, over 114 static files instead of one surah's ayahs.
const SURAH_CONCURRENCY = 5;
// The same name sw.js stores surahs under. Taken from storage.js, whose list test/storage.test.js
// checks against sw.js, so the download and the worker cannot drift apart.
const QURAN_TEXT_CACHE = CACHES.find((cache) => cache.key === 'quranText').name;
const absoluteUrl = (path) => new URL(path, document.baseURI).href;

/**
 * Which surahs are already stored for offline reading.
 *
 * Read straight from the cache rather than from anything remembered, because the cache is what
 * actually opens a surah offline -- and Settings > Data or the browser can clear it at any time.
 */
export async function savedSurahNumbers(wanted = {}) {
  if (typeof caches === 'undefined' || !(await caches.has(QURAN_TEXT_CACHE))) return new Set();
  const missing = await missingFiles(await caches.open(QURAN_TEXT_CACHE), wanted);
  return new Set(SURAHS.filter((number) => !missing.get(number).length));
}

/** The files each surah still needs to open offline, by surah number. */
async function missingFiles(cache, { withWords = false, withIndopak = false }) {
  const indopak = withIndopak ? await import('./quran-indopak.js') : null;
  const saved = new Set((await cache.keys()).map((request) => request.url));
  return new Map(SURAHS.map((number) => [number, [
    `./data/quran/surah-${number}.json`,
    // Save the shared reading font exactly once, even before a worker controls the page.
    ...(withWords && number === 1 ? ['./data/quran/fortress-naskh-v1.woff2'] : []),
    ...(withWords ? [`./data/quran/words-${number}.json`] : []),
    ...(indopak ? indopak.surahFiles(number) : []),
  ].map(absoluteUrl).filter((url) => !saved.has(url))]));
}

const wholeSurah = () => ({ withWords: true, withIndopak: loadPrefs().script === 'indopak' });

/**
 * Saves every surah so the whole Quran is readable offline. Reports progress as it goes.
 *
 * Each file is written to the Quran cache here, rather than fetched and left for the service worker
 * to store on the way past. That left the download depending on the page being controlled by the
 * worker: after a hard reload, or on the very first visit before the worker took over, every surah
 * was fetched, "Saved" was shown, and nothing was kept. It also kept all 114 parsed surahs (~9MB)
 * in memory for the rest of the session, which nothing needed.
 *
 * Surahs already stored are skipped, so pressing it again after a dropped connection finishes the
 * rest instead of starting over, and costs nothing once everything is saved.
 *
 * The word-by-word files come too (2.9MB for all 114, next to 5.9MB of text). They were only ever
 * stored as a surah was opened in word mode, so someone who had "downloaded the full Quran" found
 * word mode empty the first time they tried it offline. A surah counts as saved once both its files
 * are; one saved before this change only fetches its word file. With the IndoPak writing style chosen,
 * its text and font are part of the download in the same way.
 */
export async function downloadFullQuran(onProgress) {
  if (typeof caches === 'undefined') throw new Error('This browser cannot store the Quran offline.');
  const total = SURAHS.length;
  const cache = await caches.open(QURAN_TEXT_CACHE);
  const missing = await missingFiles(cache, wholeSurah());
  const pending = SURAHS.filter((number) => missing.get(number).length);
  let done = total - pending.length;
  let failed = 0;
  let quotaExceeded = false;
  let next = 0;
  onProgress?.(done, total, failed);
  // A few at a time, rather than one at a time or all 114 at once. All 114 would stall a phone on a
  // weak connection and make the progress readout meaningless, which is why this was sequential;
  // sequential then spent 114 round trips of latency to move 8.8MB of JSON, most of it waiting.
  await Promise.all(Array.from({ length: Math.min(SURAH_CONCURRENCY, pending.length) }, async () => {
    while (next < pending.length && !quotaExceeded) {
      const number = pending[next++];
      try {
        for (const url of missing.get(number)) {
          const response = await fetch(url);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          await cache.put(url, response);
        }
      } catch (error) {
        failed += 1;
        if (error?.name === 'QuotaExceededError') quotaExceeded = true;
      }
      done += 1;
      onProgress?.(done, total, failed);
    }
  }));
  return { total, failed, skipped: total - pending.length, quotaExceeded };
}

/** Sets the Settings button from what is actually stored. Run when the Quran section is opened. */
export async function syncDownloadButton() {
  const button = els.quranDownloadButton;
  if (!button || button.dataset.busy) return;
  try {
    const saved = (await savedSurahNumbers(wholeSurah())).size;
    const total = SURAHS.length;
    button.textContent = saved >= total ? 'Saved' : saved > 0 ? `Download (${saved}/${total} saved)` : 'Download';
    button.title = saved >= total ? 'Every surah is saved on this device. Press to check again.' : '';
  } catch {
    // Best-effort: the button still works without the count.
  }
}

/** The button was pressed. */
export async function pressDownload() {
  const button = els.quranDownloadButton;
  if (button.dataset.busy) return;
  button.dataset.busy = '1';
  button.disabled = true;
  const original = button.textContent;
  try {
    const { total, failed, skipped, quotaExceeded } = await downloadFullQuran((done, count) => {
      button.textContent = `${done}/${count}`;
    });
    button.textContent = failed ? `${total - failed}/${total} saved` : 'Saved';
    if (!quotaExceeded && total - failed > 0) keepDownloads();
    if (quotaExceeded) toast('Not enough space on this device to save the whole Quran.');
    else if (failed) toast(`${failed} surah${failed === 1 ? '' : 's'} could not be downloaded. Press again to finish.`);
    else toast(skipped === total ? 'The whole Quran is already saved on this device.' : 'Full Quran saved for offline reading.');
  } catch {
    button.textContent = original;
    toast('The Quran could not be downloaded.');
  } finally {
    delete button.dataset.busy;
    button.disabled = false;
  }
}
