import { els } from './dom.js';
import { leaveRecord, setScreen, syncAddress } from './seo.js';
import { searchVerses, versePrompt } from './quran-verse-search.js';
import { state } from './state.js';
import { escapeHtml, toast } from './utils.js';
import { setFontScale } from './settings.js';
import { CACHES, formatBytes } from './storage.js';
import {
  completeSurahs,
  estimateDownloadBytes,
  keepDownloads,
  recitersWithSurah,
  savedRecitation,
} from './offline-library.js';
import {
  initQuranAudio,
  isWordMode,
  loadWords,
  playAyah,
  playWord,
  renderAyahWords,
  restoreHighlight,
  continueIntoSurah,
  playbackPosition,
  setPlaybackSurah,
  stopPlayback,
  isPlaying,
  downloadSurahAudio,
  cancelAudioDownload,
  isDownloadingAudio,
  downloadingSurah,
  surahAudioDownloaded,
  currentReciter,
  RECITERS,
} from './quran-audio.js';
import {
  juzContaining,
  juzIndex,
  juzMatches,
  juzRangeLabel,
  loadJuzIndex,
} from './quran-juz.js';

// Surah bodies live in their own files and are fetched the first time one is opened, rather than
// bundled into the install. With tajweed markup the full text is ~6MB, which would dominate a first
// load for content read a surah at a time. sw.js keeps whatever has been opened in a
// build-independent cache, so a surah read once stays readable offline across deploys.
const INDEX_URL = './data/quran/index.json';
const surahUrl = (number) => `./data/quran/surah-${number}.json`;
const wordsUrl = (number) => `./data/quran/words-${number}.json`;
// The IndoPak writing style: its own text, and the one font that can show it. Neither is fetched until
// someone chooses it. tools/build-quran-indopak.mjs says where both come from.
const INDOPAK_DIR = './data/quran/indopak-v1/';
const INDOPAK_FONT = `${INDOPAK_DIR}font.woff2`;
const indopakUrl = (number) => `${INDOPAK_DIR}${number}.json`;
// How many surah files the offline download keeps in flight -- the same reasoning as the audio
// download's window, over 114 static files instead of one surah's ayahs.
const SURAH_CONCURRENCY = 5;
const STORAGE_KEY = 'fortress_quran';
const PAGE_SIZE = 20;

let index = null;
const loaded = new Map();
const indopak = new Map();
let indopakFont = null;
let prefs = loadPrefs();
let page = 0;
// Set when a surah ended while the screen was off: the recitation moved on, the page has not yet.
let followWhenVisible = false;

// Continuous scroll is how the reader opens now: a surah reads as one text rather than as twenty-ayah
// slices, and the recitation player no longer has to turn a page to keep going. Pages are the opt-out.
// Unlike tajweed below, this one is read as "explicitly on" rather than "not explicitly off", because
// markRead() has been writing the whole prefs object -- normalised paginated included -- on every
// surah anyone has ever opened. Testing for "not explicitly off" would therefore have flipped nobody;
// testing for "explicitly on" keeps every existing reader exactly where they were and gives the new
// default to new installs. Either way a stored preference is an answer someone gave, and changing the
// default must not overwrite it.
export function loadPrefs() {
  const fallback = { favouriteSurahs: [], favouriteAyahs: [], lastRead: null, tajweed: true, translation: true, script: 'uthmani', paginated: false, browseMode: 'surah' };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      favouriteSurahs: Array.isArray(parsed.favouriteSurahs) ? parsed.favouriteSurahs.filter(Number.isInteger) : [],
      favouriteAyahs: normaliseFavouriteAyahs(parsed.favouriteAyahs),
      lastRead: parsed.lastRead && Number.isInteger(parsed.lastRead.surah) ? parsed.lastRead : null,
      tajweed: parsed.tajweed !== false,
      translation: parsed.translation !== false,
      script: parsed.script === 'indopak' ? 'indopak' : 'uthmani',
      paginated: parsed.paginated === true,
      browseMode: parsed.browseMode === 'juz' ? 'juz' : 'surah',
    };
  } catch {
    return fallback;
  }
}

// Saved ayahs were originally plain "surah:ayah" strings, which meant the saved list had no text to
// show without fetching every surah they came from. They now carry a short preview; older entries
// (and older backups) are upgraded in place and simply render without one until re-saved.
function normaliseFavouriteAyahs(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      if (typeof entry === 'string') return { k: entry, p: '' };
      if (entry && typeof entry.k === 'string') return { k: entry.k, p: typeof entry.p === 'string' ? entry.p : '' };
      return null;
    })
    .filter(Boolean);
}

function isAyahFavourite(key) {
  return prefs.favouriteAyahs.some((entry) => entry.k === key);
}

function savePrefs() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

export function readQuranStorage() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
}

export function writeQuranStorage(raw) {
  if (!raw || typeof raw !== 'object') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
  prefs = loadPrefs();
}

// One word in the source, in 32:3, had lost its opening tag and showed a bare ">" in the ayah. The data
// file is corrected, but a surah someone has already saved keeps the copy it was saved with, so the
// same correction is made here to what they see.
const mended = (markup) => markup.replace('فْتَرَ>ٮٰ</tajweed>', 'فْتَرَ<tajweed class=madda_normal>ٮٰ</tajweed>');

// Strips tajweed spans and the ornate ayah-end numeral so copy/share yields clean Arabic, in either
// writing style: the IndoPak text holds characters only its own font can show. Mirrors
// stripTajweed() in tools/build-quran-data.mjs -- both must agree on what "plain" means.
function stripTajweed(markup) {
  return mended(markup)
    .replace(/<span class=end>.*?<\/span>/g, '')
    .replace(/<\/?tajweed[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// The tajweed text is upstream markup, not user input, but it still goes through innerHTML -- so
// only the exact tag shapes we expect are allowed through and everything else is escaped.
function tajweedHtml(markup) {
  return escapeHtml(mended(markup))
    .replace(/&lt;tajweed class=([a-z_]+)&gt;/g, '<span class="tj tj-$1">')
    .replace(/&lt;\/tajweed&gt;/g, '</span>')
    .replace(/&lt;span class=end&gt;(.*?)&lt;\/span&gt;/g, '<span class="ayah-end">$1</span>');
}

/**
 * Gets the IndoPak text of a surah and its font ready to draw. False when either cannot be had, and the
 * surah is then shown in the Uthmani style: in any other font this text has empty boxes where some
 * letters should be, so it is never drawn without its own.
 */
async function loadIndopak(number) {
  try {
    indopakFont ??= new FontFace('AlQuran IndoPak', `url("${absoluteUrl(INDOPAK_FONT)}")`).load();
    const [font, text] = await Promise.all([indopakFont, indopak.get(number) ?? fetchJson(indopakUrl(number))]);
    document.fonts.add(font);
    indopak.set(number, text);
    return true;
  } catch {
    indopakFont = null;
    return false;
  }
}

/** The IndoPak text to draw for a surah, or null when the Uthmani style is the one to draw. */
const indopakText = (number) => (prefs.script === 'indopak' ? indopak.get(number) ?? null : null);

// A pause sign or an ayah's number stands after a space of its own. Kept with the word before it, so that
// a line never begins with one. Only wrapped, never changed.
const indopakHtml = (text) => escapeHtml(text)
  .replace(/\S+(?: [^\s\u0621-\u064a\u0671-\u06d3]+)+/g, '<span class="with-sign">$&</span>');

export function initQuran() {
  els.quranSearch.addEventListener('input', renderQuranList);
  els.quranClearSearch.addEventListener('click', () => {
    els.quranSearch.value = '';
    renderQuranList();
    els.quranSearch.focus();
  });
  els.quranFavFilter.addEventListener('click', () => {
    els.quranFavFilter.classList.toggle('active');
    renderQuranList();
  });
  syncBrowseModeControls();
  els.quranBySurah.addEventListener('click', () => setBrowseMode('surah'));
  els.quranByJuz.addEventListener('click', () => setBrowseMode('juz'));
  els.quranList.addEventListener('click', (event) => {
    const star = event.target.closest('[data-fav-surah]');
    if (star) {
      event.stopPropagation();
      toggleSurahFavourite(Number(star.dataset.favSurah));
      renderQuranList();
      return;
    }
    const playJuz = event.target.closest('[data-play-juz]');
    if (playJuz) {
      event.stopPropagation();
      return openJuz(Number(playJuz.dataset.playJuz), { play: true });
    }
    const juzRow = event.target.closest('[data-juz]');
    if (juzRow) return openJuz(Number(juzRow.dataset.juz));
    const row = event.target.closest('[data-surah]');
    if (row) openSurah(Number(row.dataset.surah));
  });
  els.quranBrowse.addEventListener('click', (event) => {
    const resume = event.target.closest('[data-resume]');
    if (resume) return openSurah(prefs.lastRead.surah, prefs.lastRead.ayah);
    const savedAyah = event.target.closest('[data-open-ayah]');
    if (savedAyah) {
      const [surahNumber, ayahNumber] = savedAyah.dataset.openAyah.split(':').map(Number);
      openSurah(surahNumber, ayahNumber);
    }
    // Searching the surah list by name is one question ("where is Al-Kahf?"); searching the verses
    // by theme is a different one ("what does the Quran say about patience?"). The same box serves
    // both rather than a mode switch nobody would find: the surah matches stay where they are, and
    // this offers the second search under them.
    const promptButton = event.target.closest('[data-verse-search]');
    if (promptButton) {
      els.quranList.innerHTML = '';
      els.quranCount.textContent = '';
      searchVerses(promptButton.dataset.verseSearch, els.quranVerseResults, loadSurahData);
    }
    const verse = event.target.closest('.verse-result[data-surah]');
    if (verse) openSurah(Number(verse.dataset.surah), Number(verse.dataset.ayah));
  });
  els.quranReader.addEventListener('click', onReaderClick);
  bindSurahSwipe();
  // The player advances ayah by ayah; in paginated mode the next ayah may be on a page that is not
  // rendered, and only the reader knows how to turn one.
  initQuranAudio({
    ensureAyahVisible,
    onAyahChange: (surahNumber, ayahNumber) => {
      markRead(surahNumber, ayahNumber);
      trackJuz(surahNumber, ayahNumber);
      if (surahNumber === state.quranSurah) nameAyahInAddress(ayahNumber);
    },
    // Listening continues past the end of a surah the way reading does. The reader has to follow
    // the recitation there, so the continuation lives here rather than in the player.
    //
    // The audio goes first and the page follows (see continueIntoSurah): waiting for the next surah
    // to load before starting it left a silent gap, and with the app in the background that gap
    // was where the recitation ended. The index has no bismillahPre, but every surah after
    // Al-Fatihah opens with the Bismillah except At-Tawbah.
    //
    // With the screen off the page waits: fetching and drawing a surah nobody can see is work done
    // in the background at the very moment the recitation is between files, and the reader catches
    // up to wherever the recitation has got to as soon as it is looked at again.
    onSurahEnd: (next) => {
      const meta = index?.surahs.find((s) => s.number === next);
      continueIntoSurah({ ...(meta ?? { number: next, nameSimple: `Surah ${next}` }), bismillahPre: next !== 9 });
      if (document.hidden) followWhenVisible = true;
      else openSurah(next);
    },
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !followWhenVisible) return;
    followWhenVisible = false;
    const position = playbackPosition();
    if (position && position.surah !== state.quranSurah && els.app.classList.contains('is-surah')) {
      openSurah(position.surah, position.ayah);
    }
  });
}

// Matches the dua reader's swipe. Horizontal-only and threshold-gated so it cannot fire while
// someone is scrolling a long surah vertically, and RTL-aware in intent: swiping left moves forward
// through the mushaf, the same direction the Next button goes.
function bindSurahSwipe() {
  let startX = 0;
  let startY = 0;
  let tracking = false;
  els.quranReader.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) { tracking = false; return; }
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    tracking = true;
  }, { passive: true });
  els.quranReader.addEventListener('touchend', (event) => {
    if (!tracking || !state.quranSurah) return;
    tracking = false;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const target = state.quranSurah + (dx < 0 ? 1 : -1);
    if (target >= 1 && target <= 114) openSurah(target);
  }, { passive: true });
}

function onReaderClick(event) {
  if (event.target.closest('[data-close-surah]')) return leaveRecord(showSurahList);

  const pageBtn = event.target.closest('[data-page]');
  if (pageBtn) {
    page = Number(pageBtn.dataset.page);
    renderSurah(loaded.get(state.quranSurah));
    els.quranReader.scrollIntoView({ block: 'start', behavior: 'instant' });
    return;
  }
  const favSurah = event.target.closest('[data-fav-surah]');
  if (favSurah) {
    toggleSurahFavourite(Number(favSurah.dataset.favSurah));
    renderSurah(loaded.get(state.quranSurah));
    return;
  }
  const favAyah = event.target.closest('[data-fav-ayah]');
  if (favAyah) {
    const { ayah } = findAyah(favAyah.dataset.favAyah);
    toggleAyahFavourite(favAyah.dataset.favAyah, ayah?.en || '');
    renderSurah(loaded.get(state.quranSurah));
    return;
  }
  const goto = event.target.closest('[data-goto-surah]');
  if (goto) return openSurah(Number(goto.dataset.gotoSurah));
  const gotoJuz = event.target.closest('[data-goto-juz]');
  if (gotoJuz) return openJuz(Number(gotoJuz.dataset.gotoJuz));
  const zoom = event.target.closest('[data-zoom]');
  if (zoom) {
    setFontScale(state.fontScale + Number(zoom.dataset.zoom));
    return;
  }
  const copy = event.target.closest('[data-copy-ayah]');
  if (copy) return copyAyah(copy.dataset.copyAyah);
  const share = event.target.closest('[data-share-ayah]');
  if (share) return shareAyah(share.dataset.shareAyah);
  const shareSurah = event.target.closest('[data-share-surah]');
  if (shareSurah) return shareWholeSurah(Number(shareSurah.dataset.shareSurah));
  const playButton = event.target.closest('[data-play-ayah]');
  if (playButton) {
    const [surahNumber, ayahNumber] = playButton.dataset.playAyah.split(':').map(Number);
    const surah = loaded.get(surahNumber);
    // An ayah's own button plays that ayah, not the Bismillah before it: the Bismillah line above
    // the surah has its own button for that.
    return playAyah(surahNumber, ayahNumber, { total: surah?.ayahCount, bismillah: false });
  }
  const bismillahButton = event.target.closest('[data-play-bismillah]');
  if (bismillahButton) {
    const surah = loaded.get(Number(bismillahButton.dataset.playBismillah));
    if (surah) return playAyah(surah.number, 1, { total: surah.ayahCount });
  }
  const word = event.target.closest('[data-word]');
  if (word) {
    const [surahNumber, ayahNumber, position] = word.dataset.word.split(':').map(Number);
    document.querySelectorAll('.qword.is-active').forEach((el) => el.classList.remove('is-active'));
    word.classList.add('is-active');
    return playWord(surahNumber, ayahNumber, position);
  }
  if (event.target.closest('[data-play-surah]')) {
    const surah = loaded.get(state.quranSurah);
    if (surah) return playAyah(surah.number, 1, { total: surah.ayahCount });
  }
  if (event.target.closest('[data-download-audio]')) return downloadAudioForOpenSurah();

}

/**
 * Re-renders whatever surah is open. Turning word mode on needs the words file for that surah, so
 * this fetches it first -- otherwise the toggle would appear to do nothing until the next surah.
 */
export async function rerenderOpenSurah() {
  const surah = loaded.get(state.quranSurah);
  if (!surah) return;
  if (isWordMode()) {
    try {
      await loadWords(surah.number);
    } catch {
      toast('Word-by-word data could not be loaded for this surah.');
      return;
    }
  }
  renderSurah(surah);
}

// Tajweed and reading mode are Settings, not per-surah controls, so the reader is not cluttered with
// preferences that are set once. Both re-render whatever surah is open so the change is immediate.
export function initQuranSettings() {
  els.quranTajweedToggle.addEventListener('change', () => {
    prefs.tajweed = els.quranTajweedToggle.checked;
    savePrefs();
    if (state.quranSurah) renderSurah(loaded.get(state.quranSurah));
  });
  els.quranTranslationToggle.addEventListener('change', () => {
    prefs.translation = els.quranTranslationToggle.checked;
    savePrefs();
    if (!state.quranSurah) return showSurahList();
    // The two layouts are very different heights, so the page is put back at the ayah being read
    // rather than wherever the old scroll position happens to land.
    const reading = nearestAyahToCentre();
    renderSurah(loaded.get(state.quranSurah));
    if (reading) document.getElementById(`ayah-${state.quranSurah}-${reading}`)?.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  els.quranScriptOptions.addEventListener('change', async (event) => {
    prefs.script = event.target.value === 'indopak' ? 'indopak' : 'uthmani';
    savePrefs();
    syncQuranSettingsControls();
    syncQuranDownloadButton();
    const number = state.quranSurah;
    if (prefs.script === 'indopak' && !(await loadIndopak(number || 1))) {
      toast('The IndoPak style needs a connection the first time. Until then the Quran stays in the Uthmani style.');
    }
    if (!number || number !== state.quranSurah) return;
    const reading = nearestAyahToCentre();
    renderSurah(loaded.get(number));
    if (reading) document.getElementById(`ayah-${number}-${reading}`)?.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  els.quranReadingModeSelect.addEventListener('change', () => {
    prefs.paginated = els.quranReadingModeSelect.value === 'pages';
    page = 0;
    savePrefs();
    if (state.quranSurah) renderSurah(loaded.get(state.quranSurah));
  });
  // What is "saved" depends on the reciter: the list's badges and the reader's download button both
  // describe the one selected, so they are worked out again when it changes.
  els.quranReciterSelect?.addEventListener('change', () => {
    refreshSavedAudioBadges();
    const surah = state.quranSurah && loaded.get(state.quranSurah);
    if (surah) {
      audioDownloadButton()?.classList.remove('active');
      showDownloadProgress(surah.number);
      refreshAudioDownloadState(surah);
    }
  });
  syncQuranSettingsControls();
}

export function syncQuranSettingsControls() {
  els.quranTajweedToggle.checked = prefs.tajweed;
  els.quranTranslationToggle.checked = prefs.translation;
  els.quranReadingModeSelect.value = prefs.paginated ? 'pages' : 'scroll';
  for (const option of els.quranScriptOptions.querySelectorAll('input')) option.checked = option.value === prefs.script;
  els.quranScriptNote.hidden = prefs.script !== 'indopak';
}

function toggleSurahFavourite(number) {
  const at = prefs.favouriteSurahs.indexOf(number);
  if (at === -1) prefs.favouriteSurahs.push(number); else prefs.favouriteSurahs.splice(at, 1);
  savePrefs();
}

function toggleAyahFavourite(key, preview = '') {
  const at = prefs.favouriteAyahs.findIndex((entry) => entry.k === key);
  if (at === -1) prefs.favouriteAyahs.push({ k: key, p: preview.slice(0, 120) });
  else prefs.favouriteAyahs.splice(at, 1);
  savePrefs();
}

function findAyah(key) {
  const [surahNumber, ayahNumber] = key.split(':').map(Number);
  const surah = loaded.get(surahNumber);
  const ayah = surah?.ayahs.find((item) => item.n === ayahNumber);
  return { surah, ayah };
}

function ayahPlainText(key) {
  const { surah, ayah } = findAyah(key);
  if (!ayah) return '';
  // Someone reading the Arabic alone copies and shares the Arabic alone.
  return [stripTajweed(ayah.tj), ...(prefs.translation ? [ayah.en] : []), `— ${surah.nameSimple} ${key}`].join('\n\n');
}

async function copyAyah(key) {
  try {
    await navigator.clipboard.writeText(ayahPlainText(key));
    toast('Ayah copied.');
  } catch {
    toast('Could not copy this ayah.');
  }
}

async function shareWholeSurah(number) {
  const surah = loaded.get(number);
  if (!surah) return;
  const text = `${surah.nameSimple} (${surah.nameEnglish}) — ${surah.ayahCount} ayahs
${location.origin}/quran/${number}/1`;
  if (navigator.share) {
    try { await navigator.share({ title: surah.nameSimple, text }); } catch { /* user dismissed */ }
    return;
  }
  try { await navigator.clipboard.writeText(text); toast('Surah link copied.'); } catch { toast('Could not share this surah.'); }
}

async function shareAyah(key) {
  const text = ayahPlainText(key);
  if (navigator.share) {
    try { await navigator.share({ text }); } catch { /* user dismissed the sheet */ }
    return;
  }
  copyAyah(key);
}

export async function activateQuran() {
  if (!index) {
    els.quranList.innerHTML = '<div class="empty-state">Loading surahs...</div>';
    try {
      index = await fetchJson(INDEX_URL);
    } catch {
      els.quranList.innerHTML = '<div class="empty-state">The Quran index could not be loaded. Check your connection and try again.</div>';
      return;
    }
  }
  if (state.quranSurah) openSurah(state.quranSurah);
  else showSurahList();
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export function showSurahList() {
  stopObservingReadingPosition();
  if (isPlaying()) stopPlayback();
  state.quranSurah = null;
  state.quranAyah = null;
  state.quranJuz = null;
  els.app.classList.remove('is-surah');
  els.quranReader.hidden = true;
  els.quranBrowse.hidden = false;
  setScreen('Quran', `${prefs.translation ? 'Arabic with English translation' : 'Arabic only'} - works offline`);
  renderQuranList();
  refreshSavedAudioBadges();
}

// Surahs whose recitation is saved whole in the selected reciter, so the list can say so. Worked out
// from the audio cache itself after the list is drawn, and the list redrawn only if it changed.
let savedAudioSurahs = new Set();

async function refreshSavedAudioBadges() {
  if (!index) return;
  try {
    const library = await savedRecitation();
    const ayahCountOf = (number) => index.surahs.find((surah) => surah.number === number)?.ayahCount ?? Infinity;
    const next = completeSurahs(library, currentReciter().id, ayahCountOf);
    const changed = next.size !== savedAudioSurahs.size || [...next].some((number) => !savedAudioSurahs.has(number));
    savedAudioSurahs = next;
    if (changed && prefs.browseMode !== 'juz') renderSurahList();
  } catch {
    // Best-effort: the list is complete without the badges.
  }
}

/** True when a surah is open, so the shared topbar back button knows what to close. */
export function isSurahOpen() {
  return Boolean(state.quranSurah);
}

// Mirrors the dua list's highlightMatch so a search reads the same in both places.
function highlightMatch(value, query) {
  const raw = String(value);
  if (!query) return escapeHtml(raw);
  const index = raw.toLocaleLowerCase().indexOf(query);
  if (index < 0) return escapeHtml(raw);
  return [
    escapeHtml(raw.slice(0, index)),
    `<mark>${escapeHtml(raw.slice(index, index + query.length))}</mark>`,
    escapeHtml(raw.slice(index + query.length)),
  ].join('');
}


// The mushaf can be walked two ways: by its 114 surahs, or by the thirty ajza it is divided into for
// reading it through. Both list into the same place, so only the rows differ -- and which one you
// last used is remembered, because people who read by juz read by juz every day.
function setBrowseMode(mode) {
  if (prefs.browseMode === mode) return;
  prefs.browseMode = mode;
  savePrefs();
  syncBrowseModeControls();
  renderQuranList();
}

function syncBrowseModeControls() {
  const byJuz = prefs.browseMode === 'juz';
  els.quranBySurah.classList.toggle('active', !byJuz);
  els.quranByJuz.classList.toggle('active', byJuz);
  els.quranBySurah.setAttribute('aria-selected', String(!byJuz));
  els.quranByJuz.setAttribute('aria-selected', String(byJuz));
  // Saving is per surah and per ayah; there is nothing to filter in the juz list, so the chip goes
  // rather than sitting there doing nothing.
  els.quranFavFilter.hidden = byJuz;
  els.quranSearch.placeholder = byJuz
    ? 'Search juz by number or surah'
    : 'Search surah by name or number';
}

function renderQuranList() {
  if (prefs.browseMode === 'juz') return renderJuzList();
  return renderSurahList();
}

const surahNameOf = (number) => index?.surahs.find((surah) => surah.number === number)?.nameSimple ?? `Surah ${number}`;

async function renderJuzList() {
  let data = juzIndex();
  if (!data) {
    els.quranList.innerHTML = '<div class="empty-state">Loading juz...</div>';
    try {
      data = await loadJuzIndex();
    } catch {
      els.quranList.innerHTML = '<div class="empty-state">The juz list could not be loaded. Check your connection and try again.</div>';
      return;
    }
    if (prefs.browseMode !== 'juz') return; // switched back while it loaded
  }

  const query = els.quranSearch.value.trim().toLocaleLowerCase();
  const matches = data.juz.filter((juz) => juzMatches(juz, query, surahNameOf));
  els.quranResume.innerHTML = renderResumeCard();
  els.quranVerseResults.innerHTML = '';
  els.quranCount.textContent = `${matches.length} juz`;
  els.quranClearSearch.hidden = !query;
  els.quranList.innerHTML = matches.length
    ? matches.map((juz) => `
        <div class="surah-row juz-row" data-juz="${juz.number}" role="button" tabindex="0">
          <span class="surah-number">${juz.number}</span>
          <span class="surah-names">
            <strong>Juz ${juz.number}</strong>
            <small>${escapeHtml(juzRangeLabel(juz, surahNameOf))} &middot; ${juz.ayahCount} ayahs</small>
          </span>
          <button class="star-toggle juz-play" type="button" data-play-juz="${juz.number}" aria-label="Play juz ${juz.number}">&#9654;</button>
        </div>
      `).join('')
    : '<div class="empty-state">No juz matched that search.</div>';
}

function renderSurahList() {
  if (!index) return;
  const query = els.quranSearch.value.trim().toLocaleLowerCase();
  const favouritesOnly = els.quranFavFilter.classList.contains('active');
  const matches = index.surahs.filter((surah) => {
    if (favouritesOnly && !prefs.favouriteSurahs.includes(surah.number)) return false;
    if (!query) return true;
    return String(surah.number) === query
      || surah.nameSimple.toLocaleLowerCase().includes(query)
      || surah.nameEnglish.toLocaleLowerCase().includes(query)
      || surah.nameArabic.includes(query);
  });

  els.quranResume.innerHTML = favouritesOnly ? renderSavedAyahs() : renderResumeCard();
  els.quranCount.textContent = `${matches.length} surah${matches.length === 1 ? '' : 's'}`;
  els.quranClearSearch.hidden = !query;
  // Offered, never automatic: a verse search is a network request, and typing a surah name should
  // not fire one off. Typing something that is not a surah name is exactly when it becomes useful.
  els.quranVerseResults.innerHTML = versePrompt(els.quranSearch.value);
  els.quranList.innerHTML = matches.length
    ? matches.map((surah) => {
      const faved = prefs.favouriteSurahs.includes(surah.number);
      return `
        <div class="surah-row" data-surah="${surah.number}" role="button" tabindex="0">
          <span class="surah-number">${surah.number}</span>
          <span class="surah-names">
            <strong>${highlightMatch(surah.nameSimple, query)}</strong>
            <small>${highlightMatch(surah.nameEnglish, query)} &middot; ${surah.ayahCount} ayahs &middot; ${surah.revelationPlace === 'makkah' ? 'Meccan' : 'Medinan'}${savedAudioSurahs.has(surah.number) ? ' &middot; <span class="surah-saved-audio">Audio saved</span>' : ''}</small>
          </span>
          <span class="surah-arabic">${escapeHtml(surah.nameArabic)}</span>
          <button class="star-toggle${faved ? ' active' : ''}" type="button" data-fav-surah="${surah.number}"
            aria-label="${faved ? 'Remove' : 'Add'} ${escapeHtml(surah.nameSimple)} ${faved ? 'from' : 'to'} favourites">${faved ? '★' : '☆'}</button>
        </div>
      `;
    }).join('')
    : `<div class="empty-state">${favouritesOnly ? 'No favourite surahs yet. Tap a star to save one.' : 'No surah matched that search.'}</div>`;
}

// Saving an ayah is pointless if it cannot be found again, so the Saved chip lists saved ayahs as
// well as saved surahs, each jumping straight back to the verse.
function renderSavedAyahs() {
  if (!prefs.favouriteAyahs.length) return '';
  const rows = prefs.favouriteAyahs.map((entry) => {
    const meta = index?.surahs.find((surah) => surah.number === Number(entry.k.split(':')[0]));
    return `
      <button class="saved-ayah" type="button" data-open-ayah="${entry.k}">
        <span class="saved-ayah-ref">${escapeHtml(meta ? meta.nameSimple : '')} ${escapeHtml(entry.k)}</span>
        ${entry.p ? `<span class="saved-ayah-text">${escapeHtml(entry.p)}</span>` : ''}
      </button>
    `;
  }).join('');
  return `<div class="saved-block"><h3>Saved ayahs (${prefs.favouriteAyahs.length})</h3><div class="saved-ayah-list">${rows}</div></div>`;
}

function renderResumeCard() {
  const last = prefs.lastRead;
  if (!last || !index) return '';
  const surah = index.surahs.find((item) => item.number === last.surah);
  if (!surah) return '';
  return `
    <button class="resume-card" type="button" data-resume>
      <span><small>Continue reading</small><strong>${escapeHtml(surah.nameSimple)} ${last.surah}:${last.ayah || 1}</strong></span>
      <span aria-hidden="true">›</span>
    </button>
  `;
}

/** The local copy of a surah, fetched once and kept. Verse search renders its words from this. */
async function loadSurahData(number) {
  if (loaded.has(number)) return loaded.get(number);
  try {
    const surah = await fetchJson(surahUrl(number));
    loaded.set(number, surah);
    return surah;
  } catch {
    return null;
  }
}
export async function openSurah(number, scrollToAyah = null) {
  // The index is normally loaded by opening the Quran tab, but a citation can arrive here without
  // that having happened -- and returning silently made "Open in the Quran" do nothing at all.
  if (!index) {
    try {
      index = await fetchJson(INDEX_URL);
    } catch {
      toast('The Quran index could not be loaded. Check your connection and try again.');
      return;
    }
  }
  const meta = index?.surahs.find((surah) => surah.number === number);
  if (!meta) return;
  state.quranSurah = number;
  state.quranAyah = scrollToAyah || 1;
  scrolledByHand = false;
  page = 0;
  els.app.classList.add('is-surah');
  els.quranBrowse.hidden = true;
  els.quranReader.hidden = false;
  setScreen(meta.nameSimple, `${meta.nameEnglish} · ${meta.ayahCount} ayahs`);
  syncAddress();
  els.quranReader.innerHTML = `<div class="empty-state">Loading ${escapeHtml(meta.nameSimple)}...</div>`;
  window.scrollTo({ top: 0, behavior: 'instant' });

  let surah = loaded.get(number);
  if (!surah) {
    try {
      surah = await fetchJson(surahUrl(number));
      loaded.set(number, surah);
    } catch {
      els.quranReader.innerHTML = `<div class="empty-state">This surah is not downloaded and could not be fetched. Connect to the internet, or download the full Quran from Settings.</div>`;
      return;
    }
  }
  if (state.quranSurah !== number) return; // user navigated away while it loaded

  if (prefs.script === 'indopak') {
    if (!(await loadIndopak(number))) toast('This surah is not saved in the IndoPak style yet, so it is shown in the Uthmani style.');
    if (state.quranSurah !== number) return;
  }

  // Word data is a separate ~25KB-to-200KB file per surah, fetched only when word mode is on. A
  // failure here degrades to the ordinary flowing text rather than blocking the surah from opening:
  // being unable to show glosses is not a reason to be unable to read.
  if (isWordMode()) {
    try {
      await loadWords(number);
    } catch {
      toast('Word-by-word data could not be loaded for this surah.');
    }
    if (state.quranSurah !== number) return;
  }
  // The surah file, not the index, says whether the Bismillah opens it; without it the player never
  // recited the Bismillah when a surah was started from the page.
  setPlaybackSurah({ ...meta, bismillahPre: Boolean(surah.bismillahPre) });

  if (scrollToAyah && prefs.paginated) page = Math.floor((scrollToAyah - 1) / PAGE_SIZE);
  // Seeds the position on open. It used to be the ONLY place lastRead was ever written, which is
  // why "Continue reading" was stuck at ayah 1 no matter how far anyone actually read -- reading is
  // scrolling, and nothing was watching that. markRead below now keeps it honest.
  markRead(number, scrollToAyah || 1, { immediate: true });
  trackJuz(number, scrollToAyah || 1, { render: false });
  renderSurah(surah);
  if (scrollToAyah) {
    // Instant, not smooth: resuming at ayah 200 should put you there, not animate the whole way down
    // past everything you already read. Following a recitation is the case where smooth is right,
    // and that one still is.
    document.getElementById(`ayah-${number}-${scrollToAyah}`)?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
}

/**
 * Opens a juz at its first ayah, and optionally starts reciting from there.
 *
 * Nothing here has to stitch the recitation together across the surahs a juz spans: playback already
 * continues into the next surah on its own, so starting at 2:142 for juz 2 and starting at 67:1 for
 * juz 29 behave the same way -- it keeps going. What this does add is where you are: the reader
 * carries a juz strip while one is open, and trackJuz below moves it along as the recitation crosses
 * a boundary, so listening straight through does not silently leave the juz you chose.
 */
export async function openJuz(number, { play = false } = {}) {
  let data = juzIndex();
  if (!data) {
    try {
      data = await loadJuzIndex();
    } catch {
      toast('The juz list could not be loaded. Check your connection and try again.');
      return;
    }
  }
  const juz = data.juz.find((entry) => entry.number === number);
  if (!juz) return;
  state.quranJuz = number;
  await openSurah(juz.start.surah, juz.start.ayah);
  if (state.quranSurah !== juz.start.surah) return; // the surah failed to load
  if (!play) return;
  const meta = index?.surahs.find((surah) => surah.number === juz.start.surah);
  playAyah(juz.start.surah, juz.start.ayah, { total: meta?.ayahCount ?? null });
}

/**
 * Keeps state.quranJuz pointing at the juz actually being read, once one has been opened. Only ever
 * corrects a juz that is already set: someone browsing by surah has not asked to see juz at all.
 */
function trackJuz(surahNumber, ayahNumber, { render = true } = {}) {
  if (!state.quranJuz) return;
  const current = juzContaining(juzIndex()?.juz, surahNumber, ayahNumber);
  if (!current || current === state.quranJuz) return;
  state.quranJuz = current;
  if (!render) return;
  const surah = loaded.get(state.quranSurah);
  if (surah) renderSurah(surah);
}

/** The strip above the text naming the open juz, with a step either side. Absent in surah mode. */
function renderJuzStrip() {
  if (!state.quranJuz) return '';
  const data = juzIndex();
  const juz = data?.juz.find((entry) => entry.number === state.quranJuz);
  if (!juz) return '';
  return `
    <nav class="juz-strip" aria-label="Juz navigation">
      <button class="tool-button" type="button" data-goto-juz="${juz.number - 1}" ${juz.number > 1 ? '' : 'disabled'} aria-label="Previous juz">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
      </button>
      <span class="juz-strip-label">
        <strong>Juz ${juz.number}</strong>
        <small>${escapeHtml(juzRangeLabel(juz, surahNameOf))}</small>
      </span>
      <button class="tool-button" type="button" data-goto-juz="${juz.number + 1}" ${juz.number < 30 ? '' : 'disabled'} aria-label="Next juz">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
      </button>
    </nav>
  `;
}

let readMarkTimer = null;

/**
 * Records how far the reader has actually got. Two things move the position, because there are two
 * ways to move through a surah: scrolling it, and listening to it.
 *
 * Writes are debounced -- scrolling past forty ayahs should not be forty localStorage writes -- but
 * an explicit call (opening a surah, closing the reader) commits straight away so nothing is lost if
 * the tab goes away before the timer fires.
 */
function markRead(surahNumber, ayahNumber, { immediate = false } = {}) {
  if (!Number.isInteger(surahNumber) || !Number.isInteger(ayahNumber)) return;
  const last = prefs.lastRead;
  if (last && last.surah === surahNumber && last.ayah === ayahNumber) return;
  prefs.lastRead = { surah: surahNumber, ayah: ayahNumber };
  clearTimeout(readMarkTimer);
  if (immediate) savePrefs();
  else readMarkTimer = setTimeout(savePrefs, 500);
}

/** Commits any pending position write immediately. */
function flushReadMark() {
  if (!readMarkTimer) return;
  clearTimeout(readMarkTimer);
  readMarkTimer = null;
  savePrefs();
}

/**
 * Tracks which ayah is nearest the middle of the screen, so the reading position follows scrolling.
 *
 * Deliberately a scroll listener rather than an IntersectionObserver: IO callbacks are delivered as
 * part of the rendering steps, so they never arrive in a tab that is not producing frames -- which
 * is also what made the observer version impossible to verify here. Measuring once the scrolling
 * stops is cheap enough (one pass over the rendered ayahs) and behaves the same whether or not
 * anything is being painted.
 */
let scrollTracker = null;

// Opening a surah scrolls too, and must not move the address: a crawler would be told that
// /quran/2/1 is really /quran/2/3.
let scrolledByHand = false;
for (const type of ['pointerdown', 'touchmove', 'wheel', 'keydown']) {
  window.addEventListener(type, () => { scrolledByHand = true; }, { passive: true });
}

function nameAyahInAddress(ayahNumber) {
  state.quranAyah = ayahNumber;
  syncAddress();
}

function observeReadingPosition(surahNumber) {
  stopScrollTracking();
  let idle = null;
  const onScroll = () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      const ayah = nearestAyahToCentre();
      if (!ayah) return;
      markRead(surahNumber, ayah);
      trackJuz(surahNumber, ayah);
      // With the first ayah on screen, the surah's own address is the one to copy.
      if (scrolledByHand) nameAyahInAddress(isFirstAyahVisible(surahNumber) ? 1 : ayah);
    }, 150);
  };
  scrollTracker = () => {
    clearTimeout(idle);
    window.removeEventListener('scroll', onScroll);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

function isFirstAyahVisible(surahNumber) {
  const first = document.getElementById(`ayah-${surahNumber}-1`)?.getBoundingClientRect();
  return Boolean(first) && first.bottom > 0 && first.top < window.innerHeight;
}

function nearestAyahToCentre() {
  const centre = window.innerHeight / 2;
  let best = null;
  let bestDistance = Infinity;
  for (const el of els.quranReader.querySelectorAll('.ayah[id]')) {
    const rect = el.getBoundingClientRect();
    // Anything spanning the centre line wins outright; otherwise the nearest edge decides, which is
    // what settles the top and bottom of a surah where no ayah crosses the middle at all.
    const distance = rect.top <= centre && rect.bottom >= centre
      ? 0
      : Math.min(Math.abs(rect.top - centre), Math.abs(rect.bottom - centre));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = Number(el.id.split('-')[2]);
      if (distance === 0) break;
    }
  }
  return Number.isInteger(best) ? best : null;
}

function stopScrollTracking() {
  scrollTracker?.();
  scrollTracker = null;
}

function stopObservingReadingPosition() {
  stopScrollTracking();
  flushReadMark();
}

function renderSurah(surah) {
  if (!surah) return;
  const faved = prefs.favouriteSurahs.includes(surah.number);
  const inIndopak = indopakText(surah.number);
  const totalPages = Math.ceil(surah.ayahs.length / PAGE_SIZE);
  const visible = prefs.paginated
    ? surah.ayahs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
    : surah.ayahs;

  els.quranReader.innerHTML = `
    ${renderJuzStrip()}
    <header class="surah-header">
      <h2>${escapeHtml(surah.nameSimple)} <span dir="rtl" lang="ar">${escapeHtml(surah.nameArabic)}</span></h2>
      <p>${escapeHtml(surah.nameEnglish)} &middot; ${surah.ayahCount} ayahs &middot; ${surah.revelationPlace === 'makkah' ? 'Meccan' : 'Medinan'}</p>

    </header>
    ${surah.bismillahPre ? `
      <div class="surah-bismillah" id="bismillah-${surah.number}">
        <p class="surah-bismillah-text${inIndopak ? ' is-indopak' : ''}" dir="rtl" lang="ar">${inIndopak ? escapeHtml(inIndopak.bismillah) : 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'}</p>
        <button class="ayah-action" type="button" data-play-bismillah="${surah.number}" aria-label="Play the Bismillah, then the surah">▶ Play</button>
      </div>` : ''}
    ${inIndopak && surah.number === 1 ? '<p class="indopak-numbering">This print counts the ayahs of Al-Fatihah from after the Bismillah, so the numbers in its circles are one lower than the ones beside them until the last ayah.</p>' : ''}
    <ol class="ayah-list${prefs.translation ? '' : ' is-arabic-only'}">
      ${visible.map((ayah) => renderAyah(surah, ayah)).join('')}
    </ol>
    ${prefs.paginated ? renderPager(page, totalPages) : ''}
    ${renderSurahNav(surah.number)}
    ${renderUtilityBar(surah, faved)}
  `;
  restoreHighlight();
  observeReadingPosition(surah.number);
  refreshAudioDownloadState(surah);
}

/**
 * Makes an ayah renderable and returns once it is in the DOM. In continuous mode every ayah is
 * already rendered; in paginated mode this turns to the page holding it. The player awaits this
 * before starting the next ayah, so the highlight always has an element to land on.
 */
async function ensureAyahVisible(surahNumber, ayahNumber) {
  if (surahNumber !== state.quranSurah) return;
  const surah = loaded.get(surahNumber);
  if (!surah) return;
  if (!prefs.paginated) return;
  const target = Math.floor((ayahNumber - 1) / PAGE_SIZE);
  if (target === page) return;
  page = target;
  renderSurah(surah);
}

// The download button reports state rather than firing and forgetting: a surah of recitation can be
// tens of megabytes, so "already have it", "downloading", and "how far along" all need to be visible.
//
// The reader re-renders its controls (page turns, word mode, leaving and coming back), so progress is
// never written to a button held from when the download started: that element may already be gone.
// It goes to whichever button is on screen now, and only while the surah being downloaded is open.
const audioDownloadButton = () => els.quranReader.querySelector('[data-download-audio]');
const downloadProgress = new Map();

function showDownloadProgress(surahNumber) {
  const button = audioDownloadButton();
  if (!button || state.quranSurah !== surahNumber) return;
  const progress = downloadProgress.get(surahNumber);
  if (progress == null) {
    button.textContent = '⬇';
    button.setAttribute('aria-label', 'Download this recitation for offline listening');
    button.title = '';
    return;
  }
  // How big it will end up, once enough has arrived to say -- people on mobile data want to know
  // before Al-Baqarah has eaten into their allowance, and cancelling is one press away.
  const estimate = estimateDownloadBytes(progress);
  const size = estimate ? `, about ${formatBytes(estimate)} in all` : '';
  button.textContent = `${progress.percent}%`;
  button.title = `Downloading: ${formatBytes(progress.bytes)} so far${size}. Press to cancel.`;
  button.setAttribute('aria-label', `Downloading recitation, ${progress.percent}%${size}. Press to cancel`);
}

async function refreshAudioDownloadState(surah) {
  const button = audioDownloadButton();
  if (!button) return;
  if (isDownloadingAudio()) {
    if (downloadingSurah() === surah.number) showDownloadProgress(surah.number);
    return;
  }
  try {
    if (await surahAudioDownloaded(surah.number, surah.ayahCount)) {
      button.classList.add('active');
      button.setAttribute('aria-label', `Recitation of ${surah.nameSimple} is saved offline`);
      button.title = `Saved offline in ${currentReciter().name}`;
      return;
    }
    // Saved in another reciter only: say so, so switching reciter does not look like the download
    // vanished, and so nobody downloads a second copy without meaning to.
    const others = recitersWithSurah(await savedRecitation(), surah.number, surah.ayahCount)
      .map((id) => RECITERS.find((reciter) => reciter.id === id)?.name)
      .filter(Boolean);
    if (others.length && state.quranSurah === surah.number && !isDownloadingAudio()) {
      button.title = `Saved offline in ${others.join(', ')}. Press to save it in ${currentReciter().name} too.`;
      button.setAttribute('aria-label', `Saved offline in ${others.join(', ')}. Download in ${currentReciter().name} too`);
    }
  } catch {
    // Cache inspection is best-effort; the button still works without it.
  }
}

async function downloadAudioForOpenSurah() {
  const surah = loaded.get(state.quranSurah);
  if (!surah) return;
  const running = downloadingSurah();
  if (running === surah.number) {
    cancelAudioDownload();
    downloadProgress.delete(surah.number);
    showDownloadProgress(surah.number);
    toast('Download cancelled.');
    return;
  }
  // One download at a time. Pressing download on another surah used to cancel the running one and
  // say "Download cancelled" without starting anything, which read as this surah failing.
  if (running != null) {
    toast(`${surahNameOf(running)} is still downloading. Open it to cancel, or wait for it to finish.`);
    return;
  }
  downloadProgress.set(surah.number, { percent: 0, done: 0, total: surah.ayahCount, bytes: 0 });
  showDownloadProgress(surah.number);
  try {
    const bytes = await downloadSurahAudio(surah.number, surah.ayahCount, ({ done, total, bytes: soFar }) => {
      downloadProgress.set(surah.number, { percent: Math.round((done / total) * 100), done, total, bytes: soFar });
      showDownloadProgress(surah.number);
    });
    downloadProgress.delete(surah.number);
    showDownloadProgress(surah.number);
    if (state.quranSurah === surah.number) audioDownloadButton()?.classList.add('active');
    refreshAudioDownloadState(surah);
    keepDownloads();
    toast(`${surah.nameSimple} saved for offline listening (${formatBytes(bytes)}).`);
  } catch (error) {
    downloadProgress.delete(surah.number);
    showDownloadProgress(surah.number);
    if (error.name === 'AbortError') return;
    toast(error.name === 'QuotaExceededError'
      ? 'Not enough space on this device to save this recitation. Free some up in Settings > Data.'
      : 'Could not download this recitation. Check your connection and try again.');
  }
}

function renderAyah(surah, ayah) {
  const key = `${surah.number}:${ayah.n}`;
  const faved = isAyahFavourite(key);
  // Word mode replaces the flowing line with per-word chips, so tajweed colouring cannot come along:
  // its markup spans word boundaries and would have to be cut mid-rule. Settings says so plainly
  // rather than letting the colouring vanish unexplained.
  const words = isWordMode() ? renderAyahWords(surah.number, ayah.n) : '';
  // The IndoPak text comes with no tajweed marking from its makers, so it is drawn without colours.
  const inIndopak = indopakText(surah.number)?.ayahs[ayah.n - 1];
  const uthmani = () => (prefs.tajweed ? tajweedHtml(ayah.tj) : escapeHtml(stripTajweed(ayah.tj)));
  const arabic = inIndopak ? indopakHtml(inIndopak) : uthmani();
  return `
    <li class="ayah${ayah.sajdah ? ' has-sajdah' : ''}${faved ? ' is-favourite' : ''}" id="ayah-${surah.number}-${ayah.n}">
      <div class="ayah-head">
        <span class="ayah-number">${key}</span>
        ${ayah.sajdah ? '<span class="sajdah-mark" title="Verse of prostration (sajdah)">۩ Sajdah</span>' : ''}
      </div>
      ${words || `<p class="ayah-arabic${inIndopak ? ' is-indopak' : ''}" dir="rtl" lang="ar">${arabic}</p>`}
      ${prefs.translation ? `<p class="ayah-english" lang="en">${escapeHtml(ayah.en)}</p>` : ''}
      <div class="ayah-actions">
        <button class="ayah-action" type="button" data-play-ayah="${key}" aria-label="Play ayah ${key}">▶ Play</button>
        <button class="ayah-action${faved ? ' active' : ''}" type="button" data-fav-ayah="${key}" aria-label="${faved ? 'Remove' : 'Save'} ayah ${key}">${faved ? '★' : '☆'}</button>
        <button class="ayah-action" type="button" data-copy-ayah="${key}" aria-label="Copy ayah ${key}">Copy</button>
        <button class="ayah-action" type="button" data-share-ayah="${key}" aria-label="Share ayah ${key}">Share</button>
      </div>
    </li>
  `;
}

// Mirrors the dua reader's fixed control strip so the two readers are operated the same way, and so
// preferences and actions are not competing for space at the top of the text.
function renderUtilityBar(surah, faved) {
  const previous = surah.number > 1 ? surah.number - 1 : null;
  const next = surah.number < 114 ? surah.number + 1 : null;
  return `
    <nav class="reader-controls quran-controls" aria-label="Surah controls">
      <button class="tool-button" type="button" data-goto-surah="${previous ?? ''}" ${previous ? '' : 'disabled'} aria-label="Previous surah">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
      </button>
      <button class="tool-button" type="button" data-goto-surah="${next ?? ''}" ${next ? '' : 'disabled'} aria-label="Next surah">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
      </button>
      <button class="tool-button" type="button" data-play-surah aria-label="Play this surah from the beginning">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
      </button>
      <button class="tool-button" type="button" data-download-audio aria-label="Download this recitation for offline listening">⬇</button>
      <button class="tool-button${faved ? ' active' : ''}" type="button" data-fav-surah="${surah.number}" aria-label="${faved ? 'Remove surah from favourites' : 'Save surah to favourites'}">${faved ? '★' : '☆'}</button>
      <button class="tool-button" type="button" data-share-surah="${surah.number}" aria-label="Share surah">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>
      </button>
      <button class="tool-button" type="button" data-zoom="-0.12" aria-label="Decrease text size">A-</button>
      <button class="tool-button" type="button" data-zoom="0.12" aria-label="Increase text size">A+</button>
    </nav>
  `;
}

// Reaching the end of a surah and having to go back to the list to continue is the main friction in
// reading straight through, so the reader carries its own previous/next surah step.
function renderSurahNav(number) {
  const previous = index?.surahs.find((surah) => surah.number === number - 1);
  const next = index?.surahs.find((surah) => surah.number === number + 1);
  if (!previous && !next) return '';
  return `
    <nav class="surah-nav" aria-label="Surah navigation">
      ${previous ? `<button type="button" data-goto-surah="${previous.number}"><small>Previous</small><strong>${escapeHtml(previous.nameSimple)}</strong><span class="surah-nav-arabic" dir="rtl" lang="ar">${escapeHtml(previous.nameArabic)}</span></button>` : '<span></span>'}
      ${next ? `<button type="button" data-goto-surah="${next.number}"><small>Next</small><strong>${escapeHtml(next.nameSimple)}</strong><span class="surah-nav-arabic" dir="rtl" lang="ar">${escapeHtml(next.nameArabic)}</span></button>` : '<span></span>'}
    </nav>
  `;
}

function renderPager(current, total) {
  return `
    <nav class="ayah-pager" aria-label="Surah pages">
      <button type="button" data-page="${current - 1}" ${current === 0 ? 'disabled' : ''}>Previous</button>
      <span>Page ${current + 1} of ${total}</span>
      <button type="button" data-page="${current + 1}" ${current >= total - 1 ? 'disabled' : ''}>Next</button>
    </nav>
  `;
}

// Rendered once into Settings > About rather than under every surah: CC BY still requires the
// credit, but repeating four lines of licensing under each reading session was visual noise.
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
export async function savedSurahNumbers({ withWords = false, withIndopak = false } = {}) {
  if (typeof caches === 'undefined' || !(await caches.has(QURAN_TEXT_CACHE))) return new Set();
  const cache = await caches.open(QURAN_TEXT_CACHE);
  const saved = new Set((await cache.keys()).map((request) => request.url));
  const complete = new Set();
  for (let number = 1; number <= 114; number += 1) {
    if (surahFiles(number, { withWords, withIndopak }).every((url) => saved.has(url))) complete.add(number);
  }
  return complete;
}

// Everything a surah needs to open offline. The IndoPak font is one file for the whole Quran, so it goes
// with the first surah.
const surahFiles = (number, { withWords, withIndopak }) => [
  surahUrl(number),
  ...(withWords ? [wordsUrl(number)] : []),
  ...(withIndopak ? [indopakUrl(number)] : []),
  ...(withIndopak && number === 1 ? [INDOPAK_FONT] : []),
].map(absoluteUrl);

const wholeSurah = () => ({ withWords: true, withIndopak: prefs.script === 'indopak' });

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
  if (!index) index = await fetchJson(INDEX_URL);
  const surahs = index.surahs;
  const total = surahs.length;
  const cache = await caches.open(QURAN_TEXT_CACHE);
  const saved = new Set((await cache.keys()).map((request) => request.url));
  const wanted = wholeSurah();
  const missing = new Map(surahs.map(({ number }) => [number, surahFiles(number, wanted).filter((url) => !saved.has(url))]));
  const pending = surahs.filter((surah) => missing.get(surah.number).length);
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
      const surah = pending[next++];
      try {
        for (const url of missing.get(surah.number)) {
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
export async function syncQuranDownloadButton() {
  const button = els.quranDownloadButton;
  if (!button || button.dataset.busy) return;
  try {
    const saved = (await savedSurahNumbers(wholeSurah())).size;
    const total = index?.surahs.length ?? 114;
    button.textContent = saved >= total ? 'Saved' : saved > 0 ? `Download (${saved}/${total} saved)` : 'Download';
    button.title = saved >= total ? 'Every surah is saved on this device. Press to check again.' : '';
  } catch {
    // Best-effort: the button still works without the count.
  }
}

export function initQuranDownload() {
  // Opening Settings > Quran shows whether the Quran is already saved, rather than a bare Download
  // that looks the same on a phone holding all 114 surahs as on one holding none.
  els.settingsCategoryList?.addEventListener('click', (event) => {
    if (event.target.closest('[data-settings-toggle="quran"]')) syncQuranDownloadButton();
  });
  els.quranDownloadButton.addEventListener('click', async () => {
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
  });
}
