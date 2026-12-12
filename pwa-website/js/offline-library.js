// What recitation is saved on this device, surah by surah, and a way to remove one surah at a time.
//
// Settings > Data used to show recitation as one line with one Clear button. Someone who had saved
// Al-Baqarah in two reciters and wanted to free the space taken by one of them had to throw away
// every surah they had ever downloaded. This reads the audio cache itself -- the only honest record,
// since the browser or a Clear can empty it at any time -- and groups it by reciter and surah.
//
// It also asks the browser to keep what was downloaded. Without that, storage is "best effort": a
// phone short of space may delete it with no warning, which is exactly when someone is offline and
// counting on it.

export const QURAN_AUDIO_CACHE = 'fortress-quran-audio-v1';

// SSSAAA.mp3 under a reciter's folder, on either source: our media host (…/quran/<reciter>/…) or
// everyayah (…/data/<reciter>/…). Word audio (…/wbw/SSS_AAA_PPP.mp3) does not match, on purpose:
// it is fetched as words are tapped and belongs to no reciter's download.
const AYAH_FILE = /\/(?:quran|data)\/([^/]+)\/(\d{3})(\d{3})\.mp3$/;

/** The reciter, surah and ayah an audio address is for, or null if it is not one ayah's recitation. */
export function parseAyahAudioUrl(url) {
  let path;
  try {
    path = new URL(url).pathname;
  } catch {
    return null;
  }
  const match = AYAH_FILE.exec(path);
  if (!match || match[1] === 'wbw') return null;
  const surah = Number(match[2]);
  const ayah = Number(match[3]);
  if (surah < 1 || surah > 114 || ayah < 1) return null;
  return { reciter: match[1], surah, ayah };
}

const responseBytes = (response) => {
  const header = Number(response?.headers?.get?.('content-length'));
  return Number.isFinite(header) && header > 0 ? header : 0;
};

/**
 * Every saved ayah of recitation, grouped: [{ reciter, surahs: [{ surah, ayahs, bytes }] }], reciters
 * and surahs in order. `ayahs` counts distinct ayahs, so a surah stored once under each source still
 * reads as one copy; `bytes` counts both, because both take space.
 *
 * Sizes come from Content-Length only. Reading every body to add them up would pull hundreds of
 * megabytes through memory to print a list, and every file our download stores carries the header.
 */
export async function savedRecitation() {
  if (typeof caches === 'undefined' || !(await caches.has(QURAN_AUDIO_CACHE))) return [];
  const cache = await caches.open(QURAN_AUDIO_CACHE);
  const byReciter = new Map();
  for (const request of await cache.keys()) {
    const parsed = parseAyahAudioUrl(request.url);
    if (!parsed) continue;
    if (!byReciter.has(parsed.reciter)) byReciter.set(parsed.reciter, new Map());
    const surahs = byReciter.get(parsed.reciter);
    if (!surahs.has(parsed.surah)) surahs.set(parsed.surah, { surah: parsed.surah, ayahSet: new Set(), bytes: 0 });
    const entry = surahs.get(parsed.surah);
    entry.ayahSet.add(parsed.ayah);
    entry.bytes += responseBytes(await cache.match(request));
  }
  return [...byReciter.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([reciter, surahs]) => ({
      reciter,
      surahs: [...surahs.values()]
        .sort((a, b) => a.surah - b.surah)
        .map(({ surah, ayahSet, bytes }) => ({ surah, ayahs: ayahSet.size, bytes })),
    }));
}

/** Surahs saved whole for one reciter, given each surah's ayah count. */
export function completeSurahs(library, reciter, ayahCountOf) {
  const group = library.find((entry) => entry.reciter === reciter);
  if (!group) return new Set();
  return new Set(group.surahs.filter((entry) => entry.ayahs >= ayahCountOf(entry.surah)).map((entry) => entry.surah));
}

/** The reciters a surah is saved whole in. */
export function recitersWithSurah(library, surah, ayahCount) {
  return library
    .filter((group) => group.surahs.some((entry) => entry.surah === surah && entry.ayahs >= ayahCount))
    .map((group) => group.reciter);
}

/**
 * Removes one surah of one reciter, under both sources' addresses, and nothing else. Returns how many
 * files went. Leaves the cache in place even if it ends up empty: sw.js expects it to exist.
 */
export async function deleteSurahAudio(reciter, surah) {
  if (typeof caches === 'undefined' || !(await caches.has(QURAN_AUDIO_CACHE))) return 0;
  const cache = await caches.open(QURAN_AUDIO_CACHE);
  let removed = 0;
  for (const request of await cache.keys()) {
    const parsed = parseAyahAudioUrl(request.url);
    if (parsed && parsed.reciter === reciter && parsed.surah === surah) {
      if (await cache.delete(request)) removed += 1;
    }
  }
  return removed;
}

/**
 * Asks the browser not to clear this site's storage when the device runs short of space.
 *
 * Asked after a download finishes rather than at startup: that is when there is something worth
 * keeping, and Chrome grants it more readily once the site has shown it is used. Returns true when
 * storage is kept, false when the browser said no, and null when it cannot say (older Safari).
 */
export async function keepDownloads() {
  try {
    if (!navigator.storage?.persist) return null;
    if (navigator.storage.persisted && await navigator.storage.persisted()) return true;
    return Boolean(await navigator.storage.persist());
  } catch {
    return null;
  }
}

/** Whether storage is already kept, without asking for it. Same three answers as keepDownloads(). */
export async function downloadsKept() {
  try {
    if (!navigator.storage?.persisted) return null;
    return Boolean(await navigator.storage.persisted());
  } catch {
    return null;
  }
}

/**
 * About how big a download will end up, from the bytes it has fetched so far. Null until enough has
 * arrived for the guess to mean anything: the first ayahs of a surah are often much shorter or longer
 * than the rest, and "about 400 MB" after one file would frighten people off for nothing.
 */
export function estimateDownloadBytes({ done, total, bytes }) {
  if (!(total > 0) || !(done >= Math.min(5, total)) || !(bytes > 0)) return null;
  if (done >= total) return bytes;
  return Math.round((bytes / done) * total);
}
