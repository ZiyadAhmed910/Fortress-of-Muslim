import { state } from './state.js';
import { openEntry } from './reader.js';
import { activateHadith, openCanonicalHadith } from './hadith.js';
import { setContentMode } from './modes.js';
import { openSurah } from './quran.js';
import { arriveAt, keptPart, setCanonical, whileRouting } from './seo.js';
import { openOther } from './others.js';
import { parseOthersPath } from './others-registry.js';

/**
 * The screens an install shortcut may open, keyed by the value manifest.json puts in `?screen=`.
 *
 * Not addresses like the ones below: a shortcut is a way of arriving at a tool, not a page a search
 * engine should index. An allow-list, because the URL is something an OS hands the app.
 */
export const SHORTCUT_SCREENS = ['prayerTimes', 'qibla', 'tasbih', 'quran'];

export function shortcutScreen(search = location.search) {
  const screen = new URLSearchParams(search).get('screen');
  return SHORTCUT_SCREENS.includes(screen) ? screen : null;
}

/**
 * Opens a canonical Fortress path in the app. Called on load for the current URL, by Back and
 * Forward, and by a citation, whose paths are identical and so need no second implementation.
 */
export function openCanonicalRoute(pathname = location.pathname) {
  let path = pathname;
  try { path = decodeURI(pathname); } catch { /* a broken % code names nothing this app has */ }
  // A surah's PDF is /quran/93.pdf, so /quran/93 is an address people will try: it is the surah's first ayah.
  path = path.replace(/\/+$/, '').replace(/^\/quran\/\d+$/, '$&/1') || '/';
  return whileRouting(path, () => openPath(path));
}

async function openPath(path) {
  setCanonical(path);
  const other = parseOthersPath(path);
  if (other) {
    // Back and Forward between two screens of one feature must not close it on the way past.
    if (state.contentMode !== 'others' || !other.id) setContentMode('others');
    if (other.id) await openOther(other.id, { parts: other.parts });
    return true;
  }
  const hadith = path.match(/^\/([a-z0-9-]+)\/book([^/]+)\/([^/]+)$/i);
  if (hadith) {
    arriveAt(path);
    setContentMode('hadith');
    await activateHadith();
    await openCanonicalHadith(hadith[1].toLowerCase(), hadith[2], hadith[3]);
    return true;
  }

  const dua = path.match(/^\/hisn\/chapter(\d+)$/i);
  if (dua) {
    const sequence = Number(dua[1]);
    const find = (list) => list.findIndex((entry) => Number(entry.sequence ?? entry.number) === sequence);
    // Forward reopens a dua over the list it came from, and Next goes on through that list. A dua that is
    // not in it, as from a link, is read among all of them.
    if (find(state.filtered) < 0) state.filtered = state.entries;
    const index = find(state.filtered);
    if (index >= 0) {
      arriveAt(path);
      setContentMode('duas');
      openEntry(index, keptPart());
      return true;
    }
  }
  const verse = path.match(/^\/quran\/(\d+)\/(\d+)$/i);
  if (verse) {
    arriveAt(path);
    setContentMode('quran');
    await openSurah(Number(verse[1]), Number(verse[2]));
    return true;
  }
  return false;
}
