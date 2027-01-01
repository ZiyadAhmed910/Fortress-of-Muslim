// The smart board only: a teacher shows the questions, the class guesses out loud, and the teacher
// shows the answer. Nobody joins, so there is no room, no code and nothing to delete. What to ask is
// in this page's address, so a link on a slide opens the same kind of quiz every time.
import { OWN_WHY, saw, seen } from './common.js';
import { screenView } from './screen-view.js';

const byId = (id) => document.getElementById(id);
const dock = byId('dock');
const view = screenView(byId('stage'), { tap: true });
const query = new URLSearchParams(location.search);
const secs = [10, 20, 30, 45].includes(Number(query.get('secs'))) ? Number(query.get('secs')) : 0;
const settings = { topics: (query.get('topics') ?? '').split(',').filter(Boolean), age: query.get('age') ?? 'any', count: Number(query.get('count')) || 10 };

// A teacher's own quiz: one of this browser's, or one somebody shared.
const mine = query.get('own');
const share = query.get('quiz');
const written = Boolean(mine || share);
if (written) Object.assign(settings, { order: query.get('order') === 'mixed' ? 'mixed' : 'mine', extra: [3, 5, 10].includes(Number(query.get('extra'))) ? Number(query.get('extra')) : 0 });
const setup = written ? `/class/teach?${new URLSearchParams(share ? { quiz: share } : { own: mine })}` : '/class/teach';

const ICON = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  setup: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
};

let questions = [];
let step = 0; // two for each question: asking, then answered
let picked = null;
let pictures = []; // held on to, so that they show even if the connection goes
let movedAt = 0;

// A page reloaded in the middle of a lesson goes back to the question it was on. Opened again from
// the set up page, it starts a new quiz.
const PLACE = 'classPlace';
const keep = () => { try { sessionStorage.setItem(PLACE, JSON.stringify({ for: location.search, questions, step })); } catch { /* private browsing */ } };
function resume() {
  if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') return false;
  try {
    const place = JSON.parse(sessionStorage.getItem(PLACE) ?? 'null');
    if (place?.for !== location.search || !place.questions.length || place.step >= place.questions.length * 2) return false;
    ({ questions, step } = place);
    return true;
  } catch { return false; }
}

function draw() {
  keep();
  const last = questions.length * 2;
  const index = Math.floor(step / 2);
  const q = questions[index];
  const answered = step % 2 === 1;
  const common = { solo: true, n: index + 1, total: questions.length, q };
  if (step >= last) view.draw({ solo: true, phase: 'final' });
  else if (answered) view.draw({ ...common, phase: 'closed', picked });
  else {
    const span = secs * 1000 * (q.long ? 2 : 1);
    if (!q.own) saw(q.id);
    view.draw({ ...common, phase: 'open', left: span, span });
  }
  const main = step >= last ? 'Play again' : !answered ? 'Show the answer' : index + 1 === questions.length ? 'Finish' : 'Next question';
  dock.innerHTML = `<a href="${setup}" aria-label="Set up">${ICON.setup}<span class="word">Set up</span></a>
    <button data-do="back" aria-label="Back"${step ? '' : ' disabled'}>${ICON.back}<span class="word">Back</span></button>
    <button class="main" data-do="next">${main}</button>
    ${document.fullscreenEnabled ? `<button data-do="full" aria-label="Full screen">${ICON.full}</button>` : ''}`;
}

async function load() {
  view.waiting('Getting the questions', '');
  dock.innerHTML = '';
  let error = '';
  const from = share ? { share } : mine ? { ...(await import('./own-store.js').then((own) => own.who(), () => null)), quiz: mine } : null;
  if (mine && !share && !from.key) { refused('key'); return; }
  try {
    const reply = await fetch('/class/api/questions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ settings, seen: seen(), ...(from ? { own: from } : {}) }) });
    ({ questions, error } = await reply.json());
  } catch { questions = []; }
  if (written && !questions?.length) { refused(error ?? (questions ? 'no questions' : 'offline')); return; }
  if (!questions?.length) {
    view.waiting('The questions could not be loaded', 'Check the connection, then try again.');
    dock.innerHTML = `<a href="/class/teach">${ICON.setup}Set up</a><button class="main" data-do="again">Try again</button>`;
    return;
  }
  step = 0;
  picked = null;
  getPictures();
  draw();
}

/** The teacher's quiz cannot be shown: says why, and goes where that is put right. */
function refused(error) {
  questions = [];
  view.waiting(...(OWN_WHY[error] ?? OWN_WHY.offline));
  const again = !['gone', 'paused', 'key', 'old', 'no questions'].includes(error);
  dock.innerHTML = `<a href="${setup}">${ICON.setup}Set up</a>${again ? '<button class="main" data-do="again">Try again</button>' : '<a class="main" href="/class/my">My quizzes</a>'}`;
}

function getPictures() {
  pictures = questions.filter((q) => q.image).map((q) => Object.assign(new Image(), { src: `/${q.image.src.replace(/^\/+/, '')}` }));
}

/** Whether to move on. A second tap within a moment is a double tap, and would skip the answer. */
function moving() {
  const now = performance.now();
  if (now - movedAt < 700) return false;
  movedAt = now;
  return true;
}

const actions = {
  next() {
    if (!questions.length || !moving()) return;
    if (step >= questions.length * 2) { load(); return; }
    step += 1;
    if (step % 2 === 0) picked = null;
    draw();
  },
  back() { if (step) { step -= 1; picked = null; draw(); } },
  again: load,
  full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  },
};

document.addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (!button) return;
  // Someone who came up to the board and tapped an answer.
  if (button.dataset.pick) { if (!moving()) return; picked = Number(button.dataset.pick); step += 1; draw(); return; }
  actions[button.dataset.do]?.();
});
document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (event.key === ' ' && event.target.closest?.('button, a')) return;
  if ([' ', 'ArrowRight', 'PageDown'].includes(event.key)) { event.preventDefault(); actions.next(); }
  if (['ArrowLeft', 'PageUp'].includes(event.key)) { event.preventDefault(); actions.back(); }
});

const stayAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
stayAwake();
document.addEventListener('visibilitychange', () => { if (!document.hidden) stayAwake(); });

if (resume()) { getPictures(); draw(); } else load();
