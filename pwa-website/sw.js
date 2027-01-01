const APP_VERSION = 'build-dev';
const CACHE_NAME = `fortress-of-muslim-${APP_VERSION}`;
// Saved surahs are deliberately NOT cleared on activate. They are fetched on demand and can add up to
// ~2.4MB once someone downloads the lot; putting them in the per-build cache would throw that away on
// the next deploy and silently take the Quran offline for anyone who had saved it. When a file is
// corrected, correctSavedQuran() below replaces that one file.
const QURAN_CACHE = 'fortress-quran-v1';
// Recitation audio is cross-origin and far larger again -- a single surah can run to tens of
// megabytes -- so it gets its own cache that survives deploys for exactly the same reason.
const AUDIO_CACHE = 'fortress-quran-audio-v1';
const AUDIO_HOSTS = ['everyayah.com', 'audio.qurancdn.com', 'verses.quran.com'];
// Dua recitation comes from our own media host (apps/media, backed by R2). Same reasoning as the
// Quran audio: downloads must survive deploys, so the cache is not keyed by build.
const DUA_AUDIO_CACHE = 'fortress-dua-audio-v1';
const DUA_AUDIO_HOSTS = ['media.fortressofmuslim.org', 'media-test.fortressofmuslim.org'];
const isDuaRecitation = (url) => DUA_AUDIO_HOSTS.includes(url.hostname) && url.pathname.startsWith('/duas/');
// Quran recitation moved to the same media host in 0.50.3 (quran/<reciter>/SSSAAA.mp3 and
// quran/wbw/...), laid out exactly as everyayah.com and audio.qurancdn.com had it. Surahs downloaded
// before the move are cached under those old addresses, so a request for the new address is also
// looked up under the old one -- nobody's downloads were lost.
const isMediaQuran = (url) => DUA_AUDIO_HOSTS.includes(url.hostname) && url.pathname.startsWith('/quran/');
// The other direction: an everyayah / qurancdn address -- what the app asks for when the Admin
// Console points it at the external source -- answered from a copy downloaded from our own host.
const ownQuranUrls = (url) => {
  const rest = url.hostname === 'audio.qurancdn.com' ? url.pathname.replace(/^\/wbw\//, 'wbw/')
    : url.pathname.replace(/^\/data\//, '');
  return DUA_AUDIO_HOSTS.map((host) => `https://${host}/quran/${rest}`);
};
const legacyQuranUrl = (url) => {
  const rest = url.pathname.slice('/quran/'.length);
  return rest.startsWith('wbw/') ? `https://audio.qurancdn.com/${rest}` : `https://everyayah.com/data/${rest}`;
};
const isQuranBody = (url) => url.pathname.includes('/data/quran/surah-')
  || url.pathname.includes('/data/quran/words-')
  || url.pathname.endsWith('/data/quran/fortress-naskh-v1.woff2')
  // The IndoPak writing style: its text and font, fetched only once someone chooses it.
  || url.pathname.includes('/data/quran/indopak-');
const isRecitation = (url) => AUDIO_HOSTS.includes(url.hostname);
// Each surah's lock-screen picture (js/player-artwork.js), saved by the page the first time the
// surah plays or when its audio is downloaded. Its own cache, kept across deploys like the audio.
const SURAH_ART_CACHE = 'fortress-surah-art-v1';
// The duas' pictures (js/on-demand/dua-artwork.js) are kept with them.
const isSurahArt = (url) => /\/assets\/(?:surah|dua)-art\//.test(url.pathname);
// Everything the app needs to start. A module that js/app.js reaches and this list does not is missing
// after an update until the next connection, and without it nothing starts (test/sw-shell.test.js).
const ASSETS = [
  './',
  './index.html',
  `./styles.css?v=${APP_VERSION}`,
  `./css/base.css?v=${APP_VERSION}`,
  `./css/layout.css?v=${APP_VERSION}`,
  `./css/home.css?v=${APP_VERSION}`,
  `./css/reader.css?v=${APP_VERSION}`,
  `./css/settings.css?v=${APP_VERSION}`,
  `./css/feedback.css?v=${APP_VERSION}`,
  `./css/online.css?v=${APP_VERSION}`,
  `./css/others.css?v=${APP_VERSION}`,
  `./css/responsive.css?v=${APP_VERSION}`,
  `./js/app.js?v=${APP_VERSION}`,
  `./js/app-config.js?v=${APP_VERSION}`,
  `./js/art-motion.js?v=${APP_VERSION}`,
  `./js/assistant.js?v=${APP_VERSION}`,
  `./js/categories.js?v=${APP_VERSION}`,
  `./js/constants.js?v=${APP_VERSION}`,
  `./js/data.js?v=${APP_VERSION}`,
  `./js/dom.js?v=${APP_VERSION}`,
  `./js/dua-layout.js?v=${APP_VERSION}`,
  `./js/pdf.js?v=${APP_VERSION}`,
  `./js/dua-audio.js?v=${APP_VERSION}`,
  `./js/offline-library.js?v=${APP_VERSION}`,
  `./js/filters.js?v=${APP_VERSION}`,
  `./js/home.js?v=${APP_VERSION}`,
  `./js/hijri.js?v=${APP_VERSION}`,
  `./js/calendar.js?v=${APP_VERSION}`,
  `./js/hadith.js?v=${APP_VERSION}`,
  `./js/layout.js?v=${APP_VERSION}`,
  `./js/modes.js?v=${APP_VERSION}`,
  `./js/online.js?v=${APP_VERSION}`,
  // The Others menu itself. The features in it are deliberately not here: each is fetched, and kept,
  // the first time someone opens it (js/others.js).
  `./js/others.js?v=${APP_VERSION}`,
  `./js/others-registry.js?v=${APP_VERSION}`,
  `./js/prayer.js?v=${APP_VERSION}`,
  `./js/quran.js?v=${APP_VERSION}`,
  `./js/quran-audio.js?v=${APP_VERSION}`,
  `./js/quran-juz.js?v=${APP_VERSION}`,
  `./js/player-artwork.js?v=${APP_VERSION}`,
  `./js/onboarding.js?v=${APP_VERSION}`,
  `./js/prayer-times.js?v=${APP_VERSION}`,
  `./js/pwa.js?v=${APP_VERSION}`,
  `./js/reader.js?v=${APP_VERSION}`,
  `./js/routes.js?v=${APP_VERSION}`,
  `./js/seo.js?v=${APP_VERSION}`,
  `./js/settings.js?v=${APP_VERSION}`,
  `./js/sky.js?v=${APP_VERSION}`,
  `./js/state.js?v=${APP_VERSION}`,
  `./js/storage.js?v=${APP_VERSION}`,
  `./js/tasbih.js?v=${APP_VERSION}`,
  `./js/utils.js?v=${APP_VERSION}`,
  `./js/splash.js?v=${APP_VERSION}`,
  './manifest.json',
  './data/duas.json?v=2026-09-11-hisn-roles',
  './data/quran/index.json',
  './data/quran/juz.json',
  './data/hijri-events.json',
  './data/dua-audio.json',
  // Only the icons the running app shows: the header mark, the tab icon, and the 192/512 art that
  // notifications and the lock-screen player use -- those must work offline. The maskable icons
  // and the Apple touch icon are read once, by the OS, when the app is installed, which needs a
  // connection anyway. Every deploy re-downloads everything listed here, and those three PNGs were
  // 58KB of it on every update for no offline benefit.
  `./icons/logo.svg?v=${APP_VERSION}`,
  `./icons/favicon.svg?v=${APP_VERSION}`,
  `./icons/favicon.ico?v=${APP_VERSION}`,
  `./icons/icon-192.png?v=${APP_VERSION}`,
  `./icons/icon-512.png?v=${APP_VERSION}`,
];

// Decorative card art. Kept out of ASSETS deliberately: a single failed image must not fail the
// whole install and strand everyone on the previous worker, which is one way the app got stuck on
// an old version. These are cached opportunistically and fall through to network if missing.
const OPTIONAL_ASSETS = [
  './assets/cards/living/all-duas.svg',
  './assets/cards/living/morning.svg',
  './assets/cards/living/evening.svg',
  './assets/cards/living/before-sleep.svg',
  './assets/cards/living/salah.svg',
  './assets/cards/living/travel.svg',
  './assets/cards/living/favourites.svg',
  './assets/cards/living/moods.svg',
  './assets/cards/living/ruqyah.svg',
].flatMap((asset) => [asset, asset.replace('/living/', '/living/full/'), asset.replace('/living/', '/living/still/')])
  // The drawing in Settings of what the IndoPak style looks like.
  .concat('./assets/quran-indopak-sample.svg');
const LIVING_ART_PATHS = new Set(OPTIONAL_ASSETS.map((asset) => new URL(asset, self.location.href).pathname));

// Audio elements ask for byte ranges, and Safari will not play a file answered with a plain 200 to a
// ranged request. A cached copy is always the whole file, so the range is cut from it here.
async function rangedResponse(cached, request) {
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!range) return cached;
  const body = await cached.arrayBuffer();
  const size = body.byteLength;
  let start = range[1] === '' ? size - Number(range[2]) : Number(range[1]);
  const end = range[1] === '' || range[2] === '' ? size - 1 : Math.min(Number(range[2]), size - 1);
  start = Math.max(0, start);
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  }
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'content-type': cached.headers.get('content-type') || 'audio/mpeg',
      'content-range': `bytes ${start}-${end}/${size}`,
      'content-length': String(end - start + 1),
      'accept-ranges': 'bytes',
    },
  });
}

/** What opens in place of a page that is not saved on this device, when there is no connection. */
const needsConnection = (name) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${name} - Fortress of Muslim</title>
<style>:root{color-scheme:light dark}body{display:grid;place-content:center;gap:1rem;min-height:90vh;margin:0;padding:1.5rem;font:1.05rem/1.5 system-ui,sans-serif;text-align:center}h1{margin:0;font-size:1.4rem}p{margin:0}a{color:inherit}</style>
<h1>You\u2019re offline</h1><p>${name} needs an internet connection.</p><p><a href="">Try again</a></p><p><a href="/">Back to Fortress of Muslim</a></p></html>`,
{ status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });

self.addEventListener('install', (event) => {
  // cache: 'reload' forces every install fetch past the browser HTTP cache. cache.addAll() goes
  // through it by default, so a stale HTTP-cached module could otherwise be baked into a brand new
  // service worker cache and outlive the HTTP entry that produced it.
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Core assets stay all-or-nothing: a half-cached shell must never activate.
      await Promise.all(ASSETS.map(async (asset) => {
        const response = await fetch(new Request(asset, { cache: 'reload' }));
        if (!response.ok) throw new Error(`Could not cache ${asset}: ${response.status}`);
        await cache.put(asset, response);
      }));
      await Promise.all(OPTIONAL_ASSETS.map((asset) => fetch(new Request(asset, { cache: 'reload' }))
        .then((response) => (response.ok ? cache.put(asset, response) : null))
        .catch(() => null)));
      await carryOver(cache);
      // An old worker can already have stored the new manifest. Stage the
      // replacement before offering the update, even if the next launch is offline.
      if ((await caches.keys()).includes(QURAN_CACHE)) await migrateFont(await caches.open(QURAN_CACHE));
    })
  );
});

// ---- What someone has opened, in the new build too ----
//
// The features behind the Others tab and js/on-demand/ are saved on first use, in the cache of the build
// they belong to, which goes when the next build takes over. That can happen before the app is opened with
// a connection again, so the new build gets its own copy of them while it installs. Like the core files, a
// connection lost on the way leaves the old build, and everything in it, in place until the next try.

/** The files of each feature that works offline, by its id, read out of js/others-registry.js. */
function offlineFeatures(registry) {
  return Object.fromEntries(registry.split(/^    id: '/m).slice(1).filter((entry) => entry.includes('online: false')).map((entry) => {
    const id = entry.slice(0, entry.indexOf("'"));
    const files = [...entry.matchAll(/'((?:js|css|data)\/[^']+)'/g)].map((match) => match[1]);
    return [id, [`js/others/${id}.js`, ...(entry.includes('css: true') ? [`css/others/${id}.css`] : []), ...files]];
  }));
}

async function carryOver(cache) {
  const home = new URL('./', self.location.href).pathname;
  const used = new Set();
  for (const name of await caches.keys()) {
    if (!name.startsWith('fortress-of-muslim-')) continue; // this build's own too: Reload app leaves its list there
    for (const { url } of await (await caches.open(name)).keys()) used.add(new URL(url).pathname.slice(home.length));
  }
  const wanted = new Set([...used].filter((path) => path.startsWith('js/on-demand/')));
  const registry = await cache.match(`./js/others-registry.js?v=${APP_VERSION}`);
  for (const [id, files] of Object.entries(offlineFeatures(await registry.text()))) {
    if (used.has(`js/others/${id}.js`)) files.forEach((file) => wanted.add(file));
  }
  await Promise.all([...wanted].map(async (path) => {
    const address = `./${path}?v=${APP_VERSION}`;
    const response = await fetch(new Request(address, { cache: 'reload' }));
    if (response.ok) await cache.put(address, response); // else the new build has no such file any more
  }));
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_NAME && key !== QURAN_CACHE && key !== AUDIO_CACHE && key !== DUA_AUDIO_CACHE
        && key !== SURAH_ART_CACHE)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Recitation is the one cross-origin request worth intercepting: a surah downloaded for offline
  // listening is useless if playback still goes straight to the network. Everything else
  // cross-origin is left alone.
  if (isRecitation(url)) {
    event.respondWith(
      caches.open(AUDIO_CACHE)
        .then(async (cache) => {
          // A direct hit is cut to the asked-for range too. Returned whole, a 200 to a ranged request
          // is exactly what Safari refuses to play, so a surah downloaded while the external source
          // was active would not play offline there.
          const direct = await cache.match(url.href);
          if (direct) return rangedResponse(direct, event.request);
          for (const own of ownQuranUrls(url)) {
            const copy = await cache.match(own);
            if (copy) return rangedResponse(copy, event.request);
          }
          return null;
        })
        .then((cached) => cached || fetch(event.request))
        .catch(() => fetch(event.request))
    );
    return;
  }
  // Quran recitation from the media host: a downloaded copy under either address, answered with a
  // proper 206 for the range the player asks for, else the network.
  if (isMediaQuran(url)) {
    event.respondWith(
      caches.open(AUDIO_CACHE)
        .then(async (cache) => (await cache.match(url.href)) || cache.match(legacyQuranUrl(url)))
        .then((cached) => (cached ? rangedResponse(cached, event.request) : fetch(event.request)))
        .catch(() => fetch(event.request))
    );
    return;
  }
  // A downloaded dua plays from the cache. Only downloaded copies are answered here; a play that is
  // not saved goes to the network untouched, so the media host still sees -- and counts -- it. The
  // download itself (?intent=download) is never intercepted.
  // One fetched ahead of a press (?intent=ahead) is played on from the saved copy too.
  if (isDuaRecitation(url) && (!url.search || url.search === '?intent=ahead')) {
    event.respondWith(
      caches.open(DUA_AUDIO_CACHE)
        .then((cache) => cache.match(url.origin + url.pathname))
        .then((cached) => (cached ? rangedResponse(cached, event.request) : fetch(event.request)))
        .catch(() => fetch(event.request))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  // The live classroom quiz is a separate Worker's pages, not this app's shell.
  if (/^\/class(\/|$)/.test(url.pathname)) {
    if (event.request.mode === 'navigate') event.respondWith(fetch(event.request).catch(() => needsConnection('Class quiz')));
    return;
  }
  // A PDF is a file to open, not a screen of the app.
  if (url.pathname.endsWith('.pdf')) return;
  // A surah's picture comes from its saved copy, else the network. The page does the saving, so a
  // picture fetched only to look at is not stored twice, in this build's cache as well.
  if (isSurahArt(url)) {
    event.respondWith(
      caches.open(SURAH_ART_CACHE)
        .then((cache) => cache.match(event.request))
        .then((cached) => cached || fetch(event.request))
        .catch(() => fetch(event.request))
    );
    return;
  }
  // Keep each render mode cached independently, including modes not yet selected by the user.
  // Direct SVG navigation must never replace the cached HTML app shell.
  if (LIVING_ART_PATHS.has(url.pathname)) {
    const key = new URL(url);
    key.search = '';
    key.hash = '';
    event.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(key.href);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok) await cache.put(key.href, response.clone());
      return response;
    }));
    return;
  }
  // Opening the app is served from this build's own cached shell, without waiting on the network.
  // It used to go to the network first and fall back only when that failed outright, so every
  // launch waited on Bluehost (seconds per file on a bad day) and a slow connection held the splash
  // screen until it gave up. Worse, after a deploy the network's index.html named the new build's
  // files, none of them cached yet, so the first launch after every release fetched the whole app
  // again before painting. The shell cached at install is the one whose files this worker holds;
  // updates still arrive the normal way -- the browser checks sw.js on each launch, installs the new
  // build in the background, and the update banner offers it.
  //
  // Every app route (/, /hisn/chapter27, /quran/2/255, ...) is index.html on the server too (see
  // .htaccess). Real pages -- reset.html above all, the escape hatch for a broken worker -- are not
  // the shell and still go to the network.
  const isRealPage = /^\/credits(?:\/(?:index\.html)?)?$/.test(url.pathname)
    || /^\/data\/quran\/.+\.txt$/.test(url.pathname)
    || (/\.html$/.test(url.pathname) && !url.pathname.endsWith('/index.html'));
  if (event.request.mode === 'navigate' && !isRealPage) {
    event.respondWith(
      caches.open(CACHE_NAME)
        .then((cache) => cache.match('./index.html'))
        .then((shell) => shell || fetch(event.request))
        .catch(() => fetch(event.request))
    );
    return;
  }
  // Such a page is kept under its own address. Kept as the shell, it was what the app opened to from then on.
  if (event.request.mode === 'navigate') {
    const key = url.origin + url.pathname;
    event.respondWith(
      fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(key, copy));
        }
        return response;
      }).catch(async () => (await caches.match(key)) || needsConnection('This page'))
    );
    return;
  }
  const target = isQuranBody(url) ? QURAN_CACHE : CACHE_NAME;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && response.type !== 'opaque') {
          const copy = response.clone();
          caches.open(target).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data?.type === 'CORRECT_SAVED_QURAN') {
    correcting ??= correctSavedQuran().catch(() => {}).finally(() => { correcting = null; });
    event.waitUntil(correcting);
  }
});

// ---- Corrections to a saved Quran ----
//
// A saved surah is always opened from its saved copy, so on its own it would keep a mistake for good.
// Every deploy publishes data/quran/versions.json, a short hash of each Quran file (written by
// tools/stamp_version.py, so a correction needs nothing more than the corrected file). The page asks for
// this check once it is up and online; files whose hash has changed are fetched again and the rest are
// left alone. A saved copy is only ever replaced by a new one that arrived whole and is the published
// one, so a lost connection, a full device or a half-finished deploy leaves it as it was.
//
// The list each check worked from is kept beside the surahs, and only once every file has passed. The
// next check then looks only at what has changed since, and an interrupted one is picked up again.
const QURAN_VERSIONS = './data/quran/versions.json';
let correcting = null;

async function versionOf(response) {
  const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
  return [...new Uint8Array(hash).subarray(0, 5)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function migrateFont(cache, published) {
  const old = './data/quran/amiri-quran-v1.woff2';
  if (!(await cache.match(old))) return;
  const name = 'fortress-naskh-v1.woff2';
  const path = './data/quran/' + name;
  const versions = published ?? await (await fetch(new Request(QURAN_VERSIONS, { cache: 'no-cache' }))).json();
  const saved = await cache.match(path);
  if (!saved || await versionOf(saved) !== versions[name]) {
    const font = await fetch(new Request(path, { cache: 'no-cache' }));
    if (!font.ok || await versionOf(font.clone()) !== versions[name]) throw new Error('Quran font update incomplete');
    await cache.put(path, font);
  }
  // Keep Amiri available to the active worker while its successor waits.
  if (published) await cache.delete(old);
}

async function correctSavedQuran() {
  if (!(await caches.has(QURAN_CACHE))) return; // nothing saved, so not even the list is fetched
  const cache = await caches.open(QURAN_CACHE);
  const list = await fetch(new Request(QURAN_VERSIONS, { cache: 'no-cache' }));
  if (!list.ok) return;
  const published = await list.clone().json();
  await migrateFont(cache, published);
  const checked = await (await cache.match(QURAN_VERSIONS))?.json() ?? {};
  if (JSON.stringify(published) === JSON.stringify(checked)) return;
  const folder = new URL('./data/quran/', self.location.href).href;
  const corrected = [];
  try {
    for (const { url } of await cache.keys()) {
      const file = url.startsWith(folder) ? url.slice(folder.length) : '';
      const version = published[file];
      if (!version || version === checked[file]) continue;
      if (await versionOf(await cache.match(url)) === version) continue;
      const fresh = await fetch(new Request(url, { cache: 'no-cache' }));
      if (!fresh.ok || await versionOf(fresh.clone()) !== version) throw new Error(`${file} did not arrive as published`);
      await cache.put(url, fresh);
      corrected.push(file);
    }
    await cache.put(QURAN_VERSIONS, list);
  } finally {
    if (corrected.length) {
      for (const client of await self.clients.matchAll({ type: 'window' })) client.postMessage({ type: 'QURAN_CORRECTED', files: corrected });
    }
  }
}
