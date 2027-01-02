// A teacher's own quizzes: /class/my, and /class/quiz/<share> as another teacher sees one. What is
// saved and how is in my-store.js; this file draws the screens and answers the buttons.
import { esc } from './common.js';
import { ask, askMine, forgetHere, fromAddress, privateLink, shareLink, who } from './own-store.js';
import { face, preview } from './my-board.js';
import { ayahs, bank, banked, shown, surahs } from './my-sets.js';
import * as store from './my-store.js';
import { MAX, blank, books, changed, copyOf, needs, question, ready, saved, shelf, waiting } from './my-store.js';
import { readList, trouble } from './paste.js';
import { qrSvg } from './qr.js';

const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const snack = document.getElementById('snack');
const board = document.getElementById('board');
const line = document.getElementById('state');
const $ = (query, from = app) => from.querySelector(query);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const wide = matchMedia('(min-width:1080px)');
const SHARE = /^\/class\/quiz\/([a-z2-9]{20})\/?$/.exec(location.pathname)?.[1];

const draw24 = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  back: draw24('<path d="M15 5l-7 7 7 7"/>'), up: draw24('<path d="M6 15l6-6 6 6"/>'), down: draw24('<path d="M6 9l6 6 6-6"/>'),
  dots: draw24('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>'),
  pen: draw24('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'), paste: draw24('<path d="M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12h8M8 16h5"/>'),
  pick: draw24('<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8"/>'),
  key: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4.5"/><path d="M11.5 11.5L20 3M16 7l3 3"/></svg>',
};

/** What went wrong, for a teacher. */
const WHY = {
  offline: 'That did not work. Check your connection and try again.',
  slow: 'That was tried many times just now. Wait a few minutes and try again.',
  full: 'Today\'s space for quizzes is used up for everyone. Try again tomorrow.',
  gone: 'This quiz is not there any more.',
  paused: 'This link is paused, because someone reported the quiz. It opens again if we find nothing wrong.',
  'too many': `You have reached the most: ${MAX.quizzes} quizzes, with ${MAX.questions} questions each.`,
  old: 'Your link was changed. Open the new one, or make a copy of your quizzes.',
  key: 'Your link does not open these quizzes any more.',
};
const why = (error) => WHY[error] ?? 'That did not work. Try again in a minute.';

/** How long ago, in the words people use. */
function ago(at) {
  const mins = Math.floor((Date.now() - at) / 60000);
  const midnight = new Date().setHours(0, 0, 0, 0);
  const days = Math.ceil((midnight - at) / 86400000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins} minutes ago`;
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return 'last week';
  if (days < 56) return `${Math.floor(days / 7)} weeks ago`;
  return `on ${dated(at)}`;
}
const dated = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// ---------------------------------------------------------------- moving about

// Screens are #<name>-<quiz>-<question>, so that Back works. None can look like a private link.
const S = { view: '', id: '', qid: '', moving: false, tried: false, welcome: true, seeing: { answered: false, chosen: null }, after: null, surah: 112, ayah: 1 };
const paste = { text: '', choices: [], dropped: new Set() };
const picking = { from: 'site', topic: '', find: '', most: 40, picked: new Map() };
/** The other kind's answers, while a question is tried as "True or false" and back. */
const held = new Map();

const at = () => { const [view = '', id = '', n = ''] = location.hash.slice(1).split('-'); return { view: views[view] ? view : 'list', id, n: Number(n) || 1 }; };
const book = () => books.get(S.id);
const quiz = () => book()?.quiz;
const current = () => quiz().qs.find((x) => x.id === S.qid);
const place = () => quiz().qs.findIndex((x) => x.id === S.qid);
const QUIZ = ['quiz', 'edit', 'see', 'paste', 'pick', 'share'];

/** Quizzes made on the server while Back still knows them by the name they had here. */
const renames = new Map();
let returned = null;
/**
 * Opens a screen. `how`: 'over' takes the place of this one; 'back' returns to it where it is the one
 * before this, so that Back never passes the same screen twice.
 */
function go(to, how = '') {
  hush();
  const address = to === 'list' ? location.pathname : `#${to}`;
  const here = location.hash || location.pathname;
  if (address === here) return draw();
  const { prev } = history.state ?? {};
  if (how === 'back' && prev && [...renames].reduce((text, [old, id]) => text.replace(old, id), prev) === address) {
    return new Promise((done) => { returned = done; history.back(); });
  }
  if (how === 'over') history.replaceState(history.state, '', address); else history.pushState({ prev: here }, '', address);
  return draw();
}
const over = (address) => history.replaceState(history.state, '', address);
const toQuiz = (view = 'quiz', how = '') => go(`${view}-${S.id}`, how);
const toQuestion = (view, how = '') => go(`${view}-${S.id}-${place() + 1}`, how);

let turn = 0;
let first = true;
async function draw() {
  const mine = turn += 1;
  if (renames.has(at().id)) over(location.hash.replace(at().id, renames.get(at().id)));
  const { view, id, n } = at();
  const from = { view: S.view, id: S.id, qid: S.qid };
  if (sheet.open) sheet.close();
  // An empty question is only a place to type: leaving the editor takes it away.
  const left = books.get(from.id);
  if (left && !(['edit', 'see'].includes(view) && id === from.id) && left.quiz.qs.some(blank)) {
    left.quiz.qs = left.quiz.qs.filter((x) => !blank(x));
    if (waiting(left)) changed(left);
  }
  if (QUIZ.includes(view) && !books.has(id)) {
    app.innerHTML = '<div class="page"><p class="lead" role="status">Opening...</p></div>';
    const { error } = await store.load(id);
    if (mine !== turn) return;
    // A quiz that never had a question is not worth a word.
    if (error && id.startsWith('new')) { go('list', 'over'); return; }
    if (error) { S.view = ''; S.id = id; board.hidden = true; missing(error); return; }
  }
  if (view !== from.view || id !== from.id) S.moving = S.moving && view === 'quiz' && id === from.id;
  Object.assign(S, { view, id });
  board.hidden = view !== 'see';
  document.body.classList.toggle('boarding', view === 'see');
  if (view === 'edit' || view === 'see') {
    const list = quiz().qs;
    // Past the last question is a place for the next one.
    if (n > list.length && view === 'edit' && list.length < MAX.questions) list.push(question());
    S.qid = (list[n - 1] ?? list.at(-1))?.id ?? '';
    if (!S.qid) { await toQuiz('quiz', 'over'); return; }
    if (n !== place() + 1) over(`#${view}-${id}-${place() + 1}`);
  } else if (view === 'quiz' && !current()) S.qid = quiz().qs[0]?.id ?? '';
  state();
  views[view]();
  scrollTo(0, 0);
  const heading = $(view === 'see' ? '.ask' : 'h1', view === 'see' ? board : app);
  document.title = `${view === 'list' ? 'My quizzes' : view === 'new' ? 'Make a new quiz' : view === 'quiz' ? quiz().title : heading?.textContent || 'My quizzes'} - Fortress of Muslim`;
  // A screen reader hears where it is now. Not on arriving: the page's own title does that.
  if (!first && heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  first = false;
  // Back from a question, the list is where it was left.
  if (view === 'quiz' && from.id === id && ['edit', 'see'].includes(from.view)) $(`[data-edit="${CSS.escape(from.qid)}"]`)?.scrollIntoView({ block: 'center' });
}
addEventListener('hashchange', () => {
  // A private link pasted over the address of this very page.
  const mine = fromAddress();
  if (mine) { arrive(mine); return; }
  hush();
  const done = returned;
  returned = null;
  const drawn = draw();
  done?.(drawn);
});

/** Draws the screen again where it stands: scroll, focus and cursor stay. */
function again() {
  if (!S.view) return;
  const y = scrollY;
  const el = document.activeElement;
  const id = app.contains(el) ? el.id : '';
  const [data] = !id && app.contains(el) ? Object.entries(el.dataset) : [];
  const mark = data ? `${el.localName}${[...el.classList].map((c) => `.${c}`).join('')}[data-${data[0]}="${CSS.escape(data[1])}"]` : el?.localName === 'h1' ? 'h1' : '';
  const cursor = id && [el.selectionStart, el.selectionEnd];
  if (S.view === 'list') drawList(); else views[S.view]();
  scrollTo(0, y);
  const now = id ? document.getElementById(id) : mark ? $(mark) : null;
  if (now && mark === 'h1') now.tabIndex = -1;
  now?.focus({ preventScroll: true });
  if (cursor?.[0] != null && now?.setSelectionRange) now.setSelectionRange(...cursor);
}

/** The line at the top: whether everything is safe. */
function state() {
  const one = QUIZ.includes(S.view) ? book() : null;
  const text = !one ? '' : one.error ? store.KEPT[one.error] ?? 'Kept on this device. Not saved yet.'
    : one.busy || waiting(one) ? 'Saving...' : !one.made ? '' : one.touched ? 'Saved' : `Changed ${ago(one.quiz.changed)}`;
  if (line.textContent === text) return;
  // Read aloud only when something is wrong, not at every pause in the typing.
  line.setAttribute('aria-live', one?.error ? 'polite' : 'off');
  line.className = one?.error ? 'wait' : '';
  line.textContent = text;
}
function touch() { hush(); changed(book()); state(); }

let hiding = 0;
function hush() { clearTimeout(hiding); snack.innerHTML = ''; }
function say(text, undo) {
  clearTimeout(hiding);
  snack.innerHTML = `<span>${esc(text)}</span>${undo ? '<button>Undo</button>' : ''}`;
  if (undo) $('button', snack).onclick = () => { hush(); undo(); };
  hiding = setTimeout(hush, undo ? 9000 : 4500);
}
/** Does something to the questions, and offers to take it back. */
async function change(text, act) {
  const one = book();
  const before = copyOf(one.quiz);
  act(one.quiz);
  const after = copyOf(one.quiz);
  touch();
  await toQuiz('quiz', 'back');
  say(text, () => takeBack(one, before, after));
}
function takeBack(one, before, after) {
  store.undo(one, before, after);
  changed(one);
  if (S.id === one.id) draw();
}

store.watch((one, { news, twins, renamed }) => {
  if (renamed) renames.set(renamed, one.id);
  if (renamed && S.about === renamed) S.about = one.id;
  if (renamed && S.id === renamed) {
    S.id = one.id;
    over(location.hash.replace(renamed, one.id));
    if (S.view === 'quiz') again();
  }
  if (S.id !== one.id || !QUIZ.includes(S.view)) { if (S.view === 'list' && !one.busy) again(); return; }
  state();
  if (one.error === 'gone' && S.view === 'quiz' && !$('.lost')) again();
  if (news) arrived();
  if (twins?.length) {
    const n = one.quiz.qs.findIndex((x) => x.id === twins[0]);
    say(`Question ${n} was changed in two places, so both are here`);
  }
});
const words = (x) => JSON.stringify({ ...x, r: 0 });
/** Something came from another device while this screen was open. */
function arrived() {
  if (S.view === 'edit' || S.view === 'see') {
    if (!current()) { toQuiz('quiz', 'back').then(() => say('That question was deleted on another device')); return; }
    over(`#${S.view}-${S.id}-${place() + 1}`);
    // The boxes are left alone unless it is their own words that changed.
    if (S.view === 'edit' && S.drawn === words(current())) { $('h1').textContent = `Question ${place() + 1}`; refresh(); return; }
  }
  if (S.view !== 'paste' && S.view !== 'pick') again();
}

function open(html) {
  sheet.innerHTML = `<button class="x" aria-label="Close" data-close>&times;</button>${html}<p class="warn oops" role="alert"></p>`;
  const title = $('h2', sheet);
  title.id = 'sheet-title';
  title.tabIndex = -1;
  if (!sheet.open) sheet.showModal();
  title.focus({ preventScroll: true });
  sheet.scrollTop = 0;
}
/** Says that something failed, where the teacher is looking. */
function oops(text) { if (sheet.open) $('.oops', sheet).textContent = text; else say(text); }
const item = (action, title, text, extra = '') => `<button type="button" class="item" data-do="${action}"${extra}><b>${title}</b><small>${text}</small></button>`;
const backTo = (view, text) => `<button type="button" class="backto" data-go="${view}">${ICON.back}<span dir="auto">${text}</span></button>`;

/** One press, one request: the button rests until the answer is there. */
async function busy(button, word, act) {
  const html = button.innerHTML;
  button.disabled = true;
  if (word) button.textContent = word;
  try { return await act(); } finally { if (button.isConnected) { button.disabled = false; button.innerHTML = html; } }
}

// ---------------------------------------------------------------- the list

const views = {};
const keepCard = () => `<section class="keep">${ICON.key}<div><b>Your private link</b><p>One link opens all your quizzes on any phone or computer. There is no account, so this link is how you get back in. Your quizzes stay as long as you open one at least once a year.</p>
  <div class="pair"><button class="btn" data-do="keepit">Keep my link</button><button class="btn" data-do="other">Open on another device</button></div></div></section>`;

/** What the list shows: the server's cards, with what this page knows better put over them. */
function cards() {
  const list = (shelf.cards ?? []).filter((c) => !c.gone).map((c) => {
    const one = books.get(c.id);
    return one ? { ...c, title: one.quiz.title || c.title, by: one.quiz.by, count: one.quiz.qs.filter((x) => !blank(x)).length, ready: ready(one.quiz).length, share: one.quiz.share, late: waiting(one) && !one.busy, changed: waiting(one) ? one.quiz.changed : c.changed } : c;
  });
  // Those the server has not heard of yet, or not told us of.
  for (const one of books.values()) {
    if (list.some((c) => c.id === one.id) || (one.made ? shelf.cards?.some((c) => c.id === one.id) : !waiting(one))) continue;
    const { id, title, by, qs, share } = one.quiz;
    list.push({ id: one.id ?? id, title, by, share, count: qs.length, ready: ready(one.quiz).length, changed: one.quiz.changed, classes: 0, late: waiting(one) && !one.busy });
  }
  return list.sort((a, b) => b.changed - a.changed);
}
const gone = () => (shelf.cards ?? []).filter((c) => c.gone).sort((a, b) => b.gone - a.gone);
const cardOf = (id) => cards().find((c) => c.id === id) ?? { id, title: books.get(id)?.quiz.title ?? '', count: 0 };

function cardRow(z) {
  return `<li><button class="open" data-quiz="${esc(z.id)}"><b dir="auto">${esc(z.title)}</b><small>${plural(z.count, 'question')}${z.count > z.ready ? `, ${z.count - z.ready} not finished` : ''}${z.by ? `, <bdi>${esc(z.by)}</bdi>` : ''}</small><small>Changed ${ago(z.changed)}${z.classes ? `. Shown to ${plural(z.classes, 'class', 'classes')}` : ''}</small>${z.late ? '<small class="need">Kept on this device, not saved yet</small>' : ''}${z.paused ? '<small class="need">Someone reported it, so the shared link is paused</small>' : ''}</button>
    <div class="acts"><button class="btn use" data-use="${esc(z.id)}"${z.ready ? '' : ' disabled'}>Use in class</button><button class="btn" data-quiz="${esc(z.id)}" aria-label="Edit ${esc(z.title)}">Edit</button><button class="sq" data-more="${esc(z.id)}" aria-label="More for ${esc(z.title)}">${ICON.dots}</button></div></li>`;
}

/** Drawn again only when it says something else: a button swapped under a finger would lose the press. */
let listed = null;
function put(html) {
  if (listed?.html === html && listed.node === app.firstElementChild) return;
  app.innerHTML = html;
  listed = { html, node: app.firstElementChild };
}
function drawList() {
  const top = '<h1>My quizzes</h1><p class="lead">Write your own questions, show them to any class, and change them whenever you like.</p>';
  if (who() && shelf.role === 'old') {
    put(`<div class="page">${top}<section class="keep old">${ICON.key}<div><b>This link was changed on ${dated(shelf.since)}.</b><p>You can still copy your quizzes. The copies are yours, with a new private link.</p>
      <div class="pair"><button class="btn use" data-do="copyall">Copy my quizzes</button><button class="btn" data-do="enter">I have a link or code</button></div></div></section>
      <ul class="shelf">${cards().map((z) => `<li class="quiet"><b dir="auto">${esc(z.title)}</b><small>${plural(z.count, 'question')}${z.by ? `, <bdi>${esc(z.by)}</bdi>` : ''}</small></li>`).join('')}</ul></div>`);
    return;
  }
  if (who() && shelf.error === 'key') {
    put(`<div class="page"><h1>My quizzes</h1><p class="lead">The private link on this device does not open any quizzes. It may have been typed wrong, or everything was deleted.</p>
      <div class="make"><button class="go" data-do="enter">I have a link or code</button><button class="btn" data-do="afresh">Start with no quizzes</button></div></div>`);
    return;
  }
  const list = cards();
  const bin = gone().length;
  put(`<div class="page">${top}
    <div class="make"><button class="go" data-go="new">Make a new quiz</button><button class="btn" data-do="enter">I have a link or code</button></div>
    ${shelf.error && who() ? `<p class="warn" role="status">${shelf.error === 'offline' ? 'Your quizzes could not be opened just now. Check your connection.' : esc(why(shelf.error))} <button class="link" data-do="retry">Try again</button></p>` : ''}
    ${list.length ? `<ul class="shelf">${list.map(cardRow).join('')}</ul>`
    : who() && !shelf.cards ? (shelf.error ? '' : '<p class="empty" role="status">Opening your quizzes...</p>') : '<p class="empty">No quizzes yet. Your first one takes a few minutes.</p>'}
    ${who() ? keepCard() : ''}
    ${who() && shelf.cards ? `<div class="pair last">${bin ? `<button class="link" data-do="bin">Deleted quizzes, ${bin}</button>` : ''}<button class="link" data-do="forget">Delete everything</button></div>` : ''}</div>`);
}
views.list = () => {
  drawList();
  if (!who()) return;
  const mine = turn;
  // Changes on their way first, so that the list that comes back has them.
  Promise.all([...books.values()].filter((one) => waiting(one) && !one.error).map((one) => store.push(one))).then(store.openShelf).then(() => {
    if (mine === turn && S.view === 'list') again();
  });
};

// ---------------------------------------------------------------- a new quiz

const schoolBox = () => `<label class="switch gap"><input type="checkbox" id="school"${store.shared() ? ' checked' : ''}><span><b>This is a shared school computer</b><small>Forget my quizzes here when I close the page. My private link opens them again.</small></span></label>`;
document.addEventListener('change', (event) => { if (event.target.id === 'school') store.onShared(event.target.checked); });

views.new = () => {
  app.innerHTML = `<form class="page" id="newquiz">${backTo('list', 'My quizzes')}<h1>Make a new quiz</h1>
    <label class="field"><span>What is it about?</span><input class="in" id="title" maxlength="${MAX.title}" placeholder="For example, Ramadan week 2" enterkeyhint="next" dir="auto" autocomplete="off"></label>
    <label class="field"><span>Class or teacher <i>if you like</i></span><input class="in" id="by" maxlength="${MAX.by}" placeholder="For example, Class 4" enterkeyhint="go" dir="auto" autocomplete="off"></label>
    <p class="soft small gap">Please leave out students' names.</p>${who() ? '' : schoolBox()}
    <h2>How do you want to start?</h2><div class="items">
      ${item('start', 'Write the questions', 'One at a time, here on this screen', ' data-to="edit"')}
      ${item('start', 'Paste a list', 'From Word, Excel, a message or your notes', ' data-to="paste"')}
      ${item('start', 'Pick ready questions', 'From Fortress of Muslim, or from your other quizzes', ' data-to="pick"')}</div></form>`;
};
function start(to) {
  const one = store.newBook($('#title').value.trim() || 'My new quiz', $('#by').value.trim());
  // Back from the first question leads to the empty quiz, not to this form.
  over(`#quiz-${one.id}`);
  S.id = one.id;
  if (to === 'paste') paste.text = '';
  if (to === 'pick') picking.picked.clear();
  if (to === 'edit') addBlank(); else toQuiz(to);
}

// ---------------------------------------------------------------- one quiz

function missing(error) {
  app.innerHTML = `<div class="page">${backTo('list', 'My quizzes')}<h1>${error === 'gone' ? 'This quiz was deleted' : 'It could not be opened'}</h1><p class="lead">${error === 'gone' ? 'A deleted quiz can be brought back for 30 days.' : esc(why(error))}</p>
    ${error === 'gone' ? (who() ? '<button class="go" data-do="unbin">Bring it back</button>' : '') : '<button class="go" data-do="redraw">Try again</button>'}</div>`;
  state();
}

function row(question0, i, total) {
  const x = shown(question0);
  const need = needs(x);
  const text = `<span class="n">${i + 1}</span><span class="t"><b dir="auto">${esc(x.ask) || (x.from ? 'Opening...' : 'No question yet')}</b>${x.ar ? `<span class="arab" dir="rtl" lang="ar">${esc(x.ar)}</span>` : ''}
    ${need ? `<span class="need">${need}</span>` : `<span class="r" dir="auto">${esc(x.right)}</span>`}${x.from ? '<span class="from">From Fortress of Muslim</span>' : x.twin ? '<span class="from">Your other version. Delete the one you don\'t want.</span>' : ''}</span>${x.image ? `<img class="thumb" src="/${esc(x.image.src)}" alt="" loading="lazy">` : ''}`;
  if (S.moving) return `<li class="${x.id === S.qid ? 'on' : ''}"><span class="one">${text}</span><span class="mv"><button class="sq" data-move="${i},-1" aria-label="Move question ${i + 1} up"${i ? '' : ' disabled'}>${ICON.up}</button><button class="sq" data-move="${i},1" aria-label="Move question ${i + 1} down"${i < total - 1 ? '' : ' disabled'}>${ICON.down}</button></span></li>`;
  return `<li class="${need ? 'bad' : ''}"><button class="one" data-edit="${esc(x.id)}">${text}</button><button class="dots" data-q="${esc(x.id)}" aria-label="More for question ${i + 1}">${ICON.dots}</button></li>`;
}

views.quiz = () => {
  const one = book();
  const z = one.quiz;
  const n = z.qs.length;
  const short = n - ready(z).length;
  // Only on the first quiz of a visit, days later.
  if (S.welcome === true) S.welcome = one.made && Date.now() - z.changed > 72e6 ? S.id : '';
  const back = S.welcome === S.id && !one.touched;
  app.innerHTML = `<div class="page split"><div>${backTo('list', 'My quizzes')}
    <div class="head"><h1 class="sr">${esc(z.title)}</h1><textarea class="title" id="name" rows="1" maxlength="${MAX.title}" aria-label="Name of the quiz" dir="auto">${esc(z.title)}</textarea><button class="sq" data-more="${esc(S.id)}" aria-label="More for this quiz">${ICON.dots}</button></div>
    ${one.error === 'gone' ? '<div class="hello lost"><p>This quiz was deleted on another device.</p><button class="btn" data-do="unbin">Bring it back</button></div>' : ''}
    ${back ? `<div class="hello"><p>Welcome back. You last changed this ${ago(z.changed)}.</p></div>` : ''}
    ${z.paused ? '<p class="warn">Someone reported this quiz, so the link you shared is paused until we have looked at it. You can still change it and use it in class.</p>' : ''}
    ${S.moving ? '<div class="adds alone"><button data-do="moved">Done moving</button></div>'
    : `<div class="adds"><button data-do="write">${ICON.pen}Write a question</button><button data-go="paste">${ICON.paste}Paste a list</button><button data-go="pick">${ICON.pick}Pick ready ones</button></div>`}
    ${n ? `<ol class="qs">${z.qs.map((x, i) => row(x, i, n)).join('')}</ol>` : '<p class="empty">No questions yet. Add your first one above.</p>'}
    ${short ? `<p class="warn">${short === 1 ? '1 question is not finished. It stays here, and the class won\'t see it.' : `${short} questions are not finished. They stay here, and the class won't see them.`}</p>` : ''}
    <div class="foot2"><button class="btn" data-go="share"${n ? '' : ' disabled'}>Share</button><button class="go" data-use="${esc(S.id)}"${n > short ? '' : ' disabled'}>Use in class</button></div></div>
    ${n ? preview(current() ?? z.qs[0], Math.max(0, place()) + 1, n) : ''}</div>`;
  grow($('#name'));
  if (!banked() && z.qs.some((x) => x.from)) fill();
};
/** The words and pictures of the site's own questions, once they are here. */
const fill = () => bank().then(() => { if (S.view === 'quiz') again(); }).catch(() => {});
app.addEventListener('pointerover', (event) => {
  const li = event.target.closest('.qs li');
  if (!li || S.view !== 'quiz' || !wide.matches) return;
  const x = quiz().qs[[...li.parentNode.children].indexOf(li)];
  if (!x || x.id === S.qid || S.moving) return;
  S.qid = x.id;
  refresh();
});
const grow = CSS.supports('field-sizing', 'content') ? () => {} : (el) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 3}px`; };
function refresh() {
  const box = $('.preview');
  if (box && wide.matches && current()) box.outerHTML = preview(current(), place() + 1, quiz().qs.length);
}
wide.addEventListener?.('change', refresh);
addEventListener('resize', () => app.querySelectorAll('textarea:not(.paste)').forEach(grow));

// ---------------------------------------------------------------- writing one question

function addBlank() {
  const list = quiz().qs;
  if (!list.length || !blank(list.at(-1))) {
    if (list.length >= MAX.questions) { say(`A quiz holds up to ${MAX.questions} questions.`); return; }
    list.push(question());
  }
  S.qid = list.at(-1).id;
  S.tried = false;
  toQuestion('edit', S.view === 'edit' ? 'over' : '').then(() => $('#ask')?.focus());
}
const counter = (value, max) => (value.length > max * 0.8 ? `${max - value.length} left` : '');

function choiceFields(x) {
  const { options, marked } = store.optionsOf(x);
  const issue = store.optionIssue(x);
  return `<div class="field choices" role="group" aria-label="Options" aria-describedby="optionHint">
    <span>Options <i>Up to 5</i></span>
    <p id="optionHint" class="small ${S.tried && issue ? 'warn' : 'soft'}" role="status">${marked < 0 || S.tried ? issue : ''}</p>
    ${options.map((text, i) => `<div class="choice">
      <input class="in" id="option${i}" data-option="${i}" aria-label="Option ${i + 1}" placeholder="Option ${i + 1}" value="${esc(text)}" maxlength="${MAX.answer}" dir="auto" autocomplete="off" enterkeyhint="next">
      <button type="button" data-mark="${i}" aria-pressed="${marked === i}" aria-label="Mark option ${i + 1} correct">${marked === i ? '✓ Correct' : '○ Correct?'}</button>
      ${options.length > 2 ? `<button type="button" data-remove-option="${i}" aria-label="Remove option ${i + 1}">×</button>` : ''}
    </div>`).join('')}
    ${options.length < 5 ? '<button class="btn" type="button" data-add-option>+ Add option</button>' : ''}
    <p class="soft small">The class sees the options in mixed order.</p></div>`;
}

function keepOptionVisible() {
  const el = document.activeElement;
  if (!el?.matches('[data-option]')) return;
  const rect = el.getBoundingClientRect();
  const top = window.visualViewport?.offsetTop ?? 0;
  const height = window.visualViewport?.height ?? innerHeight;
  if (rect.bottom > top + height - 16 || rect.top < top + 64) {
    window.scrollBy(0, rect.top + rect.height / 2 - top - height / 2);
  }
}
app.addEventListener('focusin', () => requestAnimationFrame(keepOptionVisible));
window.visualViewport?.addEventListener('resize', keepOptionVisible);

views.edit = () => {
  S.drawn = words(current());
  const x = shown(current());
  const i = place();
  const total = quiz().qs.length;
  const need = S.tried ? needs(x) : '';
  const miss = (bad) => (need && bad ? ' miss" aria-invalid="true' : '');
  const hint = (word) => (need.includes(word) ? `<p class="warn" role="alert">${need}. You can also press Done and finish it later.</p>` : '');
  app.innerHTML = `<div class="page split"><div><div class="head">${backTo('quiz', 'All questions')}<button class="sq" data-q="${esc(x.id)}" aria-label="More for this question">${ICON.dots}</button></div>
    <h1>Question ${i + 1}</h1>
    ${x.from ? `<p class="soft small gap">This one is from Fortress of Muslim. If you change it, it becomes yours and says "Written by the teacher".${x.image ? ' Its picture then goes too.' : ''}</p>` : ''}
    <div class="seg" role="group" aria-label="Kind of question"><button data-kind="choice" aria-pressed="${x.kind === 'choice'}">Pick an answer</button><button data-kind="tf" aria-pressed="${x.kind === 'tf'}">True or false</button></div>
    <label class="field"><span>Question <i id="left">${counter(x.ask, MAX.ask)}</i></span><textarea class="in${miss(!x.ask.trim())}" id="ask" rows="2" maxlength="${MAX.ask}" dir="auto" enterkeyhint="next" placeholder="English, Arabic or Urdu">${esc(x.ask)}</textarea></label>${hint('question')}
    ${x.ar || S.arabic === x.id ? `<label class="field"><span>Arabic line <i>${x.ref ? `Quran ${esc(x.ref)}, copied from the site` : ''}</i></span><textarea class="in ar" id="ar" rows="1" maxlength="${MAX.ar}" dir="rtl" lang="ar"${x.ref ? ' readonly' : ''}>${esc(x.ar)}</textarea></label><button class="link" data-do="noar">Take the Arabic line away</button>`
    : '<div class="pair"><button class="btn" data-do="ayah">Add an ayah</button><button class="btn" data-do="arabic">Add an Arabic line</button></div>'}
    ${x.kind === 'tf' ? `<div class="field" role="group" aria-label="Which is right?"><span>Which is right?</span><div class="tf"><button data-tf="True" aria-pressed="${x.right === 'True'}">True</button><button data-tf="False" aria-pressed="${x.right === 'False'}">False</button></div>${hint('True or False')}</div>`
    : choiceFields(x)}
    <label class="field"><span>Shown with the answer <i id="noteleft">${x.from ? '' : counter(x.note, MAX.note) || 'if you like'}</i></span><textarea class="in" id="note" rows="2" maxlength="${MAX.note}" dir="auto" placeholder="Why it is right, and where it comes from">${esc(x.note)}</textarea></label>
    <label class="switch"><input type="checkbox" id="long"${x.long ? ' checked' : ''}><span><b>Give this one double time</b><small>For a long question, when you use a countdown.</small></span></label>
    <button class="btn full see" data-do="see">See it on the board</button>
    <div class="foot2"><button class="btn" data-go="quiz">Done</button><button class="go" data-do="nextq">${i === total - 1 ? 'Add another question' : 'Next question'}</button></div></div>
    ${preview(x, i + 1, total)}</div>`;
  app.querySelectorAll('textarea').forEach(grow);
  if (x.from && !banked()) bank().then(() => { if (S.view === 'edit' && current()?.from) again(); }).catch(() => {});
};

/** Changes the question on the screen. One from the site becomes the teacher's, words and all. */
function rewrite(fields, itsTime = false) {
  const x = current();
  if (x.from && !itsTime) {
    const { ask: asks, right, wrong, note, ar, ref } = shown(x);
    // A few of the site's notes are longer than a teacher's may be; half a sentence helps nobody.
    const fits = note.length <= MAX.note;
    Object.assign(x, { ask: asks, right, wrong: [...wrong], note: fits ? note : '', ar, ref, from: '' });
    const words = $('.page .soft.small.gap');
    if (words) words.textContent = `This one is yours now.${fits ? '' : ' The words shown with the answer were too long to keep, so write your own.'}`;
    if (!fits && !('note' in fields) && $('#note')) { $('#note').value = ''; grow($('#note')); }
  }
  Object.assign(x, fields);
  S.drawn = words(x);
  touch();
}

app.addEventListener('input', ({ target }) => {
  if (target.id === 'text') { Object.assign(paste, { text: target.value, choices: [] }); paste.dropped.clear(); found(); return; }
  if (target.id === 'find') {
    // A search goes through every topic.
    if (target.value && picking.topic) { picking.topic = ''; const every = $('[name=topic]'); if (every) every.checked = true; }
    Object.assign(picking, { find: target.value, most: 40 });
    drawPicks();
    return;
  }
  if (target.id === 'name') {
    if (target.value.includes('\n')) target.value = target.value.replace(/\n/g, ' ');
    quiz().title = target.value;
    grow(target);
    touch();
    return;
  }
  if (S.view !== 'edit') return;
  const { value } = target;
  if (target.dataset.option !== undefined) {
    const { options, marked } = store.optionsOf(shown(current()));
    options[Number(target.dataset.option)] = value;
    rewrite(store.answersOf(options, marked));
    if (S.tried || marked < 0) $('#optionHint').textContent = store.optionIssue(current());
  } else if (target.id === 'long') rewrite({ long: target.checked }, true);
  else if (['ask', 'note', 'ar'].includes(target.id)) rewrite({ [target.id]: value });
  else return;
  if (target.id === 'ask') $('#left').textContent = counter(value, MAX.ask);
  if (target.id === 'note') $('#noteleft').textContent = counter(value, MAX.note) || 'if you like';
  if (target.tagName === 'TEXTAREA') grow(target);
  if (value.trim()) {
    target.classList.remove('miss');
    target.removeAttribute('aria-invalid');
    if (current() && !needs(current())) for (const old of document.querySelectorAll('.split .warn:not(#optionHint)')) old.remove();
  }
  refresh();
});
app.addEventListener('focusout', ({ target }) => {
  // A quiz always has a name.
  if (target.id === 'name' && quiz() && !target.value.trim()) { target.value = quiz().title = book().base?.title ?? 'My new quiz'; grow(target); touch(); }
});
// A browser cuts what is pasted into a full box without a word, so the page says it.
app.addEventListener('paste', (event) => {
  const { target } = event;
  if (!(target.maxLength > 0)) return;
  const more = event.clipboardData?.getData('text') ?? '';
  if (target.value.length - (target.selectionEnd - target.selectionStart) + more.trim().length > target.maxLength) say(`Only ${target.maxLength} letters fit here, so the end was left out.`);
});
// Enter goes to the next box, so a question can be written without leaving the keyboard.
app.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing) return;
  if (event.target.id === 'name') { event.preventDefault(); event.target.blur(); return; }
  if (event.target.id === 'title') { event.preventDefault(); $('#by').focus(); return; }
  if (event.target.id === 'by') { event.preventDefault(); start('edit'); return; }
  if (S.view !== 'edit' || !event.target.matches('.in:not(#note):not(#ar)')) return;
  event.preventDefault();
  const boxes = [...app.querySelectorAll('.in:not([readonly])')];
  boxes[boxes.indexOf(event.target) + 1]?.focus();
});
app.addEventListener('submit', (event) => { event.preventDefault(); if (event.target.id === 'newquiz') start('edit'); });
sheet.addEventListener('submit', (event) => { event.preventDefault(); $('.go', sheet)?.click(); });
// A form with two boxes and no button of the kind "submit" does nothing at Enter by itself.
sheet.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing || !event.target.matches('input.in')) return;
  event.preventDefault();
  $('.go', sheet)?.click();
});

// ---------------------------------------------------------------- one question on the whole screen

views.see = () => {
  const { answered, chosen } = S.seeing;
  app.innerHTML = '';
  $('.stage', board).innerHTML = face(current(), place() + 1, quiz().qs.length, { answered, chosen, live: true });
  $('.dock', board).innerHTML = `<button data-do="write-on">${ICON.back}Back to writing</button><button class="main" data-do="flip">${answered ? 'Hide the answer' : 'Show the answer'}</button>`;
};

// ---------------------------------------------------------------- an ayah

const PAGE = 10;
async function askAyah() {
  open('<h2>Add an ayah</h2><p>The words are copied from the Quran on this site, so nobody has to type them. Tap an ayah to add it.</p><div id="quran"><p role="status">Opening...</p></div>');
  const box = $('#quran', sheet);
  try {
    const all = await surahs();
    if (!box.isConnected) return;
    box.innerHTML = `<div class="two"><label class="field"><span>Surah</span><select class="in" id="surah">${all.map((s) => `<option value="${s.n}"${s.n === S.surah ? ' selected' : ''}>${s.n}. ${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Ayah <i id="of"></i></span><input class="in" id="nth" type="number" inputmode="numeric" min="1" value="${S.ayah}"></label></div><div id="ayahs"></div>`;
    await drawAyahs();
  } catch { if (box.isConnected) box.innerHTML = `<p class="warn">${why('offline')}</p><button class="btn" data-do="ayah">Try again</button>`; }
}
async function drawAyahs() {
  const n = S.surah;
  const list = await ayahs(n);
  const box = $('#ayahs', sheet);
  if (!box || n !== S.surah) return;
  S.ayah = Math.min(Math.max(1, S.ayah || 1), list.length);
  $('#of', sheet).textContent = `1 to ${list.length}`;
  const from = S.ayah - 1;
  const some = list.slice(from, from + PAGE);
  box.innerHTML = `<div class="items">${some.map((a) => `<button class="item" data-ayah="${n}:${a.n}"${a.ar.length > MAX.ayah ? ' disabled' : ''}><small>Ayah ${a.n}${a.ar.length > MAX.ayah ? ', too long for one question' : ''}</small><b class="qtext" dir="rtl" lang="ar">${esc(a.ar)}</b><small>${esc(a.en)}</small></button>`).join('')}</div>
    ${list.length > PAGE ? `<div class="pair"><button class="btn" data-turn="${from - PAGE}"${from ? '' : ' disabled'}>Earlier ayahs</button><button class="btn" data-turn="${from + PAGE}"${from + PAGE < list.length ? '' : ' disabled'}>Later ayahs</button></div>` : ''}`;
}
sheet.addEventListener('input', ({ target }) => {
  if (target.id === 'surah') { Object.assign(S, { surah: Number(target.value), ayah: 1 }); $('#nth', sheet).value = 1; } else if (target.id === 'nth') { if (!target.value) return; S.ayah = Number(target.value); } else if (target.id === 'sure') { $('#forgetall', sheet).disabled = !target.checked; return; } else return;
  drawAyahs().catch(() => oops(why('offline')));
});

// ---------------------------------------------------------------- pasting many

views.paste = () => {
  app.innerHTML = `<div class="page">${backTo('quiz', esc(quiz().title))}<h1>Paste a list</h1>
    <ul class="how"><li><b>From Word, a message or notes:</b> put a * by each right answer.</li><li><b>From Excel or Google Sheets:</b> copy the cells. Use headings Question, A, B, C, D, E, Correct. Leave out unused options. Put the right letter in Correct. Without headings, put the right answer just after the question.</li></ul>
    <textarea class="in paste" id="text" dir="auto" aria-label="Your questions" placeholder="Paste here">${esc(paste.text)}</textarea>
    <p class="soft small gap">Please leave out students' names.</p>
    <div id="found"></div></div>`;
  found();
};
const tooLong = (x) => (x.many ? trouble(x) : x.ask.length > MAX.ask ? `The question is ${plural(x.ask.length - MAX.ask, 'letter')} too long. Make it shorter in the box above.`
  : x.all.some((a) => a.length > MAX.answer) ? `An answer has more than ${MAX.answer} letters. Make it shorter in the box above.` : '');
const read = () => readList(paste.text).map((x, i) => ({ ...x, i, ...(paste.choices[i] ? { right: paste.choices[i] } : {}) })).filter((x) => !paste.dropped.has(x.i));
const room = () => MAX.questions - quiz().qs.filter((x) => !blank(x)).length;
function found() {
  const list = read();
  const good = list.filter((x) => !tooLong(x));
  const stuck = good.filter((x) => x.all.length >= 2 && !x.right).length;
  const fit = Math.min(good.length, room());
  $('#found').innerHTML = !list.length ? '' : `<h2 role="status">${plural(list.length, 'question')} found</h2><p class="soft small under">A tick shows the correct option. Tap another to change it.</p>
    <ol class="found">${list.map((x) => { const bad = tooLong(x) || trouble(x); return `<li class="${tooLong(x) || (!x.right && x.all.length > 1) ? 'bad' : ''}"><button class="drop" data-drop="${x.i}" aria-label="Leave out: ${esc(x.ask)}">&times;</button><b dir="auto">${esc(x.ask)}</b>${bad ? `<p>${bad}</p>` : ''}<div class="opt2">${x.all.map((a, n) => `<button class="${a === x.right ? 'ok' : ''}" aria-pressed="${a === x.right}" data-choice="${x.i},${n}" dir="auto">${a === x.right ? '✓ Correct · ' : ''}${esc(a)}</button>`).join('')}</div></li>`; }).join('')}</ol>
    ${good.length > fit ? `<p class="warn">A quiz holds up to ${MAX.questions} questions, so ${fit ? `only the first ${fit} fit` : 'none of these fit'}.</p>` : ''}
    <div class="foot2"><button class="go" data-do="addpaste"${fit ? '' : ' disabled'}>Add ${fit === 1 ? 'this question' : `these ${fit} questions`}</button></div>
    ${stuck ? `<p class="soft small">${stuck === 1 ? 'One still needs' : `${stuck} still need`} a right answer. You can choose it now, or later in your quiz.</p>` : ''}
    ${good.length < list.length ? `<p class="soft small">${plural(list.length - good.length, 'question')} too long. ${list.length - good.length === 1 ? 'It stays' : 'They stay'} here in the box until you make ${list.length - good.length === 1 ? 'it' : 'them'} shorter.</p>` : ''}`;
}
function addPaste() {
  const list = read();
  const good = list.filter((x) => !tooLong(x)).slice(0, room());
  const left = list.filter((x) => !good.includes(x));
  const open1 = good.filter((x) => x.all.length && !x.right).length;
  // What did not go in stays in the box, so nothing pasted is lost.
  paste.text = left.map((x) => [x.ask, ...x.all.map((a) => (a === x.right ? `* ${a}` : a))].join('\n')).join('\n\n');
  paste.choices = [];
  paste.dropped.clear();
  add(good.map((x) => {
    if (x.kind === 'tf') return question({ kind: 'tf', ask: x.ask, right: x.right });
    const options = [...x.all];
    while (options.length < 2) options.push('');
    return question({ ask: x.ask, ...store.answersOf(options, x.right ? options.indexOf(x.right) : -1) });
  }), `${plural(good.length, 'question')} added${open1 ? `, ${open1} ${open1 === 1 ? 'needs' : 'need'} a right answer` : ''}${left.length ? `. ${left.length} not added, still in the paste box` : ''}`);
}
const add = (list, text) => change(text, (z) => { z.qs = [...z.qs.filter((x) => !blank(x)), ...list]; });

// ---------------------------------------------------------------- picking ready questions

const radio = (name, value, label, on) => `<label class="chip"><input type="radio" name="${name}" value="${esc(value)}"${on ? ' checked' : ''}><span dir="auto">${esc(label)}</span></label>`;
views.pick = () => {
  if (picking.from === S.id) picking.from = 'site';
  const others = cards().filter((c) => c.id !== S.id && c.ready);
  const site = picking.from === 'site';
  app.innerHTML = `<div class="page">${backTo('quiz', esc(quiz().title))}<h1>Pick ready questions</h1>
    <p class="lead">They are copied into this quiz, so you can change them here.</p>
    ${others.length ? `<fieldset><legend>From</legend><div class="chips">${radio('from', 'site', 'Fortress of Muslim', site)}${others.map((c) => radio('from', c.id, c.title, picking.from === c.id)).join('')}</div></fieldset>` : ''}
    <div id="topics"></div>
    <label class="field find"><span>Search</span><input class="in" id="find" type="search" dir="auto" autocomplete="off" placeholder="A word in the question or the answer" value="${esc(picking.find)}"></label>
    <div id="picks"><p role="status">Opening...</p></div>
    <div class="foot2"><button class="go" data-do="addpicks"></button></div></div>`;
  tally();
  gather();
  // On a page opened straight here, the teacher's other quizzes are not known yet.
  if (who() && !shelf.cards) store.openShelf().then(() => { if (S.view === 'pick' && shelf.cards) again(); });
};
async function gather() {
  const { from } = picking;
  try {
    if (from === 'site') {
      const { topics, list } = await bank();
      picking.list = list.map((q) => ({ key: q.id, topic: q.topic, ask: q.ask, right: q.right, wrong: q.wrong, image: q.image, make: { from: q.id, ask: q.ask, right: q.right, wrong: [...q.wrong], note: q.note, ar: q.ar, ref: q.ref } }));
      if (S.view !== 'pick' || from !== picking.from) return;
      $('#topics').innerHTML = `<fieldset><legend>Topic</legend><div class="chips">${radio('topic', '', 'All topics', !picking.topic)}${topics.map((t) => radio('topic', t.id, t.name, picking.topic === t.id)).join('')}</div></fieldset>`;
    } else {
      const { book: one, error } = await store.load(from);
      if (error) throw new Error(error);
      if (one.quiz.qs.some((x) => x.from)) await bank();
      picking.list = ready(one.quiz).map((x) => { const y = shown(x); return { key: x.id, ask: y.ask, right: y.right, wrong: y.wrong, image: y.image, make: copyOf(x) }; });
      if (S.view === 'pick') $('#topics').innerHTML = '';
    }
    if (S.view === 'pick' && from === picking.from) drawPicks();
  } catch (error) {
    if (S.view === 'pick') $('#picks').innerHTML = `<p class="warn">${why(WHY[error.message] ? error.message : 'offline')}</p><button class="btn" data-do="regather">Try again</button>`;
  }
}
function drawPicks() {
  const site = picking.from === 'site';
  const terms = picking.find.toLowerCase().split(/\s+/).filter(Boolean);
  const list = (picking.list ?? []).filter((q) => (!site || !picking.topic || q.topic === picking.topic) && terms.every((t) => [q.ask, q.right, ...q.wrong].join(' ').toLowerCase().includes(t)));
  const have = new Set(quiz().qs.map((x) => x.from).filter(Boolean));
  $('#picks').innerHTML = `<p class="sr" role="status">${plural(list.length, 'question')}</p>${list.length ? `<ul class="picks">${list.slice(0, picking.most).map((q) => `<li><label><input type="checkbox" name="pick" value="${esc(q.key)}"${picking.picked.has(q.key) ? ' checked' : ''}${have.has(q.key) ? ' disabled' : ''}><span><b dir="auto">${esc(q.ask)}</b><span dir="auto">${esc(q.right)}</span>${have.has(q.key) ? '<span>Already in this quiz</span>' : ''}</span>${q.image ? `<img class="thumb" src="/${esc(q.image.src)}" alt="${esc(q.image.alt)}" loading="lazy">` : ''}</label></li>`).join('')}</ul>` : '<p class="empty">Nothing found. Try another word.</p>'}
    ${list.length > picking.most ? `<button class="btn full" data-do="morepicks">Show more, ${list.length - picking.most} left</button>` : ''}`;
}
function tally() {
  const n = picking.picked.size;
  const free = room();
  const button = $('[data-do=addpicks]');
  button.disabled = !n || n > free;
  button.textContent = n > free ? `Only ${free} more fit. A quiz holds ${MAX.questions}` : n ? `Add ${plural(n, 'question')}` : 'Tick the ones you want';
}
app.addEventListener('change', ({ target }) => {
  if (S.view !== 'pick') return;
  if (target.name === 'pick') {
    if (target.checked) picking.picked.set(target.value, picking.list.find((q) => q.key === target.value).make); else picking.picked.delete(target.value);
    tally();
  }
  if (target.name === 'topic') { Object.assign(picking, { topic: target.value, find: '', most: 40 }); $('#find').value = ''; drawPicks(); }
  if (target.name === 'from') { Object.assign(picking, { from: target.value, most: 40, list: [] }); $('#picks').innerHTML = '<p role="status">Opening...</p>'; gather(); }
});
function addPicks() {
  const list = [...picking.picked.values()].map((fields) => question(copyOf(fields)));
  picking.picked.clear();
  add(list, `${plural(list.length, 'question')} added`);
}

// ---------------------------------------------------------------- sharing

views.share = () => {
  const z = quiz();
  const link = z.share && shareLink(z.share);
  app.innerHTML = `<div class="page">${backTo('quiz', esc(z.title))}<h1>Share this quiz</h1>
    <p class="lead">Send it to another teacher. They can use it in class or make their own copy. They can't change yours.</p>
    ${link ? `${z.paused ? '<p class="warn">Someone reported this quiz, so the link is paused until we have looked at it.</p>' : ''}<section class="panel"><b>Link for other teachers</b><span class="linkbox">${esc(link)}</span>
      <div class="pair"><button class="btn use" data-send="share">Send it</button><button class="btn" data-copy="share">Copy the link</button><a class="btn" href="${esc(link)}">See what they see</a></div></section>
    <section class="keep"><div><b>Not for students</b><p>This link shows the answers. Students only need the six numbers on the board when you start a lesson.</p></div></section>
    <h2>Good to know</h2><p class="soft">Only people with the link can find the quiz. It isn't on Google. When you change the quiz, the link shows the new version.</p>
    <button class="btn full" data-do="stopshare">Stop sharing this quiz</button>`
    : `<p class="soft">Nobody else can open this quiz yet. The link will show the answers, so it is for teachers and not for students.</p>${ready(z).length ? '' : '<p class="warn">Finish a question first. Only finished ones are shared.</p>'}<div class="foot2"><button class="go" data-do="makeshare"${ready(z).length ? '' : ' disabled'}>Make a link to share</button></div>`}</div>`;
};
async function setShare(button, on, sure) {
  const one = book();
  const answer = await busy(button, on ? 'Making the link...' : 'Stopping...', async () => (await saved(one) ? askMine('share', { quiz: one.id, on, ...(sure ? { sure } : {}) }) : { error: one.error || 'offline' }));
  if (answer.error === 'rude') {
    open('<h2>Look at the words once more</h2><p>A word in this quiz may look rude to some people. If it belongs in your lesson, share it all the same.</p><button class="go" data-do="sureshare">Share it</button> <button class="btn" data-close>Not now</button>');
    return;
  }
  if (answer.error) { oops(why(answer.error)); return; }
  one.quiz.share = answer.share;
  if (one.base) one.base.share = answer.share;
  if (S.view === 'share') draw();
  if (!on) say('The link no longer works');
}

const TELL = {
  mine: () => ({ url: privateLink(), title: 'My quizzes', text: 'My private link to my class quizzes. Whoever has it can change them.' }),
  share: () => ({ url: shareLink(quiz().share), title: quiz().title, text: `A class quiz for teachers, with the answers: ${quiz().title}` }),
};
/** The phone's own way to send where there is one; otherwise WhatsApp and email. We never see to whom. */
async function send(what) {
  const { url, title, text } = TELL[what]();
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); if (what === 'mine') store.owe(false); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  const words = encodeURIComponent(`${text}\n${url}`);
  open(`<h2>${what === 'mine' ? 'Send it to myself' : 'Send it'}</h2><p>This opens your own WhatsApp or email. We never see the address.</p><div class="items">
    <a class="item" href="https://wa.me/?text=${words}" target="_blank" rel="noopener noreferrer"><b>WhatsApp</b></a><a class="item" href="mailto:?subject=${encodeURIComponent(title)}&amp;body=${words}"><b>Email</b></a>
    <button class="item" data-copy="${what}"><b>Copy the link</b></button></div><span class="linkbox">${esc(url)}</span>${S.after ? '<button class="go full" data-do="later">I have kept it, carry on</button>' : ''}`);
}
async function copy(what, button) {
  const { url } = TELL[what]();
  const word = button.querySelector('b') ?? button;
  try {
    await navigator.clipboard.writeText(url);
    word.textContent = 'Copied';
  } catch {
    // The link is on the screen, so it is marked, ready for the phone's or browser's own Copy.
    const box = $('.linkbox', sheet.open ? sheet : app);
    getSelection().selectAllChildren(box);
    let done = false;
    try { done = document.execCommand('copy'); } catch { /* old way is gone too */ }
    word.textContent = done ? 'Copied' : 'The link is marked. Copy it from there.';
    box.scrollIntoView({ block: 'nearest' });
  }
  if (what === 'mine') store.owe(false);
}
function printCard() {
  const card = document.getElementById('card');
  card.innerHTML = `<h1>My class quizzes</h1>${qrSvg(privateLink(), 'QR code of my private link')}<p class="linkbox">${esc(privateLink())}</p><p>This link opens all my quizzes on any phone or computer. Whoever has it can change them, so keep it like a house key.</p><p>Fortress of Muslim, class quiz</p>`;
  document.body.classList.add('printing');
  // The link must not be on paper when somebody prints another page later.
  addEventListener('afterprint', () => { document.body.classList.remove('printing'); card.innerHTML = ''; }, { once: true });
  print();
  store.owe(false);
}

function keepSheet(title = 'Keep your private link', firstTime = false) {
  const actions = firstTime ? `<div class="continue-link"><button class="go" data-do="later">Saved, continue</button><button class="btn" data-do="later">Later</button></div>` : '';
  open(`<h2>${title}</h2><p>Keep this private. Anyone with it can edit your quizzes. Students join with a different code.</p>${firstTime ? schoolBox() : ''}<details><summary>Show private link</summary><span class="linkbox">${esc(privateLink())}</span></details>
    <div class="items"><button class="item" data-copy="mine"><b>Copy the link</b><small>Paste it into your notes</small></button><button class="item" data-send="mine"><b>Send it to myself</b><small>Opens your own WhatsApp or email. We never see the address.</small></button>${item('print', 'Print a card', 'With the link and a QR code, for your desk drawer')}</div>
    ${actions}<h3>If something goes wrong</h3><div class="items">${item('lost', 'I lost my link', 'How to get back in')}${item('leaked', 'Someone else has my link', 'Get a new one, and the old one can change nothing')}</div>`);
}
/** Once, after the first quiz: the link is the only way back in, so it comes before anything else. */
function linkFirst(next) {
  if (!store.owed() || !(book() ? ready(quiz()).length : true)) { next(); return; }
  S.after = next;
  keepSheet('Save your teacher link', true);
}

async function use(name, button) {
  const id = renames.get(name) ?? name;
  const teach = `/class/teach?own=${encodeURIComponent(id)}`;
  const { book: one, error } = books.has(id) || !shelf.cards ? await store.load(id) : {};
  if (error) { say(why(error)); return; }
  if (!one) { linkFirst(() => location.assign(teach)); return; }
  if (!await busy(button, 'Saving...', () => saved(one))) { say(`Your last changes are not saved yet, so the class would not see them. ${one.error && one.error !== 'offline' ? why(one.error) : 'Check your connection and try again.'}`); return; }
  linkFirst(() => location.assign(`/class/teach?own=${encodeURIComponent(one.id)}`));
}

// ---------------------------------------------------------------- whose quizzes

/** A private link or a code has come. What this browser already holds is never replaced unasked. */
async function arrive(mine) {
  const now = who();
  const home = () => { if (SHARE) location.assign('/class/my'); else return go('list'); };
  if (now?.shelf === mine.shelf && now.key === mine.key) { await home(); return; }
  if (now?.shelf === mine.shelf) {
    // The same quizzes, by a newer link or an older one.
    const answer = await ask('my/open', mine);
    if (answer.role === 'own') store.settle(mine);
    await home();
    if (answer.error === 'offline' || answer.error === 'slow') say(why(answer.error));
    return;
  }
  if (now) {
    S.coming = mine;
    if (!S.view && !SHARE) await go('list');
    open(`<h2>Which quizzes do you want to open?</h2><p>This device already has quizzes open. It keeps one private link at a time.</p><div class="items">
      ${item('take', 'The ones from the new link', 'This device then forgets the ones it has now. Their own link still opens them.')}${item('stay', 'The ones already here', 'Nothing changes')}</div>
      <p class="small">Not sure? Choose the ones already here, and keep their link first.</p>`);
    return;
  }
  // Held at once, for this tab only, so that nothing is lost if the page closes before the answer.
  store.settle(mine, false);
  if (!SHARE) await go('list');
  yours();
}
function yours() {
  open('<h2>Is this device yours?</h2><p>On a shared school computer, choose no. Your quizzes are then forgotten when you close the page.</p><button class="go" data-do="here">Yes, remember my quizzes</button> <button class="btn" data-do="fornow">No, only for now</button>');
}
function enter() {
  open(`<form><h2>I have a link or code</h2><label class="field"><span>Code from your other device <i>a word and four numbers</i></span><input class="in" id="code" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="cedar 4827"></label>
    <label class="field"><span>Or paste a link</span><input class="in" id="pasted" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${esc(location.host)}/class/..."></label><button type="button" class="go" data-do="entered">Open</button></form><h3>Neither of them?</h3><button class="btn" data-do="lost">I lost my link</button>`);
}
async function entered(button) {
  const [code, pasted] = [$('#code', sheet).value.trim(), $('#pasted', sheet).value.trim()];
  const both = `${pasted} ${code}`;
  const link = /\/class\/my\/?#([a-z2-9]{10})([a-z2-9]{20})(?![a-z0-9])/.exec(both);
  if (link) { sheet.close(); arrive({ shelf: link[1], key: link[2] }); return; }
  const share = /\/class\/quiz\/([a-z2-9]{20})(?![a-z0-9])/.exec(both);
  if (share) { location.assign(`/class/quiz/${share[1]}`); return; }
  if (pasted) { oops('That is not one of our links, or a part of it is missing. Copy the whole link and paste it again.'); return; }
  if (/^\d{3}\s?\d{3}$/.test(code)) { oops('Six numbers are for students joining a lesson. Your own code is a word and four numbers.'); return; }
  const parts = /^([a-z]+)\s*-?\s*(\d{4})$/i.exec(code);
  if (!parts) { oops('The code is a word and four numbers, like cedar 4827.'); return; }
  const answer = await busy(button, 'Opening...', () => ask('my/claim', { code: `${parts[1].toLowerCase()} ${parts[2]}` }));
  if (answer.error) { oops(answer.error === 'gone' ? 'That code is not right, or its ten minutes are over. Get a new one on your other device.' : why(answer.error)); return; }
  sheet.close();
  arrive({ shelf: answer.shelf, key: answer.key });
}

// ---------------------------------------------------------------- what another teacher sees

async function sharedQuiz() {
  app.innerHTML = '<div class="page"><p class="lead" role="status">Opening the quiz...</p></div>';
  const z = await ask('shared', { share: SHARE });
  if (z.error) {
    const [title, text] = { gone: ['This link no longer works', 'The teacher stopped sharing the quiz, or a part of the link is missing. Ask them to send it again.'], paused: ['This quiz is paused', 'Someone reported it, so the link is closed until we have looked at it.'] }[z.error] ?? ['The quiz could not be opened', why(z.error)];
    app.innerHTML = `<div class="page"><h1>${title}</h1><p class="lead">${text}</p><div class="make">${['gone', 'paused'].includes(z.error) ? '' : '<button class="go" data-do="reshared">Try again</button>'}<a class="btn" href="/class/my">My quizzes</a></div></div>`;
    return;
  }
  S.theirs = z;
  // The pictures of the site's own questions; without them the words still make a page.
  if (z.questions.some((x) => x.from)) await bank().catch(() => {});
  const list = z.questions.map(shown);
  const site = list.filter((x) => x.from).length;
  document.title = 'A quiz for teachers - Fortress of Muslim';
  app.innerHTML = `<div class="page"><p class="soft">A teacher shared this quiz with you</p><h1 dir="auto">${esc(z.title)}</h1>
    <p class="lead">${plural(list.length, 'question')}${z.by ? `, <bdi>${esc(z.by)}</bdi>` : ''}. ${site && site === list.length ? 'Chosen by a teacher from the questions of Fortress of Muslim.' : 'Written by a teacher and not checked by Fortress of Muslim.'}</p>
    <div class="make"><a class="go" href="/class/teach?quiz=${SHARE}">Use in class</a><button class="btn" data-do="takecopy">Make my own copy</button></div>
    <ol class="qs">${list.map((x, i) => `<li><span class="one"><span class="n">${i + 1}</span><span class="t"><b dir="auto">${esc(x.ask)}</b>${x.ar ? `<span class="arab" dir="rtl" lang="ar">${esc(x.ar)}</span>` : ''}<span class="r" dir="auto">${esc(x.right)}</span>${x.from ? '<span class="from">From Fortress of Muslim</span>' : ''}</span>${x.image ? `<img class="thumb" src="/${esc(x.image.src)}" alt="${esc(x.image.alt)}" loading="lazy">` : ''}</span></li>`).join('')}</ol>
    <div class="pair last"><button class="link" data-do="report">Report this quiz</button><button class="link" data-do="mine">This is my quiz</button></div></div>`;
}
async function takeCopy(button) {
  const { title } = S.theirs;
  const had = who();
  // Beside the quiz it was made from, a copy of one's own has to look like one.
  const body = { title: had && SHARE.startsWith(had.shelf) ? `${title.slice(0, MAX.title - 7)} (copy)` : title, by: '', copy: { share: SHARE } };
  const answer = await busy(button, 'Copying...', () => (had ? askMine('add', body) : ask('my/start', body)));
  if (answer.error === 'key' || answer.error === 'old') { oops('The private link on this device no longer works. Open "My quizzes" first.'); return; }
  if (answer.error) { oops(why(answer.error)); return; }
  if (!had) { store.settle(answer); store.owe(true); }
  try { sessionStorage.setItem('classSay', 'It is in your quizzes now, and yours to change'); } catch { /* it says nothing, then */ }
  location.assign(`/class/my#quiz-${answer.quiz.id}`);
}

// ---------------------------------------------------------------- sheets about a quiz or a question

function nameSheet(title, act, word, name, by) {
  open(`<form><h2>${title}</h2><label class="field"><span>Name</span><input class="in" id="ntitle" maxlength="${MAX.title}" dir="auto" autocomplete="off" value="${esc(name)}"></label>
    <label class="field"><span>Class or teacher <i>if you like</i></span><input class="in" id="nby" maxlength="${MAX.by}" dir="auto" autocomplete="off" value="${esc(by)}"></label><button type="button" class="go" data-do="${act}">${word}</button></form>`);
}
function moreQuiz(id) {
  S.about = id;
  const z = cardOf(id);
  const made = books.get(id)?.made ?? true;
  open(`<h2 dir="auto">${esc(z.title)}</h2><div class="items">${made ? item('dup', 'Make a copy', 'For another class, or to change without touching this one') : ''}${item('rename', 'Name and class', 'Change what it is called')}${z.count > 1 ? item('order', 'Change the order', 'Move questions up and down') : ''}
    ${z.count ? item('shareit', 'Share with a teacher', 'They can use or copy it, not change it') : ''}${made ? item('versions', 'Earlier versions', 'Go back to how it was') : ''}
    ${item('binquiz', 'Delete this quiz', 'You can bring it back for 30 days')}</div><p class="small">Your quizzes are kept as long as you open one at least once a year.</p>`);
}
function moreQuestion(id) {
  S.qid = id;
  open(`<h2>Question ${place() + 1}</h2><div class="items">${quiz().qs.length < MAX.questions ? item('dupq', 'Copy it', 'Then change the copy') : ''}${quiz().qs.length > 1 ? item('order', 'Move it', 'Up or down the list') : ''}${item('delq', 'Delete it', 'You can undo this')}</div>`);
}
/** The quiz a sheet is about, opened if only its card was on the page. */
async function about() {
  const { book: one, error } = await store.load(S.about || S.id);
  if (error) { oops(why(error)); return null; }
  return one;
}

const actions = {
  start(b) { start(b.dataset.to); },
  retry() { shelf.error = ''; draw(); },
  redraw() { draw(); },
  reshared() { sharedQuiz(); },
  write: addBlank,
  nextq() {
    const { qs } = quiz();
    const x = current();
    const i = place();
    if (blank(x) ? i === qs.length - 1 : needs(x)) {
      S.tried = true;
      again();
      const miss = $('.miss') ?? $('.warn');
      miss?.scrollIntoView({ block: 'center' });
      $('.miss')?.focus({ preventScroll: true });
      return;
    }
    S.tried = false;
    if (i < qs.length - 1) { S.qid = qs[i + 1].id; toQuestion('edit', 'over'); } else addBlank();
  },
  see() { S.seeing = { answered: false, chosen: null }; toQuestion('see'); },
  flip() { S.seeing = { answered: !S.seeing.answered, chosen: null }; views.see(); },
  'write-on': () => { toQuestion('edit', 'back'); },
  arabic() { S.arabic = S.qid; again(); $('#ar').focus(); },
  noar() { S.arabic = ''; rewrite({ ar: '', ref: '' }); again(); },
  ayah: askAyah,
  addpaste: addPaste,
  addpicks: addPicks,
  morepicks() { const from = picking.most; picking.most += 40; drawPicks(); app.querySelectorAll('[name=pick]')[from]?.focus({ preventScroll: true }); },
  regather() { gather(); },
  moved() { S.moving = false; again(); },
  async order() {
    const one = S.view === 'list' ? await about() : book();
    if (!one) return;
    sheet.close();
    S.moving = true;
    if (S.view === 'quiz') { again(); return; }
    Object.assign(S, { view: 'quiz', id: one.id });
    toQuiz('quiz', 'back');
  },
  dupq() { const i = place(); change('Question copied', (z) => z.qs.splice(i + 1, 0, question(copyOf(z.qs[i])))); },
  delq() {
    const i = place();
    change('Question deleted', (z) => {
      z.qs.splice(i, 1);
      // Of two versions, the one that stays is no longer "the other one".
      if (z.qs[i]?.twin) z.qs[i].twin = false;
    });
  },
  keepit() { keepSheet(); },
  print: printCard,
  later() { const next = S.after; store.owe(false); sheet.close(); next?.(); },
  async other(b) {
    const answer = await busy(b, '', () => askMine('lend'));
    if (answer.error) { oops(why(answer.error)); return; }
    open(`<h2>Open on another device</h2><p>On the other phone or computer, go to <b class="addr">${esc(location.host)}/class/my</b>, press "I have a link or code" and type:</p><p class="bigcode">${esc(answer.code)}</p><p>It works once, for ten minutes, and opens all your quizzes there.</p><button class="go" data-close>Done</button>`);
  },
  enter,
  entered,
  async take() { const mine = S.coming; S.coming = null; store.settle(mine, false); if (!SHARE) await go('list'); yours(); },
  stay() { S.coming = null; sheet.close(); },
  here() { store.settle(who(), true); sheet.close(); after(); },
  fornow() { store.settle(who(), false); sheet.close(); after(); },
  afresh() { forgetHere(); Object.assign(shelf, { cards: null, role: '', error: '' }); draw(); },
  lost() {
    open(`<h2>I lost my link</h2><ol class="steps3"><li><span><b>Look on any device you used.</b><br>It remembers your quizzes. Open "My quizzes" there and keep the link again.</span></li>
      <li><span><b>Look for where you sent it.</b><br>Your own WhatsApp, email or notes.</span></li><li><span><b>Ask a teacher you shared a quiz with.</b><br>Open their link and press "Make my own copy". Your questions are all there, as quizzes of your own.</span></li></ol>
      <p class="gap">Nobody can send you the old link, because we don't know who you are. That is the price of having no account.</p><button class="btn" data-close>Close</button>`);
  },
  leaked() {
    open(`<h2>Get a new private link?</h2><p>The old link stops working for changes at once, on every device but this one. Your quizzes and the links you gave to teachers stay the same.</p>
      <p>For 30 days the old link can still look at your quizzes and copy them, but not change them. That way you lose nothing if somebody else presses this first.</p><button class="go" data-do="newlink">Get a new link</button> <button class="btn" data-close>Not now</button>`);
  },
  async newlink(b) {
    // A save on its way with the old key would be refused.
    const answer = await busy(b, 'Changing it...', async () => { await Promise.all([...books.values()].map((one) => one.busy)); return askMine('rekey'); });
    if (answer.error) { oops(why(answer.error)); return; }
    store.settle({ shelf: who().shelf, key: answer.key });
    store.owe(true);
    keepSheet('Here is your new link');
  },
  makeshare(b) { setShare(b, true); },
  sureshare(b) { setShare(b, true, true); },
  stopshare() { open('<h2>Stop sharing this quiz?</h2><p>The link stops working. Teachers who made a copy keep their copy.</p><button class="go" data-do="stopped">Stop sharing</button> <button class="btn" data-close>Not now</button>'); },
  stopped(b) { setShare(b, false); },
  shareit() { const id = S.about; sheet.close(); go(`share-${id}`); },
  report() {
    open(`<h2>Report this quiz</h2><p>What is wrong with it?</p><div class="items">${[['rude', 'Rude or hurtful'], ['wrong', 'Wrong about Islam'], ['child', 'Shows a child\'s name or details'], ['other', 'Something else']].map(([reason, t]) => `<button class="item" data-report="${reason}"><b>${t}</b></button>`).join('')}</div>`);
  },
  takecopy: takeCopy,
  mine() {
    open(`<h2>Is this your quiz?</h2><p>To change it, open your private link, or type the code from the device you made it on. If you have lost both, make your own copy and carry on from there.</p><button class="go" data-do="enter">I have a link or code</button> <button class="btn" data-do="takecopy">Make my own copy</button>${who() ? ' <a class="btn" href="/class/my">My quizzes</a>' : ''}`);
  },
  async versions(b) {
    const one = await busy(b, '', about);
    if (!one) return;
    await saved(one);
    const answer = await askMine('versions', { quiz: one.id });
    if (answer.error) { oops(why(answer.error)); return; }
    open(`<h2>Earlier versions</h2><p>${answer.versions.length ? 'One is kept for each day you changed something, up to five.' : 'There is no earlier version yet. One is kept for each day you change something, up to five.'}</p><div class="items">${answer.versions.map((v) => `<button class="item" data-version="${Number(v.at)}"><b>${esc(ago(v.at).replace(/^./, (c) => c.toUpperCase()))}, ${new Date(v.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</b><small>${plural(v.count, 'question')}</small></button>`).join('')}</div>`);
  },
  async rename(b) { const one = await busy(b, '', about); if (one) nameSheet('Name and class', 'renamed', 'Done', one.quiz.title, one.quiz.by); },
  async renamed() {
    const one = await about();
    Object.assign(one.quiz, { title: $('#ntitle', sheet).value.trim() || one.quiz.title, by: $('#nby', sheet).value.trim() });
    sheet.close();
    changed(one);
    draw();
  },
  dup() { const z = cardOf(S.about); const end = ' (copy)'; nameSheet('Make a copy', 'docopy', 'Make the copy', `${z.title.slice(0, MAX.title - end.length)}${end}`, z.by); },
  async docopy(b) {
    const [title, by] = [$('#ntitle', sheet).value.trim() || cardOf(S.about).title, $('#nby', sheet).value.trim()];
    const from = books.get(S.about);
    const answer = await busy(b, 'Copying...', async () => (!from || await saved(from) ? askMine('add', { title, by, copy: { quiz: from?.id ?? S.about } }) : { error: from.error || 'offline' }));
    if (answer.error) { oops(why(answer.error)); return; }
    await (S.view === 'quiz' ? go(`quiz-${answer.quiz.id}`) : go('list'));
    say('Copied. Changing one leaves the other alone');
  },
  async binquiz(b) {
    const id = S.about;
    const { title } = cardOf(id);
    const one = books.get(id);
    if (one && !one.made) {
      books.delete(id);
      store.dropDraft(id);
      await go('list', 'back');
      say(`"${title}" deleted`, () => { books.set(id, one); changed(one); draw(); });
      return;
    }
    const answer = await busy(b, 'Deleting...', async () => (!one || await saved(one) ? askMine('delete', { quiz: id }) : { error: one.error || 'offline' }));
    if (answer.error && answer.error !== 'gone') { oops(why(answer.error)); return; }
    clearTimeout(one?.timer);
    books.delete(id);
    store.dropDraft(id);
    const card = shelf.cards?.find((c) => c.id === id);
    if (card) card.gone = Date.now();
    await go('list', 'back');
    say(`"${title}" deleted`, () => bringBack(id));
  },
  bin() {
    open(`<h2>Deleted quizzes</h2><p>They are kept for 30 days.</p><div class="items">${gone().map((c) => `<button class="item" data-back="${esc(c.id)}"><b dir="auto">${esc(c.title)}</b><small>${plural(c.count, 'question')}. Deleted ${ago(c.gone)}. Tap to bring it back.</small></button>`).join('')}</div>`);
  },
  async unbin(b) { const { id } = S; await busy(b, 'Bringing it back...', () => bringBack(id)); },
  forget() {
    const n = cards().length;
    open(`<h2>Delete everything?</h2><p>This deletes ${n ? `your ${plural(n, 'quiz', 'quizzes')}` : 'all your quizzes'}, the links you gave to other teachers and your private link, at once. Nobody can bring them back, and neither can we. Copies that other teachers made stay theirs.</p>
      <label class="switch"><input type="checkbox" id="sure"><span><b>Yes, delete all of it for good</b></span></label><button class="btn danger" id="forgetall" data-do="forgetall" disabled>Delete everything</button> <button class="go" data-close>Keep my quizzes</button>`);
  },
  async forgetall(b) {
    const answer = await busy(b, 'Deleting...', () => askMine('forget'));
    if (answer.error) { oops(why(answer.error)); return; }
    for (const [id, one] of books) { clearTimeout(one.timer); store.dropDraft(id); }
    store.dropAll();
    books.clear();
    store.owe(false);
    forgetHere();
    Object.assign(shelf, { cards: null, role: '', error: '' });
    await go('list');
    say('Everything is deleted');
  },
  async copyall(b) {
    const { shelf: old, key } = who();
    const newest = cards()[0];
    const answer = await busy(b, 'Copying...', () => ask('my/start', { title: newest?.title || 'My new quiz', by: newest?.by ?? '', copy: { shelf: old, key } }));
    if (answer.error) { oops(why(answer.error)); return; }
    // What could not be saved under the old link comes along as a quiz of its own.
    const unsaved = [...books.values()].filter((one) => store.waiting(one)).map(({ quiz }) => quiz);
    books.clear();
    store.settle({ shelf: answer.shelf, key: answer.key });
    for (const { title, by, qs } of unsaved) {
      const one = store.newBook(`${title.slice(0, MAX.title - 9)} (latest)`, by);
      one.quiz.qs = qs.map(store.question);
      changed(one);
    }
    store.owe(true);
    Object.assign(shelf, { cards: null, role: '', error: '' });
    await go('list');
    say('Your quizzes are copied. Keep your new link.');
  },
};
/** After "Is this device yours?" on either page. */
function after() {
  if (SHARE) { location.assign('/class/my'); return; }
  draw().then(() => say('Your quizzes are open on this device'));
}
async function bringBack(id) {
  const answer = await askMine('delete', { quiz: id, back: true });
  if (answer.error) { oops(why(answer.error)); return; }
  const card = shelf.cards?.find((c) => c.id === id);
  if (card) card.gone = null;
  const one = books.get(id);
  if (one) { one.error = ''; store.push(one); }
  await draw();
  say('It is back');
}
async function goBackTo(when, button) {
  const one = await about();
  if (!one) return;
  const before = copyOf(one.quiz);
  const answer = await busy(button, 'Going back...', async () => (await saved(one) ? askMine('version', { quiz: one.id, at: when }) : { error: one.error || 'offline' }));
  if (answer.error) { oops(why(answer.error)); return; }
  store.adopt(one, answer.quiz);
  const after = copyOf(one.quiz);
  await go(`quiz-${one.id}`);
  say('This is how it was then', () => takeBack(one, before, after));
}

// ---------------------------------------------------------------- buttons

document.addEventListener('click', (event) => {
  const b = event.target.closest('button, a[data-go]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if ('close' in d) { sheet.close(); return; }
  if (d.go) {
    if (SHARE || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (d.go === 'list') { linkFirst(() => go('list', 'back')); return; }
    if (d.go === 'new') { go('new'); return; }
    if (d.go === 'pick') picking.picked.clear();
    toQuiz(d.go, d.go === 'quiz' ? 'back' : '');
    return;
  }
  if (d.quiz) { const one = books.get(d.quiz); S.qid = ''; go(`quiz-${d.quiz}`); if (one) store.refresh(one); return; }
  if (d.use) { use(d.use, b); return; }
  if (d.more) { moreQuiz(d.more); return; }
  if (d.q) { S.about = ''; moreQuestion(d.q); return; }
  if (d.edit) { S.qid = d.edit; S.tried = Boolean(needs(current())); toQuestion('edit'); return; }
  if (d.move) {
    const [i, by] = d.move.split(',').map(Number);
    const list = quiz().qs;
    [list[i], list[i + by]] = [list[i + by], list[i]];
    S.qid = list[i + by].id;
    touch();
    again();
    ($(`[data-move="${i + by},${by}"]:not(:disabled)`) ?? $(`[data-move="${i + by},${-by}"]`))?.focus({ preventScroll: true });
    return;
  }
  if (d.kind) {
    const x = shown(current());
    if (x.kind !== d.kind) {
      const { right, wrong, unsure, slot } = x;
      const back = held.get(x.id);
      held.set(x.id, { right, wrong: [...wrong], unsure, slot });
      rewrite({ right: '', wrong: ['', '', ''], unsure: null, slot: undefined, ...back, kind: d.kind });
      again();
    }
    return;
  }
  if (d.tf) { rewrite({ right: d.tf }); again(); return; }
  if ('mark' in d || 'addOption' in d || 'removeOption' in d) {
    const { options, marked } = store.optionsOf(shown(current()));
    let slot = marked;
    let focus;
    if ('mark' in d) {
      slot = Number(d.mark);
      focus = `[data-mark="${slot}"]`;
    } else if ('addOption' in d && options.length < 5) {
      focus = `#option${options.length}`;
      options.push('');
    } else if ('removeOption' in d && options.length > 2) {
      const i = Number(d.removeOption);
      options.splice(i, 1);
      if (i === marked) slot = -1;
      else if (i < marked) slot--;
      focus = `#option${Math.min(i, options.length - 1)}`;
    } else return;
    rewrite(store.answersOf(options, slot));
    again();
    if (marked >= 0 && slot < 0) $('#optionHint').textContent = 'You removed the correct option. Choose another.';
    $(focus)?.focus();
    return;
  }
  if (d.turn) { S.ayah = Math.max(1, Number(d.turn) + 1); $('#nth', sheet).value = S.ayah; drawAyahs().then(() => $('[data-ayah]', sheet)?.focus()); return; }
  if (d.ayah) {
    const [n, a] = d.ayah.split(':').map(Number);
    ayahs(n).then((list) => { rewrite({ ar: list[a - 1].ar, ref: d.ayah }); S.ayah = a; sheet.close(); again(); $('[data-do=noar]')?.focus({ preventScroll: true }); });
    return;
  }
  if (d.drop) { paste.dropped.add(Number(d.drop)); found(); $('.drop')?.focus({ preventScroll: true }); return; }
  if (d.choice) {
    const [i, n] = d.choice.split(',').map(Number);
    paste.choices[i] = read().find((x) => x.i === i).all[n];
    found();
    $(`[data-choice="${i},${n}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (d.choose) { S.seeing = { answered: true, chosen: Number(d.choose) }; views.see(); return; }
  if (d.copy) { copy(d.copy, b); return; }
  if (d.send) { send(d.send); return; }
  if (d.version) { goBackTo(Number(d.version), b); return; }
  if (d.back) { busy(b, 'Bringing it back...', () => bringBack(d.back)); return; }
  if (d.report) {
    busy(b, 'Sending...', () => ask('report', { share: SHARE, reason: d.report })).then((answer) => {
      if (answer.error && answer.error !== 'gone' && answer.error !== 'paused') { oops(why(answer.error)); return; }
      open('<h2>Thank you</h2><p>The report has gone to the Fortress of Muslim team. After three reports from different places, the link stops until someone has looked.</p><button class="go" data-close>Close</button>');
    });
    return;
  }
  actions[d.do]?.(b);
});
sheet.addEventListener('click', (event) => { if (event.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => { S.after = null; });

// ---------------------------------------------------------------- coming and going

const leaving = () => books.forEach((one) => { if (waiting(one) && !one.error) store.push(one, true); });
addEventListener('pagehide', leaving);
// On a shared computer the quizzes go with the page, so nobody leaves without having seen the link to them.
addEventListener('beforeunload', (event) => { if (store.shared() && store.owed()) event.preventDefault(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { leaving(); return; }
  look();
});
addEventListener('pageshow', (event) => { if (event.persisted) look(); });
addEventListener('online', () => { books.forEach((one) => { if (waiting(one)) store.push(one); }); if (S.view === 'list') look(); });
/** Back on this page: what was changed on another device meanwhile is fetched. */
function look() {
  if (SHARE) return;
  const one = QUIZ.includes(S.view) && book();
  if (one) store.refresh(one);
  else if (S.view === 'list' && !sheet.open) store.openShelf().then(() => { if (S.view === 'list' && !sheet.open) again(); });
}

if (SHARE) sharedQuiz();
else {
  history.scrollRestoration = 'manual';
  const mine = fromAddress();
  let words = null;
  try { words = sessionStorage.getItem('classSay'); sessionStorage.removeItem('classSay'); } catch { /* nothing to say */ }
  const openingCode = !mine && location.hash === '#enter';
  if (openingCode) over(location.pathname);
  (mine ? arrive(mine) : draw()).then(() => { if (openingCode) enter(); if (words) say(words); return store.resume(); }).then(() => { if (S.view === 'list' && !sheet.open) again(); });
}
