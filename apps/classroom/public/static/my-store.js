// The teacher's quizzes in this page: writing every change to the browser first, sending it, and
// putting the server's answer together with what was typed meanwhile. OWN-QUIZZES.md says how saving works.
import { ask, askMine, keep, who } from './own-store.js';

export const MAX = { title: 60, by: 40, ask: 150, answer: 60, note: 250, ar: 400, ayah: 400, questions: 50, quizzes: 100 };
const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
const some = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETTERS[b % 32]).join('');
export const copyOf = (value) => JSON.parse(JSON.stringify(value));

// ---------------------------------------------------------------- questions

export const question = (fields = {}) => ({ kind: 'choice', ask: '', ar: '', ref: '', right: '', wrong: ['', '', ''], unsure: null, note: '', long: false, from: '', ...fields, id: some(8), r: 0, twin: false });

/** What a question still needs before a class can see it, or an empty string. */
export function needs(x) {
  if (x.from) return '';
  if (!x.ask.trim()) return 'Needs a question';
  if (x.kind === 'tf') return x.right ? '' : 'Needs True or False chosen';
  if (x.unsure) return 'Which answer is right?';
  if (!x.right.trim()) return 'Needs the right answer';
  if (!x.wrong.some((w) => w.trim())) return 'Needs a wrong answer';
  const all = [x.right, ...x.wrong].map((t) => t.trim().toLowerCase()).filter(Boolean);
  return new Set(all).size < all.length ? 'Two answers are the same' : '';
}
export const blank = (x) => !x.from && !x.ask.trim() && !x.unsure && !x.right.trim() && !x.wrong.some((w) => w.trim()) && !x.ar.trim() && !x.note.trim();
export const ready = (quiz) => quiz.qs.filter((x) => !needs(x));

/** The server may leave out what is empty. */
const whole = (x) => ({ ...question(), ...x, ar: x.ar ?? '', ref: x.ref ?? '', from: x.from ?? '', note: x.note ?? '', right: x.right ?? '', wrong: [...(x.wrong ?? []), '', '', ''].slice(0, 3), unsure: x.unsure?.length ? x.unsure : null, long: Boolean(x.long), twin: Boolean(x.twin) });
const wholeQuiz = (z) => ({ ...z, title: z.title ?? '', by: z.by ?? '', qs: (z.qs ?? []).map(whole) });

const trim = (text) => text.replace(/[ \t]+/g, ' ').trim();
const words = (x) => JSON.stringify(x.from ? [x.from, x.long, x.twin]
  : [x.kind, trim(x.ask), trim(x.ar), x.ref, trim(x.right), x.wrong.map(trim), x.unsure?.map(trim) ?? null, trim(x.note), x.long, x.twin]);
const same = (a, b) => words(a) === words(b);
/** A question as it is sent. One from the site keeps its words there, and a few of its notes are longer than ours may be. */
const outgoing = ({ id, r, kind, ask: asks, ar, ref, right, wrong, unsure, note, long, from, twin }) => ({ id, r, kind, ask: asks, ar, ref, right, wrong, unsure, note: from && note.length > MAX.note ? '' : note, long, from, twin });

// ---------------------------------------------------------------- kept in this browser

const DRAFT = 'classDraft:';
const SHARED = 'classShared';
const OWED = 'classKeepLink';
const quietly = (act) => { try { return act(); } catch { return null; } };
/** On a shared computer nothing outlives the tab. */
export const shared = () => quietly(() => sessionStorage.getItem(SHARED)) === '1';
const place = () => (shared() ? sessionStorage : localStorage);

/** Opens a shelf in this browser, to be remembered or only until the tab closes. */
export function settle(mine, remember = !shared()) {
  quietly(() => (remember ? sessionStorage.removeItem(SHARED) : sessionStorage.setItem(SHARED, '1')));
  if (who()?.shelf !== mine.shelf) { shelf.cards = null; for (const [id, book] of books) if (book.made) books.delete(id); }
  keep(mine, remember);
}
/** The first link has not been put anywhere safe yet. */
export const owed = () => Boolean(who()) && quietly(() => place().getItem(OWED)) === who().shelf;
export const owe = (on) => quietly(() => (on ? place().setItem(OWED, who().shelf) : place().removeItem(OWED)));

function jot(book) {
  quietly(() => {
    if (!waiting(book) && !book.sent) { place().removeItem(DRAFT + book.id); return; }
    place().setItem(DRAFT + book.id, JSON.stringify({ shelf: book.shelf, made: book.made, quiz: book.quiz, base: book.base, known: [...book.known], sent: book.sent }));
  });
}
const drafts = () => quietly(() => Object.keys(place()).filter((name) => name.startsWith(DRAFT)).map((name) => name.slice(DRAFT.length))) ?? [];
function draftOf(id) {
  const found = quietly(() => JSON.parse(place().getItem(DRAFT + id)));
  return found?.quiz && (found.shelf === null || found.shelf === (who()?.shelf ?? null)) ? found : null;
}
export function dropDraft(id) { quietly(() => place().removeItem(DRAFT + id)); }

// ---------------------------------------------------------------- one quiz

/**
 * quiz   as the page shows it
 * base   as the server last gave it: what differs from it still has to be sent
 * known  every question id this page has had, deleted ones too
 * sent   a save whose answer never came, so it may or may not have arrived
 */
export const books = new Map();
let tell = () => {};
/** Calls back with (book, news) after anything the page did not do itself. */
export const watch = (act) => { tell = act; };

const book = (id, fields) => {
  const one = { id, made: true, shelf: who()?.shelf ?? null, quiz: null, base: null, known: new Set(), sent: null, busy: null, timer: 0, error: '', tried: 0, saves: 0, touched: false, ...fields };
  books.set(id, one);
  return one;
};

/** A quiz the server hears of only when its first question has words. */
export const newBook = (title, by) => {
  const id = `new${some(6)}`;
  return book(id, { made: false, quiz: { id, title, by, changed: Date.now(), share: null, paused: false, qs: [] } });
};

/** The questions worth sending: an empty one nobody has saved is only a place to type. */
const real = (quiz) => quiz.qs.filter((x) => x.r || !blank(x));
const ids = (list) => list.map((x) => x.id);
const titleOf = (one) => one.quiz.title.trim() || one.base?.title || 'My new quiz';

export function waiting(one) {
  if (!one.quiz) return false;
  if (!one.made) return one.quiz.qs.some((x) => !blank(x));
  const { quiz, base } = one;
  if (titleOf(one) !== base.title.trim() || quiz.by.trim() !== base.by.trim()) return true;
  const list = real(quiz);
  return ids(list).join() !== ids(base.qs).join() || list.some((x, i) => !same(x, base.qs[i]));
}

/** Puts the ids of `other` that `main` lacks after the one they follow there. */
function weave(main, other) {
  const out = [...main];
  other.forEach((id, i) => { if (!out.includes(id)) out.splice(i ? out.indexOf(other[i - 1]) + 1 : 0, 0, id); });
  return out;
}

/**
 * Takes in the server's quiz without losing what this page has changed. `sent` is what was last sent;
 * `done`, that this is the answer to it. True when something on the page came from elsewhere.
 */
export function merge(one, from, sent = null, done = false) {
  const server = wholeQuiz(from);
  const was = new Map(one.base.qs.map((x) => [x.id, x]));
  const theirs = new Map(server.qs.map((x) => [x.id, x]));
  const told = new Map((sent?.qs ?? []).map((x) => [x.id, x]));
  let news = false;
  const now = new Map();
  for (const x of one.quiz.qs) {
    const y = theirs.get(x.id);
    const start = (done && told.get(x.id)) || was.get(x.id);
    const untouched = start && same(x, start);
    if (!y) {
      // Deleted on another device, unless it was changed here since: then it stays, as a new question.
      if (untouched && !told.has(x.id)) news = true; else now.set(x.id, { ...x, r: 0 });
    } else if (same(x, y)) now.set(x.id, { ...x, r: y.r });
    else if (untouched) { now.set(x.id, copyOf(y)); if (!done || !told.has(x.id)) news = true; }
    else {
      // Changed here since. It goes out as a change to the server's version only if that one is ours.
      const ours = (told.has(x.id) && (done || same(told.get(x.id), y))) || (was.has(x.id) && same(was.get(x.id), y));
      now.set(x.id, { ...x, r: ours ? y.r : x.r });
    }
  }
  for (const y of server.qs) if (!now.has(y.id) && !one.known.has(y.id)) { now.set(y.id, copyOf(y)); news = true; }

  const mine = ids(one.quiz.qs).filter((id) => now.has(id));
  const other = ids(server.qs).filter((id) => now.has(id));
  const before = done && sent ? sent.order : ids(one.base.qs);
  const moved = mine.filter((id) => before.includes(id)).join() !== before.filter((id) => mine.includes(id)).join();
  const order = moved ? weave(mine, other) : weave(other, mine);
  if (order.filter((id) => mine.includes(id)).join() !== mine.join()) news = true;

  const head = (name) => {
    const start = done && sent ? sent[name] : one.base[name];
    if (one.quiz[name].trim() !== start.trim() || one.quiz[name].trim() === server[name].trim()) return one.quiz[name];
    if (!done) news = true;
    return server[name];
  };
  one.quiz = { ...server, title: head('title'), by: head('by'), qs: order.map((id) => now.get(id)) };
  one.base = server;
  server.qs.forEach((x) => one.known.add(x.id));
  return news;
}

/** Takes the server's quiz as it is, when nothing here is waiting: an earlier version, asked for. */
export function adopt(one, from) {
  one.base = wholeQuiz(from);
  one.quiz = copyOf(one.base);
  one.base.qs.forEach((x) => one.known.add(x.id));
  one.saves += 1;
}

/** Goes back to an earlier list of questions, whatever was saved since. */
export function restore(one, list) {
  const there = new Map((one.base?.qs ?? []).map((x) => [x.id, x.r]));
  one.quiz.qs = list.map((x) => ({ ...copyOf(x), r: there.get(x.id) ?? 0 }));
}

// ---------------------------------------------------------------- saving

const PAUSE = 2000;
const AGAIN = { offline: 15000, slow: 60000, full: 900000 };
export const KEPT = {
  offline: 'Kept on this device until you are back online',
  full: 'Kept on this device. Saving starts again tomorrow.',
  slow: 'Kept on this device. Trying again in a minute.',
  gone: 'Not saved. This quiz was deleted on another device.',
  old: 'Not saved. Your link was changed on another device.',
  key: 'Not saved. Your link does not open these quizzes any more.',
  'too many': `Kept on this device. You have reached the most: ${MAX.questions} questions a quiz, ${MAX.quizzes} quizzes.`,
};

/** After every change: into the browser now, to the server two seconds after the last one. */
export function changed(one) {
  one.touched = true;
  one.quiz.changed = Date.now();
  jot(one);
  // A server that is full until tomorrow is not asked at every letter.
  if (one.error !== 'full' && one.error !== 'slow') later(one, PAUSE);
}
function later(one, ms) {
  clearTimeout(one.timer);
  one.timer = setTimeout(() => push(one), ms);
}

/** Sends what is waiting. One request at a time: what is typed meanwhile goes with the next. */
export function push(one, leaving = false) {
  // The first save brings back the private link, so it can't be made by a page on its way out. The
  // same goes for one that must ask first whether the last save arrived. The draft waits for both.
  if (leaving && (!one.made || one.sent)) return Promise.resolve();
  clearTimeout(one.timer);
  if (one.busy) return one.busy;
  if (!waiting(one)) { jot(one); return Promise.resolve(); }
  one.busy = send(one, leaving).catch(() => 'offline').then((error) => {
    one.busy = null;
    one.error = error ?? '';
    jot(one);
    if (AGAIN[one.error]) later(one, AGAIN[one.error]);
    else if (!one.error && waiting(one)) later(one, PAUSE);
    tell(one, {});
  });
  tell(one, {});
  return one.busy;
}

async function send(one, leaving) {
  if (!one.made) { const error = await make(one); if (error) return error; }
  if (one.sent) {
    // The last answer never came. Looking first keeps this page's own words from coming back as a twin.
    const found = await askMine('read', { quiz: one.id });
    if (found.error) return found.error;
    const news = merge(one, found.quiz, one.sent);
    one.sent = null;
    tell(one, { news });
    if (!waiting(one)) return '';
  }
  const { quiz, base } = one;
  const list = real(quiz);
  const last = new Map(base.qs.map((x) => [x.id, x]));
  const qs = list.filter((x) => !last.has(x.id) || !same(x, last.get(x.id))).map(outgoing);
  const title = titleOf(one);
  const by = quiz.by.trim();
  list.forEach((x) => one.known.add(x.id));
  one.sent = copyOf({ title, by, order: ids(list), qs });
  jot(one);
  const body = { quiz: one.id, ...(title === base.title.trim() ? {} : { title }), ...(by === base.by.trim() ? {} : { by }), order: one.sent.order, known: [...one.known], qs };
  const answer = await (leaving ? parting(body) : askMine('save', body));
  if (answer.error) { if (answer.error !== 'offline') one.sent = null; return answer.error; }
  const { sent } = one;
  one.sent = null;
  one.saves += 1;
  const news = merge(one, answer.quiz, sent, true);
  tell(one, { news, twins: answer.twins ?? [] });
  return '';
}

/** A save that outlives the page. Browsers carry at most 64 KB this way. */
async function parting(body) {
  const text = JSON.stringify({ ...who(), ...body });
  try {
    const reply = await fetch('/class/api/my/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: text, keepalive: new Blob([text]).size < 60000 });
    const answer = await reply.json();
    return reply.ok || answer.error ? answer : { error: 'offline' };
  } catch { return { error: 'offline' }; }
}

/** Two new quizzes at once must not open two shelves. */
let making = Promise.resolve();
function make(one) {
  const mine = making.then(async () => {
    const title = titleOf(one);
    const by = one.quiz.by.trim();
    const first = !who();
    const answer = await (first ? ask('my/start', { title, by }) : askMine('add', { title, by }));
    if (answer.error) return answer.error;
    if (first) { settle(answer); owe(true); }
    const old = one.id;
    dropDraft(old);
    books.delete(old);
    one.base = wholeQuiz(answer.quiz);
    Object.assign(one, { id: one.base.id, made: true, shelf: who().shelf });
    one.quiz = { ...one.base, title: one.quiz.title, by: one.quiz.by, qs: one.quiz.qs };
    books.set(one.id, one);
    jot(one);
    tell(one, { renamed: old });
    return '';
  });
  making = mine.catch(() => {});
  return mine;
}

/** Waits until everything typed is on the server. False when it can't be now. */
export async function saved(one) {
  for (let i = 0; i < 6 && (one.busy || waiting(one)); i += 1) {
    await push(one);
    if (one.error) return false;
  }
  return !waiting(one);
}

// ---------------------------------------------------------------- opening

/** A quiz by its id: { book } or { error }. A draft left in the browser is put together with it. */
export async function load(id) {
  const here = books.get(id);
  if (here) return { book: here };
  const draft = draftOf(id);
  if (draft && !draft.made) return { book: book(id, { made: false, shelf: draft.shelf, quiz: draft.quiz, touched: true }) };
  if (!who()) return { error: 'gone' };
  const found = await askMine('read', { quiz: id });
  if (books.get(id)) return { book: books.get(id) };
  if (found.error && !draft) return { error: found.error };
  if (!draft) {
    const quiz = wholeQuiz(found.quiz);
    return { book: book(id, { quiz, base: copyOf(quiz), known: new Set(ids(quiz.qs)) }) };
  }
  const one = book(id, { quiz: draft.quiz, base: draft.base, known: new Set(draft.known), sent: draft.sent, touched: true, error: found.error ?? '' });
  if (!found.error) { merge(one, found.quiz, one.sent); one.sent = null; jot(one); }
  if (waiting(one)) later(one, found.error ? AGAIN[found.error] ?? 60000 : 0);
  return { book: one };
}

/** Reads a quiz again, for what was changed on another device. */
export async function refresh(one) {
  if (!one.made || one.busy || waiting(one)) { if (one.error !== 'full') push(one); return; }
  const { saves } = one;
  const found = await askMine('read', { quiz: one.id });
  // An answer older than a save made meanwhile says nothing new.
  if (one.busy || one.saves !== saves) return;
  if (found.error) { if (found.error !== 'offline') { one.error = found.error; tell(one, {}); } return; }
  one.error = '';
  tell(one, { news: merge(one, found.quiz) });
}

/** Sends the drafts that a closed page or a lost connection left behind. */
export async function resume() {
  for (const id of drafts()) {
    if (books.has(id) || !draftOf(id)) continue;
    const { book: one } = await load(id);
    if (one && !one.error) await push(one);
  }
}

export const shelf = { cards: null, role: '', since: 0, error: '' };
export async function openShelf() {
  const mine = who();
  if (!mine) { Object.assign(shelf, { cards: null, role: '', error: '' }); return; }
  const answer = await askMine('open');
  if (who()?.shelf !== mine.shelf) return;
  shelf.error = answer.error ?? '';
  if (answer.error) return;
  Object.assign(shelf, { cards: answer.quizzes, role: answer.role, since: answer.since ?? 0 });
}
