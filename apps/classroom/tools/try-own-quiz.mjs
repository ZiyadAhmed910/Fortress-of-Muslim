// Teachers' own quizzes, tried against a running classroom the way the pages use them: writing one,
// changing it on two devices, sharing, a lost and a leaked link, two classes at once, and what a
// stranger must not get. It deletes everything it made at the end.
//
//   node tools/try-own-quiz.mjs https://test.fortressofmuslim.org

import { openPipe } from '../public/static/pipe.js';

const origin = new URL(process.argv[2] ?? 'http://localhost:8788').origin;
let failures = 0;
const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) failures += 1; };
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

globalThis.location = new URL(origin);
globalThis.sessionStorage = { getItem: () => 'ask', setItem() {} };
const plainFetch = globalThis.fetch;
globalThis.fetch = (url, options = {}) => plainFetch(new URL(url, origin), { ...options, headers: { origin, ...options.headers } });

async function ask(path, body, headers = {}) {
  const reply = await fetch(`/class/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  return { status: reply.status, ...(await reply.json().catch(() => ({ error: 'no answer' }))) };
}
/** One kind of screen in a lesson: the teacher's page, a phone or the big screen. */
class Screen {
  constructor(room, hello) {
    this.all = [];
    this.pipe = openPipe(room, { open: () => this.say(hello), message: (data) => this.all.push(JSON.parse(data)), close() {} });
  }
  say(message) { this.pipe.send(JSON.stringify(message)); }
  async until(test, what) {
    for (let i = 0; i < 300; i += 1) {
      const found = this.all.findLast(test);
      if (found) return found;
      await wait(50);
    }
    throw new Error(`Timed out waiting for ${what}; last was ${JSON.stringify(this.all.at(-1))?.slice(0, 300)}`);
  }
}

const letters = 'abcdefghijkmnpqrstuvwxyz23456789';
const id = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => letters[b % 32]).join('');
const blank = { r: 0, kind: 'choice', ar: '', ref: '', unsure: null, note: '', long: false, from: '', twin: false };
const Q = {
  salt: { ...blank, id: id(), ask: 'What is table salt made of?', right: 'Sodium and chlorine', slot: 3, wrong: ['Carbon and oxygen', 'Iron', 'Copper', 'All of these'], note: 'NaCl.', long: true },
  boil: { ...blank, id: id(), kind: 'tf', ask: 'Water boils at 100 degrees at sea level.', right: 'True', wrong: ['', '', ''] },
  half: { ...blank, id: id(), ask: 'Not finished yet', right: '', wrong: ['', '', ''] },
};

// Just after a deploy some requests still reach the version before it.
for (let good = 0, tries = 0; good < 5 && tries < 60; tries += 1) {
  const on = await fetch('/class/api/catalogue').then((r) => r.json()).then((c) => c.own === true, () => false);
  good = on ? good + 1 : 0;
  if (!on) await wait(2000);
}

const { shelf, key, quiz, error } = await ask('my/start', { title: 'Try: chemistry', by: 'Class 7B' });
if (error) { console.log(`FAIL could not begin: ${error}`); process.exit(1); }
const mine = { shelf, key };
const about = { ...mine, quiz: quiz.id };
let now = { key };
try {
  // ---------------------------------------------------------------- writing
  const list = [Q.salt, Q.boil, Q.half];
  const order = list.map((q) => q.id);
  const first = await ask('my/save', { ...about, order, known: order, qs: list });
  check(first.quiz?.qs.length === 3 && first.quiz.qs[0].ask === Q.salt.ask && first.quiz.qs[0].slot === 3, 'a quiz is saved and comes back as it was written');
  const card = (await ask('my/open', mine)).quizzes?.[0];
  check(card?.count === 3 && card.ready === 2, 'the list counts the finished questions apart');

  const [salt] = first.quiz.qs;
  const added = { ...blank, id: id(), ask: 'Which gas do plants take in?', right: 'Carbon dioxide', wrong: ['Helium', '', ''] };
  await ask('my/save', { ...about, order: [...order, added.id], known: [...order, added.id], qs: [added] });
  const other = await ask('my/save', { ...about, order, known: order, qs: [{ ...salt, note: 'Two elements.' }] });
  check(other.quiz?.qs.length === 4 && other.quiz.qs[0].note === 'Two elements.' && other.twins.length === 0, 'different questions changed on two devices both stay');
  const late = await ask('my/save', { ...about, order, known: order, qs: [{ ...salt, note: 'From an older page.' }] });
  check(late.twins?.length === 1 && late.quiz.qs[0].note === 'From an older page.' && late.quiz.qs[1].twin && late.quiz.qs[1].note === 'Two elements.', 'the same question changed on two devices is kept twice');
  const [twin] = late.twins;
  const known = [...order, added.id, twin];
  const gone = await ask('my/save', { ...about, order: [...order, added.id], known, qs: [] });
  check(gone.quiz?.qs.length === 4 && !gone.quiz.qs.some((q) => q.id === twin), 'a deleted question is gone');
  const long = await ask('my/save', { ...about, order, known: order, qs: [{ ...salt, ask: 'x'.repeat(151) }] });
  check(long.status === 413, 'a question that is too long is refused, not cut');

  // ---------------------------------------------------------------- somebody else
  const stranger = key.replace(/./g, (c) => letters[(letters.indexOf(c) + 7) % 32]);
  const tries = await Promise.all(['open', 'read', 'save', 'share', 'delete', 'versions', 'version', 'rekey', 'lend', 'forget', 'add']
    .map((call) => ask(`my/${call}`, { ...about, key: stranger, on: true, order: [], known: order, qs: [], title: 'x' })));
  check(tries.every((t) => t.status === 403 && t.error === 'key'), 'nobody opens, changes or deletes a quiz with a wrong key');
  check((await ask('my/read', { ...mine, shelf: 'aaaaaaaaaa', quiz: quiz.id })).status === 403, 'a shelf that is not there says only that the link is wrong');
  check((await ask('my/open', mine, { origin: 'https://example.com' })).status === 403, 'another website cannot ask in a visitor\'s name');
  check((await ask('rooms', { own: { ...about, key: stranger }, settings: {} })).status === 403, 'nor can a stranger start a lesson with it');
  check((await ask('shared', { share: `${shelf}aaaaaaaaaa` })).status === 404, 'a quiz that is not shared cannot be looked at');

  // ---------------------------------------------------------------- sharing
  const { share } = await ask('my/share', { ...about, on: true });
  const seen = await ask('shared', { share });
  check(share?.length === 20 && seen.title === 'Try: chemistry' && seen.questions.length === 3, 'a share link shows the finished questions');
  check(!JSON.stringify(seen).includes(key), 'and does not give away the private link');
  const copy = await ask('my/add', { ...mine, title: 'Try: a copy', by: '', copy: { share } });
  check(copy.quiz?.qs.length === 3 && copy.quiz.id !== quiz.id && copy.quiz.qs.every((q) => !order.includes(q.id)), 'another teacher\'s copy is a quiz of its own');
  await ask('my/share', { ...about, on: false });
  check((await ask('shared', { share })).status === 404, 'a link that stopped being shared stops working');

  // ---------------------------------------------------------------- lessons
  const settings = { secs: 10, speed: true, names: 'given', order: 'mine', extra: 0 };
  const open = () => ask('rooms', { own: about, settings });
  const [a, b] = await Promise.all([open(), open()]);
  check(a.code && b.code && a.room !== b.room, 'two classes can use the quiz at once');
  const door = await fetch(`/class/api/code/${a.code}`).then((r) => r.json());
  const teacher = new Screen(a.room, { t: 'host', key: a.key });
  const board = new Screen(a.room, { t: 'screen', key: a.view });
  const phone = new Screen(door.room, { t: 'join', code: a.code, pass: door.pass, knock: true });
  const second = new Screen(b.room, { t: 'host', key: b.key });
  const lobby = await board.until((m) => m.t === 'screen' && m.phase === 'lobby', 'the lobby');
  check(lobby.quiz?.title === 'Try: chemistry' && lobby.quiz.own === 'all', 'the big screen names the quiz and says a teacher wrote it');
  await phone.until((m) => m.t === 'you', 'a place in the class');
  // A page can press nothing before it is connected; this script could.
  await teacher.until((m) => m.t === 'host' && m.players.length === 1, 'the teacher\'s page');
  teacher.say({ t: 'next', from: 'lobby:0' });
  await teacher.until((m) => m.phase === 'ready', 'the first question');
  await wait(900);
  teacher.say({ t: 'next', from: 'ready:0' });
  const asked = await phone.until((m) => m.t === 'you' && m.phase === 'open', 'the answers');
  check(asked.q.own === true && asked.q.options.length === 5 && asked.q.options[4] === 'All of these', 'the phone gets the teacher\'s question, "All of these" last');
  check(asked.q.answer === undefined && asked.q.explain === undefined, 'without the right answer');
  check(asked.span === 20000 && asked.secs === 20, 'a question with extra time has twice the time');
  // The teacher changes the quiz in the middle of the lesson.
  const latest = (await ask('my/read', about)).quiz.qs;
  await ask('my/save', { ...about, order: latest.map((q) => q.id), known, qs: latest.map((q) => ({ ...q, ask: `${q.ask} (new)`.slice(0, 150) })) });
  phone.say({ t: 'answer', n: 1, choice: asked.q.options.indexOf(Q.salt.right) });
  const closed = await phone.until((m) => m.phase === 'closed', 'the answer');
  check(closed.points > 60 && closed.q.answer === asked.q.options.indexOf(Q.salt.right), 'the right answer earns points');
  check(!closed.q.prompt.includes('(new)'), 'a lesson that is running keeps its questions');
  teacher.say({ t: 'finish' });
  const [quiet] = [await second.until((m) => m.t === 'host', 'the second class')];
  check(quiet.phase === 'lobby' && quiet.players.length === 0, 'and the other class never noticed');
  second.say({ t: 'finish' });

  const solo = await ask('rooms', { own: about, settings: { ...settings, solo: true, secs: 0 } });
  const remote = new Screen(solo.room, { t: 'host', key: solo.key });
  const wall = new Screen(solo.room, { t: 'screen', key: solo.view });
  const lateDoor = await fetch(`/class/api/code/${solo.code}`).then((r) => r.json());
  const eager = new Screen(solo.room, { t: 'join', code: solo.code, pass: lateDoor.pass, knock: true });
  check((await eager.until((m) => m.t === 'no', 'the closed door')).why === 'solo', 'nobody can join a lesson for the smart board only');
  await remote.until((m) => m.t === 'host', 'the remote');
  remote.say({ t: 'next', from: 'lobby:0' });
  const shown = await wall.until((m) => m.phase === 'open', 'a question on the wall');
  check(shown.solo === true && shown.left === 0 && shown.q.prompt.includes('(new)'), 'the wall shows it with no countdown, and with the latest words');
  await wait(900);
  remote.say({ t: 'next', from: 'open:0' });
  await wall.until((m) => m.phase === 'closed' && m.q.answer !== undefined, 'the answer on the wall');
  await wait(900);
  remote.say({ t: 'next', from: 'closed:0' });
  await wall.until((m) => m.phase === 'open' && m.n === 2, 'the next question');
  remote.say({ t: 'finish' });
  const local = await ask('questions', { own: about, settings: { order: 'mixed', extra: 3 } });
  check(local.questions?.length === 6 && local.title === 'Try: chemistry' && local.questions.slice(0, 3).every((q) => q.own) && !local.questions.slice(3).some((q) => q.own), 'the smart board can add three ready questions, not marked as the teacher\'s');

  // ---------------------------------------------------------------- another device, a lost and a leaked link
  const lent = await ask('my/lend', mine);
  check(/^[a-z]+ \d{4}$/.test(lent.code ?? ''), 'a code opens the quizzes on another device');
  const claimed = await ask('my/claim', { code: ` ${lent.code?.toUpperCase()} ` });
  check(claimed.key === key && (await ask('my/claim', { code: lent.code })).status === 404, 'once');
  now = await ask('my/rekey', mine);
  check(now.key && now.key !== key && (await ask('my/open', { shelf, key: now.key })).role === 'own', 'a new private link opens everything');
  const old = await ask('my/open', mine);
  check(old.role === 'old' && (await ask('my/save', { ...about, order: [], known: order, qs: [] })).error === 'old' && (await ask('my/forget', mine)).error === 'old', 'the old one can look and change nothing');
  check((await ask('rooms', { own: about, settings })).error === 'old', 'nor start a lesson');

  const fresh = { shelf, key: now.key, quiz: quiz.id };
  await ask('my/delete', fresh);
  check((await ask('my/read', fresh)).status === 404, 'a deleted quiz is gone');
  await ask('my/delete', { ...fresh, back: true });
  check((await ask('my/read', fresh)).quiz?.qs.length === 4, 'and can be brought back');
  check((await ask('reports', { key: 'a'.repeat(20) })).status === 403, 'the list of reports needs its key');
} catch (problem) {
  check(false, problem.message);
} finally {
  const done = await ask('my/forget', { shelf, key: now.key ?? key });
  check(done.status === 200 && (await ask('my/open', { shelf, key: now.key ?? key })).status === 403, 'deleting everything leaves nothing');
}
console.log(failures ? `\n${failures} failed` : '\nAll good');
process.exit(failures ? 1 : 0);
