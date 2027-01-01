import { bindPdfLinks } from './pdf.js';
import { state } from './state.js';
import { toast } from './utils.js';
import { els } from './dom.js';
import { loadDuas } from './data.js';
import { applySettings, initSettingsNav, refreshStorage, setFontScale, showSettingsCategoryList } from './settings.js';
import { filterList, openAdvancedFilter, setOpenEntryHandler, showAdvancedDashboard, showMoreResults, toggleFavourite } from './home.js';
import {
  bindDuaLinks,
  bindSwipe,
  copyCurrentEntry,
  currentEntry,
  nextPart,
  openEntry,
  previousPart,
  renderReader,
  shareCurrentEntry,
  showHome,
} from './reader.js';
import { applyWaitingUpdate, dismissInstallBanner, promptInstall, setupInstallPrompt, setupServiceWorker } from './pwa.js';
import { initAssistant } from './assistant.js';
import { closeHadith, initHadith, isHadithOpen } from './hadith.js';
import { leaveRecord, syncAddress } from './seo.js';
import { initQuran, initQuranDownload, initQuranSettings, isSurahOpen, showSurahList, rerenderOpenSurah, useCorrectedFiles } from './quran.js';
import { initQuranAudioSettings } from './quran-audio.js';
import { initDuaAudio, initDuaAudioDownload } from './dua-audio.js';
import { refreshAppConfig } from './app-config.js';
import { initOnboarding, maybeShowOnboarding, replayOnboarding } from './onboarding.js';
import { initContentModes, setContentMode } from './modes.js';
import { initPrayer } from './prayer.js';
import { initReminders, openAdhkarFromNotification } from './reminders.js';
import { initTasbih } from './tasbih.js';
import { openCanonicalRoute, shortcutScreen } from './routes.js';
import { activateCalendar } from './calendar.js';
import { backFromOther, initOthers, isOtherOpen } from './others.js';

init();

async function init() {
  // The text the server put in the page for crawlers and first paint (pwa-website/edge/pages.js).
  // The app renders the same content itself, so the copy goes as soon as the app is running.
  document.getElementById('prerender')?.remove();
  setOpenEntryHandler(openEntry);
  applySettings();
  initSettingsNav();
  bindEvents();
  initHadith();
  initQuran();
  initQuranDownload();
  initQuranSettings();
  initQuranAudioSettings({ onWordModeChange: rerenderOpenSurah });
  initDuaAudio();
  initDuaAudioDownload({ onChange: refreshStorage });
  initAssistant();
  initPrayer();
  initReminders();
  initTasbih();
  initOthers({ goTo: setContentMode });
  initContentModes();
  initOnboarding({
    goTo: setContentMode,
    openSettings: () => {
      showSettingsCategoryList();
      els.settingsDialog.showModal();
    },
  });
  els.replayOnboardingButton.addEventListener('click', () => {
    els.settingsDialog.close();
    replayOnboarding();
  });
  renderLoadingSkeleton();

  // Signals the bootstrap watchdog in index.html (which lives outside this module graph, so it
  // still fires if anything above throws) that the shell wired up successfully. Set here rather
  // than after the data fetch: a slow connection is not a broken app, and a failed fetch has its
  // own error state below. The watchdog is only meant to catch "the app never booted at all".
  window.__fortressAppReady = true;
  // The owner's settings (where Quran audio plays from), asked for once per launch in the
  // background. Never awaited: the app runs on the last value it saw until the answer arrives.
  refreshAppConfig();
  clearRecoveryMarker();
  // After the ready signal, so a first run that stalls on the tour still clears the boot watchdog.
  maybeShowOnboarding();

  try {
    const data = await loadDuas();
    state.entries = data.entries;
    state.filtered = state.entries;
    filterList();
    // Before the address is opened: Back must work while its surah is still on the way.
    window.addEventListener('popstate', followHistory);
    await openCanonicalRoute();
    openAdhkarFromNotificationUrl();
    openScreenFromShortcutUrl();
    syncAddress();
    // A phone app is left open across midnight far more often than it is reloaded, so the calendar
    // rechecks its date on every return to it. activateCalendar() does nothing if the day is the same.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.contentMode === 'calendar') activateCalendar();
    });
  } catch (error) {
    els.resultCount.textContent = 'Content did not load';
    els.duaList.innerHTML = `
      <div class="empty-state">
        Could not load the dua data. Start the local server from the pwa-website folder and refresh this page.
      </div>
    `;
    console.error(error);
  }

  setupServiceWorker({ onQuranCorrected: useCorrectedFiles });
}

async function followHistory(event) {
  if (await openCanonicalRoute()) return;
  // A plain "/": whatever was open closes, and the tab this entry was made on comes back.
  closeOpenRecord();
  const mode = event.state?.screen ?? (state.contentMode === 'others' ? state.modeBeforeOthers : state.contentMode);
  if (mode !== state.contentMode) setContentMode(mode);
}

function closeOpenRecord() {
  if (state.contentMode === 'quran' && isSurahOpen()) showSurahList();
  if (state.contentMode === 'hadith' && isHadithOpen()) closeHadith();
  if (state.contentMode === 'duas' && isDuaOpen()) showHome();
}

const isDuaOpen = () => els.app.classList.contains('is-reader');

// The boot fallback's recovery lands on ?reset=<timestamp> so the request cannot match any cache
// entry. Once the shell is up that marker has done its job, so drop it from the address bar rather
// than leaving it on every subsequent share/bookmark of the page.
function clearRecoveryMarker() {
  const params = new URLSearchParams(location.search);
  if (!params.has('reset')) return;
  params.delete('reset');
  const query = params.toString();
  history.replaceState(null, '', location.pathname + (query ? `?${query}` : ''));
}

function openAdhkarFromNotificationUrl() {
  const category = new URLSearchParams(location.search).get('adhkar');
  if (!category) return;
  openAdhkarFromNotification(category);
  history.replaceState(null, '', location.pathname);
}

// An install shortcut lands on ./?screen=qibla and friends (manifest.json). Handled exactly like
// the notification link above: act on it once, then strip it, so a reload or a copied link is the
// plain app rather than the shortcut being replayed.
function openScreenFromShortcutUrl() {
  const screen = shortcutScreen();
  if (!screen) return;
  setContentMode(screen);
  history.replaceState(null, '', location.pathname);
}

function renderLoadingSkeleton() {
  els.duaList.innerHTML = Array.from({ length: 6 }, () => '<div class="skeleton-row" aria-hidden="true"></div>').join('');
}

// Exporting or importing a backup: js/on-demand/backup.js, fetched when it is wanted.
function withBackup(run) {
  import('./on-demand/backup.js').then(run, () => toast('Backup could not open. Try again with a connection.'));
}

function bindEvents() {
  setupInstallPrompt();

  els.installButton.addEventListener('click', promptInstall);
  els.exportDataButton.addEventListener('click', () => withBackup((backup) => backup.exportUserData()));
  els.importDataButton.addEventListener('click', () => els.importDataInput.click());
  els.importDataInput.addEventListener('change', () => {
    const [file] = els.importDataInput.files;
    withBackup((backup) => backup.importUserDataFile(file));
    els.importDataInput.value = '';
  });
  els.installBannerButton.addEventListener('click', promptInstall);
  els.dismissInstallButton.addEventListener('click', dismissInstallBanner);
  els.updateButton.addEventListener('click', applyWaitingUpdate);
  els.dismissUpdateButton.addEventListener('click', () => {
    els.updateBanner.classList.remove('visible');
  });

  els.searchInput.addEventListener('input', filterList);
  els.clearSearchButton.addEventListener('click', () => {
    els.searchInput.value = '';
    filterList();
  });
  els.loadMoreButton.addEventListener('click', showMoreResults);

  els.favouritesButton.addEventListener('click', () => {
    if (state.advancedUi && !state.advancedListMode && !els.app.classList.contains('is-reader')) {
      openAdvancedFilter('favourites');
      return;
    }
    state.showFavouritesOnly = !state.showFavouritesOnly;
    filterList();
  });

  // One back button serves both readers and the Others features: the Quran reader opens over the Quran tab rather than the
  // shared reader view, so it closes itself before falling through to the dua reader's own handling.
  els.backButton.addEventListener('click', () => {
    if (isOtherOpen()) return backFromOther();
    if (isSurahOpen()) return leaveRecord(showSurahList);
    if (isDuaOpen()) return leaveRecord(showHome);
    showHome();
  });
  els.settingsButton.addEventListener('click', () => {
    showSettingsCategoryList();
    els.settingsDialog.showModal();
  });
  els.darkModeToggle.addEventListener('change', () => {
    state.darkMode = els.darkModeToggle.checked;
    localStorage.setItem('darkMode', String(state.darkMode));
    applySettings();
  });
  els.arabicSizeToggle.addEventListener('change', () => {
    state.largeArabic = els.arabicSizeToggle.checked;
    localStorage.setItem('largeArabic', String(state.largeArabic));
    applySettings();
  });
  els.advancedUiToggle.addEventListener('change', () => {
    state.advancedUi = els.advancedUiToggle.checked;
    state.advancedListMode = false;
    state.advancedFilter = 'all';
    state.activeQuickFilter = 'all';
    state.activeMood = '';
    state.showFavouritesOnly = false;
    els.searchInput.value = '';
    localStorage.setItem('advancedUi', String(state.advancedUi));
    applySettings();
    filterList();
  });

  els.homeView.querySelectorAll('[data-advanced-filter]').forEach((button) => {
    button.addEventListener('click', () => openAdvancedFilter(button.dataset.advancedFilter));
  });
  els.homeView.querySelectorAll('[data-advanced-home]').forEach((button) => {
    button.addEventListener('click', showAdvancedDashboard);
  });

  els.readerFavouriteButton.addEventListener('click', () => {
    toggleFavourite(currentEntry().uid);
    renderReader();
  });
  els.previousButton.addEventListener('click', previousPart);
  els.nextButton.addEventListener('click', nextPart);
  els.shareButton.addEventListener('click', shareCurrentEntry);
  els.copyButton.addEventListener('click', copyCurrentEntry);
  els.zoomInButton.addEventListener('click', () => setFontScale(state.fontScale + 0.12));
  els.zoomOutButton.addEventListener('click', () => setFontScale(state.fontScale - 0.12));

  bindSwipe();
  bindDuaLinks(openCanonicalRoute);
  bindPdfLinks();

  document.addEventListener('keydown', (event) => {
    // A dialog or the walkthrough over the dua takes the key for itself.
    if (!isDuaOpen() || !els.onboarding.hidden || document.querySelector('dialog[open]')) return;
    if (event.key === 'ArrowRight') previousPart();
    if (event.key === 'ArrowLeft') nextPart();
    if (event.key === 'Escape') leaveRecord(showHome);
  });
}
