import { loadDuas } from '../data.js';
import { loadDuaAudio, trackUrl, tracksFor } from '../dua-audio.js';
import { ayahAudioUrl, currentReciter } from '../quran-audio.js';
import { state } from '../state.js';
import { escapeHtml, toast } from '../utils.js';
import { duaWords, isAloud, prayerPlan, prayerWalk, surahReading } from './how-to-pray-words.js';
import { openPicture, pictureTookBack } from './shared-picture-viewer.js';

// How to pray: wudu, then the prayer one step at a time, then what each of the five prayers is made of.
//
// The steps are data/others/how-to-pray/guide.json. Where each comes from, and what the schools of law
// say differently, is kept for whoever checks it in docs/how-to-pray-sources.json, not on the page.
// The words themselves are not in there: a step names a dua (uid and part) or a surah, and the text
// comes from the same files the rest of the app shows. A correction made there reaches this guide too.
// Only three phrases the app has nowhere else (the takbir, Ameen and the salam) are written in the guide.
//
// Sound follows the same rule: only recordings the app already has. The three phrases have none, so
// they have no button.

const DATA = 'data/others/how-to-pray/guide.json';
const picture = (name) => `data/others/how-to-pray/pictures/${name}.svg`;
const FLOWS = {
  wudu: { title: 'Wudu', subtitle: 'Washing before the prayer' },
  prayer: { title: 'The prayer', subtitle: 'One step at a time' },
};
const ICONS = {
  back: '<path d="m15 18-6-6 6-6"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const numberWord = (n) => ['no', 'one', 'two', 'three', 'four'][n];

export async function mount(root, ctx) {
  const [guide, entries] = await Promise.all([
    ctx.asset(DATA),
    state.entries.length ? state.entries : loadDuas().then((data) => data.entries),
    loadDuaAudio(),
  ]);
  const surahs = new Map();
  const sound = createSound(root, ctx.signal);
  const awake = keepAwake(ctx.signal);
  // Al-Fatihah is part of every prayer, so it is fetched now and is there when offline.
  loadSurah(1).catch(() => {});
  // The short surahs are a few hundred bytes each, and are said to work offline too.
  Object.keys(SHORT_SURAHS).forEach((number) => loadSurah(Number(number)).catch(() => {}));

  function loadSurah(number) {
    if (!surahs.has(number)) {
      // The address the Quran reader uses, so the two share one saved copy.
      const loading = fetch(`./data/quran/surah-${number}.json`).then((response) => {
        if (!response.ok) throw new Error(`surah ${number}: HTTP ${response.status}`);
        return response.json();
      });
      loading.catch(() => surahs.delete(number));
      surahs.set(number, loading);
    }
    return surahs.get(number);
  }

  // ---- Pieces ----

  const image = (name, alt, extra = '') => `<img src="${ctx.url(picture(name))}" alt="${escapeHtml(alt)}" width="800" height="600" decoding="async" ${extra}>`;

  const listen = (key, { seconds, by } = {}) => `
    <button class="dua-audio-button pray-listen" type="button" data-sound="${key}" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="icon-play" d="M8 5.5v13l10.5-6.5z"/><path class="icon-pause" d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>
      <span>Listen</span>
      <small>${escapeHtml(by ?? `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`)}</small>
    </button>`;

  // A reading of several pieces ("... 3 times. Then say: ...") shows each with its own count.
  function wordsCard(words, { label, times, button = '' } = {}) {
    const pieces = words.pieces?.length > 1 ? words.pieces : [{ ...words, label, times }];
    return `
      <article class="o-card pray-words">
        ${pieces.map((piece) => `
        ${piece.label || piece.times ? `<p class="pray-words-head">${piece.label ? `<span>${escapeHtml(piece.label)}</span>` : ''}${piece.times ? `<b>${escapeHtml(piece.times)}</b>` : ''}</p>` : ''}
        <p class="o-arabic" dir="rtl" lang="ar">${escapeHtml(piece.arabic)}</p>
        ${piece.transliteration ? `<p class="pray-translit">${escapeHtml(piece.transliteration)}</p>` : ''}
        <p class="pray-meaning">${escapeHtml(piece.meaning)}</p>`).join('')}
        ${button}
      </article>`;
  }

  function sayCard(item) {
    if (item.phrase) return wordsCard(guide.phrases[item.phrase], item);
    if (item.dua) {
      const words = duaWords(entries, item.dua, item.part);
      if (!words) return '';
      const track = tracksFor(item.dua, item.part - 1)[0];
      const button = track ? listen(sound.add(`${item.dua}-${item.part}`, [trackUrl(track)]), { seconds: track.seconds }) : '';
      return wordsCard(words, { ...item, button });
    }
    if (item.surah) return `<div data-surah="${item.surah}"></div>`;
    return `
      <div class="pray-surahs" role="group" aria-label="Choose a short surah">
        ${item.surahs.map((number, index) => `<button class="o-chip${index ? '' : ' is-active'}" type="button" data-pick-surah="${number}" aria-pressed="${!index}">${SHORT_SURAHS[number]}</button>`).join('')}
      </div>
      <div data-surah="${item.surahs[0]}" data-choice></div>`;
  }

  async function fillSurah(place) {
    const number = Number(place.dataset.surah);
    try {
      const surah = await loadSurah(number);
      if (!place.isConnected || Number(place.dataset.surah) !== number) return;
      const reciter = currentReciter();
      const key = sound.add(`surah-${number}`, surah.ayahs.map((ayah) => ayahAudioUrl(reciter.id, number, ayah.n)));
      const reading = surahReading(entries, number, surah.ayahs.length);
      const translit = (line) => (reading ? `<p class="pray-translit">${escapeHtml(reading[line])}</p>` : '');
      place.innerHTML = `
        <article class="o-card pray-words">
          <p class="pray-words-head"><span>${escapeHtml(surah.nameSimple)}</span><b>${surah.ayahCount} ayahs</b></p>
          <ol class="pray-ayahs">
            ${surah.bismillahPre ? `<li class="is-bismillah"><p class="o-arabic" dir="rtl" lang="ar">${escapeHtml(BISMILLAH)}</p>${translit(0)}</li>` : ''}
            ${surah.ayahs.map((ayah, index) => `
            <li data-sound-part="${key}:${index}">
              <p class="o-arabic" dir="rtl" lang="ar">${escapeHtml(ayah.ar)}</p>
              ${translit(index + 1)}
              <p class="pray-meaning">${escapeHtml(ayah.en)}</p>
            </li>`).join('')}
          </ol>
          ${listen(key, { by: reciter.name })}
        </article>`;
      sound.refresh();
    } catch {
      if (place.isConnected) place.innerHTML = '<p class="o-note">This surah is not saved on this device yet. Open it once with a connection.</p>';
    }
  }

  // ---- Screens ----

  function home() {
    ctx.setTitle('How to pray', 'Wudu and the prayer, one step at a time');
    root.innerHTML = `
      <div class="pray-home">
        <div class="pray-doors">
          ${door('wudu', 'Wudu', `${guide.wudu.length} steps`, 'wudu-arms')}
          ${door('prayer', 'The prayer', `${guide.prayer.length} steps`, 'ruku')}
        </div>
        <section>
          <h2>The five prayers</h2>
          <ul class="pray-list">
            ${guide.prayers.map((prayer) => `
            <li><button class="pray-row" type="button" data-go="times/${prayer.id}">
              <span class="pray-row-text"><strong>${prayer.name}</strong><small>${prayer.time}</small></span>
              <span class="pray-dots" aria-hidden="true">${dots(prayer)}</span>
              <span class="visually-hidden">${aloudText(prayer)}.</span>
              <span class="pray-row-count">${prayer.rakahs} rak‘ahs</span>
              ${icon('next')}
            </button></li>`).join('')}
          </ul>
          <p class="pray-legend"><span class="pray-dots" aria-hidden="true"><i class="is-aloud"></i></span> Recited aloud <span class="pray-dots" aria-hidden="true"><i></i></span> Recited quietly</p>
          <p class="pray-small">${escapeHtml(guide.rakah)}</p>
          <p class="pray-small">${escapeHtml(guide.prayersNote)}</p>
        </section>
        <section>
          <h2>Good to know</h2>
          <ul class="pray-list">
            <li><button class="pray-row" type="button" data-go="before">
              <span class="pray-row-text"><strong>Before you pray, and what breaks it</strong><small>A short checklist, and what to do if you lose count</small></span>
              ${icon('next')}
            </button></li>
          </ul>
        </section>
        <p class="o-note">${escapeHtml(guide.teacher)}</p>
      </div>`;
  }

  const door = (go, title, text, name) => `
    <button class="pray-door" type="button" data-go="${go}">
      <span class="pray-stage">${image(name, '')}</span>
      <span class="pray-door-text"><strong>${title}</strong><small>${text}</small></span>
    </button>`;

  const dots = (prayer) => Array.from({ length: prayer.rakahs }, (_, index) => `<i${isAloud(prayer, index + 1) ? ' class="is-aloud"' : ''}></i>`).join('');
  const aloudText = ({ aloud, rakahs }) => (aloud === 0 ? 'Recited quietly' : aloud === rakahs ? 'Recited aloud' : `First ${numberWord(aloud)} rak‘ahs aloud`);

  const stage = (name, alt, extra) => `<button class="pray-stage" type="button" data-enlarge title="Open the picture">${image(name, alt, extra)}</button>`;

  // Wudu, or the steps of the prayer. After wudu comes the prayer.
  function flowStep(kind, id) {
    const flow = guide[kind].map((item) => ({ ...item, address: `${kind}/${item.id}` }));
    const index = id ? flow.findIndex((item) => item.id === id) : 0;
    if (index < 0) return ctx.navigate(kind, { replace: true });
    ctx.setTitle(FLOWS[kind].title, `Step ${index + 1} of ${flow.length}`);
    step(flow, index, {
      done: kind === 'wudu' ? 'prayer' : '',
      nearby: `<h3>All steps</h3><ol>${flow.map((entry, position) => thumb(entry, position + 1, position === index)).join('')}</ol>${id ? '' : inWords(flow)}`,
    });
  }

  // One of the five prayers from beginning to end, along its plan.
  function walkStep(prayer, rakah, id) {
    const flow = prayerWalk(guide, prayer);
    const index = flow.findIndex((item) => String(item.rakah) === rakah && item.id === id);
    if (index < 0) return ctx.navigate(`times/${prayer.id}`, { replace: true });
    const item = flow[index];
    const place = item.isAfter ? 'After the prayer' : `Rak‘ah ${item.rakah} of ${prayer.rakahs}`;
    ctx.setTitle(prayer.name, place);
    step(flow, index, {
      done: `times/${prayer.id}`,
      place: `${prayer.name}, ${place.toLowerCase()}`,
      nearby: `<h3>Rak‘ah ${item.rakah}</h3><ol>${flow.filter((entry) => entry.rakah === item.rakah).map((entry) => thumb(entry, '', entry === item)).join('')}</ol>`,
    });
  }

  // On the first screen of wudu and of the prayer, which is the page a search engine lists.
  const inWords = (flow) => `
    <details class="pray-in-words">
      <summary>All steps in words</summary>
      <ol>${flow.map((item) => `<li><strong>${escapeHtml(item.title)}</strong>${item.times ? ` (${escapeHtml(item.times.toLowerCase())})` : ''}${item.do.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}</li>`).join('')}</ol>
    </details>`;

  function step(flow, index, { done, nearby, place = '' }) {
    const item = flow[index];
    const last = index === flow.length - 1;
    root.innerHTML = `
      <div class="pray-step">
        <div class="o-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${flow.length}" aria-valuenow="${index + 1}" aria-label="Step ${index + 1} of ${flow.length}" style="--value: ${((index + 1) / flow.length) * 100}%"></div>
        <div class="pray-step-body">
          <figure class="pray-figure${item.picture2 ? ' is-pair' : ''}">
            ${stage(item.picture, item.alt, 'fetchpriority="high"')}
            ${item.picture2 ? stage(item.picture2, item.alt2) : ''}
          </figure>
          <div class="pray-text">
            ${place ? `<p class="pray-place">${escapeHtml(place)}</p>` : ''}
            <h2 tabindex="-1">${escapeHtml(item.title)}</h2>
            ${item.times ? `<p class="pray-times">${escapeHtml(item.times)}</p>` : ''}
            ${item.do.map((line) => `<p class="pray-do">${escapeHtml(line)}</p>`).join('')}
            ${item.say ? `<h3>What to say</h3>${item.say.map(sayCard).join('')}` : ''}
            ${item.note ? `<p class="o-note">${escapeHtml(item.note)}</p>` : ''}
            ${item.link ? `<p><a class="pray-link" href="${item.link.href}">${escapeHtml(item.link.text)}</a></p>` : ''}
          </div>
        </div>
        <nav class="pray-steps" aria-label="Steps">${nearby}</nav>
        <div class="pray-bar">
          <button class="o-button is-quiet" type="button" data-move="${index ? flow[index - 1].address : ''}" ${index ? '' : 'disabled'}>${icon('back')}<span>Back</span></button>
          <button class="o-button" type="button" data-move="${last ? done : flow[index + 1].address}"><span>${last ? 'Finish' : 'Next'}</span>${icon(last ? 'check' : 'next')}</button>
        </div>
      </div>`;
    root.querySelectorAll('[data-surah]').forEach(fillSurah);
    // The next picture is asked for early, so moving on does not show an empty stage.
    if (!last) new Image().src = ctx.url(picture(flow[index + 1].picture));
  }

  const thumb = (entry, label, active = false) => `
    <li><button class="pray-thumb${active ? ' is-active' : ''}" type="button" data-step="${entry.address}" ${active ? 'aria-current="step"' : ''}>
      <span class="pray-stage">${image(entry.picture, '', 'loading="lazy"')}</span>
      <span>${label ? `<b>${label}</b> ` : ''}${escapeHtml(entry.short ?? entry.title.replace(/^(Wash|Rinse|Wipe) your /, '$1 '))}</span>
    </button></li>`;

  function plan(prayer) {
    const walk = prayerWalk(guide, prayer);
    const sunnah = [prayer.before && `${prayer.before} before`, prayer.after && `${prayer.after} after`].filter(Boolean).join(', ');
    ctx.setTitle(prayer.name, prayer.time);
    root.innerHTML = `
      <div class="pray-plan">
        <div class="pray-tabs" role="group" aria-label="Choose a prayer">
          ${guide.prayers.map((entry) => `<button class="o-chip${entry === prayer ? ' is-active' : ''}" type="button" data-prayer="${entry.id}" aria-pressed="${entry === prayer}">${entry.name}</button>`).join('')}
        </div>
        <dl class="pray-facts">
          <div><dt>Rak‘ahs</dt><dd>${prayer.rakahs}</dd></div>
          <div><dt>Recitation</dt><dd>${aloudText(prayer)}</dd></div>
          <div><dt>Sunnah prayers</dt><dd>${sunnah || 'None regular'}</dd></div>
        </dl>
        ${prayerPlan(prayer.rakahs).map(({ rakah }) => `
        <section class="o-card pray-rakah">
          <h2>Rak‘ah ${rakah}</h2>
          <ol>${walk.filter((item) => item.rakah === rakah && !item.isAfter).map((item) => thumb(item)).join('')}</ol>
        </section>`).join('')}
        <p class="pray-small">Tap a picture to start there. Next then follows this plan to the end.</p>
      </div>`;
  }

  function before() {
    ctx.setTitle('Before you pray', 'And what breaks the prayer');
    root.innerHTML = `
      <div class="pray-before">
        ${guide.before.map((section) => `
        <section class="o-card">
          <h2>${escapeHtml(section.title)}</h2>
          <ul>${section.items.map((item) => `
            <li>${item.lead ? `<strong>${escapeHtml(item.lead)}</strong>` : ''}<span>${escapeHtml(item.text)}${item.link ? ` <a class="pray-link" href="${item.link.href}">${escapeHtml(item.link.text)}</a>` : ''}</span></li>`).join('')}
          </ul>
          ${section.note ? `<p class="pray-small">${escapeHtml(section.note)}</p>` : ''}
        </section>`).join('')}
      </div>`;
  }

  function show({ parts }) {
    sound.stop();
    const [screen, id, rakah, stepId] = parts;
    const prayer = screen === 'times' ? guide.prayers.find((candidate) => candidate.id === id) : null;
    if (FLOWS[screen]) flowStep(screen, id);
    else if (prayer && rakah) walkStep(prayer, rakah, stepId);
    else if (prayer) plan(prayer);
    else if (screen === 'before') before();
    else if (screen) ctx.navigate('', { replace: true }); // An address with nothing at it.
    else home();
    awake.want(Boolean(root.querySelector('.pray-step')));
  }

  // ---- Moving about ----

  // Steps replace each other in the history: Back leaves the lesson instead of replaying it.
  function move(address) {
    ctx.navigate(address, { replace: true });
    root.querySelector('.pray-text h2')?.focus({ preventScroll: true });
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { go, move: to, step: open, prayer, sound: key, pickSurah } = button.dataset;
    if (button.hasAttribute('data-enlarge')) openPicture({ from: button.querySelector('img') });
    else if (go) ctx.navigate(go);
    else if (to !== undefined) move(to);
    else if (open) ctx.navigate(open, { replace: Boolean(root.querySelector('.pray-step')) });
    else if (prayer) ctx.navigate(`times/${prayer}`, { replace: true });
    else if (key) sound.toggle(key);
    else if (pickSurah) {
      sound.stop();
      root.querySelectorAll('[data-pick-surah]').forEach((chip) => {
        chip.classList.toggle('is-active', chip === button);
        chip.setAttribute('aria-pressed', String(chip === button));
      });
      const place = root.querySelector('[data-choice]');
      place.dataset.surah = pickSurah;
      fillSurah(place);
    }
  }, { signal: ctx.signal });

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || event.target.closest?.('input, textarea, select')) return;
    const side = { ArrowRight: 1, ArrowLeft: 0 }[event.key];
    if (side !== undefined) root.querySelectorAll('.pray-bar button')[side]?.click();
  }, { signal: ctx.signal });

  // A swipe across the picture moves a step. Only the picture: the text below it is for scrolling.
  let touch = null;
  root.addEventListener('touchstart', (event) => {
    const figure = event.touches.length === 1 && event.target.closest('.pray-figure');
    touch = figure ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { signal: ctx.signal, passive: true });
  root.addEventListener('touchend', (event) => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.x;
    const dy = event.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) root.querySelectorAll('.pray-bar button')[dx < 0 ? 1 : 0]?.click();
  }, { signal: ctx.signal, passive: true });

  show(ctx.route);
  return { onRoute: (route) => { if (!pictureTookBack()) show(route); }, unmount: () => sound.stop() };
}

const BISMILLAH = 'بِسمِ اللَّهِ الرَّحمٰنِ الرَّحيمِ';
const SHORT_SURAHS = { 103: 'Al-Asr', 108: 'Al-Kawthar', 112: 'Al-Ikhlas', 113: 'Al-Falaq', 114: 'An-Nas' };

// Someone following a step on a mat has no hand free to wake the phone. Where a browser cannot keep the
// screen on, or battery saver refuses, it sleeps as usual.
function keepAwake(signal) {
  let wanted = false;
  let lock = null;
  async function sync() {
    if (wanted && !lock && !document.hidden && navigator.wakeLock) {
      const asked = navigator.wakeLock.request('screen').catch(() => null);
      lock = asked;
      const granted = await asked;
      // A hidden page loses its lock, so it is asked for again on the way back.
      if (granted) granted.addEventListener('release', () => { if (lock === asked) lock = null; });
      else if (lock === asked) lock = null;
    } else if (!wanted && lock) {
      const held = lock;
      lock = null;
      (await held)?.release().catch(() => {});
    }
  }
  document.addEventListener('visibilitychange', sync, { signal });
  signal.addEventListener('abort', () => { wanted = false; sync(); });
  return { want(on) { wanted = on; sync(); } };
}

// One player for the guide. A sound is a list of files played in order: one for a dua, one per ayah
// for a surah, whose ayah on the page is marked as it is heard.
function createSound(root, signal) {
  const lists = new Map();
  const audio = new Audio();
  audio.preload = 'none';
  let key = null;
  let index = 0;

  function refresh() {
    const on = key !== null && !audio.paused;
    root.querySelectorAll('[data-sound]').forEach((button) => {
      const active = on && button.dataset.sound === key;
      button.classList.toggle('is-playing', active);
      button.setAttribute('aria-pressed', String(active));
    });
    root.querySelectorAll('[data-sound-part]').forEach((part) => part.classList.toggle('is-heard', key !== null && part.dataset.soundPart === `${key}:${index}`));
  }
  function play() {
    audio.src = lists.get(key)[index];
    audio.play().catch(() => {});
  }
  function stop() {
    if (key === null) return;
    key = null;
    index = 0;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    refresh();
  }

  audio.addEventListener('play', () => {
    // One recitation at a time across the app; js/quran-audio.js and js/dua-audio.js listen too.
    document.dispatchEvent(new CustomEvent('fortress:audio-start', { detail: 'how-to-pray' }));
    refresh();
  });
  document.addEventListener('fortress:audio-start', (event) => {
    if (event.detail !== 'how-to-pray') audio.pause();
  }, { signal });
  audio.addEventListener('pause', refresh);
  audio.addEventListener('ended', () => {
    if (key === null) return;
    if (index + 1 < lists.get(key).length) {
      index += 1;
      play();
    } else stop();
  });
  audio.addEventListener('error', () => {
    if (key === null) return;
    stop();
    toast(navigator.onLine === false ? 'Recitation needs a connection unless it has been downloaded.' : 'This recitation could not be played.');
  });

  return {
    add(name, urls) {
      lists.set(name, urls);
      return name;
    },
    toggle(name) {
      if (key === name) {
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
        return;
      }
      key = name;
      index = 0;
      play();
    },
    stop,
    refresh,
  };
}
