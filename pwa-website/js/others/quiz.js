// The quiz: five questions a day, practice by topic, and a few quicker ways to play. Everything a
// person does here stays on their device: there is no account, and nothing is sent anywhere.
//
// Opened by the Others shell (js/others.js). The questions are built and checked by tools/quiz.
import { escapeHtml } from '../utils.js';
import { LISTENING_PICTURE } from '../on-demand/dua-artwork.js';
import { createPlayer, warm } from '../on-demand/sound.js';
import { pictureOr } from '../player-artwork.js';
import { ayahAudioUrl, currentReciter, otherSourceUrl, stopPlayback } from '../quran-audio.js';
import { dailyQuestions, dayKey, dayNumber, displayOptions, pairsFor, selectQuestions, shuffled, streakOf } from './quiz-bank.js';

// What is asked, and per topic why each answer is right: fetched apart, so the quiz opens light.
const BANK = 'data/others/quiz/play.json';
const answersFile = (topic) => `data/others/quiz/answers/${topic}.json`;
const STORAGE_KEY = 'fortress_quiz_v1';
const CLOCK_SECONDS = 60;
const PRACTICE_COUNT = 10;
const MATCH_ROUNDS = 3;
// A second tap this soon was meant for what stood there before.
const DOUBLE_TAP_MS = 600;
// js/on-demand/backup.js says so when a backup has just replaced what is kept here.
const RESTORED = 'fortress-data-restored';

// The full-screen picture viewer, fetched when there is a picture to open.
let viewer = null;
const loadViewer = async () => { viewer ??= await import('./shared-picture-viewer.js'); return viewer; };

// ---- What is kept on the device ------------------------------------------------------------------
//   daily    { day: { age: { score, ids, picks } } }: each age has its own five
//   history  { question id: { right, wrong, last } }
//   open     { 'age path': { day, ids, picks } }: sets left half way today, to go on with, each age its own
function loadSaved() {
  let raw = {};
  try {
    raw = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    // Nothing kept, or nothing that can be read.
  }
  const object = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
  const saved = { age: raw.age || 'adult', daily: object(raw.daily), history: object(raw.history), best: object(raw.best), open: object(raw.open) };
  // The first version kept one five per day, whatever the age.
  for (const [day, played] of Object.entries(saved.daily)) if (played?.ids) saved.daily[day] = { [saved.age]: played };
  for (const [path, set] of Object.entries(saved.open)) if (set?.day !== dayKey()) delete saved.open[path];
  return saved;
}

function save(saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Private browsing or full storage: the quiz still works, it just does not remember.
  }
}

// ---- Drawing -------------------------------------------------------------------------------------
const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  clock: icon('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.6M9.5 3h5M12 3v3"/>'),
  match: icon('<rect x="3" y="4" width="8" height="7" rx="1.8"/><rect x="13" y="13" width="8" height="7" rx="1.8"/><path d="M14 7.5h2.5a2 2 0 0 1 2 2V10M10 16.5H7.500a2 2 0 0 1-2-2V14"/>'),
  listen: icon('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3"/>'),
  review: icon('<path d="M4.500 12a7.500 7.500 0 1 0 2.300-5.400M4.500 4.500v4h4"/><path d="M12 8.500V12l2.300 1.500"/>'),
  open: icon('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>'),
  play: icon('<path d="M8 5.200v13.600L19 12 8 5.200Z"/>'),
  stop: icon('<rect x="6.500" y="6.500" width="11" height="11" rx="1.500"/>'),
  right: icon('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
  wrong: icon('<path d="M7 7l10 10M17 7 7 17"/>'),
};
// The eight-point star of the app's own ornament, used to count questions and light up the score.
const STAR_PATH = Array.from({ length: 16 }, (_, i) => {
  const angle = (Math.PI / 8) * i - Math.PI / 2;
  const radius = i % 2 ? 7.1 : 10.6;
  return `${i ? 'L' : 'M'}${(12 + Math.cos(angle) * radius).toFixed(2)} ${(12 + Math.sin(angle) * radius).toFixed(2)}`;
}).join('') + 'Z';
const star = (state = '') => `<svg class="qz-star ${state}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export async function mount(root, ctx) {
  const bank = await ctx.asset(BANK);
  const ages = bank.ages;
  let saved;
  const restore = () => {
    saved = loadSaved();
    if (!ages.some((age) => age.id === saved.age)) saved.age = 'adult';
  };
  restore();
  const byId = (id) => bank.questions.find((q) => q.id === id);
  const topicOf = (id) => bank.topics.find((topic) => topic.id === id);
  const surahPicture = (n) => `assets/surah-art/${String(n).padStart(3, '0')}.jpg?v=1`;
  const listen = (target, type, handler) => target.addEventListener(type, handler, { signal: ctx.signal });

  // The explanations and sources of these questions, put on them once their topics have arrived.
  const arriving = new Map();
  const explain = (questions) => Promise.all([...new Set(questions.filter((q) => !q.explain).map((q) => q.topic))].map((topic) => {
    if (!arriving.has(topic)) {
      arriving.set(topic, ctx.asset(answersFile(topic)).then((answers) => {
        for (const q of bank.questions) if (answers[q.id]) Object.assign(q, answers[q.id]);
      }).finally(() => arriving.delete(topic)));
    }
    return arriving.get(topic);
  })).catch(() => {});
  const whyText = (question) => question.explain ?? 'The explanation could not load.';

  // The screen on show: something to stop when it goes, and what its keys do.
  let screen = {};
  let changedAt = 0;
  const tooSoon = (event) => event.detail > 0 && performance.now() - changedAt < DOUBLE_TAP_MS;
  const show = (html, next = {}) => {
    screen.stop?.();
    screen = next;
    changedAt = performance.now();
    root.innerHTML = `<div class="qz${saved.age === 'little' ? ' qz-little' : ''}">${html}</div>`;
    scrollTo({ top: 0, behavior: 'instant' });
  };
  const $ = (selector) => root.querySelector(selector);

  const remember = (question, right) => {
    const entry = saved.history[question.id] ?? { right: 0, wrong: 0 };
    entry[right ? 'right' : 'wrong'] += 1;
    entry.last = right ? 1 : 0;
    saved.history[question.id] = entry;
    save(saved);
  };
  const missedNow = () => bank.questions.filter((q) => q.ages.includes(saved.age) && saved.history[q.id]?.last === 0);
  const topicProgress = (id) => {
    const pool = bank.questions.filter((q) => q.topic === id && q.ages.includes(saved.age) && !q.audio);
    return { total: pool.length, known: pool.filter((q) => saved.history[q.id]?.last === 1).length };
  };

  // ---- Home ----------------------------------------------------------------------------------------
  // A browser's own lazy loading starts screens ahead, which here is every topic. These wait until
  // they are nearly in view.
  const seen = new Set();
  const topicPicture = (topic) => {
    const src = surahPicture(topic.picture);
    return `<img ${seen.has(src) ? `src="${src}"` : `data-src="${src}"`} alt="" width="512" height="512">`;
  };
  function picturesInView() {
    const load = (img) => {
      seen.add(img.dataset.src);
      img.src = img.dataset.src;
    };
    const waiting = root.querySelectorAll('img[data-src]');
    if (typeof IntersectionObserver === 'undefined') return waiting.forEach(load);
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        load(target);
      }
    }, { rootMargin: '120px 0px' });
    waiting.forEach((img) => observer.observe(img));
    screen.stop = () => observer.disconnect();
    return undefined;
  }

  function home() {
    ctx.setTitle('Quiz', 'A little knowledge every day');
    const today = dayKey();
    const done = saved.daily[today]?.[saved.age];
    const begun = saved.open[`${saved.age} daily`]?.day === today;
    const five = dailyQuestions(bank, saved.age, today);
    const streak = streakOf(saved.daily, today);
    const cover = five.find((q) => q.image)?.image.src ?? surahPicture(topicOf(five[0].topic).picture);
    const week = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - 6 + i);
      const played = saved.daily[dayKey(date)];
      return `<li class="${i === 6 ? 'is-today' : ''}">${star(played ? 'is-lit' : '')}<span>${date.toLocaleDateString(undefined, { weekday: 'narrow' })}</span><span class="qz-sr">${played ? 'done' : 'not done'}</span></li>`;
    }).join('');
    const missed = missedNow().length;
    const best = saved.best[`clock-${saved.age}`];
    const mode = (path, name, art, note) => `<button class="qz-mode" type="button" data-go="${path}"><span class="qz-mode-icon">${art}</span><strong>${name}</strong><small>${note}</small></button>`;
    const groups = [...new Set(bank.topics.map((topic) => topic.group))];
    const inGroup = (group) => bank.topics.filter((topic) => topic.group === group);

    show(`
      <fieldset class="qz-ages"><legend>Questions for ages</legend><div>
        ${ages.map((age) => `<label><input type="radio" name="qz-age" value="${age.id}"${age.id === saved.age ? ' checked' : ''}><span>${age.label.replace(' to ', '–').replace(' and up', '+')}</span></label>`).join('')}
      </div></fieldset>
      <section class="qz-today" aria-labelledby="qz-today-title">
        <img src="${cover}" alt="" width="512" height="512">
        <div class="qz-today-body">
          <h2 id="qz-today-title">Today’s five</h2>
          <p>${done ? `You got ${done.score} of ${done.ids.length}. Five new ones tomorrow.` : 'Five questions from five corners of Islam.'}</p>
          <button class="qz-start" type="button" data-go="daily">${done ? 'See the answers' : begun ? 'Carry on' : 'Start'}</button>
          <ol class="qz-week" aria-label="The last seven days">${week}</ol>
          <p class="qz-streak">${streak > 1 ? `${streak} days in a row` : streak === 1 ? 'A good start. Come back tomorrow.' : 'Light up your first star today.'}</p>
        </div>
      </section>
      <div class="qz-modes">
        ${mode('clock', 'Beat the clock', ICONS.clock, best ? `Your best is ${best}` : 'As many as you can in a minute')}
        ${mode('match', 'Match pairs', ICONS.match, 'Surahs and what they mean')}
        ${mode('listen', 'Listen', ICONS.listen, 'Hear an ayah, name the surah')}
        ${mode('review', 'Try again', ICONS.review, missed ? `${plural(missed, 'question')} you missed` : 'Questions you miss wait here')}
      </div>
      ${groups.map((group) => `
        <section class="qz-group"><h2>${escapeHtml(group)}</h2><div class="qz-topics" style="--topics:${inGroup(group).length}">
          ${inGroup(group).map((topic) => {
            const { total, known } = topicProgress(topic.id);
            return `<button class="qz-topic" type="button" data-go="topic/${topic.id}">
              ${topicPicture(topic)}
              <span class="qz-topic-label"><strong>${escapeHtml(topic.name)}</strong><small>${escapeHtml(topic.blurb)}</small></span>
              <span class="qz-topic-count">${known ? `${known} of ${total}` : total}<span class="qz-sr">${known ? ' known' : ' questions'}</span></span>
              <span class="qz-topic-bar"><i style="width:${total ? (known / total) * 100 : 0}%"></i></span>
            </button>`;
          }).join('')}
        </div></section>`).join('')}
      <p class="qz-foot">Every answer shows where it comes from.${bank.checked ? '' : ' A knowledgeable person is still to check these questions, so please tell us if something looks wrong.'} Your progress stays on this device.</p>`);

    root.querySelectorAll('[data-go]').forEach((button) => button.addEventListener('click', () => ctx.navigate(button.dataset.go)));
    root.querySelectorAll('[name="qz-age"]').forEach((input) => input.addEventListener('change', () => {
      saved.age = input.value;
      save(saved);
      home();
      $(`[name="qz-age"][value="${saved.age}"]`).focus({ preventScroll: true });
    }));
    picturesInView();
  }

  // ---- One question --------------------------------------------------------------------------------
  const pictureHtml = (image) => `<button class="qz-picture" type="button" aria-label="Open the picture: ${escapeHtml(image.alt)}">
      <img src="${image.src}" alt="${escapeHtml(image.alt)}" width="512" height="512"><span class="qz-picture-open">${ICONS.open}</span></button>`;
  const playHtml = `<button class="qz-play" type="button"><span class="qz-play-icon">${ICONS.play}</span><span class="qz-play-label">Play the ayah</span></button>`;
  const optionHtml = (option, i) => `<button class="qz-option" type="button" data-option="${option.id}"><span class="qz-key" aria-hidden="true">${'ABCD'[i]}</span><span class="qz-option-text">${escapeHtml(option.text)}</span><span class="qz-mark"></span></button>`;
  const sourcesHtml = (question) => (question.sources ?? []).map((s) => (s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${escapeHtml(s.label)}</a>` : `<span>${escapeHtml(s.label)}</span>`)).join('');

  function questionHtml(question, options, { topicLabel = '' } = {}) {
    return `<article class="qz-question${question.image ? ' has-picture' : ''}">
      ${question.image ? pictureHtml(question.image) : ''}
      <div class="qz-ask">
        ${topicLabel ? `<p class="qz-topic-name">${escapeHtml(topicLabel)}</p>` : ''}
        <h2 class="qz-prompt" tabindex="-1">${escapeHtml(question.prompt)}</h2>
        ${question.arabic ? `<p class="qz-arabic o-arabic" dir="rtl" lang="ar">${escapeHtml(question.arabic.text)}</p>` : ''}
        ${question.audio ? playHtml : ''}
        <div class="qz-options">${options.map(optionHtml).join('')}</div>
      </div></article>`;
  }

  function markOptions(question, picked) {
    root.querySelectorAll('.qz-option').forEach((button) => {
      const right = button.dataset.option === question.answer;
      const chosen = button.dataset.option === picked;
      button.disabled = true;
      button.classList.toggle('is-right', right);
      button.classList.toggle('is-wrong', chosen && !right);
      button.querySelector('.qz-mark').innerHTML = right ? `${ICONS.right}<span class="qz-sr">Right answer</span>` : chosen ? `${ICONS.wrong}<span class="qz-sr">Your answer</span>` : '';
    });
  }

  /** The ayah as a clue. The lock screen doesn't name the surah: that is the question. */
  const QUESTION = { title: 'Which surah is this?', album: 'Quiz', artwork: (refresh) => pictureOr(LISTENING_PICTURE, refresh) };
  const fileOf = ({ surah, ayah }) => ayahAudioUrl(currentReciter().id, surah, ayah);
  function ayahPlayer(button, sound) {
    let answered = false;
    const { surah, ayah } = sound;
    const about = () => (answered ? { surah, ayah, artist: currentReciter().name, album: 'Quiz' } : { ...QUESTION, artist: currentReciter().name });
    const words = { loading: 'Loading the ayah', playing: 'Playing', '': 'Play it again' };
    const show = (state, text = words[state]) => {
      button.dataset.state = state || 'ready';
      button.querySelector('.qz-play-icon').innerHTML = state === 'playing' ? ICONS.stop : ICONS.play;
      button.querySelector('.qz-play-label').textContent = text;
    };
    const player = createPlayer({
      signal: ctx.signal,
      onState: (key, state) => (state === 'paused' ? player.stop() : show(state)),
      onFail: () => show('failed', 'It did not load. Try again'),
    });
    const toggle = () => {
      if (player.key) return player.stop();
      stopPlayback();
      return player.play('ayah', fileOf(sound), { about, otherSource: otherSourceUrl });
    };
    button.addEventListener('click', toggle);
    return {
      play: toggle,
      stop: () => player.stop(),
      answered() {
        answered = true;
        player.describe(about());
      },
    };
  }

  function bindPicture(question, { button = $('.qz-picture'), onOpen, onClose } = {}) {
    if (!button) return;
    loadViewer().catch(() => {});
    button.addEventListener('click', async () => {
      onOpen?.();
      try {
        const { openPicture } = await loadViewer();
        await openPicture({ from: button.querySelector('img'), full: question.image.full, alt: question.image.alt });
      } catch {
        // No connection to fetch the viewer with: the picture stays as it is.
      }
      onClose?.();
    });
  }

  // ---- A set of questions, one after another -------------------------------------------------------
  // `path` is where the set lives: half done, it is kept under it, so leaving or a reload loses nothing.
  const leftOpen = (path) => {
    const set = saved.open[`${saved.age} ${path}`];
    if (set?.day !== dayKey() || !Array.isArray(set.ids) || !Array.isArray(set.picks)) return null;
    const questions = set.ids.map(byId);
    return questions.length && questions.every(Boolean) ? { questions, picks: set.picks } : null;
  };

  function playSet(questions, { title, kind, again, path = '', picks = [] }) {
    if (!questions.length) return empty(title, kind);
    ctx.setTitle(title, plural(questions.length, 'question'));
    explain(questions);
    // The day and the age it was begun for, which may have changed by the time it is finished.
    const day = dayKey();
    const { age } = saved;
    const answers = picks.map((pick, i) => ({ id: questions[i].id, pick, right: pick === questions[i].answer }));
    const mixedTopics = kind !== 'topic' && kind !== 'listen';
    const trail = (at) => questions.map((_, i) => star(answers[i] ? (answers[i].right ? 'is-lit' : 'is-missed') : i === at ? 'is-now' : '')).join('');

    const ask = (at) => {
      const question = questions[at];
      const options = displayOptions(question, { most: saved.age === 'little' ? 3 : 4 });
      let sound = null;
      const answer = (id) => {
        if (answers[at] || !options.some((o) => o.id === id)) return;
        const right = id === question.answer;
        answers[at] = { id: question.id, pick: id, right };
        if (path) saved.open[`${age} ${path}`] = { day, ids: questions.map((q) => q.id), picks: answers.map((a) => a.pick) };
        if (kind === 'daily' && at === questions.length - 1) countDay();
        remember(question, right);
        markOptions(question, id);
        changedAt = performance.now();
        sound?.answered();
        $('.qz-trail').innerHTML = trail(at);
        const last = at === questions.length - 1;
        const sheet = $('.qz-sheet');
        const room = () => { root.firstElementChild.style.paddingBottom = `${sheet.offsetHeight + 24}px`; };
        sheet.classList.add(right ? 'is-right' : 'is-wrong');
        sheet.innerHTML = `<div class="qz-sheet-in">
          <div class="qz-sheet-text" role="status"><h3>${right ? 'That’s right' : `Not quite. It’s <span>${escapeHtml(question.options.find((o) => o.id === question.answer).text)}</span>`}</h3><p class="qz-why">${question.explain ? escapeHtml(question.explain) : ''}</p></div>
          <p class="qz-sources"><span class="qz-sr">Source: </span><span class="qz-from">${sourcesHtml(question)}</span></p>
          <button class="qz-next" type="button">${last ? 'See how you did' : 'Next question'}</button></div>`;
        sheet.hidden = false;
        // Room underneath, so the options can still be scrolled clear of the sheet.
        room();
        if (!question.explain) {
          explain([question]).then(() => {
            if (!sheet.isConnected) return;
            sheet.querySelector('.qz-why').textContent = whyText(question);
            sheet.querySelector('.qz-from').innerHTML = sourcesHtml(question);
            room();
          });
        }
        $('.qz-next').addEventListener('click', (event) => { if (!tooSoon(event)) next(at); });
        $('.qz-next').focus({ preventScroll: true });
      };
      show(`<div class="qz-top"><div class="qz-trail" aria-hidden="true">${trail(at)}</div><p class="qz-count">${at + 1}<span> of ${questions.length}</span></p></div>
        <p class="qz-offline o-note" hidden>You’re offline. You can finish this set, but pictures and sound may not load.</p>
        ${questionHtml(question, options, { topicLabel: mixedTopics ? topicOf(question.topic).name : '' })}
        <div class="qz-sheet" hidden></div>`, {
        stop: () => sound?.stop(),
        key: (key) => {
          const n = '1234'.indexOf(key) + 1 || 'abcd'.indexOf(key.toLowerCase()) + 1;
          if (n && options[n - 1]) answer(options[n - 1].id);
        },
      });
      root.querySelectorAll('.qz-option').forEach((button) => button.addEventListener('click', (event) => { if (!tooSoon(event)) answer(button.dataset.option); }));
      bindPicture(question);
      connection(ctx.online?.() ?? true);
      if (question.audio) sound = ayahPlayer($('.qz-play'), question.audio);
      warm(questions.slice(at, at + 3).filter((each) => each.audio).map((each) => fileOf(each.audio)));
      if (at) $('.qz-prompt').focus({ preventScroll: true });
      const upcoming = questions[at + 1]?.image;
      if (upcoming) new Image().src = upcoming.src;
    };
    // With the last answer, so the day's star is there even if the results are never looked at.
    const countDay = () => {
      saved.daily[day] = { ...saved.daily[day], [age]: { score: answers.filter((a) => a.right).length, ids: answers.map((a) => a.id), picks: answers.map((a) => a.pick) } };
      // A year of days is plenty for the streak.
      for (const key of Object.keys(saved.daily)) if (dayNumber(dayKey()) - dayNumber(key) > 370) delete saved.daily[key];
    };
    const next = (at) => {
      if (at + 1 < questions.length) return ask(at + 1);
      delete saved.open[`${age} ${path}`];
      save(saved);
      return results(questions, answers, { title, kind, again });
    };
    if (answers.length < questions.length) ask(answers.length);
    else next(questions.length - 1);
    return undefined;
  }

  const NOTHING = {
    review: ['Nothing to try again', 'When you miss a question for this age, it waits here until you get it right.'],
    clock: ['Time’s up', 'No answers this time. Have another go when you’re ready.'],
  };
  function empty(title, kind, again) {
    const [heading, line] = NOTHING[kind] ?? ['No questions here yet', 'Try another topic, or another age group.'];
    ctx.setTitle(title, 'Quiz');
    show(`<div class="qz-empty">${star('is-lit')}<h2 tabindex="-1">${heading}</h2>
      <p>${line}</p>
      <div class="qz-result-actions">${again ? '<button class="qz-next" type="button" data-act="again">Play again</button>' : ''}
        <button class="${again ? 'qz-quiet' : 'qz-next'}" type="button" data-act="home">Back to the quiz</button></div></div>`);
    $('[data-act="again"]')?.addEventListener('click', again);
    $('[data-act="home"]').addEventListener('click', () => ctx.navigate('', { replace: true }));
    $('h2').focus({ preventScroll: true });
  }

  // ---- How it went ---------------------------------------------------------------------------------
  const praise = (score, total, kind) => {
    const share = score / total;
    if (share === 1) return ['Every one right', 'Masha’Allah. Keep what you know by sharing it with someone.'];
    if (share >= 0.7) return ['Well done', 'You know this well. Have a look at what you missed.'];
    // Today's five are played once; everything else can be played again.
    const then = kind === 'daily' ? 'Read the answers below. Five new questions tomorrow, insha’Allah.' : 'Read the answers below, then try once more.';
    return [share >= 0.4 ? 'Good effort' : 'Every try teaches you something', then];
  };
  // The clue comes with the answer: "Which surah is this ayah from?" says nothing without its ayah.
  const clueHtml = (question) => `${question.image ? pictureHtml(question.image) : ''}
      ${question.arabic ? `<p class="qz-arabic o-arabic" dir="rtl" lang="ar">${escapeHtml(question.arabic.text)}</p>` : ''}
      ${question.audio ? playHtml : ''}`;
  const recapHtml = (questions, answers) => questions.map((question, i) => {
    const pick = question.options.find((o) => o.id === answers[i]?.pick);
    const right = question.options.find((o) => o.id === question.answer);
    return `<details class="qz-recap ${answers[i]?.right ? 'is-right' : 'is-wrong'}"><summary><span class="qz-mark">${answers[i]?.right ? ICONS.right : ICONS.wrong}<span class="qz-sr">${answers[i]?.right ? 'Right:' : 'Missed:'}</span></span><span>${escapeHtml(question.prompt)}</span></summary>
      <div>${clueHtml(question)}<p><strong>${escapeHtml(right.text)}</strong></p>${pick && pick !== right ? `<p class="qz-you">You chose ${escapeHtml(pick.text)}.</p>` : ''}<p>${escapeHtml(whyText(question))}</p><p class="qz-sources">${sourcesHtml(question)}</p></div></details>`;
  }).join('');
  /** The answers under a score, with their clues at work. Gives back what stops their sound. */
  function drawRecaps(questions, answers) {
    $('.qz-recaps').innerHTML = `<h2>Answers</h2>${recapHtml(questions, answers)}`;
    const players = [];
    root.querySelectorAll('.qz-recap').forEach((recap, i) => {
      if (questions[i].image) bindPicture(questions[i], { button: recap.querySelector('.qz-picture') });
      const button = recap.querySelector('.qz-play');
      if (!button) return;
      // One at a time.
      button.addEventListener('click', () => players.forEach((other) => { if (other.button !== button && other.button.dataset.state === 'playing') other.button.click(); }));
      players.push({ button, sound: ayahPlayer(button, questions[i].audio) });
    });
    return () => players.forEach(({ sound }) => sound.stop());
  }

  function results(questions, answers, { title, kind, again, note = '' }) {
    const score = answers.filter((a) => a.right).length;
    const missed = questions.filter((_, i) => !answers[i].right);
    const [heading, line] = praise(score, questions.length, kind);
    ctx.setTitle(title, kind === 'daily' ? 'Today’s five' : 'How you did');
    show(`<section class="qz-result">
        <div class="qz-score-stars" aria-hidden="true">${answers.map((a, i) => `<span style="--i:${i}">${star(a.right ? 'is-lit' : 'is-missed')}</span>`).join('')}</div>
        <p class="qz-score"><strong>${score}</strong> of ${questions.length}</p>
        <h2 tabindex="-1">${heading}</h2><p>${note || line}</p>
        <div class="qz-result-actions">
          ${missed.length && kind !== 'daily' ? `<button class="qz-next" type="button" data-act="missed">Try the ${missed.length === 1 ? 'one' : missed.length} you missed</button>` : ''}
          ${again ? `<button class="${missed.length ? 'qz-quiet' : 'qz-next'}" type="button" data-act="again">Play again</button>` : ''}
          <button class="${again ? 'qz-quiet' : 'qz-next'}" type="button" data-act="home">${kind === 'daily' ? 'Practise a topic' : 'Back to the quiz'}</button>
        </div></section>
      <section class="qz-recaps"></section>`);
    const mine = screen;
    if (questions.every((q) => q.explain)) mine.stop = drawRecaps(questions, answers);
    else explain(questions).then(() => { if (screen === mine) mine.stop = drawRecaps(questions, answers); });
    root.querySelectorAll('[data-act]').forEach((button) => button.addEventListener('click', () => {
      if (button.dataset.act === 'home') ctx.navigate('', { replace: true });
      else if (button.dataset.act === 'again') again();
      else playSet(shuffled(missed), { title, kind: 'review', again: null });
    }));
    $('.qz-result h2').focus({ preventScroll: true });
  }

  // ---- The ways to play ----------------------------------------------------------------------------
  /** A set for `path`: the one left half way there today, or a new one from `choose`. */
  const begin = (path, choose, options) => {
    const left = leftOpen(path);
    return playSet(left?.questions ?? choose(), { ...options, path, picks: left?.picks });
  };
  function daily() {
    const done = saved.daily[dayKey()]?.[saved.age];
    if (done && done.ids.every(byId)) {
      const questions = done.ids.map(byId);
      return results(questions, questions.map((q, i) => ({ id: q.id, pick: done.picks[i], right: done.picks[i] === q.answer })), { title: 'Today’s five', kind: 'daily', note: 'Five new questions tomorrow, insha’Allah.' });
    }
    return begin('daily', () => dailyQuestions(bank, saved.age), { title: 'Today’s five', kind: 'daily' });
  }

  function practice(id) {
    const topic = topicOf(id);
    if (!topic) return home();
    const start = () => begin(`topic/${id}`, () => selectQuestions(bank, { topic: id, age: saved.age, count: PRACTICE_COUNT, history: saved.history, filter: (q) => !q.audio }), { title: topic.name, kind: 'topic', again: start });
    return start();
  }

  function listenRound() {
    const start = () => begin('listen', () => selectQuestions(bank, { age: saved.age, count: 6, history: saved.history, filter: (q) => Boolean(q.audio) }), { title: 'Listen', kind: 'listen', again: start });
    start();
  }

  function review() {
    begin('review', () => shuffled(missedNow()).slice(0, PRACTICE_COUNT), { title: 'Try again', kind: 'review' });
  }

  function clock() {
    ctx.setTitle('Beat the clock', `${CLOCK_SECONDS} seconds`);
    // Questions to read at a glance: a long one would only test reading speed.
    const quick = (q) => !q.audio && !q.arabic && q.prompt.length <= 90;
    const questions = selectQuestions(bank, { age: saved.age, count: 60, filter: quick });
    const answers = [];
    let left = CLOCK_SECONDS * 1000;
    let from = 0;
    let frame = 0;
    let over = false;
    let turn = 0;
    let viewing = false;
    let warned = false;
    const say = (text) => { $('.qz-clock-says').textContent = text; };
    const running = () => from > 0;
    const pause = () => {
      if (!running()) return;
      left -= performance.now() - from;
      from = 0;
      cancelAnimationFrame(frame);
    };
    const resume = () => {
      if (over || viewing || running() || document.hidden) return;
      from = performance.now();
      tick();
    };
    const tick = () => {
      const now = Math.max(0, left - (performance.now() - from));
      const bar = $('.qz-clock-bar i');
      if (bar) {
        bar.style.transform = `scaleX(${now / (CLOCK_SECONDS * 1000)})`;
        $('.qz-clock-left').textContent = Math.ceil(now / 1000);
        $('.qz-clock').classList.toggle('is-low', now < 10000);
        if (now < 10000 && !warned) {
          warned = true;
          say('10 seconds left');
        }
      }
      if (now <= 0) return finish();
      frame = requestAnimationFrame(tick);
      return undefined;
    };
    const finish = () => {
      over = true;
      clearTimeout(turn);
      const score = answers.filter((a) => a.right).length;
      const key = `clock-${saved.age}`;
      const before = saved.best[key] ?? 0;
      if (score > before) saved.best[key] = score;
      save(saved);
      if (!answers.length) return empty('Beat the clock', 'clock', clock);
      return results(questions.slice(0, answers.length), answers, { title: 'Beat the clock', kind: 'clock', again: clock, note: score > before ? (before ? `A new best. It was ${before}.` : 'That is your first score to beat.') : `Your best is ${before}.` });
    };
    const ask = (at) => {
      if (over) return;
      if (at >= questions.length) {
        pause();
        finish();
        return;
      }
      const question = questions[at];
      const options = displayOptions(question, { most: saved.age === 'little' ? 3 : 4 });
      $('.qz-stage').innerHTML = questionHtml(question, options);
      const answer = (id) => {
        if (over || answers[at] || !options.some((o) => o.id === id)) return;
        const right = id === question.answer;
        answers[at] = { id: question.id, pick: id, right };
        remember(question, right);
        markOptions(question, id);
        say(right ? 'Right' : `Not quite. It’s ${question.options.find((o) => o.id === question.answer).text}`);
        $('.qz-clock-score').innerHTML = `${star(right ? 'is-lit' : '')}${answers.filter((a) => a.right).length}`;
        // The clock waits while the right answer is shown, so a miss still teaches and costs no time.
        pause();
        turn = setTimeout(() => { ask(at + 1); resume(); }, right ? 450 : 1500);
      };
      screen.key = (key) => {
        const n = '1234'.indexOf(key) + 1 || 'abcd'.indexOf(key.toLowerCase()) + 1;
        if (n && options[n - 1]) answer(options[n - 1].id);
      };
      root.querySelectorAll('.qz-option').forEach((button) => button.addEventListener('click', () => answer(button.dataset.option)));
      bindPicture(question, {
        onOpen: () => { viewing = true; pause(); },
        onClose: () => { viewing = false; if (!answers[at]) resume(); },
      });
      // The button that had focus has gone with its question.
      if (at) $('.qz-prompt').focus({ preventScroll: true });
    };
    const visibility = () => {
      if (document.hidden) pause();
      else if (!answers[answers.length - 1] || $('.qz-option:not(:disabled)')) resume();
    };
    document.addEventListener('visibilitychange', visibility);
    show(`<div class="qz-clock"><span class="qz-clock-left" role="timer" aria-label="Seconds left">${CLOCK_SECONDS}</span><span class="qz-clock-bar"><i></i></span><span class="qz-clock-score" aria-label="Right answers">${star()}0</span></div><p class="qz-sr qz-clock-says" role="status"></p><div class="qz-stage"></div>`, {
      stop: () => {
        over = true;
        clearTimeout(turn);
        cancelAnimationFrame(frame);
        document.removeEventListener('visibilitychange', visibility);
      },
    });
    ask(0);
    resume();
  }

  function match() {
    ctx.setTitle('Match pairs', 'Surahs and what they mean');
    const size = saved.age === 'little' ? 4 : 5;
    const all = pairsFor(bank, saved.age, size * MATCH_ROUNDS);
    const rounds = Math.floor(all.length / size);
    let misses = 0;
    const round = (at) => {
      if (at >= rounds) {
        const key = `match-${saved.age}`;
        const before = saved.best[key];
        if (before === undefined || misses < before) saved.best[key] = misses;
        save(saved);
        show(`<section class="qz-result"><div class="qz-score-stars" aria-hidden="true">${Array.from({ length: rounds }, (_, i) => `<span style="--i:${i * 3}">${star('is-lit')}</span>`).join('')}</div>
          <p class="qz-score"><strong>${rounds * size}</strong> pairs</p><h2 tabindex="-1">${misses ? `Done, with ${plural(misses, 'miss', 'misses')}` : 'Done without a miss'}</h2>
          <p>${before === undefined ? 'Play again and see if you can miss fewer.' : misses < before ? `Your best so far. It was ${before}.` : `Your best is ${plural(before, 'miss', 'misses')}.`}</p>
          <div class="qz-result-actions"><button class="qz-next" type="button" data-act="again">Play again</button><button class="qz-quiet" type="button" data-act="home">Back to the quiz</button></div></section>`);
        $('[data-act="again"]').addEventListener('click', match);
        $('[data-act="home"]').addEventListener('click', () => ctx.navigate('', { replace: true }));
        $('.qz-result h2').focus({ preventScroll: true });
        return;
      }
      const pairs = all.slice(at * size, (at + 1) * size);
      const column = (side) => shuffled(pairs).map((pair) => `<button class="qz-tile" type="button" data-side="${side}" data-id="${pair.id}" aria-pressed="false">${escapeHtml(pair[side])}<span class="qz-mark"></span></button>`).join('');
      show(`<div class="qz-top"><div class="qz-trail" aria-hidden="true">${Array.from({ length: rounds }, (_, i) => star(i < at ? 'is-lit' : i === at ? 'is-now' : '')).join('')}</div><p class="qz-count">Round ${at + 1}<span> of ${rounds}</span></p></div>
        <h2 class="qz-prompt" tabindex="-1">Tap a surah, then what its name means.</h2>
        <div class="qz-match"><div>${column('left')}</div><div>${column('right')}</div></div><p class="qz-sr" role="status"></p>`);
      if (at) $('.qz-prompt').focus({ preventScroll: true });
      let chosen = null;
      let found = 0;
      let timer = 0;
      screen.stop = () => clearTimeout(timer);
      root.querySelectorAll('.qz-tile').forEach((tile) => tile.addEventListener('click', () => {
        if (!chosen || chosen.dataset.side === tile.dataset.side) {
          chosen?.setAttribute('aria-pressed', 'false');
          chosen = chosen === tile ? null : tile;
          chosen?.setAttribute('aria-pressed', 'true');
          return;
        }
        const pair = [chosen, tile];
        chosen.setAttribute('aria-pressed', 'false');
        chosen = null;
        if (pair[0].dataset.id === pair[1].dataset.id) {
          for (const one of pair) {
            one.classList.add('is-found');
            one.disabled = true;
            one.querySelector('.qz-mark').innerHTML = ICONS.right;
          }
          // A found pair can't hold focus, so it goes on to the next surah still to be matched.
          $('.qz-tile[data-side="left"]:not(:disabled)')?.focus({ preventScroll: true });
          found += 1;
          $('[role="status"]').textContent = 'A pair';
          if (found === size) timer = setTimeout(() => round(at + 1), 650);
        } else {
          misses += 1;
          $('[role="status"]').textContent = 'Not a pair';
          for (const one of pair) {
            one.classList.remove('is-miss');
            void one.offsetWidth;
            one.classList.add('is-miss');
          }
        }
      }));
    };
    round(0);
  }

  // ---- Wiring --------------------------------------------------------------------------------------
  const connection = (online) => { const note = $('.qz-offline'); if (note) note.hidden = online; };
  ctx.onConnection?.(connection);
  listen(window, RESTORED, () => {
    restore();
    go(ctx.route.parts);
  });
  listen(document, 'keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.('input, dialog')) return;
    screen.key?.(event.key);
  });

  const SCREENS = { daily, clock, match, listen: listenRound, review };
  const go = (parts = []) => {
    if (parts[0] === 'topic') return practice(parts[1]);
    return (SCREENS[parts[0]] ?? home)();
  };
  go(ctx.route.parts);
  return {
    onRoute: (route) => { if (!viewer?.pictureTookBack()) go(route.parts); },
    unmount: () => screen.stop?.(),
  };
}
