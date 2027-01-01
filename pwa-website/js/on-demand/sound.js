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
let inFlight = null; // { url, controller, done }: one at a time, so that the likeliest is never held up by the next
const counted = new Set(); // urls whose play the media host already knows of
// No sound this long after it was asked for: something is wrong, and the person is told.
const GIVE_UP_MS = 30_000;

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
  if (!allowed || !queue.length || inFlight || unheard >= UNHEARD_LIMIT) return;
  const sound = queue.shift();
  const mine = { url: sound.url, controller: new AbortController() };
  inFlight = mine;
  mine.done = bring(sound, allowed, mine.controller).finally(() => {
    inFlight = null;
    next(allowed);
  });
}

async function bring(sound, allowed, controller) {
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
  const { url } = asSound(sound);
  const coming = inFlight?.url === url ? inFlight : null;
  point(audio, url, take(sound));
  if (!coming) return;
  // Pressed while it is on its way. Both go on, and whichever is here first is heard: giving up the
  // one under way made a slow host start again, and the browser holds the second back until then.
  const heard = () => coming.controller.abort();
  audio.addEventListener('playing', heard, { once: true });
  coming.done.then(() => {
    audio.removeEventListener('playing', heard);
    const src = here(asSound(sound));
    if (!src || audio.paused || audio.readyState > 2 || audio.getAttribute('src') !== url) return;
    point(audio, url, src);
    audio.play().catch(() => {});
  });
}

function point(audio, url, src) {
  // A first part was fetched as a file any page may read. The browser keeps such files apart from what
  // a player asks for in the usual way, and only shares them with one that asks the same way.
  if (begun.has(url) && !src.startsWith('blob:')) audio.setAttribute('crossorigin', 'anonymous');
  else audio.removeAttribute('crossorigin');
  audio.src = src;
}

const here = ({ url, ahead }) => ready.get(url)?.src ?? (begun.has(url) ? ahead ?? url : null);

/** The address to play for this sound, now. */
export function take(sound) {
  const { url, ahead, played } = asSound(sound);
  unheard = 0;
  missing.delete(url);
  const src = here({ url, ahead });
  // Its own address counts by itself, and a phone keeps a file it has fetched, so a dua heard again
  // is not counted again. One fetched ahead is held to the same.
  if (src && played && !counted.has(url)) fetch(played, { keepalive: true }).catch(() => {});
  counted.add(url);
  if (!src) {
    // The line is for this sound now, and not for those that were to come after it.
    queue = [];
    if (inFlight?.url !== url) inFlight?.controller.abort();
    return url;
  }
  const kept = ready.get(url);
  if (ready.delete(url)) ready.set(url, kept);
  return src;
}

/** Calls `late` if `audio` has made no sound in this long. Returns what calls that off. */
export function watch(audio, late) {
  const timer = setTimeout(() => { if (!audio.paused) late(); }, GIVE_UP_MS);
  return () => clearTimeout(timer);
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
  let mine = false; // whether the lock screen is this player's: it is whichever started last's
  let calm = () => {};
  let told = 0;
  const say = (next) => {
    state = next;
    calm();
    if (next === 'loading') calm = watch(audio, failing);
    if (now) onState(now.key, next, now.index);
    if (mine && 'mediaSession' in navigator) navigator.mediaSession.playbackState = { playing: 'playing', loading: 'playing', paused: 'paused' }[next] ?? 'none';
  };

  function start(sound) {
    mine = true;
    say('loading');
    load(audio, sound);
    audio.play().catch(() => {});
  }
  function step() {
    now.tried = false;
    start(now.sounds[now.index]);
    tell();
  }
  function tell() {
    told += 1;
    const turn = told;
    const about = typeof now.about === 'function' ? now.about(now.index) : now.about;
    if (about) announce(about, () => mine && now && told === turn);
  }
  function stop() {
    if (!now) return;
    const { key } = now;
    now = null;
    state = '';
    calm();
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (mine && 'mediaSession' in navigator) {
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
    if (!mine && now) {
      mine = true;
      tell();
    }
    if (!('mediaSession' in navigator)) return;
    for (const [action, handler] of Object.entries({ play: resume, pause: () => audio.pause(), stop, previoustrack: null, nexttrack: null })) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch { /* Not every browser has every button. */ }
    }
  });
  document.addEventListener('fortress:audio-start', (event) => {
    if (event.detail === audio) return;
    mine = false;
    audio.pause();
  }, { signal });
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
  audio.addEventListener('error', failing);
  function failing() {
    if (!now || !audio.getAttribute('src')) return;
    const other = now.tried ? null : now.otherSource?.(asSound(now.sounds[now.index]).url);
    now.tried = true;
    if (other) return start(other);
    stop();
    onFail();
  }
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
      if (!now) return;
      now.about = about;
      if (mine) tell();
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
  counted.clear();
  unheard = 0;
}
