import { els } from './dom.js';
import { state } from './state.js';

// One place that knows what the page currently is, because a person reads the heading, and a crawler,
// a browser tab, a bookmark and a shared link read <title>, the description and the address.
//
// A content page arrives from the server with a title and description written for search results,
// and a canonical (edge/pages.js), which are left alone while the address is still that one.
const SITE = 'Fortress of Muslim';
const DEFAULT_DESCRIPTION = els.app
  ? document.querySelector('meta[name="description"]')?.content ?? ''
  : '';

const descriptionTag = () => document.querySelector('meta[name="description"]');
const cleanPath = (path) => path.replace(/\/(?:index\.html)?$/, '').replace(/\/+$/, '') || '/';

// Read before js/app.js removes the server's copy of the text. An installed app opens from its saved
// shell, which has none.
const canonicalLink = () => document.querySelector('link[rel="canonical"]');
const served = document.getElementById('prerender') ? {
  path: cleanPath(location.pathname), title: document.title, description: DEFAULT_DESCRIPTION, canonical: canonicalLink()?.href,
} : null;
const isServed = () => served?.path === cleanPath(location.pathname);
let screenHead = null;

function applyHead() {
  const head = isServed() ? served : screenHead;
  if (!head) return;
  document.title = head.title;
  const tag = descriptionTag();
  if (tag) tag.content = head.description;
}

/**
 * Keeps every environment that is not production out of the index.
 *
 * test.fortressofmuslim.org is a complete copy of the site competing with it. Its canonical link
 * points at production, but canonical is a hint; noindex is not.
 */
function markNonProductionNoindex() {
  if (location.hostname === 'fortressofmuslim.org' || location.hostname === 'localhost') return;
  const robots = document.querySelector('meta[name="robots"]');
  if (robots) robots.content = 'noindex, nofollow';
}
markNonProductionNoindex();

/**
 * Sets the on-screen heading and, with it, the document title and description.
 *
 * `subtitle` is also what tells one page from another in the description. Where it is a position
 * ("3 of 7") rather than a description, pass `{ inTitle: false }`.
 */
export function setScreen(title, subtitle, { inTitle = true } = {}) {
  if (els.screenTitle) els.screenTitle.textContent = title;
  if (els.screenSubtitle) els.screenSubtitle.textContent = subtitle;

  const description = inTitle && subtitle ? `${subtitle}. ${DEFAULT_DESCRIPTION}` : DEFAULT_DESCRIPTION;
  screenHead = {
    title: title === SITE || !title ? siteTitle() : `${title} - ${SITE}`,
    description: description.slice(0, 300),
  };
  applyHead();
}

const siteTitle = () => `${SITE} - Duas, Quran, Hadith, Prayer Times`;

/**
 * Points the canonical link at the URL actually being read, not the one the app was opened at.
 */
export function setCanonical(pathname = location.pathname) {
  applyHead();
  const link = canonicalLink();
  if (link) link.href = (isServed() && served.canonical) || `https://fortressofmuslim.org${cleanPath(pathname)}`;
}

// ---- The address bar ----
//
// It names what is open, so a copied link opens the same thing, and is "/" elsewhere. Opening a
// surah, dua or hadith is a new history entry, so Back closes it; moving on inside it (the next surah,
// scrolling, the recitation) rewrites that entry, so Back is always one press from the list; leaving
// for another tab is a new entry again. Others keeps its own addresses (js/others.js).

const KINDS = { quran: /^\/quran\//, duas: /^\/hisn\/chapter/, hadith: /^\/[^/]+\/book[^/]+\// };
const kindOf = (path) => Object.keys(KINDS).find((kind) => KINDS[kind].test(path));

// Off while an address is being opened, at launch or later: the state is still catching up with it.
let following = false;
let routing = 0;
let leaving = false;

function openRecordPath() {
  if (state.contentMode === 'quran' && state.quranSurah) return `/quran/${state.quranSurah}/${state.quranAyah || 1}`;
  if (state.contentMode === 'hadith') return state.hadithPath;
  if (state.contentMode === 'duas' && els.app.classList.contains('is-reader')) {
    const entry = state.filtered[state.currentIndex];
    return entry ? `/hisn/chapter${entry.sequence ?? entry.number}` : null;
  }
  return null;
}

function write(method, entry, path) {
  try {
    history[method](entry, '', path);
  } catch {
    // Safari refuses more than a hundred of these in half a minute. The next one catches up.
  }
  setCanonical();
}

// `over` is the tab underneath: whether going back leads to the list this was opened from. `linked` is
// something opened from inside something else, as from a link in a dua or in one of the Others, which is where Back then leads.
const pushRecord = (path) => write('pushState', {
  opened: true, over: history.state?.screen ?? null, linked: cleanPath(location.pathname) !== '/',
}, path);

/** Makes the address match what is open. Safe to call after anything that may have changed it. */
export function syncAddress() {
  if (!following || routing || state.contentMode === 'others') return;
  const here = cleanPath(location.pathname);
  const record = openRecordPath();
  if (record === here) return;
  if (record && kindOf(here) === kindOf(record)) return write('replaceState', history.state, record);
  if (record) return pushRecord(record);
  // Every tab but Others is at "/", so the entry remembers which of them it was.
  if (here !== '/') write('pushState', { screen: state.contentMode }, '/');
  else if (history.state?.screen !== state.contentMode) history.replaceState({ ...history.state, screen: state.contentMode }, '');
}

/** Runs `open`, which puts what an address names on the screen, without the address moving under it. */
export async function whileRouting(path, open) {
  routing += 1;
  try {
    return await open();
  } finally {
    routing -= 1;
    following = true;
    // Someone who went to another tab while it was loading has left the address behind.
    const kind = kindOf(path);
    if (kind && kind !== state.contentMode) syncAddress();
  }
}

/** For a record opened by its address from inside the app: a citation in Ask, not Back or a link. */
export function arriveAt(path) {
  if (cleanPath(location.pathname) !== path) pushRecord(path);
}

window.addEventListener('popstate', () => { leaving = false; });

/** Which part of a long dua is showing, kept with its history entry so that Back returns to that part. */
export const keptPart = () => history.state?.part ?? 0;
export function keepPart(part) {
  if (kindOf(cleanPath(location.pathname)) === 'duas' && keptPart() !== part) write('replaceState', { ...history.state, part }, location.href);
}

/** The full link to what is open, for sharing. */
export const recordLink = () => location.origin + (openRecordPath() ?? '/');

/** The app's own Back button on something that is open: `close` shows the list it belongs to. */
export function leaveRecord(close) {
  if (leaving) return;
  if (history.state?.opened && (history.state.linked || history.state.over === state.contentMode)) {
    // js/app.js does the closing. A second press before it has happened must not go back twice.
    leaving = true;
    setTimeout(() => { leaving = false; }, 400);
    history.back();
    return;
  }
  close();
  if (cleanPath(location.pathname) !== '/') write('replaceState', { screen: state.contentMode }, '/');
}
