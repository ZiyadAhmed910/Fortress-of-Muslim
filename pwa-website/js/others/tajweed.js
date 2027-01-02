// The tajweed guide: what each colour in the Quran asks of the reader, a lesson for each rule, and practice.
//
// Everything on screen comes from data/others/tajweed/guide.json, built and checked by tools/tajweed. The colours
// come from the reader's own classes (.tj-* in css/online.css), so the guide can never teach a different one.
// It plays a reciter, never a made-up voice, and it does not listen to the person or judge them.
import { escapeHtml, toast } from '../utils.js';
import { createPlayer, warm } from '../on-demand/sound.js';
import { ayahAudioUrl, currentReciter, otherSourceUrl, stopPlayback, wordAudioUrl } from '../quran-audio.js';
import { askFind, askLength, askName, mixFor } from './tajweed-practice.js';

const GUIDE = 'data/others/tajweed/guide.json';
const STORAGE_KEY = 'fortress_tajweed_v1';

const icon = (paths) => `<svg class="tjg-icon" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  play: icon('<path d="M8 5.2v13.6L19 12 8 5.2Z"/>'),
  stop: icon('<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>'),
  previous: icon('<path d="m14.5 5-7 7 7 7"/>'),
  next: icon('<path d="m9.5 5 7 7-7 7"/>'),
  done: icon('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  wrong: icon('<path d="M7 7l10 10M17 7 7 17"/>'),
  name: icon('<path d="M4 12.5 11.5 5H19v7.5L11.5 20Z"/><path d="M15.5 8.5h.01"/>'),
  find: icon('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  length: icon('<path d="M3 12h18M3 8v8M21 8v8M9 10v4M15 10v4"/>'),
  start: icon('<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z"/><path d="M12 6.5v13"/>'),
};

function loadDone() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return new Set(Array.isArray(saved?.done) ? saved.done : []);
  } catch {
    return new Set();
  }
}

/** The colour class a lesson wears; a lesson without one is in the page's own ink. */
export const colourOf = (lesson) => (lesson.cls.length ? `tj-${lesson.cls[0]}` : 'tjg-ink');

/** An example's words, the rule's own letters set apart. Without `shown`, they are marked but not yet coloured. */
export function exampleHtml(example, lesson, { shown = true } = {}) {
  const look = shown && lesson.cls.length ? colourOf(lesson) : 'is-asked';
  return example.p.map((part, i) => (i % 2 ? `<span class="tjg-target ${look}">${escapeHtml(part)}</span>` : escapeHtml(part))).join('');
}

const LETTER_NAMES = Object.fromEntries('ا alif,ٱ alif,ٰ small alif,ب ba,ت ta,ة ta,ث tha,ج jeem,ح ha,خ kha,د dal,ذ dhal,ر ra,ز zay,س seen,ش sheen,ص sad,ض dad,ط heavy ta,ظ heavy dha,ع ayn,غ ghayn,ف fa,ق qaf,ك kaf,ل lam,م meem,ن noon,ه light ha,و waw,ۥ small waw,ي ya,ى ya,ۦ small ya,ۧ small ya,ء hamza,أ hamza,إ hamza,ؤ hamza,ئ hamza,ٔ hamza,ّ with shaddah,ً with tanween,ٌ with tanween,ٍ with tanween'
  .split(',').map((entry) => [entry[0], entry.slice(2)]));
/** The marked letters by name, for a screen reader: a colour or a gold patch says nothing there. */
const namesOf = (text) => [...text].map((char) => LETTER_NAMES[char]).filter(Boolean).join(' ');
export const markedHtml = (example) => {
  const names = example.p.filter((_, i) => i % 2).map(namesOf).filter(Boolean);
  return names.length ? `<span class="visually-hidden">Marked: ${names.join(', then ')}.</span>` : '';
};
/** How wide the longest word is, in letters, so that the style can keep it inside its frame. */
const wide = (text) => `style="--n:${Math.max(...text.split(' ').map((word) => word.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u200c]/g, '').length))}"`;
const wideOf = (example) => wide(example.p.join(''));

export async function mount(root, ctx) {
  root.innerHTML = '<p role="status">Loading the tajweed guide…</p>';
  const guide = await ctx.asset(GUIDE);
  const { lessons, colours } = guide;
  const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const lessonOfRule = new Map(lessons.flatMap((lesson) => lesson.rules.map((rule) => [rule, lesson])));
  const done = loadDone();
  const $ = (selector) => root.querySelector(selector);
  let onHome = false;
  // ctx.navigate moves the page to the top before it calls back, so where the list was is noted when leaving it.
  let homeScroll = 0;
  let showing = 0;       // which of the first page's ayahs
  let keys = null;       // what the number keys do on this screen

  // ---- Hearing it --------------------------------------------------------------------------------------
  // Pressed again, a sound stops: these are a few words long, so there is nothing to come back to.
  let playButton = null;
  const player = createPlayer({
    signal: ctx.signal,
    onState(button, state) {
      button.dataset.state = state;
      button.querySelector('.tjg-play-icon').innerHTML = state === 'playing' ? ICONS.stop : ICONS.play;
      button.lastElementChild.textContent = state === 'playing' ? 'Stop' : button.dataset.word ? 'Hear the word' : 'Hear the ayah';
      if (state === 'paused') player.stop();
      if (state === 'playing') getReady({ heard: button });
      if (!state) playButton = null;
    },
    onFail: () => toast(ctx.online() ? 'The recitation did not load. Try again.' : 'You need a connection to hear the recitation.'),
  });
  const quiet = () => player.stop();
  const fileOf = (key, word) => {
    const [s, a] = key.split(':').map(Number);
    return word ? wordAudioUrl(s, a, Number(word)) : ayahAudioUrl(currentReciter().id, s, a);
  };
  const soundOf = ({ k, h, w }) => fileOf(k, h ? w : null);
  function hear(button) {
    const again = button === playButton;
    quiet();
    if (again) return;
    stopPlayback();
    playButton = button;
    const [surah, ayah] = button.dataset.hear.split(':').map(Number);
    const about = button.dataset.word ? { surah, ayah, part: 'one word', album: 'Tajweed' } : { surah, ayah, artist: currentReciter().name, album: 'Tajweed' };
    player.play(button, fileOf(button.dataset.hear, button.dataset.word), { about, otherSource: otherSourceUrl });
  }
  /** Gets the sounds on this screen ready, from the one after `heard` on, and then any others given. */
  function getReady({ heard = null, others = [] } = {}) {
    const buttons = [...root.querySelectorAll('[data-hear]')];
    warm([...buttons.slice(buttons.indexOf(heard) + 1).map(({ dataset }) => fileOf(dataset.hear, dataset.word)), ...others.map(soundOf)]);
  }
  const hearButton = ({ k, h, w }, { label = true } = {}) => `<button class="tjg-play" type="button" data-hear="${k}"${h ? ` data-word="${w}"` : ''}>
    <span class="tjg-play-icon">${ICONS.play}</span><span class="${label ? '' : 'visually-hidden'}">${h ? 'Hear the word' : 'Hear the ayah'}</span></button>`;

  // ---- Shared pieces -----------------------------------------------------------------------------------
  const show = (html, { title, subtitle, next = {} }) => {
    quiet();
    keys = next.keys ?? null;
    ctx.setTitle(title, subtitle);
    root.innerHTML = html;
  };
  const sourcesHtml = (list) => `<details class="tjg-sources"><summary>Where this comes from</summary><ul>${list.map((source) => `<li><a href="${escapeHtml(source.u)}" target="_blank" rel="noopener">${escapeHtml(source.t)}</a></li>`).join('')}</ul></details>`;
  const ayahLink = ({ k, n }) => `<a class="tjg-ref" href="/quran/${k.replace(':', '/')}">${escapeHtml(n)} ${k}</a>`;
  const trigger = (example) => {
    if (!example.l || !/^(izhar|idgham|ikhfa|iqlab)/.test(example.r)) return '';
    if (/shafawi/.test(example.r)) return `meem before ${example.l}`;
    return `${example.t ? 'tanween' : 'noon'} before ${example.l}`;
  };
  const exampleCard = (example, lesson) => {
    const note = trigger(example) || (example.z ? 'when you stop here' : '');
    return `<li class="tjg-example">
      <p class="tjg-word" lang="ar" dir="rtl" ${wideOf(example)}>${exampleHtml(example, lesson)}</p>${markedHtml(example)}
      <div class="tjg-example-foot">${hearButton(example)}<span class="tjg-where">${ayahLink(example)}${note ? `<small>${escapeHtml(note)}</small>` : ''}</span></div>
    </li>`;
  };
  const lengthHtml = ({ kind, counts, label }) => {
    const top = kind === 'counts' ? Math.max(...counts) : kind === 'about' ? 2 : 0;
    const sure = kind === 'counts' ? Math.min(...counts) : top;
    const beats = Array.from({ length: top }, (_, i) => `<i class="${i < sure ? '' : 'is-maybe'}${kind === 'counts' && counts.includes(i + 1) ? ' is-end' : ''}" style="--i:${i}"></i>`).join('');
    return `<p class="tjg-length">${top ? `<span class="tjg-beats" aria-hidden="true">${beats}</span>` : ''}<span>${escapeHtml(label)}</span></p>`;
  };

  // ---- The first page ----------------------------------------------------------------------------------
  const colouredAyah = (flat) => {
    let html = '';
    let n = 0;
    for (let i = 0; i < flat.length; i += 2) {
      const lesson = lessons[flat[i + 1] - 1];
      html += lesson ? `<span class="tjg-tap ${colourOf(lesson)}" data-tap="${n++}" data-lesson="${lesson.id}">${escapeHtml(flat[i])}</span>` : escapeHtml(flat[i]);
    }
    return html;
  };

  function showAyah(index, { focus = '' } = {}) {
    quiet();
    showing = (index + guide.show.length) % guide.show.length;
    const ayah = guide.show[showing];
    $('.tjg-leaf').innerHTML = `
      <p class="tjg-ayah" lang="ar" dir="rtl" ${wide(ayah.m.filter((_, i) => i % 2 === 0).join(''))}>${colouredAyah(ayah.m)}</p>
      <p class="tjg-meaning">${escapeHtml(ayah.en.replace(/^["“]|["”]$/g, ''))}</p>
      <div class="tjg-leaf-foot">
        ${hearButton(ayah)}
        ${ayahLink(ayah)}
        <button class="tjg-other" type="button" data-other-ayah>Another ayah ${ICONS.next}</button>
      </div>`;
    choose(0);
    getReady({ others: [guide.show[(showing + 1) % guide.show.length]] });
    if (focus) $(focus)?.focus({ preventScroll: true });
  }

  let chosen = 0;
  function choose(index, { speak = false } = {}) {
    const taps = [...root.querySelectorAll('.tjg-tap')];
    chosen = (index + taps.length) % taps.length;
    taps.forEach((tap, i) => tap.classList.toggle('is-chosen', i === chosen));
    const lesson = lessonById.get(taps[chosen].dataset.lesson);
    const box = $('.tjg-said');
    box.className = `tjg-said ${colourOf(lesson)}`;
    const letters = namesOf(taps[chosen].textContent);
    $('.tjg-said-text').innerHTML = `${letters ? `<span class="visually-hidden">Coloured: ${letters}.</span>` : ''}<strong>${escapeHtml(lesson.name)}</strong><span>${escapeHtml(lesson.short)}</span>
      <button class="tjg-link" type="button" data-go="${lesson.id}">Learn this rule</button>`;
    $('.tjg-said-count').textContent = `${chosen + 1} of ${taps.length}`;
    if (speak) $('.tjg-said-text').setAttribute('aria-live', 'polite');
  }

  // Many coloured letters are one small sign, so a tap anywhere near one counts.
  function tapped(event) {
    let best = null;
    root.querySelectorAll('.tjg-tap').forEach((tap, i) => {
      for (const box of tap.getClientRects()) {
        const dx = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
        const dy = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom);
        const away = Math.hypot(dx, dy) + Math.abs((box.left + box.right) / 2 - event.clientX) / 100;
        if (away < 48 && (!best || away < best.away)) best = { away, i };
      }
    });
    if (best) choose(best.i, { speak: true });
  }

  const lessonCard = (lesson) => {
    // The shortest of its examples, so that it is whole in the space there is.
    const example = lesson.ex.map((n) => guide.ex[n]).reduce((best, each) => (each.p.join('').length < best.p.join('').length ? each : best));
    return `<li><button class="tjg-lesson" type="button" data-go="${lesson.id}">
      <span class="tjg-lesson-word" lang="ar" dir="rtl" aria-hidden="true">${exampleHtml(example, lesson)}</span>
      <span class="tjg-lesson-text"><strong>${escapeHtml(lesson.name)}</strong><small>${escapeHtml(lesson.term)}</small></span>
      ${done.has(lesson.id) ? `<span class="tjg-done">${ICONS.done}<span class="visually-hidden">Practised</span></span>` : `<span class="tjg-go">${ICONS.next}</span>`}
    </button></li>`;
  };

  function home() {
    show(`<div class="tjg">
      <section class="tjg-page" aria-label="Try it on an ayah">
        <div class="tjg-leaf"></div>
        <div class="tjg-said">
          <button class="tjg-step" type="button" data-step="-1" aria-label="Previous coloured letters">${ICONS.previous}</button>
          <div class="tjg-said-text"></div>
          <button class="tjg-step" type="button" data-step="1" aria-label="Next coloured letters">${ICONS.next}</button>
          <span class="tjg-said-count"></span>
        </div>
      </section>
      <p class="tjg-hint">Tap a coloured letter above to see what it means.</p>
      <button class="tjg-basics" type="button" data-go="basics">${ICONS.start}<span><strong>New to tajweed? Start here</strong><small>A few small words that make the rest easy</small></span>${ICONS.next}</button>
      <section class="tjg-practice" aria-labelledby="tjg-practice"><h2 id="tjg-practice">Practise</h2><div>
        ${[['name', 'Name the rule', 'Which rule is it?'], ['find', 'Find the letters', 'Spot it in an ayah'], ['length', 'How long?', 'Count the long sounds']]
          .map(([id, name, note]) => `<button class="tjg-mode" type="button" data-go="practice/${id}">${ICONS[id]}<strong>${name}</strong><small>${note}</small></button>`).join('')}
      </div></section>
      <h2 class="tjg-h">What each colour asks</h2>
      <div class="tjg-colours">
        ${colours.map((colour) => `<section class="tjg-colour ${colour.cls ? `tj-${colour.cls}` : 'tjg-ink'}">
          <h3><i class="tjg-swatch" aria-hidden="true"></i><span>${colour.name}</span><small>${colour.does}</small></h3>
          <ul>${lessons.filter((lesson) => lesson.colour === colour.id).map(lessonCard).join('')}</ul>
        </section>`).join('')}
      </div>
      <p class="tjg-foot">The guide follows Hafs from Asim, like the Quran on this site.${guide.checked ? '' : ' A tajweed teacher is still to check it, so ask your own teacher when something is not clear.'}
        <button class="tjg-link" type="button" data-go="about">About this guide</button></p>
    </div>`, { title: 'Tajweed', subtitle: 'What the colours in the Quran mean' });
    showAyah(showing);
  }

  // ---- One lesson --------------------------------------------------------------------------------------
  const letterGrid = ({ title, by, text }, lesson, group) => {
    const letters = Object.keys(by);
    return `<section class="tjg-letters" data-group="${group}">
      <h3>${escapeHtml(title)}</h3>${text ? `<p>${escapeHtml(text)}</p>` : ''}
      ${letters.length > 1 ? `<div class="tjg-keys" dir="rtl" role="group" aria-label="${escapeHtml(title)}">${letters.map((letter, i) => `<button type="button" lang="ar" data-letter="${letter}" aria-pressed="${i === 0}">${letter}</button>`).join('')}</div>
      <ul class="tjg-examples is-one" aria-live="polite">${exampleCard(guide.ex[by[letters[0]]], lesson)}</ul>` : `<div class="tjg-keys"><span lang="ar">${letters[0]}</span></div>`}
    </section>`;
  };

  function lessonPage(lesson) {
    const at = lessons.indexOf(lesson);
    const colour = colours.find((entry) => entry.id === lesson.colour);
    const first = guide.ex[lesson.ex[0]];
    const step = (other, direction) => (other
      ? `<button type="button" data-go="${other.id}" data-replace class="${direction}">${direction === 'previous' ? ICONS.previous : ''}<span><small>${direction === 'previous' ? 'Previous' : 'Next'}</small>${escapeHtml(other.name)}</span>${direction === 'next' ? ICONS.next : ''}</button>`
      : '<span></span>');
    show(`<article class="tjg tjg-one" data-id="${lesson.id}">
      <header class="tjg-page tjg-stage ${colourOf(lesson)}">
        <p class="tjg-tag"><i class="tjg-swatch" aria-hidden="true"></i><span>${colour.name}: ${colour.does.toLowerCase()}</span></p>
        <p class="tjg-big" lang="ar" dir="rtl" ${wideOf(first)}>${exampleHtml(first, lesson)}</p>${markedHtml(first)}
        <h2 tabindex="-1">${escapeHtml(lesson.name)}</h2>
        <p class="tjg-term">${escapeHtml(lesson.term)} <span lang="ar" dir="rtl">${escapeHtml(lesson.ar)}</span></p>
        ${lengthHtml(lesson.length)}
      </header>
      <div class="tjg-body">
        <p class="tjg-lead">${escapeHtml(lesson.short)}</p>
        <button class="o-button is-quiet" type="button" data-go="practice/${lesson.id}">Practise this rule</button><p class="tjg-hint">Some questions ask you to tell this rule apart from similar rules.</p>
        <section><h3>What happens</h3><p>${escapeHtml(lesson.what)}</p></section>
        <section><h3>How to say it</h3><ol class="tjg-how ${colourOf(lesson)}">${lesson.how.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join('')}</ol>
          <p class="tjg-tip">${escapeHtml(lesson.tip)}</p></section>
        ${lesson.letters ? letterGrid(lesson.letters, lesson, 'letters') : ''}
        ${lesson.pairs ? `<section class="tjg-letters" data-group="pairs"><h3>The pairs</h3>
          <div class="tjg-keys is-pairs" dir="rtl" role="group" aria-label="The pairs">${lesson.pairs.map((n, i) => `<button type="button" lang="ar" data-pair="${n}" aria-pressed="${i === 0}">${guide.ex[n].p[1]}<i aria-hidden="true">←</i>${guide.ex[n].l}</button>`).join('')}</div>
          <ul class="tjg-examples is-one" aria-live="polite">${exampleCard(guide.ex[lesson.pairs[0]], lesson)}</ul></section>` : ''}
        ${lesson.more ? letterGrid(lesson.more, { cls: [] }, 'more') : ''}
        <section><h3>In the Quran</h3><ul class="tjg-examples">${lesson.ex.map((n) => exampleCard(guide.ex[n], lesson)).join('')}</ul></section>
        ${lesson.onSite ? `<section><h3>On this site</h3><p>${escapeHtml(lesson.onSite)}</p></section>` : ''}
        ${lesson.differ ? `<section class="tjg-care"><h3>Good to know</h3><p>${escapeHtml(lesson.differ)}</p></section>` : ''}
        <button class="o-button tjg-cta" type="button" data-go="practice/${lesson.id}">Practise this rule</button><p class="tjg-hint">Some questions ask you to tell this rule apart from similar rules.</p>
        ${sourcesHtml(lesson.src)}
        <nav class="tjg-steps" aria-label="Other rules">${step(lessons[at - 1], 'previous')}${step(lessons[at + 1], 'next')}</nav>
      </div>
    </article>`, { title: lesson.name, subtitle: lesson.term });
    getReady();
    $('h2').focus({ preventScroll: true });
  }

  function pickLetter(button) {
    const section = button.closest('.tjg-letters');
    const lesson = lessonById.get($('.tjg-one').dataset.id);
    quiet();
    section.querySelectorAll('.tjg-keys button').forEach((key) => key.setAttribute('aria-pressed', String(key === button)));
    const group = section.dataset.group;
    const n = group === 'pairs' ? Number(button.dataset.pair) : lesson[group].by[button.dataset.letter];
    section.querySelector('.tjg-examples').innerHTML = exampleCard(guide.ex[n], group === 'more' ? { cls: [] } : lesson);
    getReady();
  }

  const basicsPage = () => show(`<article class="tjg tjg-text">
      <h2>${escapeHtml(guide.basics.title)}</h2><p class="tjg-lead">${escapeHtml(guide.basics.intro)}</p>
      <dl class="tjg-words">${guide.basics.words.map((word) => `<div><dt><span lang="ar" dir="rtl">${escapeHtml(word.ar)}</span>${escapeHtml(word.name)}</dt><dd>${escapeHtml(word.text)}</dd></div>`).join('')}</dl>
      <button class="o-button tjg-cta" type="button" data-go="${lessons[0].id}" data-replace>Go to the first rule</button>
      ${sourcesHtml(guide.basics.src)}
    </article>`, { title: 'Before you start', subtitle: 'Tajweed' });

  const aboutPage = () => show(`<article class="tjg tjg-text">${guide.about.map((part) => `<section><h2>${escapeHtml(part.title)}</h2>${part.text.map((text) => `<p>${escapeHtml(text)}</p>`).join('')}</section>`).join('')}</article>`,
    { title: 'About this guide', subtitle: 'Tajweed' });

  // ---- Practice ----------------------------------------------------------------------------------------
  function practice(kind) {
    const lesson = lessonById.get(kind);
    const titles = { name: 'Name the rule', find: 'Find the letters', length: 'How long?' };
    const title = lesson ? lesson.name : titles[kind];
    const questions = lesson ? mixFor(guide, lesson) : { name: askName, find: askFind, length: askLength }[kind](guide);
    const answers = [];

    const ask = (at) => {
      const question = questions[at];
      const target = lessonOfRule.get(question.rule);
      const words = question.find ? question.find.m.filter((_, i) => i % 2 === 0).join('').split(' ') : [];
      const picked = new Set();
      show(`<div class="tjg tjg-quiz">
        <div class="tjg-top"><div class="o-progress" style="--value:${(at / questions.length) * 100}%"></div><span>${at + 1} of ${questions.length}</span></div>
        <h2 class="tjg-ask" tabindex="-1">${escapeHtml(question.prompt)}</h2>
        ${question.note ? `<p class="tjg-asknote">${escapeHtml(question.note)}</p>` : ''}
        ${question.find
          ? `<div class="tjg-page tjg-search" dir="rtl" lang="ar" ${wide(words.join(' '))}>${words.map((word, i) => `<button type="button" data-word-at="${i}" aria-pressed="false">${escapeHtml(word)}</button>`).join(' ')}</div>
             <button class="o-button tjg-check" type="button" disabled>Check</button>`
          : `<div class="tjg-page tjg-shown"><p class="tjg-big" lang="ar" dir="rtl" ${wideOf(question.example)}>${exampleHtml(question.example, target, { shown: false })}</p>${markedHtml(question.example)}</div>
             ${lesson ? '<button type="button" class="o-button is-quiet tjg-help" aria-pressed="false">Compare the rules</button>' : ''}
             <div class="tjg-options">${question.options.map((option, i) => `<button type="button" data-option="${escapeHtml(option.id)}"><span class="tjg-key" aria-hidden="true">${'ABCD'[i]}</span><span><strong>${escapeHtml(option.text)}</strong>${option.small ? `<small>${escapeHtml(option.small)}</small>` : ''}${lesson ? `<small class="tjg-definition" hidden>${escapeHtml(lessonById.get(option.id).short)}</small>` : ''}</span><span class="tjg-mark"></span></button>`).join('')}</div>`}
        <div class="tjg-sheet" role="status" hidden></div>
      </div>`, { title, subtitle: 'Practice', next: { keys: question.find ? null : (n) => question.options[n] && answer(question.options[n].id) } });
      const help = $('.tjg-help');
      help?.addEventListener('click', () => {
        const showRules = help.getAttribute('aria-pressed') !== 'true';
        help.setAttribute('aria-pressed', String(showRules));
        root.querySelectorAll('.tjg-definition').forEach((line) => { line.hidden = !showRules; });
      });
      // The sound is offered with the answer, so there is time to fetch it, and the next question's.
      getReady({ others: [question, questions[at + 1]].filter(Boolean).map((each) => each.find ?? each.example) });
      if (at) $('.tjg-ask').focus({ preventScroll: true });

      function finish(right, wrongText) {
        answers[at] = right;
        const sheet = $('.tjg-sheet');
        const source = question.find ?? question.example;
        sheet.className = `tjg-sheet ${right ? 'is-right' : 'is-wrong'}`;
        sheet.innerHTML = `<div><h3>${right ? 'That’s right' : wrongText}</h3><p>${escapeHtml(question.explain)}</p>
          <div class="tjg-sheet-foot">${hearButton(source)}${ayahLink(source)}</div>
          <button class="o-button" type="button" data-next>${at + 1 < questions.length ? 'Next' : 'See how you did'}</button></div>`;
        sheet.hidden = false;
        const shownAt = performance.now();
        root.firstElementChild.style.paddingBottom = `${sheet.offsetHeight + 24}px`;
        sheet.querySelector('a').target = '_blank';
        sheet.querySelector('[data-next]').addEventListener('click', () => {
          // The sheet can open under the finger that answered: the second half of a double tap is not a Next.
          if (performance.now() - shownAt < 450) return;
          if (at + 1 < questions.length) ask(at + 1); else results();
        });
        sheet.querySelector('[data-next]').focus({ preventScroll: true });
      }

      function answer(id) {
        if (answers[at] !== undefined) return;
        const right = id === question.answer;
        root.querySelectorAll('[data-option]').forEach((button) => {
          const isAnswer = button.dataset.option === question.answer;
          button.disabled = true;
          button.classList.toggle('is-right', isAnswer);
          button.classList.toggle('is-wrong', button.dataset.option === id && !right);
          if (isAnswer) button.querySelector('.tjg-mark').innerHTML = ICONS.done;
          else if (button.dataset.option === id) button.querySelector('.tjg-mark').innerHTML = ICONS.wrong;
        });
        $('.tjg-big').innerHTML = exampleHtml(question.example, target);
        const correct = question.options.find((option) => option.id === question.answer);
        finish(right, `Not quite. The answer is “${escapeHtml(correct.text)}”`);
      }

      function check() {
        const wanted = question.find.f;
        const right = picked.size === wanted.length && wanted.every((word) => picked.has(word));
        const code = lessons.indexOf(target) + 1;
        // The same ayah again, now with this rule's letters in their colour.
        const html = [''];
        const { m } = question.find;
        for (let i = 0; i < m.length; i += 2) {
          m[i].split(' ').forEach((piece, n) => {
            if (n) html.push('');
            if (piece) html[html.length - 1] += m[i + 1] === code ? `<span class="${colourOf(target)}">${escapeHtml(piece)}</span>` : escapeHtml(piece);
          });
        }
        root.querySelectorAll('[data-word-at]').forEach((button, i) => {
          const isWanted = wanted.includes(i);
          const said = isWanted ? (picked.has(i) ? 'Right' : 'You missed this one') : picked.has(i) ? 'Not this one' : '';
          button.innerHTML = html[i] + (said ? `<span class="tjg-mark">${isWanted ? ICONS.done : ICONS.wrong}<span class="visually-hidden" lang="en" dir="ltr">${said}</span></span>` : '');
          button.disabled = true;
          button.classList.toggle('is-right', isWanted);
          button.classList.toggle('is-missed', isWanted && !picked.has(i));
          button.classList.toggle('is-wrong', picked.has(i) && !isWanted);
        });
        $('.tjg-check').hidden = true;
        const missed = wanted.filter((n) => !picked.has(n)).length;
        finish(right, missed ? `Not quite. ${wanted.length === 1 ? 'It was the marked word' : 'These are the words'}` : 'You found it, with one too many');
      }

      root.querySelectorAll('[data-option]').forEach((button) => button.addEventListener('click', () => answer(button.dataset.option)));
      root.querySelectorAll('[data-word-at]').forEach((button) => button.addEventListener('click', () => {
        const n = Number(button.dataset.wordAt);
        if (picked.has(n)) picked.delete(n); else picked.add(n);
        button.setAttribute('aria-pressed', String(picked.has(n)));
        $('.tjg-check').disabled = !picked.size;
      }));
      $('.tjg-check')?.addEventListener('click', check);
      scrollTo({ top: 0, behavior: 'instant' });
    };

    const results = () => {
      const score = answers.filter(Boolean).length;
      const missed = [...new Set(questions.filter((_, i) => !answers[i]).map((question) => lessonOfRule.get(question.rule)))];
      if (lesson && score >= questions.length - 1) {
        done.add(lesson.id);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: [...done] }));
        } catch { /* Private browsing: the tick lasts until the guide is closed. */ }
      }
      const next = lesson && lessons[lessons.indexOf(lesson) + 1];
      show(`<div class="tjg tjg-result">
        <div class="tjg-page"><p class="tjg-score"><strong>${score}</strong> of ${questions.length}</p>
          <h2 tabindex="-1">${score === questions.length ? 'Every one right' : score >= questions.length * 0.6 ? 'Well done' : 'A good start'}</h2>
          <p>${missed.length ? 'Have another look at these, then listen to a reciter you like.' : 'Now listen for it the next time you hear the Quran.'}</p></div>
        ${missed.length ? `<ul class="tjg-again">${missed.map(lessonCard).join('')}</ul>` : ''}
        <div class="tjg-actions">
          <button class="o-button" type="button" data-again>Practise again</button>
          ${next ? `<button class="o-button is-quiet" type="button" data-go="${next.id}" data-replace>Next rule</button>` : '<button class="o-button is-quiet" type="button" data-go="" data-replace>All the rules</button>'}
        </div></div>`, { title, subtitle: 'How you did' });
      $('[data-again]').addEventListener('click', () => practice(kind));
      $('h2').focus({ preventScroll: true });
      scrollTo({ top: 0, behavior: 'instant' });
    };
    ask(0);
  }

  // ---- Getting around ----------------------------------------------------------------------------------
  function route({ parts: [part, kind] }) {
    onHome = !part;
    if (!part) {
      home();
      scrollTo({ top: homeScroll, behavior: 'instant' });
    } else if (part === 'basics') basicsPage();
    else if (part === 'about') aboutPage();
    else if (part === 'practice' && (['name', 'find', 'length'].includes(kind) || lessonById.has(kind))) practice(kind);
    else if (lessonById.has(part)) lessonPage(lessonById.get(part));
    else return ctx.navigate('', { replace: true });
    return undefined;
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) {
      if (event.target.closest('.tjg-ayah')) tapped(event);
      return;
    }
    const { dataset } = button;
    if (dataset.hear) hear(button);
    else if (dataset.step) choose(chosen + Number(dataset.step), { speak: true });
    else if ('otherAyah' in dataset) showAyah(showing + 1, { focus: '[data-other-ayah]' });
    else if (dataset.letter || dataset.pair) pickLetter(button);
    else if ('go' in dataset) {
      if (onHome) homeScroll = window.scrollY;
      ctx.navigate(dataset.go, { replace: 'replace' in dataset });
    }
  }, { signal: ctx.signal });
  document.addEventListener('keydown', (event) => {
    if (!keys || event.altKey || event.ctrlKey || event.metaKey) return;
    const n = '1234'.indexOf(event.key) >= 0 ? '1234'.indexOf(event.key) : 'abcd'.indexOf(event.key.toLowerCase());
    if (n >= 0) keys(n);
  }, { signal: ctx.signal });

  route(ctx.route);
  return {
    onRoute: route,
    unmount() {
      player.stop();
    },
  };
}
