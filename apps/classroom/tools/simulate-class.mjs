// A whole class, played by this script against a running classroom: a teacher, a big screen and any
// number of students, all over real connections.
//
//   node tools/simulate-class.mjs http://localhost:8788 --students 40
//   node tools/simulate-class.mjs https://test.fortressofmuslim.org --students 40
//
// Every fourth student uses the fallback for networks that block sockets, through the very file the
// pages load. It plays a full game, then checks the things that must hold: everyone is counted, nobody is told
// the answer early, the order on the board is the order the answers arrived in, a dropped phone gets
// its place back, a removed name goes, and nothing is left when the room closes.

import { openPipe } from '../public/static/pipe.js';

const base = process.argv[2] ?? 'http://localhost:8788';
const flag = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? Number(process.argv[i + 1]) : fallback; };
const COUNT = flag('students', 40);
const origin = new URL(base).origin;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
let failures = 0;
const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) failures += 1; };

// What pipe.js expects of a browser, with the memory that sockets do not work here already set.
globalThis.location = new URL(origin);
globalThis.sessionStorage = { getItem: () => 'ask', setItem() {} };
const plainFetch = globalThis.fetch;
globalThis.fetch = (url, options = {}) => plainFetch(new URL(url, origin), { ...options, headers: { origin, ...options.headers } });

class Client {
  constructor(room, hello, asks = false) {
    this.all = [];
    const hear = (data) => { this.last = JSON.parse(data); this.all.push({ at: performance.now(), raw: data, ...this.last }); };
    if (asks) {
      this.closed = new Promise((resolve) => {
        this.ws = openPipe(room, { open: () => this.say(hello), message: hear, close: resolve });
      });
      return;
    }
    this.ws = new WebSocket(`${origin.replace(/^http/, 'ws')}/class/live/${room}`, { headers: { origin } });
    this.closed = new Promise((resolve) => { this.ws.onclose = (e) => resolve(e.code); });
    this.opened = new Promise((resolve, reject) => {
      this.ws.onopen = () => { if (hello) this.say(hello); resolve(); };
      this.ws.onerror = () => reject(new Error('could not connect'));
    });
    this.ws.onmessage = ({ data }) => hear(data);
  }
  say(message) { this.ws.send(JSON.stringify(message)); }
  async until(test, what, ms = 15000) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      const found = this.all.findLast((m) => test(m));
      if (found) return found;
      await wait(10);
    }
    throw new Error(`Timed out waiting for ${what}; last was ${JSON.stringify(this.last)?.slice(0, 300)}`);
  }
}

// Just after a deploy, some requests still reach the version before it. The game starts once the
// answer to a question only this version understands has come back a few times running.
for (let good = 0, tries = 0; good < 5 && tries < 60; tries += 1) {
  const reply = await fetch('/class/live/aaaaaaaaaaaaaaaaaaaa/poll', { method: 'POST', body: '{"sid":"nobody"}' }).catch(() => null);
  good = reply?.status === 410 ? good + 1 : 0;
  if (!good) await wait(1000);
}

const post = (body, headers = {}) => fetch(`${origin}/class/api/rooms`, { method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const opened = await (await post({ settings: { count: 5, secs: 10, speed: true } })).json();
check(/^\d{6}$/.test(opened.code), `a room opens with a code (${opened.code})`);
check((await post({}, { origin: 'https://elsewhere.example' })).status === 403, 'another website cannot open one');

const found = await (await fetch(`${origin}/class/api/code/${opened.code}`)).json();
check(found.room === opened.room && found.pass === opened.pass && Object.keys(found).length === 2, 'the code finds the room, and gives away nothing else');
check((await fetch(`${origin}/class/api/code/${opened.code === '100000' ? '100001' : '100000'}`)).status === 404, 'a wrong code finds nothing');

const door = { code: opened.code, pass: opened.pass };
const teacher = new Client(opened.room, { t: 'host', key: opened.key });
const screen = new Client(opened.room, { t: 'screen', key: opened.view });
await Promise.all([teacher.opened, screen.opened]);
const alone = await (await fetch(`${base}/class/api/questions`, { method: 'POST', body: JSON.stringify({ settings: { topics: ['surahs'], count: 20 } }) })).json();
check(alone.questions.length === 20 && alone.questions.every((q) => !q.arabic || typeof q.arabic === 'string') && alone.questions.some((q) => q.arabic), 'questions for a smart board on its own, Arabic included');
const smartboard = new Client(opened.room, { t: 'screen', ...door });
check((await smartboard.until((m) => m.t === 'screen', 'the board by code')).code === opened.code, 'a smart board can show the class with only the code');
const lastWeek = new Client(opened.room, { t: 'screen', code: opened.code, pass: 'guess' });
check((await lastWeek.closed) === 4004, 'and not without having looked the code up');
const intruder = new Client(opened.room, { t: 'host', key: '0'.repeat(40) });
check((await intruder.closed) === 4004, 'a made-up teacher key is turned away');

const ticket = 'abcdefghijkmnpqrstuv';
teacher.say({ t: 'offer', ticket });
await teacher.until((m) => m.t === 'offered', 'the QR code');
const phone = new Client(opened.room, { t: 'borrow', ticket });
const pair = await teacher.until((m) => m.t === 'borrow', 'the phone asking');
const match = await phone.until((m) => m.t === 'match', 'the number');
check(pair.ticket === ticket && /^\d{6}$/.test(pair.number) && pair.number === match.number, 'the teacher and phone see the same number');
const second = new Client(opened.room, { t: 'borrow', ticket }, true);
await second.until((m) => m.why === 'used', 'the second phone refused');
teacher.say({ t: 'lend', ticket, number: match.number });
const { token } = await phone.until((m) => m.t === 'lent', 'one lesson on this phone');
await phone.until((m) => m.t === 'host', 'remote controls');
check(Boolean(token) && !second.all.some((m) => m.t === 'lent' || m.t === 'host') &&
  ![phone, second, screen].some((c) => c.all.some((m) => m.raw.includes(opened.key))), 'only the first phone gets control and nobody gets the permanent key');
second.ws.close();
const reconnected = new Client(opened.room, { t: 'remote', token });
await reconnected.until((m) => m.t === 'host', 'remote reconnect');
teacher.say({ t: 'revoke' });
await Promise.all([phone.closed, reconnected.closed]);
const revoked = new Client(opened.room, { t: 'remote', token });
check((await revoked.until((m) => m.t, 'remote revoked')).why === 'used', 'all connections lose access when the teacher disconnects the phone');
revoked.ws.close();

let started = performance.now();
const students = Array.from({ length: COUNT }, (_, i) => new Client(opened.room, { t: 'join', ...door, name: `Student ${i + 1}` }, i % 4 === 3));
await Promise.all(students.map((s) => s.until((m) => m.t === 'you', 'a seat')));
console.log(`     ${COUNT} students seated, ${Math.floor(COUNT / 4)} of them without sockets, in ${Math.round(performance.now() - started)} ms`);
await teacher.until((m) => m.players?.length === COUNT, 'the full list');
check(teacher.last.players.every((p) => p.on), `the teacher sees all ${COUNT} connected`);
const copycat = new Client(opened.room, { t: 'join', ...door, name: 'student 1' });
check((await copycat.until((m) => m.t === 'no', 'a refusal')).why === 'taken', 'two students cannot share a name');
copycat.say({ t: 'join', ...door, name: 'sh1t' });
check((await copycat.until((m) => m.t === 'no' && m.why !== 'taken', 'a refusal')).why === 'rude', 'a swear word does not reach the wall');
copycat.say({ t: 'join', ...door, pick: true });
await copycat.until((m) => m.t === 'you', 'a given name');
check(copycat.last.name !== undefined, `asking for a name gives one (${copycat.last.name})`);
const stranger = new Client(opened.room, { t: 'join', code: '111111', pass: opened.pass, name: 'Sneaky' });
check((await stranger.until((m) => m.t === 'no', 'a refusal')).why === 'closed', 'last week\'s code does not work');

let last = 0;
// A press right after a step is taken for a double press, so this teacher waits a moment, as people do.
const press = async (from) => { await wait(900); teacher.say({ t: 'next', from }); };
const delays = [];
for (let n = 1; n <= 5; n += 1) {
  await teacher.until((m) => (n === 1 ? m.phase === 'lobby' : m.phase === 'board' && m.n === n - 1), 'the step before');
  await press(n === 1 ? 'lobby:0' : `board:${n - 2}`);
  const ready = await teacher.until((m) => m.phase === 'ready' && m.n === n, 'the question');
  const right = ready.q.answer;
  students[0].say({ t: 'answer', n, choice: right }); // too early: must not count
  await press(`ready:${n - 1}`);
  await Promise.all(students.map((s) => s.until((m) => m.phase === 'open' && m.n === n, 'the answers')));
  const arrivals = students.map((s) => s.all.findLast((m) => m.phase === 'open' && m.n === n).at);
  delays.push(Math.max(...arrivals) - Math.min(...arrivals));

  // Student 1 is always first and right; every third student is wrong; the last never answers.
  const playing = students.slice(0, -1);
  if (n === 3) {
    // One phone loses its connection in the middle of a question and comes back.
    const mine = students[4].all.find((m) => m.t === 'in');
    students[4].ws.close();
    await wait(60);
    students[4] = new Client(opened.room, { t: 'join', ...door, id: mine.id, token: mine.token });
    const back = await students[4].until((m) => m.phase === 'open' && m.n === n, 'the same question again');
    check(back.name === 'Student 5' && back.left > 0, 'a dropped phone comes back to its own place, in the same question');
    playing[4] = students[4];
  }
  started = performance.now();
  playing[0].say({ t: 'answer', n, choice: right });
  playing[0].say({ t: 'answer', n, choice: (right + 1) % ready.q.options.length }); // no second thoughts
  await wait(150);
  playing.slice(1).forEach((s, i) => s.say({ t: 'answer', n, choice: (i + 2) % 3 === 0 ? (right + 1) % ready.q.options.length : right }));
  copycat.say({ t: 'answer', n, choice: right });
  await screen.until((m) => m.phase === 'open' && m.n === n && m.answered === COUNT, 'every answer on the screen');
  console.log(`     question ${n}: ${COUNT} answers counted in ${Math.round(performance.now() - started)} ms`);
  if (n === 4) {
    // The last phone blinks off with everyone else done: the round waits for it.
    const mine = students.at(-1).all.find((m) => m.t === 'in');
    students.at(-1).ws.close();
    await wait(1500);
    check(teacher.last.phase === 'open', 'the round waits for a phone that dropped out');
    students[COUNT - 1] = new Client(opened.room, { t: 'join', ...door, id: mine.id, token: mine.token });
    await students.at(-1).until((m) => m.phase === 'open' && m.n === n, 'the same question again');
  }
  if (n === 2) await press('open:1');
  else students.at(-1).say({ t: 'answer', n, choice: (right + 1) % ready.q.options.length }); // the last one in closes it
  const shut = await students[0].until((m) => m.phase === 'closed' && m.n === n, 'the result');
  check(shut.choice === right && shut.points > 90, `question ${n}: the first tap stands and scores ${shut.points}`);
  last += shut.points;
  teacher.say({ t: 'next', from: `closed:${n - 1}` }); // the end of a double press
  await wait(200);
  check(teacher.last.phase === 'closed', 'a double press skips nothing');
  await press(`closed:${n - 1}`);
  if (n < 5) {
    const board = await screen.until((m) => m.phase === 'board' && m.n === n, 'the leaders');
    check(board.top[0].name === 'Student 1' && board.top[0].score === last, `question ${n}: the fastest right answer leads`);
  }
}
const final = await screen.until((m) => m.phase === 'final', 'the end');
check(final.top[0].name === 'Student 1' && final.top.length === 3, `the final three are shown, led by ${final.top[0].name} on ${final.top[0].score}`);

const early = [...students, screen].flatMap((c) => c.all).filter((m) => (m.phase === 'ready' || m.phase === 'open') && m.q && ('answer' in m.q || 'explain' in m.q));
check(early.length === 0, 'no phone and no big screen was sent an answer early');
check(students.flatMap((c) => c.all).filter((m) => m.phase === 'ready' && m.q.options).length === 0, 'no phone was sent the choices before the round opened');
check(students.every((s, i) => !s.all.some((m) => students.some((_, j) => j !== i && new RegExp(`Student ${j + 1}"`).test(m.raw)))), 'no phone was told another student\'s name');
console.log(`     a question reached the first and last phone ${Math.round(Math.max(...delays))} ms apart at most`);
const bytes = students[0].all.reduce((sum, m) => sum + m.raw.length, 0);
console.log(`     one phone downloaded ${(bytes / 1024).toFixed(1)} KB of game in all`);

teacher.say({ t: 'remove', id: students[1].all.find((m) => m.t === 'in').id });
check((await students[1].until((m) => m.t === 'no', 'being removed')).why === 'removed', 'the teacher can remove a name');
await teacher.until((m) => m.players?.length === COUNT, 'the shorter list');
let asked = performance.now();
teacher.say({ t: 'again', settings: { count: 5, secs: 10 } });
const again = await students[0].until((m) => m.phase === 'lobby' && m.total === 5 && m.at > asked, 'another round');
check(again.name === 'Student 1', 'the same class can play again');
asked = performance.now();
students[1].say({ t: 'join', ...door, name: 'Student. 2' });
check((await students[1].until((m) => m.t === 'no' && m.at > asked, 'a refusal')).why === 'removed', 'a removed name cannot come straight back');
teacher.say({ t: 'lock', on: true });
await teacher.until((m) => m.locked === true, 'the closed door');
asked = performance.now();
students[1].say({ t: 'join', ...door, name: 'Another' });
check((await students[1].until((m) => m.t === 'no' && m.at > asked, 'a refusal')).why === 'locked', 'a closed door stays closed');

teacher.say({ t: 'finish' });
check((await Promise.all([students[0].closed, students[3].closed])).every((code) => code === 4003), 'closing the room sends everyone out');
await screen.until((m) => m.t === 'empty', 'an empty screen');
// Everyone is sent out first and the code is given back a moment later, so it is looked up a few times.
let status = 0;
for (let i = 0; i < 20 && status !== 404; i += 1) {
  ({ status } = await fetch(`${origin}/class/api/code/${opened.code}`));
  if (status !== 404) await wait(100);
}
check(status === 404, 'the code no longer works');
const later = new Client(opened.room, { t: 'host', key: opened.key });
check((await later.until((m) => m.t, 'an answer')).t === 'empty', 'nothing of the class is left');

console.log(failures ? `\n${failures} failed` : '\nEverything held.');
process.exit(failures ? 1 : 0);
