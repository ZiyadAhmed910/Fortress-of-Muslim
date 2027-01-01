import { BUILD_VERSION } from './constants.js';
import { els } from './dom.js';
import { leaveRecord, setScreen } from './seo.js';
import { state } from './state.js';

// The door to the Hadith tab. Everything in it is read online, so its code is fetched with the first use of
// it (js/on-demand/hadith-library.js) and is no part of what every visitor downloads.
let library = null;
let tries = 0;
let searched = false; // the search was pressed before the library was here to answer it

function load() {
  // A browser may remember that a module failed to load, so another try uses an address it has not seen.
  const retry = tries ? `&retry=${tries}` : '';
  library ??= import(/* @vite-ignore */ `./on-demand/hadith-library.js?v=${BUILD_VERSION}${retry}`).then((module) => {
    module.initHadith({ searched });
    return module;
  }).catch((error) => {
    library = null;
    tries += 1;
    throw error;
  });
  return library;
}

export const HADITH_BACK = '<button class="inline-back" data-close-hadith type="button">Results</button>';
const OFFLINE = '<div class="empty-state">This section needs an internet connection.</div>';

export function initHadith() {
  els.hadithDetail.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-hadith]')) leaveRecord(closeHadith);
  });
  // Pressed before the library is here, the form would send the page away.
  els.hadithSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    searched = true;
  });
}

export async function activateHadith() {
  try {
    await (await load()).activateHadith();
  } catch {
    els.hadithList.innerHTML = OFFLINE;
  }
}

export async function openCanonicalHadith(collection, book, number) {
  // Known before the text is, and kept if the text cannot be loaded, so that reloading asks for it again.
  state.hadithPath = `/${collection}/book${book}/${number}`;
  els.hadithBrowse.hidden = true;
  els.hadithDetail.hidden = false;
  els.hadithDetail.innerHTML = '<div class="skeleton-row" aria-hidden="true"></div>'.repeat(3);
  try {
    await (await load()).openCanonicalHadith(collection, book, number);
  } catch {
    els.hadithDetail.innerHTML = HADITH_BACK + OFFLINE;
  }
}

export const isHadithOpen = () => !els.hadithDetail.hidden;

export function closeHadith() {
  state.hadithPath = null;
  els.hadithDetail.hidden = true;
  els.hadithBrowse.hidden = false;
  setScreen('Hadith Library', 'Bukhari, Muslim, and Tirmidhi - online');
  window.scrollTo({ top: 0, behavior: 'instant' });
}
