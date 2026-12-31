// All three pages side by side with a pretend class, so one person can see a whole lesson. The
// pretend students are real connections from this page to a real room: nothing here is a mock-up.
import { Line } from './common.js';

const PRETEND = 23;
const byId = (id) => document.getElementById(id);
const say = (text) => { byId('say').textContent = text; };

document.querySelector('nav').addEventListener('click', ({ target }) => {
  if (!target.dataset.view) return;
  document.querySelector('main').dataset.view = target.dataset.view;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b === target));
});

let right = null; // known here because this page is also a teacher; no student's page is told it
let host = null;
let left = false;

function pretend(room, code, skill) {
  let answered = 0;
  const seat = { t: 'join', code, pick: true };
  const line = new Line(room, seat, (m) => {
    if (m.t === 'in') Object.assign(seat, { id: m.id, token: m.token });
    if (m.t === 'over' || m.t === 'no') line.end();
    if (m.t !== 'you' || m.phase !== 'open' || answered === m.n || m.choice !== null) return;
    answered = m.n;
    const think = (0.12 + Math.random() * 0.62) * m.secs * 1000 * (1.25 - skill / 2);
    setTimeout(() => {
      const wrong = Math.floor(Math.random() * m.q.options.length);
      line.say({ t: 'answer', n: m.n, choice: Math.random() < skill && right?.n === m.n ? right.answer : wrong });
    }, Math.min(think, m.left - 400));
  }, () => {});
  return line;
}

async function start() {
  let room = null;
  try {
    room = await (await fetch('/class/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ settings: { count: 5, secs: 20, speed: true } }) })).json();
  } catch { /* said below */ }
  if (!room?.key) { say(room?.error === 'slow' ? 'Many rooms were opened from here just now. Try again in a few minutes.' : 'That did not work. Check your connection and reload the page.'); return; }
  host = new Line(room.room, { t: 'host', key: room.key }, (m) => {
    if (m.t === 'empty') { if (!left) say('That room is closed. Reload the page to try again.'); return; }
    if (m.q && 'answer' in m.q) right = { n: m.n, answer: m.q.answer };
  }, () => {});
  byId('screen').src = `/class/screen/${room.view}`;
  byId('teacher').src = `/class/teach#try=${room.key}`;
  byId('phone').src = `/class/${room.code}`;
  const crowd = [];
  addEventListener('pagehide', () => { left = true; host.say({ t: 'finish' }); });
  for (let i = 0; i < PRETEND; i += 1) {
    crowd.push(pretend(room.room, room.code, 0.35 + Math.random() * 0.6));
    await new Promise((resolve) => { setTimeout(resolve, 120 + Math.random() * 260); });
  }
  say(`${PRETEND} pretend students are in. Type a name on the phone to join them, then press Start.`);
}
start();
