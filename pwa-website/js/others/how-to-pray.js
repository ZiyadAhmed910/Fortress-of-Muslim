import { loadDuas } from '../data.js';
import { loadDuaAudio, trackUrl, tracksFor } from '../dua-audio.js';
import { ayahAudioUrl, currentReciter } from '../quran-audio.js';
import { state } from '../state.js';
import { escapeHtml, toast } from '../utils.js';
import { duaWords, prayerPlan } from './how-to-pray-words.js';
import { openPicture, pictureTookBack } from './shared-picture-viewer.js';

// How to pray: wudu, then the prayer one step at a time, then what each of the five prayers is made of.
//
// The steps, their sources and where the schools of law differ are data/others/how-to-pray/guide.json.
// The words themselves are not in there: a step names a dua (uid and part) or a surah, and the text
// comes from the same files the rest of the app shows. A correction made there reaches this guide too.
// Only three phrases the app has nowhere else (the takbir, Ameen and the salam) are written in the guide.
//
// Sound follows the same rule: only recordings the app already has. The three phrases have none, so
// they have no button.

const DATA = 'data/others/how-to-pray/guide.json';
const picture = (name) => `data/others/how-to-pray/pictures/${name}.webp`;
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
  // Al-Fatihah is part of every prayer, so it is fetched now and is there when offline.
  loadSurah(1).catch(() => {});
  loadSurah(112).catch(() => {});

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

  const image = (name, alt, extra = '') => `<img src="${ctx.url(picture(name))}" alt="${escapeHtml(alt)}" width="840" height="630" decoding="async" ${extra}>`;

  const sources = (keys) => `
    <details class="pray-sources">
      <summary>Sources</summary>
      <ul>${keys.map((key) => {
        const [label, href] = guide.sources[key];
        // Collections the app doesn't carry are named without a link.
        if (!href) return `<li>${escapeHtml(label)}</li>`;
        const outside = href.startsWith('https:');
        return `<li><a href="${escapeHtml(href)}"${outside ? ' target="_blank" rel="noopener"' : ''}>${escapeHtml(label)}</a></li>`;
      }).join('')}</ul>
    </details>`;

  const listen = (key, { seconds, by } = {}) => `
    <button class="dua-audio-button pray-listen" type="button" data-sound="${key}" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="icon-play" d="M8 5.5v13l10.5-6.5z"/><path class="icon-pause" d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>
      <span>Listen</span>
      <small>${escapeHtml(by ?? `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`)}</small>
    </button>`;

  function wordsCard({ arabic, transliteration, meaning }, { label, times, button = '' } = {}) {
    return `
      <article class="o-card pray-words">
        ${label || times ? `<p class="pray-words-head">${label ? `<span>${escapeHtml(label)}</span>` : ''}${times ? `<b>${escapeHtml(times)}</b>` : ''}</p>` : ''}
        <p class="o-arabic" dir="rtl" lang="ar">${escapeHtml(arabic)}</p>
        ${transliteration ? `<p class="pray-translit">${escapeHtml(transliteration)}</p>` : ''}
        <p class="pray-meaning">${escapeHtml(meaning)}</p>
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
      place.innerHTML = `
        <article class="o-card pray-words">
          <p class="pray-words-head"><span>${escapeHtml(surah.nameSimple)}</span><b>${surah.ayahCount} ayahs</b></p>
          <ol class="pray-ayahs">
            ${surah.bismillahPre ? `<li class="is-bismillah"><p class="o-arabic" dir="rtl" lang="ar">${escapeHtml(BISMILLAH)}</p></li>` : ''}
            ${surah.ayahs.map((ayah, index) => `
            <li data-sound-part="${key}:${index}">
              <p class="o-arabic" dir="rtl" lang="ar">${escapeHtml(ayah.ar)}</p>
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
              <span class="pray-row-count">${prayer.rakahs} rak‘ahs</span>
              ${icon('next')}
            </button></li>`).join('')}
          </ul>
          <p class="pray-legend"><span class="pray-dots" aria-hidden="true"><i class="is-aloud"></i></span> Recited aloud <span class="pray-dots" aria-hidden="true"><i></i></span> Recited quietly</p>
          <p class="pray-small">${escapeHtml(guide.prayersNote)}</p>
          ${sources(guide.prayersSources)}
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

  const dots = (prayer) => Array.from({ length: prayer.rakahs }, (_, index) => `<i${index < prayer.aloud ? ' class="is-aloud"' : ''}></i>`).join('');

  const stage = (name, alt, extra) => `<button class="pray-stage" type="button" data-enlarge title="Open the picture">${image(name, alt, extra)}</button>`;

  function step(kind, id) {
    const flow = guide[kind];
    const index = Math.max(0, flow.findIndex((candidate) => candidate.id === id));
    const item = flow[index];
    const last = index === flow.length - 1;
    ctx.setTitle(FLOWS[kind].title, `Step ${index + 1} of ${flow.length}`);
    root.innerHTML = `
      <div class="pray-step" data-kind="${kind}">
        <div class="o-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${flow.length}" aria-valuenow="${index + 1}" aria-label="Step ${index + 1} of ${flow.length}" style="--value: ${((index + 1) / flow.length) * 100}%"></div>
        <div class="pray-step-body">
          <figure class="pray-figure${item.picture2 ? ' is-pair' : ''}">
            ${stage(item.picture, item.alt, 'fetchpriority="high"')}
            ${item.picture2 ? stage(item.picture2, item.alt2) : ''}
          </figure>
          <div class="pray-text">
            <h2 tabindex="-1">${escapeHtml(item.title)}</h2>
            ${item.times ? `<p class="pray-times">${escapeHtml(item.times)}</p>` : ''}
            ${item.do.map((line) => `<p class="pray-do">${escapeHtml(line)}</p>`).join('')}
            ${item.say ? `<h3>What to say</h3>${item.say.map(sayCard).join('')}` : ''}
            ${item.note ? `<p class="o-note">${escapeHtml(item.note)}</p>` : ''}
            ${item.link ? `<p><a class="pray-link" href="${item.link.href}">${escapeHtml(item.link.text)}</a></p>` : ''}
            ${item.differ || item.women ? `
            <details class="pray-differ">
              <summary>Where the schools differ</summary>
              <dl>
                ${(item.differ ?? []).map((entry) => `<div><dt>${escapeHtml(entry.topic)}</dt><dd>${escapeHtml(entry.text)}</dd></div>`).join('')}
                ${item.women ? `<div><dt>For women</dt><dd>${escapeHtml(item.women)}</dd></div>` : ''}
              </dl>
            </details>` : ''}
            ${sources(item.sources)}
          </div>
        </div>
        <nav class="pray-steps" aria-label="All steps">
          <h3>All steps</h3>
          <ol>${flow.map((entry, position) => thumb(kind, entry, position + 1, position === index)).join('')}</ol>
        </nav>
        <div class="pray-bar">
          <button class="o-button is-quiet" type="button" data-move="${index ? flow[index - 1].id : ''}" ${index ? '' : 'disabled'}>${icon('back')}<span>Back</span></button>
          <button class="o-button" type="button" data-move="${last ? 'done' : flow[index + 1].id}"><span>${last ? 'Finish' : 'Next'}</span>${icon(last ? 'check' : 'next')}</button>
        </div>
      </div>`;
    root.querySelectorAll('[data-surah]').forEach(fillSurah);
    // The next picture is asked for early, so moving on does not show an empty stage.
    if (!last) new Image().src = ctx.url(picture(flow[index + 1].picture));
  }

  const thumb = (kind, entry, label, active = false) => `
    <li><button class="pray-thumb${active ? ' is-active' : ''}" type="button" data-step="${kind}/${entry.id}" ${active ? 'aria-current="step"' : ''}>
      <span class="pray-stage">${image(entry.picture, '', 'loading="lazy"')}</span>
      <span>${label ? `<b>${label}</b> ` : ''}${escapeHtml(entry.short ?? entry.title.replace(/^(Wash|Rinse|Wipe) your /, '$1 '))}</span>
    </button></li>`;

  function plan(id) {
    const prayer = guide.prayers.find((candidate) => candidate.id === id) ?? guide.prayers[0];
    const byId = new Map(guide.prayer.map((entry) => [entry.id, entry]));
    const aloud = prayer.aloud === 0 ? 'Recited quietly' : prayer.aloud === prayer.rakahs ? 'Recited aloud' : `First ${numberWord(prayer.aloud)} rak‘ahs aloud`;
    const sunnah = [prayer.before && `${prayer.before} before`, prayer.after && `${prayer.after} after`].filter(Boolean).join(', ');
    ctx.setTitle(prayer.name, prayer.time);
    root.innerHTML = `
      <div class="pray-plan">
        <div class="pray-tabs" role="group" aria-label="Choose a prayer">
          ${guide.prayers.map((entry) => `<button class="o-chip${entry === prayer ? ' is-active' : ''}" type="button" data-prayer="${entry.id}" aria-pressed="${entry === prayer}">${entry.name}</button>`).join('')}
        </div>
        <dl class="pray-facts">
          <div><dt>Rak‘ahs</dt><dd>${prayer.rakahs}</dd></div>
          <div><dt>Recitation</dt><dd>${aloud}</dd></div>
          <div><dt>Sunnah prayers</dt><dd>${sunnah || 'None regular'}</dd></div>
        </dl>
        ${prayerPlan(prayer.rakahs).map(({ rakah, steps }) => `
        <section class="o-card pray-rakah">
          <h2>Rak‘ah ${rakah}</h2>
          <ol>${steps.map((stepId) => thumb('prayer', byId.get(stepId))).join('')}</ol>
        </section>`).join('')}
        <p class="pray-small">Tap a picture to open that step.</p>
        ${sources(guide.prayersSources)}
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
          ${sources(section.sources)}
        </section>`).join('')}
      </div>`;
  }

  function show({ parts }) {
    sound.stop();
    const [screen, id] = parts;
    if (FLOWS[screen]) step(screen, id);
    else if (screen === 'times') plan(id);
    else if (screen === 'before') before();
    else home();
  }

  // ---- Moving about ----

  // Steps replace each other in the history: Back leaves the lesson instead of replaying it.
  function move(id) {
    if (!id) return;
    const kind = root.querySelector('.pray-step')?.dataset.kind;
    if (id !== 'done') ctx.navigate(`${kind}/${id}`, { replace: true });
    else if (kind === 'wudu') ctx.navigate('prayer', { replace: true });
    else ctx.navigate('', { replace: true });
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
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, textarea, select')) return;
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
