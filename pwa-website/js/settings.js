import { state } from './state.js';
import { els } from './dom.js';
import { APP_VERSION } from './constants.js';
import { syncPrayerSettingsControls } from './prayer.js';
import { syncReminderControls } from './reminders.js';
import { applyArtMotion, initArtMotion } from './art-motion.js';
import {
  CACHES,
  clearCache,
  estimateTotal,
  formatBytes,
  measureCache,
  shellCacheName,
  storageSupported,
} from './storage.js';
import { escapeHtml, toast } from './utils.js';
import { syncDownloadRow } from './dua-audio.js';
import { RECITERS } from './quran-audio.js';
import { deleteSurahAudio, downloadsKept, savedRecitation } from './offline-library.js';

export function applySettings() {
  els.appVersion.textContent = `Version ${APP_VERSION}`;
  document.documentElement.classList.toggle('dark', state.darkMode);
  document.documentElement.classList.toggle('large-arabic', state.largeArabic);
  document.documentElement.classList.toggle('advanced-ui', state.advancedUi);
  // The card artwork only exists in the Advanced home, so its motion setting is hidden in Simple UI
  // rather than offered as a control that visibly does nothing -- the same rule the other settings
  // for switched-off features follow.
  if (els.artMotionRow) els.artMotionRow.hidden = !state.advancedUi;
  document.documentElement.classList.toggle('advanced-list', state.advancedListMode);
  document.documentElement.style.setProperty('--font-scale', state.fontScale.toFixed(2));
  document.querySelector('meta[name="theme-color"]').setAttribute('content', state.darkMode || state.advancedUi ? '#071827' : '#f3f3f0');
  els.darkModeToggle.checked = state.darkMode;
  els.arabicSizeToggle.checked = state.largeArabic;
  els.advancedUiToggle.checked = state.advancedUi;
  applyArtMotion();
  ensureAdvancedCardsLoad();
  syncPrayerSettingsControls();
  syncReminderControls();
  updateAdvancedNavActive();
}

// The advanced home's card images are loading="lazy" so Simple UI users never pay for them. But a
// lazy image inside a subtree that was hidden at parse time can fail to start loading when that
// subtree is later revealed, which leaves the advanced home showing empty card frames. Once Advanced
// UI is actually on the images are certain to be wanted, so the hint is dropped and any that never
// started are re-kicked by reassigning src.
function ensureAdvancedCardsLoad() {
  if (!state.advancedUi) return;
  els.homeView.querySelectorAll('.advanced-home img[loading="lazy"]').forEach((image) => {
    image.loading = 'eager';
    if (!image.complete || image.naturalWidth === 0) {
      const { src } = image;
      image.src = '';
      image.src = src;
    }
  });
}

export function updateAdvancedNavActive() {
  els.homeView.querySelectorAll('.advanced-bottom-nav button').forEach((button) => {
    const isHome = button.hasAttribute('data-advanced-home') && !state.advancedListMode;
    const isFilter = button.dataset.advancedFilter && state.advancedListMode && button.dataset.advancedFilter === state.advancedFilter;
    button.classList.toggle('active', Boolean(isHome || isFilter));
  });
}

export function setFontScale(value) {
  state.fontScale = Math.min(1.9, Math.max(0.82, value));
  localStorage.setItem('fontScale', String(state.fontScale));
  applySettings();
}

// Settings is an accordion: each category expands in place under its own row, so the list stays on
// screen and the panel reads as part of it. The previous drill-down swapped the entire dialog for a
// single panel, which lost the reader's position in the list on every change of section.
export function initSettingsNav() {
  initArtMotion({
    select: els.artMotionSelect,
    description: els.artMotionDescription,
    systemNote: els.artMotionSystemNote,
  });
  els.settingsCategoryList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-settings-toggle]');
    if (button) toggleSettingsCategory(button);
  });
  els.storageList?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-clear-cache]');
    if (button) clearStoredCache(button.dataset.clearCache);
    const remove = event.target.closest('[data-delete-surah-audio]');
    if (remove) removeSurahAudio(remove.dataset.deleteSurahAudio);
  });
}

/**
 * Measures what is stored and lists it, each cache on its own line.
 *
 * Run when the Data panel is opened rather than at startup: walking a cache that holds thousands
 * of ayahs is not free, and nobody needs the number until they are looking at it.
 */
export async function refreshStorage() {
  // The dua download row says how much is saved, which a Clear below can change.
  syncDownloadRow();
  if (!els.storageList) return;
  if (!storageSupported()) {
    els.storageSection.hidden = true;
    return;
  }
  els.storageList.innerHTML = '<p class="storage-note">Measuring&hellip;</p>';

  const [total, shellName, kept, library, surahs, ...measured] = await Promise.all([
    estimateTotal(),
    shellCacheName(),
    downloadsKept(),
    savedRecitation().catch(() => []),
    surahIndex(),
    ...CACHES.map((cache) => measureCache(cache.name)),
  ]);
  const shell = shellName ? await measureCache(shellName) : { entries: 0, bytes: 0 };

  // Shown only when the browser can say it. An absent figure is better than one that might be wrong,
  // and the per-cache lines below do not depend on it.
  els.storageTotal.textContent = total
    ? `${formatBytes(total.usage)} used${total.quota ? ` of ${formatBytes(total.quota)} available` : ''}`
    : 'Space used by what this app has saved.';

  const rows = [];
  // Whether the browser has agreed to keep downloads when the device runs short of space. Without
  // that they are "best effort" and can go with no warning; said only when the browser can tell.
  if (kept === true) rows.push('<p class="storage-note">Your browser will keep these downloads even when the device is low on space.</p>');
  if (kept === false) rows.push('<p class="storage-note">Your browser may remove downloads if the device runs low on space. Downloading something here asks it to keep them.</p>');
  rows.push(...CACHES.map((cache, index) => {
    const { entries, bytes } = measured[index];
    const empty = entries === 0;
    const breakdown = cache.key === 'quranAudio' ? renderRecitationBreakdown(library, surahs) : '';
    return `
      <div class="storage-row">
        <span>
          <strong>${escapeHtml(cache.label)}</strong>
          <small>${empty ? 'Nothing saved' : `${formatBytes(bytes)} &middot; ${entries} file${entries === 1 ? '' : 's'}`}</small>
          <small class="storage-detail">${escapeHtml(cache.detail)}</small>
        </span>
        <button class="small-action-button secondary" type="button" data-clear-cache="${escapeHtml(cache.name)}"
          ${empty ? 'disabled' : ''} aria-label="Clear ${escapeHtml(cache.label.toLowerCase())}">Clear</button>
      </div>${breakdown}`;
  }));
  rows.push(`
      <div class="storage-row">
        <span>
          <strong>App files</strong>
          <small>${formatBytes(shell.bytes)} &middot; ${shell.entries} file${shell.entries === 1 ? '' : 's'}</small>
          <small class="storage-detail">What the app needs to open without a connection. Replaced automatically on each update, so it cannot be cleared here.</small>
        </span>
      </div>`);
  els.storageList.innerHTML = rows.join('');
}

// Surah names for the recitation list. index.json is in the app shell, so this works offline; a
// failure is not remembered, so the names come back the next time the panel opens.
let surahList = null;
async function surahIndex() {
  if (surahList) return surahList;
  try {
    const response = await fetch('./data/quran/index.json');
    if (!response.ok) return [];
    surahList = (await response.json()).surahs ?? [];
    return surahList;
  } catch {
    return [];
  }
}

const reciterName = (id) => RECITERS.find((reciter) => reciter.id === id)?.name ?? id.replace(/_/g, ' ');

/**
 * Every surah of recitation that is saved, by reciter, each with its size and its own Remove. A
 * surah that was only partly downloaded says so: it plays where it is saved and streams the rest.
 */
function renderRecitationBreakdown(library, surahs) {
  const count = library.reduce((sum, group) => sum + group.surahs.length, 0);
  if (!count) return '';
  const meta = (number) => surahs.find((surah) => surah.number === number);
  const groups = library.map((group) => {
    const items = group.surahs.map((entry) => {
      const info = meta(entry.surah);
      const name = info?.nameSimple ?? `Surah ${entry.surah}`;
      const partial = info && entry.ayahs < info.ayahCount ? ` &middot; ${entry.ayahs} of ${info.ayahCount} ayahs` : '';
      return `
          <li class="storage-surah">
            <span>${entry.surah}. ${escapeHtml(name)} <small>${formatBytes(entry.bytes)}${partial}</small></span>
            <button class="small-action-button secondary" type="button" data-delete-surah-audio="${escapeHtml(group.reciter)}:${entry.surah}"
              aria-label="Remove ${escapeHtml(name)} recited by ${escapeHtml(reciterName(group.reciter))}">Remove</button>
          </li>`;
    }).join('');
    return `
        <div class="storage-reciter">
          <strong>${escapeHtml(reciterName(group.reciter))}</strong>
          <ul>${items}</ul>
        </div>`;
  }).join('');
  return `
      <details class="storage-breakdown">
        <summary>Saved surahs (${count})</summary>
        ${groups}
      </details>`;
}

async function removeSurahAudio(value) {
  const separator = value.lastIndexOf(':');
  const reciter = value.slice(0, separator);
  const surah = Number(value.slice(separator + 1));
  if (!reciter || !Number.isInteger(surah)) return;
  const name = (await surahIndex()).find((entry) => entry.number === surah)?.nameSimple ?? `Surah ${surah}`;
  if (!window.confirm(`Remove ${name} recited by ${reciterName(reciter)} from this device? It still plays when you are online.`)) return;
  try {
    await deleteSurahAudio(reciter, surah);
    toast(`${name} removed.`);
  } catch {
    toast(`Could not remove ${name}.`);
  }
  await refreshStorage();
  // Keep the list open where it was, since someone removing one surah is often removing several.
  els.storageList.querySelector('.storage-breakdown')?.setAttribute('open', '');
}

async function clearStoredCache(name) {
  const cache = CACHES.find((entry) => entry.name === name);
  if (!cache) return;
  if (!window.confirm(`Clear ${cache.label.toLowerCase()}? ${cache.detail}`)) return;
  try {
    await clearCache(name);
    toast(`${cache.label} cleared.`);
  } catch {
    toast(`Could not clear ${cache.label.toLowerCase()}.`);
  }
  refreshStorage();
}

function toggleSettingsCategory(button) {
  const group = button.closest('.settings-group');
  const panel = group.querySelector('.settings-panel');
  const open = button.getAttribute('aria-expanded') === 'true';
  // One section at a time: the dialog is short on a phone, and several open panels push the rest of
  // the list off screen, which is the problem the accordion is meant to avoid.
  if (!open) collapseAllSettings();
  button.setAttribute('aria-expanded', String(!open));
  group.classList.toggle('is-open', !open);
  panel.hidden = open;
  if (!open && button.dataset.settingsToggle === 'data') refreshStorage();
}

function collapseAllSettings() {
  els.settingsCategoryList.querySelectorAll('[data-settings-toggle]').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
    button.closest('.settings-group').classList.remove('is-open');
    button.closest('.settings-group').querySelector('.settings-panel').hidden = true;
  });
}

// Called whenever Settings is opened so it never reopens mid-section.
export function showSettingsCategoryList() {
  collapseAllSettings();
}
