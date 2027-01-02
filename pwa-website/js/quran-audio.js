import { els } from './dom.js';
import { escapeHtml, isTestHost, toast } from './utils.js';
import { appConfig } from './app-config.js';
import { artworkFor, saveSurahPicture } from './player-artwork.js';

// Recitation is streamed one ayah at a time, as byte-range capable MP3s named SSSAAA.mp3. Streaming
// per ayah rather than per surah is what makes the player usable on a phone connection: Al-Baqarah
// as a single file is tens of megabytes before the first word sounds, where its first ayah alone is
// ~150KB.
//
// Since 0.50.3 it comes from one of two sources holding the same files, laid out the same way:
//   'own'       our media host (apps/media, R2) -- the default; the test site uses the test host
//   'external'  everyayah.com and audio.qurancdn.com, where they came from before
// Which one is the Admin Console's call (app-config.js, read once per launch), so the source can be
// moved without a release. A file that fails to load is tried once from the other source before
// the player gives up (onAudioError), so a problem with either is not a broken ayah.
//
// A surah may be downloaded under either address -- before the move, or while the switch pointed
// the other way -- so storedAyah() looks under both, and the service worker answers each address
// from a copy stored under the other (sw.js).
const mediaOrigin = () => (isTestHost() ? 'https://media-test.fortressofmuslim.org' : 'https://media.fortressofmuslim.org');
const SOURCES = {
  own: {
    // Word audio is numbered by the word's position within its ayah. Those positions come from the
    // stored word data, never from splitting the text -- see tools/build-quran-words.mjs for why.
    ayah: () => `${mediaOrigin()}/quran`,
    word: () => `${mediaOrigin()}/quran/wbw`,
  },
  external: {
    ayah: () => 'https://everyayah.com/data',
    word: () => 'https://audio.qurancdn.com/wbw',
  },
};
const audioSource = () => appConfig().audioSource;
const otherSource = (source) => (source === 'own' ? 'external' : 'own');
const wordsUrl = (number) => `./data/quran/words-${number}.json`;
const STORAGE_KEY = 'fortress_quran_audio';
// What the lock screen's and the headphones' next and previous buttons move by. The player bar in
// the app always moves by ayah; these are the buttons someone reaches for with the screen off.
const SKIP_MODES = ['ayah', 'surah'];
const AUDIO_CACHE = 'fortress-quran-audio-v1';
// How many ayah files a surah download keeps in flight. One at a time laid Al-Baqarah's 286 round
// trips end to end before a byte of the next one was asked for. Measured against everyayah, twenty
// ayahs took 5.0s one at a time and 1.8s five at a time -- most of the wait was latency, not
// transfer. Five overlaps that without behaving like a download manager on someone's phone
// connection or asking a free public CDN for everything at once.
const DOWNLOAD_CONCURRENCY = 5;

export const RECITERS = [
  { id: 'Alafasy_128kbps', name: 'Mishary Rashid Alafasy' },
  { id: 'Husary_128kbps', name: 'Mahmoud Khalil Al-Husary' },
  { id: 'Abdul_Basit_Murattal_192kbps', name: 'Abdul Basit (Murattal)' },
  { id: 'Minshawy_Murattal_128kbps', name: 'Mohamed Siddiq El-Minshawi' },
  { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'Abdul Rahman Al-Sudais' },
  { id: 'Saood_ash-Shuraym_128kbps', name: 'Saud Al-Shuraim' },
];
// Every reciter here is verified present for the whole mushaf at 128kbps or better. Saad Al-Ghamdi
// was offered as a 40kbps "low data" option and has been removed: that bitrate is the only one this
// CDN carries for him, and a recitation nobody wants to listen to is not worth a slot in the list.
export const DEFAULT_RECITER = 'Alafasy_128kbps';
export const REPEAT_MODES = ['off', 'ayah', 'surah'];
const REPEAT_LABELS = { off: 'Repeat off', ayah: 'Repeating this ayah', surah: 'Repeating this surah' };
const RANGE_CHOICES = { perAyah: [1, 3, 5, 7, 10], rounds: [1, 3, 5, 10, 0], pause: [0, 2, 5] };
const RANGE_DEFAULTS = { perAyah: 1, rounds: 0, pause: 0 };

const pad = (value, length) => String(value).padStart(length, '0');
export const ayahAudioUrl = (reciter, surah, ayah, source = audioSource()) => `${SOURCES[source].ayah()}/${reciter}/${pad(surah, 3)}${pad(ayah, 3)}.mp3`;
export const wordAudioUrl = (surah, ayah, position, source = audioSource()) => `${SOURCES[source].word()}/${pad(surah, 3)}_${pad(ayah, 3)}_${pad(position, 3)}.mp3`;
// Where a surah downloaded before 0.50.3 was stored.
export const legacyAyahAudioUrl = (reciter, surah, ayah) => ayahAudioUrl(reciter, surah, ayah, 'external');

// A stored copy of this ayah under either source's address, whichever the download used.
const storedAyah = (cache, reciter, surah, ayah) => cache.match(ayahAudioUrl(reciter, surah, ayah, 'own'))
  .then((found) => found || cache.match(ayahAudioUrl(reciter, surah, ayah, 'external')));

// The file the player is on, from the other source -- or null if it has already been tried there.
// `audio.src` is resolved by the browser, so the comparison is on that, not on what was assigned.
export function otherSourceUrl(currentSrc) {
  for (const source of Object.keys(SOURCES)) {
    // Words first: on our host a word's address (…/quran/wbw/…) also begins with the ayah base
    // (…/quran/), and read as an ayah it would be sent to a folder everyayah does not have.
    for (const kind of ['word', 'ayah']) {
      const base = `${SOURCES[source][kind]()}/`;
      if (currentSrc?.startsWith(base)) return `${SOURCES[otherSource(source)][kind]()}/${currentSrc.slice(base.length)}`;
    }
  }
  return null;
}

const wordCache = new Map();
let audio = null;
let wordAudio = null;
let context = null;
let downloadAbort = null;
// Which surah the running download is for, so the reader can show its progress again after someone
// leaves the surah and comes back, and can tell "cancel this one" apart from "another one is running".
let downloadingSurahNumber = null;
// Names for the lock screen: set when a surah opens, so the OS can say "Al-Kahf · Ayah 10" rather
// than a bare number.
let surahMeta = null;
// Fetch the next file(s) while this one plays, so the gap between files is a cache hit rather than a
// network round trip -- see preloadNextAyah. Two, because the step into the next surah is two files
// in a row: the Bismillah, then its first ayah.
const preloaders = [];
let wakeLock = null;
let wakeLockPending = false;

// Which ayah is sounding right now is deliberately not a stored preference: persisting it would
// mean a cold start resumes audio nobody asked to hear.
let playing = null;

// A range being repeated -- for learning and hifz: { surah, from, to, perAyah, rounds (0 = until
// stopped), pause (seconds), play, round }. Like `playing`, never stored: a range is something
// started on purpose, not resumed on the next launch. The counts chosen for it are stored (prefs).
let range = null;
let pauseTimer = null;
// Whether someone is listening: true from the moment the recitation plays until it is paused or
// stopped. Unlike audio.paused it stays true across the short gap between one ayah's file and the
// next, which is what the keep-alive and the lock screen need to know.
let listening = false;
let keepAlive = null;

let prefs = loadPrefs();

function loadPrefs() {
  const fallback = { reciter: DEFAULT_RECITER, repeat: 'off', wordMode: false, autoScroll: true, skip: 'ayah', range: RANGE_DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      reciter: RECITERS.some((r) => r.id === raw.reciter) ? raw.reciter : fallback.reciter,
      repeat: REPEAT_MODES.includes(raw.repeat) ? raw.repeat : fallback.repeat,
      wordMode: Boolean(raw.wordMode),
      autoScroll: raw.autoScroll !== false,
      skip: SKIP_MODES.includes(raw.skip) ? raw.skip : fallback.skip,
      range: Object.fromEntries(Object.entries(RANGE_CHOICES).map(([key, allowed]) => (
        [key, allowed.includes(raw.range?.[key]) ? raw.range[key] : RANGE_DEFAULTS[key]]
      ))),
    };
  } catch {
    return fallback;
  }
}

function savePrefs() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

// Same object-in/object-out contract as the other backup-aware stores, so js/on-demand/backup.js can treat
// every one of them the same way.
export function readQuranAudioStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeQuranAudioStorage(raw) {
  if (!raw || typeof raw !== 'object') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
  prefs = loadPrefs();
  syncQuranAudioControls();
}

export function isWordMode() {
  return prefs.wordMode;
}

export function currentReciter() {
  return RECITERS.find((r) => r.id === prefs.reciter) || RECITERS[0];
}

/**
 * quran.js owns rendering and pagination; this module owns sound. Rather than importing each other
 * (which would be circular), the reader registers what the player needs from it: a way to make an
 * ayah visible, which in paginated mode means turning the page first.
 */
/**
 * What plays after an ayah of a repeated range has finished: the same ayah again until it has played
 * `perAyah` times, then the next, then back to `from` for another round -- or null once the last
 * round is done. `rounds` of 0 means until stopped.
 */
export function nextRangeStep(spec, ayah, play, round) {
  if (play < spec.perAyah) return { ayah, play: play + 1, round };
  if (ayah < spec.to) return { ayah: ayah + 1, play: 1, round };
  if (spec.rounds === 0 || round < spec.rounds) return { ayah: spec.from, play: 1, round: round + 1 };
  return null;
}

/** A range typed into the Repeat panel, put in order and kept inside the surah. */
export function normaliseRange(from, to, ayahCount) {
  const clamp = (value) => Math.min(Math.max(Math.trunc(Number(value)) || 1, 1), ayahCount);
  const [a, b] = [clamp(from), clamp(to)];
  return { from: Math.min(a, b), to: Math.max(a, b) };
}

export function initQuranAudio({ ensureAyahVisible, onAyahChange, onSurahEnd }) {
  context = { ensureAyahVisible, onAyahChange, onSurahEnd };

  audio = new Audio();
  audio.preload = 'auto';
  audio.addEventListener('ended', onAyahEnded);
  audio.addEventListener('error', onAudioError);
  audio.addEventListener('play', () => {
    yielded = false;
    setListening(true);
    renderPlayerBar();
  });
  // An ayah reaching its end also fires 'pause', with ended set; that is the player moving on, not
  // someone pausing. A new src does not fire 'pause' at all. So any other pause is a real one: the
  // button, the lock screen, headphones coming out, or the dua player taking over.
  audio.addEventListener('pause', () => { if (!audio.ended) setListening(false); });
  audio.addEventListener('pause', renderPlayerBar);
  audio.addEventListener('playing', preloadNextAyah);
  audio.addEventListener('playing', () => {
    if (playing) playing.started = true;
    clearTimeout(stallTimer);
    stallTimer = null;
  });
  // The dua reader has its own player (dua-audio.js). Only one should sound at a time, and the lock
  // screen's controls belong to whichever started last, so each announces when it starts and
  // re-registers the media session as its own.
  audio.addEventListener('play', () => {
    document.dispatchEvent(new CustomEvent('fortress:audio-start', { detail: 'quran' }));
    bindMediaSession();
  });
  document.addEventListener('fortress:audio-start', (event) => {
    // listening rather than !audio.paused: a dua that starts in the gap between two ayahs has to
    // stop the recitation too, or the next ayah would start over it.
    if (event.detail === 'quran') return;
    yielded = true;
    if (!listening) return;
    clearTimeout(pauseTimer);
    audio.pause();
    setListening(false);
    renderPlayerBar();
  });
  bindMediaSession();
  // Visual sync is skipped while the screen is off (see step), so catch the page up to wherever the
  // recitation has got to the moment it is looked at again, and put the wake lock back -- the
  // browser releases it automatically whenever the page is hidden.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !playing) return;
    Promise.resolve(context?.ensureAyahVisible?.(playing.surah, playing.ayah)).then(() => highlightPlaying());
    syncWakeLock();
  });

  els.quranPlayerReciter.innerHTML = RECITERS
    .map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`)
    .join('');
  els.quranPlayer.addEventListener('click', onPlayerClick);
  initRepeatDialog();
  els.quranPlayerReciter.addEventListener('change', () => {
    prefs.reciter = els.quranPlayerReciter.value;
    savePrefs();
    syncQuranAudioControls();
    // Switching voice mid-ayah restarts the ayah rather than keeping the playhead: the same ayah
    // is a different length in every recitation, so the old position means nothing in the new one.
    if (playing) playAyah(playing.surah, playing.ayah, { autoplay: !audio.paused });
    else if (surahMeta) warmStart(surahMeta);
  });

  syncQuranAudioControls();
}

export function initQuranAudioSettings({ onWordModeChange } = {}) {
  els.quranReciterSelect.innerHTML = RECITERS
    .map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`)
    .join('');
  els.quranWordModeToggle.addEventListener('change', () => {
    prefs.wordMode = els.quranWordModeToggle.checked;
    savePrefs();
    onWordModeChange?.();
  });
  els.quranAutoScrollToggle.addEventListener('change', () => {
    prefs.autoScroll = els.quranAutoScrollToggle.checked;
    savePrefs();
    syncWakeLock();
  });
  els.quranReciterSelect.addEventListener('change', () => {
    prefs.reciter = els.quranReciterSelect.value;
    savePrefs();
    syncQuranAudioControls();
    if (surahMeta && !playing) warmStart(surahMeta);
  });
  els.quranSkipSelect?.addEventListener('change', () => {
    prefs.skip = SKIP_MODES.includes(els.quranSkipSelect.value) ? els.quranSkipSelect.value : 'ayah';
    savePrefs();
  });
  syncQuranAudioControls();
}

export function syncQuranAudioControls() {
  if (els.quranWordModeToggle) els.quranWordModeToggle.checked = prefs.wordMode;
  if (els.quranAutoScrollToggle) els.quranAutoScrollToggle.checked = prefs.autoScroll;
  if (els.quranReciterSelect) els.quranReciterSelect.value = prefs.reciter;
  if (els.quranSkipSelect) els.quranSkipSelect.value = prefs.skip;
  if (els.quranPlayerReciter) els.quranPlayerReciter.value = prefs.reciter;
}

// ---------------------------------------------------------------------------
// Word data
// ---------------------------------------------------------------------------

export async function loadWords(surahNumber) {
  if (wordCache.has(surahNumber)) return wordCache.get(surahNumber);
  const response = await fetch(wordsUrl(surahNumber));
  if (!response.ok) throw new Error(`words ${surahNumber}: HTTP ${response.status}`);
  const payload = await response.json();
  wordCache.set(surahNumber, payload);
  return payload;
}

/** Drops a surah's word data, so that it is read again. */
export const forgetWords = (surahNumber) => wordCache.delete(surahNumber);

export function renderAyahWords(surahNumber, ayahNumber) {
  const words = wordCache.get(surahNumber)?.ayahs?.[ayahNumber - 1];
  if (!words) return '';
  return `
    <div class="ayah-words" dir="rtl" lang="ar">
      ${words.map(([arabic, gloss], i) => `
        <button class="qword" type="button" data-word="${surahNumber}:${ayahNumber}:${i + 1}">
          <span class="qword-ar" lang="ar">${escapeHtml(arabic)}</span>
          <span class="qword-en" dir="ltr" lang="en">${escapeHtml(gloss)}</span>
        </button>
      `).join('')}
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Playback
// ---------------------------------------------------------------------------

export function setPlaybackSurah(surah) {
  surahMeta = surah;
  // Opening a different surah ends playback rather than carrying it: hearing Al-Baqarah while
  // looking at Yasin is never what was meant.
  if (playing && playing.surah !== surah.number) stopPlayback();
  if (range && range.surah !== surah.number) range = null;
  if (playing) playing.total = surah.ayahCount;
  else warmStart(surah);
}

// The open surah's first sounds, fetched while it is read (js/on-demand/sound.js). preloadNextAyah does the rest.
let ahead = null;
function setSound(url) {
  if (ahead) ahead.load(audio, url);
  else audio.src = url;
}
function warmStart(surah) {
  const warm = () => {
    if (playing || surahMeta !== surah) return;
    // /quran/2/255 opens at that ayah.
    const at = Number(location.pathname.split('/')[3]) || 1;
    ahead.warm([...(at === 1 && opensWithBismillah(surah) ? [bismillahUrl(prefs.reciter)] : []), ayahAudioUrl(prefs.reciter, surah.number, at)]);
  };
  if (ahead) warm();
  else import('./on-demand/sound.js').then((module) => { ahead = module; warm(); }, () => {});
}

/**
 * Whether the Bismillah is recited before this surah's first ayah.
 *
 * Every surah opens with it except At-Tawbah, and in Al-Fatihah it is the first ayah rather than an
 * opening to it -- so in neither case is there a separate line to play. The surah data already
 * records exactly this as `bismillahPre`, which is where the reader gets it from, so the recitation
 * and the page agree by construction instead of by a rule written twice.
 */
export const opensWithBismillah = (surah) => Boolean(surah?.bismillahPre);

// The Bismillah as this reciter recited it at the head of Al-Fatihah. Every reciter on everyayah
// has that file, and it is the same words.
const bismillahUrl = (reciter) => ayahAudioUrl(reciter, 1, 1);

// Presses of the lock screen's next and previous that come close together are counted first and
// the file loaded once they stop. Each press used to load its file straight away, so "next, next,
// next" began and abandoned two downloads on the way to the third; on a phone with the screen off
// that churn could leave the recitation stopped. The lock screen still shows each surah or ayah as
// it is pressed: only the loading waits.
const SKIP_SETTLE_MS = 350;
let settleTimer = null;
let settleNextStart = false;
// A file that has not started a while after it was asked for is asked for once more: a slow or
// dropped connection used to leave the player silent, waiting on a load that never finished.
const STALL_MS = 9000;
let stallTimer = null;

function clearPendingStart() {
  clearTimeout(settleTimer);
  settleTimer = null;
  clearTimeout(stallTimer);
  stallTimer = null;
}

function watchForStall() {
  clearTimeout(stallTimer);
  const watched = playing;
  stallTimer = setTimeout(() => {
    stallTimer = null;
    if (!playing || playing !== watched || playing.started || playing.reloaded || !listening) return;
    playing.reloaded = true;
    audio.load();
    audio.play().catch(() => {});
  }, STALL_MS);
}

async function startFile(src, autoplay) {
  // The ayah still sounding during a settle can report 'playing'; that was not this file.
  if (playing) playing.started = false;
  setSound(src);
  if (!autoplay) return;
  watchForStall();
  try {
    await audio.play();
  } catch (error) {
    // A rejected play() is nearly always the browser's autoplay policy, which only a user gesture
    // clears. Saying so beats failing silently. An AbortError just means a newer src superseded
    // this one, which is normal when stepping quickly.
    if (error.name !== 'AbortError') toast('Tap play to start the recitation.');
  }
  renderPlayerBar();
}

export async function playAyah(surahNumber, ayahNumber, { autoplay = true, total, bismillah = true, settle = false } = {}) {
  if (!audio) return;
  clearTimeout(pauseTimer);
  clearPendingStart();
  // Starting a surah plays its Bismillah first. Tracked on `playing` rather than by juggling a
  // queue: when it ends, onAyahEnded sees the flag and moves on to the ayah itself.
  const openingBismillah = bismillah && ayahNumber === 1
    && surahNumber === surahMeta?.number
    && opensWithBismillah(surahMeta);
  playing = {
    surah: surahNumber,
    ayah: ayahNumber,
    total: total ?? playing?.total ?? null,
    bismillah: openingBismillah,
  };
  // Listening is reading. Someone who plays a surah and comes back tomorrow should resume where the
  // recitation reached, not where they last happened to scroll.
  context?.onAyahChange?.(surahNumber, ayahNumber);
  const src = openingBismillah ? bismillahUrl(prefs.reciter) : ayahAudioUrl(prefs.reciter, surahNumber, ayahNumber);
  if (!document.hidden) highlightPlaying();
  renderPlayerBar();
  if (settle && autoplay) {
    // The ayah before keeps sounding until the presses stop (see SKIP_SETTLE_MS).
    const target = playing;
    settleTimer = setTimeout(() => {
      settleTimer = null;
      if (playing === target) startFile(src, true);
    }, SKIP_SETTLE_MS);
    return;
  }
  await startFile(src, autoplay);
}

export function togglePlayback() {
  if (!audio || !playing) return;
  // Pausing during a range's silent pause holds it there.
  clearTimeout(pauseTimer);
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
  renderPlayerBar();
}

export function stopPlayback() {
  clearTimeout(pauseTimer);
  clearPendingStart();
  range = null;
  setListening(false);
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  playing = null;
  preloaders.forEach((el) => el.removeAttribute('src'));
  clearHighlight();
  renderPlayerBar();
}

export function isPlaying() {
  return Boolean(playing);
}

/** Where the recitation is, so the reader can catch up with it: { surah, ayah }, or null. */
export function playbackPosition() {
  return playing ? { surah: playing.surah, ayah: playing.ayah } : null;
}

/**
 * Carries the recitation into the next surah the moment the last one ends.
 *
 * The reader used to open the next surah first and start its audio afterwards. Opening meant a fetch
 * and a render, and on the way it told the player a different surah was open -- which stops
 * playback, by design, when someone picks another surah themselves. So every surah boundary was a
 * full stop, then a fresh start once the page had caught up; in the background the page never caught
 * up, and the recitation ended at the end of the surah. Starting the next surah's audio here first
 * means the reader, when it does open that surah, finds it already playing and leaves it alone.
 */
export function continueIntoSurah(surah) {
  surahMeta = surah;
  range = null;
  return playAyah(surah.number, 1, { total: surah.ayahCount ?? null, settle: settleNextStart });
}

function onAyahEnded() {
  if (!playing) return;
  // The ayah that was sounding while skips were being pressed has ended; the one skipped to starts
  // when the presses stop, not the one after it now.
  if (settleTimer) return;
  // The Bismillah just played; the ayah it opens comes next, not the one after it.
  if (playing.bismillah) {
    playing.bismillah = false;
    // A new file, so it gets its own retry from the other source if it fails.
    playing.retried = false;
    playing.started = false;
    playing.reloaded = false;
    setSound(ayahAudioUrl(prefs.reciter, playing.surah, playing.ayah));
    watchForStall();
    audio.play().catch(() => {});
    if (!document.hidden) highlightPlaying();
    renderPlayerBar();
    return;
  }
  // Playing an ayah outside the range by hand leaves it: that is a choice to listen elsewhere.
  if (range && (range.surah !== playing.surah || playing.ayah < range.from || playing.ayah > range.to)) range = null;
  if (range) {
    advanceRange();
    return;
  }
  if (prefs.repeat === 'ayah') {
    // Repeating ayah 1 repeats ayah 1, not the Bismillah before it every time.
    playAyah(playing.surah, playing.ayah, { bismillah: false });
    return;
  }
  const next = playing.ayah + 1;
  if (playing.total && next > playing.total) {
    if (prefs.repeat === 'surah') {
      // The whole surah again, opened with its Bismillah as the first time.
      goToAyah(1);
      return;
    }
    // Reading does not stop at the end of a surah, and neither should listening: the recitation
    // carries into the next one. Repeat-surah is the mode for staying put, which is why looping was
    // wrong here -- it made the ordinary case behave like the deliberate one.
    if (playing.surah < 114) {
      context?.onSurahEnd?.(playing.surah + 1);
      return;
    }
    stopPlayback();
    return;
  }
  step(1);
}

function onAudioError() {
  if (!playing || !audio.getAttribute('src')) return;
  // Only a real failure of the file asked for now. A load given up because a newer one replaced it
  // is MEDIA_ERR_ABORTED, and an error left over from a replaced file finds the new load's error
  // empty; counting either as this ayah failing used to stop the recitation after a few quick skips.
  if (!audio.error || audio.error.code === 1) return;
  // First failure for this ayah: the same file from the other source. Only once -- a second failure
  // means the ayah is not reachable from either, and saying so beats looping between them.
  if (!playing.retried) {
    const alternative = otherSourceUrl(audio.currentSrc || audio.src);
    if (alternative) {
      playing.retried = true;
      audio.src = alternative;
      audio.play().catch(() => {});
      return;
    }
  }
  const failed = playing;
  stopPlayback();
  toast(navigator.onLine
    ? `Could not load ayah ${failed.surah}:${failed.ayah} in this recitation.`
    : 'Recitation needs a connection unless this surah has been downloaded.');
}

function advanceRange() {
  const next = nextRangeStep(range, playing.ayah, range.play, range.round);
  if (!next) {
    const done = range;
    stopPlayback();
    const times = done.rounds === 1 ? 'once' : `${done.rounds} times`;
    toast(`Finished ${done.surah}:${done.from}–${done.to}, ${times}.`);
    return;
  }
  Object.assign(range, { play: next.play, round: next.round });
  const go = () => goToAyah(next.ayah, { bismillah: false });
  // The pause is time to recite the ayah back. It is a silent gap, which a locked phone may treat as
  // the end of playback; with the screen on, as when learning, it is reliable.
  if (range.pause) {
    renderPlayerBar();
    pauseTimer = setTimeout(go, range.pause * 1000);
  } else {
    go();
  }
}

async function goToAyah(ayah, options) {
  if (!playing) return;
  if (!document.hidden) await context?.ensureAyahVisible?.(playing.surah, ayah);
  playAyah(playing.surah, ayah, options);
}

async function step(delta, { settle = false } = {}) {
  if (!playing) return;
  // Skipping inside a range keeps to it: past the end comes round to the start, and back again.
  if (range && range.surah === playing.surah) {
    let target = playing.ayah + delta;
    if (target > range.to) target = range.from;
    if (target < range.from) target = range.to;
    range.play = 1;
    goToAyah(target, { bismillah: false, settle });
    return;
  }
  const next = playing.ayah + delta;
  if (next < 1) return;
  if (playing.total && next > playing.total) return;
  // In paginated mode the next ayah may sit on a page that is not rendered. Turning the page is the
  // reader's job, so ask it first -- otherwise the highlight would target an element that does not
  // exist and the reader would silently stop following the recitation.
  //
  // Not while the screen is off, though. Waiting on a page render between ayahs left a gap with
  // nothing playing, and that gap is exactly when a locked phone decides the page is idle and
  // freezes it -- which stopped the recitation at the next ayah boundary. With the page hidden,
  // the next file starts immediately and the reader catches up on visibilitychange.
  if (settle) {
    // Quick presses each count from the one before, so the position moves at once and the page
    // catches up during the settle, before the file starts.
    const surah = playing.surah;
    playAyah(surah, next, { settle, bismillah: false });
    const target = playing;
    if (document.hidden) return;
    await context?.ensureAyahVisible?.(surah, next);
    if (playing === target) highlightPlaying();
    return;
  }
  if (!document.hidden) await context?.ensureAyahVisible?.(playing.surah, next);
  // Stepping back to ayah 1 lands on ayah 1. The Bismillah plays when a surah is opened or started
  // from its Bismillah line, not every time ayah 1 comes round.
  playAyah(playing.surah, next, { bismillah: false });
}

export function playPrevious() {
  step(-1);
}

export function playNext() {
  step(1);
}

/**
 * Moves a whole surah: forward to the start of the next one; back to the start of this one, or to
 * the previous surah when already at its start -- the way a music player's back button works.
 */
export function skipSurah(delta, { settle = false } = {}) {
  if (!playing) return;
  // The reader starts the surah through continueIntoSurah, synchronously, which picks this up.
  const openSurah = (number) => {
    settleNextStart = settle;
    try {
      context?.onSurahEnd?.(number);
    } finally {
      settleNextStart = false;
    }
  };
  if (delta > 0) {
    if (playing.surah < 114) openSurah(playing.surah + 1);
    return;
  }
  const atStart = playing.ayah <= 1;
  if (atStart && playing.surah > 1) {
    openSurah(playing.surah - 1);
    return;
  }
  range = null;
  goToAyah(1, { settle });
}

/** The lock screen's and headphones' next and previous, by ayah or by surah as set. */
export function skipTrack(delta) {
  if (prefs.skip === 'surah') skipSurah(delta, { settle: true });
  else step(delta, { settle: true });
}

export async function playWord(surahNumber, ayahNumber, position) {
  if (!wordAudio) {
    wordAudio = new Audio();
    wordAudio.preload = 'none';
  }
  // A word lasts a fraction of a second, so queueing taps would run behind the finger. A new tap
  // replaces whatever is sounding.
  wordAudio.pause();
  wordAudio.src = wordAudioUrl(surahNumber, ayahNumber, position);
  try {
    await wordAudio.play();
  } catch (error) {
    if (error.name === 'AbortError') return;
    // The same word from the other source, once, before giving up (see onAudioError).
    const alternative = otherSourceUrl(wordAudio.currentSrc || wordAudio.src);
    if (alternative) {
      wordAudio.src = alternative;
      try {
        await wordAudio.play();
        return;
      } catch {
        // falls through to the message
      }
    }
    toast('Word audio needs a connection.');
  }
}

function highlightPlaying() {
  clearHighlight();
  if (!playing) return;
  // While the Bismillah sounds, its own line is the one lit.
  const el = (playing.bismillah && document.getElementById(`bismillah-${playing.surah}`))
    || document.getElementById(`ayah-${playing.surah}-${playing.ayah}`);
  if (!el) return;
  markReading(el, true);
  if (prefs.autoScroll) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function clearHighlight() {
  document.querySelectorAll('.ayah.is-playing, .surah-bismillah.is-playing').forEach((el) => markReading(el, false));
}

// Row buttons always start the file again. Pause and resume belong to the player.
function markReading(el, active) {
  el.classList.toggle('is-playing', active);
  const button = el.querySelector('[data-play-ayah], [data-play-bismillah]');
  if (!button) return;
  button.textContent = active ? '↻ Replay' : '▶ Play';
  button.setAttribute('aria-label', button.getAttribute('aria-label').replace(/^(Play|Replay)/, active ? 'Replay' : 'Play'));
}

/** Called by the reader after it re-renders, so the highlight survives a page turn. */
export function restoreHighlight() {
  if (playing) highlightPlaying();
}

// ---------------------------------------------------------------------------
// Player bar
// ---------------------------------------------------------------------------

function renderPlayerBar() {
  updateMediaSession();
  syncWakeLock();
  const bar = els.quranPlayer;
  if (!bar) return;
  if (!playing) {
    bar.hidden = true;
    document.body.classList.remove('has-player');
    return;
  }
  bar.hidden = false;
  document.body.classList.add('has-player');
  measureReaderControls();
  const paused = !audio || audio.paused;
  const inRange = range && range.surah === playing.surah;
  els.quranPlayerLabel.textContent = inRange
    ? `${playing.surah}:${playing.ayah} · ${range.from}–${range.to}`
      + (range.rounds === 1 ? '' : ` · round ${range.round}${range.rounds ? `/${range.rounds}` : ''}`)
    : playing.bismillah
      ? `Bismillah · Surah ${playing.surah}`
      : `Ayah ${playing.surah}:${playing.ayah}` + (playing.total ? ` of ${playing.total}` : '');
  els.quranPlayerToggle.textContent = paused ? '▶' : '❚❚';
  els.quranPlayerToggle.setAttribute('aria-label', paused ? 'Play recitation' : 'Pause recitation');
  els.quranPlayerRepeat.classList.toggle('active', Boolean(inRange) || prefs.repeat !== 'off');
  els.quranPlayerRepeat.setAttribute('aria-label', inRange ? `Repeating ayahs ${range.from} to ${range.to}` : REPEAT_LABELS[prefs.repeat]);
  els.quranPlayerRepeat.textContent = !inRange && prefs.repeat === 'ayah' ? '↻1' : '↻';
  els.quranPlayerReciter.value = prefs.reciter;
}

// The utility strip is fixed and its height varies with viewport width and text size, so the
// player's offset is derived from a measurement rather than a constant.
function measureReaderControls() {
  const strip = document.querySelector('.reader-controls');
  if (!strip) return;
  const { height } = strip.getBoundingClientRect();
  if (height > 0) document.body.style.setProperty('--reader-controls-height', `${Math.round(height)}px`);
  // How far up the screen the player reaches, so the install and update banners can sit above it.
  // They used to sit in the same strip and cover its pause button on a phone.
  const { top } = els.quranPlayer.getBoundingClientRect();
  const clearance = window.innerHeight - top;
  if (top > 0 && clearance > 0) document.body.style.setProperty('--quran-player-clearance', `${Math.round(clearance)}px`);
}

// ---------------------------------------------------------------------------
// Background playback
// ---------------------------------------------------------------------------

/**
 * Registers the recitation with the operating system as media.
 *
 * Without this, a locked Android phone had no reason to keep a web page running: to the OS it was
 * an idle tab, free to freeze between one ayah's file and the next. A media session is what tells
 * it otherwise, and it is also what puts play, pause and skip on the lock screen and in the
 * notification shade -- so someone listening with the screen off can still move between ayahs.
 */
// Another player started last, and the lock screen is its own.
let yielded = false;
function bindMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const handlers = {
    play: () => audio?.play().catch(() => {}),
    pause: () => audio?.pause(),
    previoustrack: () => skipTrack(-1),
    nexttrack: () => skipTrack(1),
    stop: () => stopPlayback(),
  };
  for (const [action, handler] of Object.entries(handlers)) {
    try {
      navigator.mediaSession.setActionHandler(action, handler);
    } catch {
      // Not every browser supports every action; the ones it does support still register.
    }
  }
}

function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  if (yielded) return;
  const session = navigator.mediaSession;
  if (!playing) {
    session.metadata = null;
    session.playbackState = 'none';
    return;
  }
  const name = surahMeta?.number === playing.surah ? surahMeta.nameSimple : `Surah ${playing.surah}`;
  if (typeof MediaMetadata === 'function') {
    session.metadata = new MediaMetadata({
      title: playing.bismillah ? `${name} · Bismillah` : `${name} · Ayah ${playing.ayah}`,
      artist: currentReciter().name,
      album: 'The Quran',
      // The surah's own picture once it has arrived; until then its name card. When the picture
      // lands the lock screen is refreshed, if that surah is still the one playing.
      artwork: artworkFor(
        surahMeta?.number === playing.surah ? surahMeta : { number: playing.surah },
        undefined,
        (number) => { if (playing?.surah === number) updateMediaSession(); },
      ),
    });
  }
  // listening, not audio.paused: between two ayahs nothing is technically playing, and a lock screen
  // that flicked to "paused" there would invite the system to treat the session as finished.
  session.playbackState = listening ? 'playing' : 'paused';
}

/**
 * A WAV file of silence: 8-bit mono PCM, where silence is the midpoint 0x80. Built in memory so the
 * keep-alive below needs no file to download, cache or keep offline.
 */
export function silentWavBytes(seconds = 10, rate = 8000) {
  const samples = Math.round(seconds * rate);
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (offset, value) => [...value].forEach((ch, i) => view.setUint8(offset + i, ch.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true); // size of the format chunk
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true); // samples per second
  view.setUint32(28, rate, true); // bytes per second
  view.setUint16(32, 1, true); // bytes per sample
  view.setUint16(34, 8, true); // bits per sample
  text(36, 'data');
  view.setUint32(40, samples, true);
  bytes.fill(0x80, 44);
  return bytes;
}

/**
 * Keeps the page counted as playing audio for as long as someone is listening.
 *
 * Chrome on Android lets a page keep running in the background only while it plays media at least five
 * seconds long. Each ayah is its own file, many of them shorter, so with the phone locked the page
 * looked idle and was frozen at the next ayah. A silent track looping alongside keeps one long stream
 * going across ayahs, the Bismillah, a repeat's pause and the next surah. It never makes a sound, and
 * stops the moment the recitation does.
 */
function setListening(on) {
  listening = on;
  if (!on) {
    keepAlive?.pause();
    return;
  }
  if (!keepAlive) {
    if (typeof Blob === 'undefined' || typeof URL?.createObjectURL !== 'function') return;
    keepAlive = new Audio();
    keepAlive.loop = true;
    keepAlive.preload = 'auto';
    keepAlive.src = URL.createObjectURL(new Blob([silentWavBytes()], { type: 'audio/wav' }));
  }
  if (keepAlive.paused) keepAlive.play().catch(() => {});
}

/** Whether the silent keep-alive is running; for tests. */
export function isKeepingAlive() {
  return Boolean(keepAlive && !keepAlive.paused);
}

/**
 * The files that will play once the current one ends, in order.
 *
 * Usually that is just the next ayah. While a Bismillah plays it is the ayah it opens. At the last
 * ayah of a surah it is the next surah's Bismillah and first ayah: those used to be fetched only
 * once the surah had ended, so the one boundary that came straight from the network was the one
 * where, with the phone locked, the recitation stopped.
 */
export function upcomingAyahUrls() {
  if (!playing) return [];
  const url = (surah, ayah) => ayahAudioUrl(prefs.reciter, surah, ayah);
  if (playing.bismillah) return [url(playing.surah, playing.ayah)];
  const inRange = range && range.surah === playing.surah;
  if (!inRange && prefs.repeat === 'ayah') return [];
  const next = inRange ? nextRangeStep(range, playing.ayah, range.play, range.round)?.ayah : playing.ayah + 1;
  if (!next || next === playing.ayah) return [];
  if (!inRange && playing.total && next > playing.total) {
    if (prefs.repeat === 'surah' || playing.surah >= 114) return [];
    const following = playing.surah + 1;
    // Every surah after Al-Fatihah opens with the Bismillah except At-Tawbah (see onSurahEnd).
    return following === 9 ? [url(9, 1)] : [bismillahUrl(prefs.reciter), url(following, 1)];
  }
  if (playing.total && next > playing.total) return [];
  return [url(playing.surah, next)];
}

/**
 * Starts fetching what plays next while this one plays. The recitation host sends cache-control:
 * max-age of roughly ten months, so when the player switches to that file it comes straight from the
 * HTTP cache: no stutter between ayahs in the foreground, and in the background a shorter window in
 * which nothing is sounding.
 */
function preloadNextAyah() {
  upcomingAyahUrls().forEach((url, i) => {
    if (!preloaders[i]) {
      const el = new Audio();
      el.preload = 'auto';
      el.muted = true;
      preloaders[i] = el;
    }
    if (preloaders[i].getAttribute('src') !== url) preloaders[i].src = url;
  });
}

/**
 * Keeps the screen awake while a recitation plays -- but only when "Follow the recitation" is on.
 *
 * Someone following along needs the page on screen, and a phone that dims mid-surah loses their
 * place. Someone listening with the screen off wants exactly that, and should not pay for a lit
 * screen in their pocket. The setting that already means "I am reading along" decides between
 * them. Pressing the power button still turns the screen off either way; this only suppresses the
 * automatic timeout.
 */
async function syncWakeLock() {
  const wanted = Boolean(playing && audio && !audio.paused && prefs.autoScroll && !document.hidden);
  // renderPlayerBar fires on every play, pause and ayah change, so two calls can arrive before the
  // first request resolves; without the pending flag both would take a lock and one would leak.
  if (wanted && !wakeLock && !wakeLockPending && 'wakeLock' in navigator) {
    wakeLockPending = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      // The wait above is a window in which playback can stop; do not keep a lock nobody wants.
      if (!playing || audio.paused) {
        lock.release().catch(() => {});
        return;
      }
      wakeLock = lock;
      lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
    } catch {
      // Refused when the page is not visible or battery saver is on; the screen simply sleeps.
    } finally {
      wakeLockPending = false;
    }
  } else if (!wanted && wakeLock) {
    const lock = wakeLock;
    wakeLock = null;
    lock.release().catch(() => {});
  }
}

function onPlayerClick(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const action = button.dataset.playerAction;
  if (action === 'toggle') togglePlayback();
  if (action === 'previous') playPrevious();
  if (action === 'next') playNext();
  if (action === 'close') stopPlayback();
  if (action === 'repeat') openRepeatDialog();
}

// ---------------------------------------------------------------------------
// The Repeat panel
// ---------------------------------------------------------------------------

// The repeat button used to cycle off -> ayah -> surah. A fourth mode with its own settings does not
// fit a cycle, so the button opens a short panel instead: the three old choices are one tap each,
// and the range fields only appear when a range is chosen.
function openRepeatDialog() {
  const dialog = els.quranRepeatDialog;
  if (!dialog || !playing) return;
  const form = els.quranRepeatForm;
  const count = playing.total || surahMeta?.ayahCount || playing.ayah;
  const inRange = range && range.surah === playing.surah;
  setRepeatMode(inRange ? 'range' : prefs.repeat);
  // A new range starts at the ayah playing and covers the next few: the usual stretch learned at once.
  const from = inRange ? range.from : playing.ayah;
  const to = inRange ? range.to : Math.min(playing.ayah + 4, count);
  for (const name of ['from', 'to']) form.elements[name].max = String(count);
  form.elements.from.value = String(from);
  form.elements.to.value = String(to);
  for (const name of ['perAyah', 'rounds', 'pause']) form.elements[name].value = String(inRange ? range[name] : prefs.range[name]);
  const name = surahMeta?.number === playing.surah ? `Surah ${surahMeta.nameSimple}` : `Surah ${playing.surah}`;
  els.quranRepeatHint.textContent = `${name} has ${count} ayahs.`;
  syncRepeatRangeFields();
  dialog.showModal();
}

// The mode radios, read and set directly rather than through form.elements.mode.value.
const repeatMode = () => els.quranRepeatForm.querySelector('input[name="mode"]:checked')?.value ?? 'off';
function setRepeatMode(mode) {
  for (const input of els.quranRepeatForm.querySelectorAll('input[name="mode"]')) input.checked = input.value === mode;
}

function syncRepeatRangeFields() {
  const show = repeatMode() === 'range';
  els.quranRepeatRange.hidden = !show;
  els.quranRepeatRange.disabled = !show;
}

function initRepeatDialog() {
  const form = els.quranRepeatForm;
  if (!form) return;
  form.addEventListener('change', (event) => {
    if (event.target.name === 'mode') syncRepeatRangeFields();
  });
  els.quranRepeatDialog.addEventListener('close', () => {
    if (els.quranRepeatDialog.returnValue === 'apply') applyRepeatChoice();
  });
}

function applyRepeatChoice() {
  if (!playing) return;
  const fields = els.quranRepeatForm.elements;
  const mode = repeatMode();
  if (mode !== 'range') {
    range = null;
    prefs.repeat = REPEAT_MODES.includes(mode) ? mode : 'off';
    savePrefs();
    renderPlayerBar();
    toast(REPEAT_LABELS[prefs.repeat]);
    return;
  }
  const count = playing.total || surahMeta?.ayahCount || playing.ayah;
  const choice = Object.fromEntries(Object.keys(RANGE_CHOICES).map((key) => [key, Number(fields[key].value)]));
  prefs.range = choice;
  savePrefs();
  range = { surah: playing.surah, ...normaliseRange(fields.from.value, fields.to.value, count), ...choice, play: 1, round: 1 };
  // Starts the range from its first ayah, without the Bismillah: it is a passage being learned, not
  // the surah being opened.
  goToAyah(range.from, { bismillah: false });
}

// ---------------------------------------------------------------------------
// Offline audio
// ---------------------------------------------------------------------------

export function isDownloadingAudio() {
  return Boolean(downloadAbort);
}

export function downloadingSurah() {
  return downloadAbort ? downloadingSurahNumber : null;
}

export function cancelAudioDownload() {
  downloadAbort?.abort();
  downloadAbort = null;
  downloadingSurahNumber = null;
}

/**
 * Recitation files vary enormously by surah -- Al-Baqarah runs to tens of megabytes where An-Nas is
 * a few hundred kilobytes -- and by reciter bitrate on top of that. Rather than quote an estimate
 * that would be wrong for every surah but the one it was measured on, this reports actual bytes as
 * they arrive and stays cancellable throughout.
 *
 * There is no bulk fetch to be had here. A surah is one request per ayah -- the same files the
 * player streams, so a downloaded surah is exactly what plays online -- and the only thing left to
 * tune is how many of them are in flight. (everyayah, where these files used to come from, published
 * a zip per surah but served it without CORS, so a browser could not read it anyway.)
 */
export async function downloadSurahAudio(surahNumber, ayahCount, onProgress) {
  if (!('caches' in window)) throw new Error('This browser cannot store audio offline.');
  cancelAudioDownload();
  const controller = new AbortController();
  downloadAbort = controller;
  downloadingSurahNumber = surahNumber;
  const { signal } = controller;
  const cache = await caches.open(AUDIO_CACHE);
  let bytes = 0;
  let done = 0;
  const store = async (ayah) => {
    if (signal.aborted) throw new DOMException('cancelled', 'AbortError');
    const url = ayahAudioUrl(prefs.reciter, surahNumber, ayah);
    const existing = await storedAyah(cache, prefs.reciter, surahNumber, ayah);
    if (existing) {
      bytes += Number(existing.headers.get('content-length') || 0);
    } else {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`ayah ${ayah}: HTTP ${response.status}`);
      const body = await response.clone().arrayBuffer();
      bytes += body.byteLength;
      await cache.put(url, response);
    }
    done += 1;
    onProgress?.({ done, total: ayahCount, bytes });
  };
  try {
    // The final ayah is held back and fetched on its own at the end. surahAudioDownloaded() reads
    // its presence as proof that every earlier ayah is stored too, which was free when the loop ran
    // in order; with several requests in flight it would otherwise be perfectly normal for the last
    // file to land before the third, and a download cancelled in between would look complete for
    // good.
    let next = 1;
    const workers = Math.min(DOWNLOAD_CONCURRENCY, Math.max(ayahCount - 1, 0));
    await Promise.all(Array.from({ length: workers }, async () => {
      while (next < ayahCount) await store(next++);
    }));
    await store(ayahCount);
    // The surah's lock-screen picture goes with its audio, so it shows when it plays offline. A
    // picture that cannot be fetched leaves the name card in its place; the audio is what counts.
    await saveSurahPicture(surahNumber).catch(() => null);
  } catch (error) {
    controller.abort();   // stop whatever the other workers still have in flight
    throw error;
  } finally {
    // Only clear the state if it is still this download's. A cancelled download unwinds after the
    // next one has started, and clearing unconditionally here wiped the new download's controller:
    // it could no longer be cancelled and the reader showed it as not running.
    if (downloadAbort === controller) {
      downloadAbort = null;
      downloadingSurahNumber = null;
    }
  }
  return bytes;
}

export async function surahAudioDownloaded(surahNumber, ayahCount) {
  if (!('caches' in window)) return false;
  const cache = await caches.open(AUDIO_CACHE);
  // Checking the last ayah is enough: the download runs in order, so the final file only exists
  // once every earlier one does.
  return Boolean(await storedAyah(cache, prefs.reciter, surahNumber, ayahCount));
}

