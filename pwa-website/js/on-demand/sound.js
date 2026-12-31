// Sound that starts when it is pressed.
//
// A recording used to be asked for only once play was pressed, so every first press waited for the
// connection, the media host and the start of the file: about 0.7 s on a good phone line, 2 s on a
// slow one. warm() fetches the few sounds most likely to be pressed next while the page is being
// read, and load() hands them to a player at the press. createPlayer() is the player the features in the
// Others menu share, with what the lock screen shows.
//
// Nothing here is part of the app's first load or its install: a page that can play a sound brings
// it in when it is opened.
import { artworkFor, loadSurahPicture } from '../player-artwork.js';

const MB = 1024 * 1024;
// Held in memory, so few, and the ones used longest ago go first.
const KEEP = 14;
// What may be fetched without anyone pressing play. A person who only reads stops costing data after
// this much; each press starts it again.
const UNHEARD_LIMIT = 2.5 * MB;
const LARGEST = MB / 2;

const ready = new Map();   // url -> { src }
const missing = new Set(); // urls that could not be had ahead: the player asks for them itself
// A long recording is not fetched whole, only its first part. The browser keeps that with its other
// files, and the player, asking for the same address, starts from it and gets the rest as it goes.
const FIRST_PART = 128 * 1024;
const begun = new Set();
let queue = [];
let unheard = 0;
let inFlight = null; // { url, controller }: one at a time, so that the likeliest is never held up by the next

/** How much may be fetched ahead on this connection, or null for nothing. */
export function allowance(nav = navigator) {
  const line = nav.connection;
  if (nav.onLine === false || line?.saveData || /2g/.test(line?.effectiveType ?? '')) return null;
  return line?.effectiveType === '3g' ? { sounds: 2, largest: LARGEST / 2 } : { sounds: 4, largest: LARGEST };
}

const asSound = (sound) => (typeof sound === 'string' ? { url: sound } : sound);

/**
 * Fetches these sounds quietly, the likeliest first, in place of any asked for before and not yet
 * here. A sound is an address, or { url, ahead, played, bytes }: `ahead` is the address to fetch it
 * from early and `played` the one that says it was then heard, for recordings whose plays are counted.
 */
export function warm(sounds) {
  const allowed = allowance();
  const wanted = allowed ? sounds.filter(Boolean).map(asSound).slice(0, allowed.sounds) : [];
  const urls = new Set(wanted.map((sound) => sound.url));
  // The page has moved on: a fetch nobody waits for now would only hold up the ones they do.
  if (inFlight && !urls.has(inFlight.url)) inFlight.controller.abort();
  queue = wanted.filter(({ url }) => !ready.has(url) && inFlight?.url !== url && !missing.has(url) && !begun.has(url));
  next(allowed);
}

function next(allowed) {
  if (allowed && queue.length && !inFlight && unheard < UNHEARD_LIMIT) bring(queue.shift(), allowed);
}

async function bring(sound, allowed) {
  const controller = new AbortController();
  inFlight = { url: sound.url, controller };
  try {
    // Saved on this device already: the service worker answers it at once.
    if (sound.ahead && typeof caches !== 'undefined' && await caches.match(sound.url)) return;
    if (sound.bytes > allowed.largest) return await begin(sound, controller.signal);
    const response = await fetch(sound.ahead ?? sound.url, { signal: controller.signal, priority: 'low' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (Number(response.headers.get('content-length')) > allowed.largest) {
      await response.body?.cancel();
      return await begin(sound, controller.signal);
    }
    const blob = await response.blob();
    unheard += blob.size;
    keep(sound.url, blob);
  } catch {
    // Left for the player, which has its own second source and its own words for what went wrong.
    if (!controller.signal.aborted) missing.add(sound.url);
  } finally {
    inFlight = null;
    next(allowed);
  }
}

async function begin({ url, ahead }, signal) {
  const response = await fetch(ahead ?? url, { headers: { range: `bytes=0-${FIRST_PART - 1}` }, signal, priority: 'low' });
  if (response.status !== 206) throw new Error(`HTTP ${response.status}`);
  unheard += (await response.arrayBuffer()).byteLength;
  begun.add(url);
}

function keep(url, blob) {
  ready.set(url, { src: URL.createObjectURL(blob) });
  for (const [old, { src }] of ready) {
    if (ready.size <= KEEP) break;
    ready.delete(old);
    // A recording still being heard keeps its bytes until it ends.
    setTimeout(() => URL.revokeObjectURL(src), 10 * 60_000);
  }
}

/** Points a player at this sound: at the copy that is already here, or at its own address. */
export function load(audio, sound) {
  const src = take(sound);
  // A first part was fetched as a file any page may read. The browser keeps such files apart from what
  // a player asks for in the usual way, and only shares them with one that asks the same way.
  if (begun.has(asSound(sound).url) && !src.startsWith('blob:')) audio.setAttribute('crossorigin', 'anonymous');
  else audio.removeAttribute('crossorigin');
  audio.src = src;
}

/** The address to play for this sound, now. */
export function take(sound) {
  const { url, ahead, played } = asSound(sound);
  unheard = 0;
  missing.delete(url);
  const here = ready.get(url) ?? (begun.has(url) ? { src: ahead ?? url } : null);
  if (!here) {
    // Half here is no use to a player. Its own request streams, and starts sooner on a free line.
    queue = [];
    inFlight?.controller.abort();
    return url;
  }
  if (ready.delete(url)) ready.set(url, here);
  if (played) fetch(played, { keepalive: true }).catch(() => {});
  return here.src;
}

// ---- What the lock screen says ----------------------------------------------------------------------

let surahs = null;
const surahList = () => {
  surahs ??= fetch('./data/quran/index.json').then((response) => response.json()).then((index) => index.surahs).catch(() => { surahs = null; return []; });
  return surahs;
};
const metadata = (words, artwork) => {
  navigator.mediaSession.metadata = new MediaMetadata({ ...words, artwork });
};

/**
 * Says on the lock screen and in the notification what is playing. `about` is { surah, ayah, part,
 * artist, album } for the Quran, or { title, artist, album, artwork(refresh) } for anything else.
 */
async function announce(about, isCurrent) {
  if (!('mediaSession' in navigator) || typeof MediaMetadata !== 'function') return;
  const { surah: number, ayah, part, title, artist = '', album = '', artwork } = about;
  if (!number) {
    const draw = () => { if (isCurrent()) metadata({ title, artist, album }, artwork(draw)); };
    draw();
    return;
  }
  const surah = (await surahList()).find((entry) => entry.number === number) ?? { number };
  const name = `${surah.nameSimple ?? `Surah ${number}`} · Ayah ${ayah}`;
  const say = (pictures) => { if (isCurrent()) metadata({ title: part ? `${name} · ${part}` : name, artist, album }, pictures()); };
  // The words first and the picture when it is here. Without it, artworkFor() draws the surah's name,
  // which is slow work on some phones, so never while the sound is starting.
  say(() => []);
  await loadSurahPicture(number);
  say(() => artworkFor(surah));
}

// ---- The player -------------------------------------------------------------------------------------

/**
 * One player for a feature. play(key, sounds, { about, otherSource }) plays a list in order.
 * onState(key, state, index) hears 'loading', 'playing', 'paused' and '' (stopped or finished), so the
 * button can say something the moment it is pressed. onFail() is called when a sound cannot be had.
 */
export function createPlayer({ signal, onState = () => {}, onFail = () => {} } = {}) {
  const audio = new Audio();
  audio.preload = 'none';
  let now = null; // { key, sounds, about, otherSource, index, tried }
  let state = '';
  const say = (next) => {
    state = next;
    if (now) onState(now.key, next, now.index);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = { playing: 'playing', loading: 'playing', paused: 'paused' }[next] ?? 'none';
  };

  function start(sound) {
    say('loading');
    load(audio, sound);
    audio.play().catch(() => {});
  }
  function step() {
    const mine = now;
    const { index } = now;
    now.tried = false;
    const about = typeof now.about === 'function' ? now.about(index) : now.about;
    start(now.sounds[index]);
    if (about) announce(about, () => now === mine && now.index === index);
  }
  function stop() {
    if (!now) return;
    const { key } = now;
    now = null;
    state = '';
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
    }
    onState(key, '', 0);
  }
  const resume = () => { if (now) audio.play().catch(() => {}); };

  audio.addEventListener('play', () => {
    // One recitation at a time across the app: js/quran-audio.js and js/dua-audio.js listen for this
    // and stop, and the lock screen's buttons go to whichever started last.
    document.dispatchEvent(new CustomEvent('fortress:audio-start', { detail: audio }));
    if (!('mediaSession' in navigator)) return;
    for (const [action, handler] of Object.entries({ play: resume, pause: () => audio.pause(), stop, previoustrack: null, nexttrack: null })) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch { /* Not every browser has every button. */ }
    }
  });
  document.addEventListener('fortress:audio-start', (event) => { if (event.detail !== audio) audio.pause(); }, { signal });
  audio.addEventListener('playing', () => {
    if (!now) return;
    say('playing');
    // The rest of the list comes while this one is heard, never in its way.
    if (now.sounds[now.index + 1]) warm(now.sounds.slice(now.index + 1, now.index + 3));
  });
  audio.addEventListener('waiting', () => { if (state === 'playing') say('loading'); });
  audio.addEventListener('pause', () => { if (now && audio.paused && !audio.ended) say('paused'); });
  audio.addEventListener('ended', () => {
    if (!now) return;
    if (now.index + 1 < now.sounds.length) {
      now.index += 1;
      step();
    } else stop();
  });
  audio.addEventListener('error', () => {
    if (!now || !audio.getAttribute('src')) return;
    const other = now.tried ? null : now.otherSource?.(asSound(now.sounds[now.index]).url);
    now.tried = true;
    if (other) return start(other);
    stop();
    onFail();
  });
  signal?.addEventListener('abort', stop);

  return {
    play(key, sounds, { about = null, otherSource = null } = {}) {
      stop();
      now = { key, sounds: [].concat(sounds), about, otherSource, index: 0, tried: false };
      step();
    },
    pause: () => audio.pause(),
    resume,
    stop,
    /** Changes what the lock screen says while a sound is on: a quiz names the surah once it is answered. */
    describe(about) {
      const mine = now;
      if (mine) announce(about, () => now === mine);
    },
    get key() { return now?.key ?? null; },
    get state() { return state; },
    get index() { return now?.index ?? 0; },
  };
}

/** For tests. */
export function forget() {
  queue = [];
  inFlight?.controller.abort();
  begun.clear();
  ready.clear();
  missing.clear();
  unheard = 0;
}
