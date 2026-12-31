import { Line, badge, esc, nth, roomFor, runBar, spaced, viewFor } from './common.js';
import { qrSvg } from './qr.js';

const app = document.getElementById('app');
const net = document.getElementById('net');
const sheet = document.getElementById('sheet');
const KEY = 'halaqaTeacher';
const LAST = 'halaqaSettings';

const store = {
  get(name) { try { return localStorage.getItem(name); } catch { return null; } },
  set(name, value) { try { localStorage.setItem(name, value); } catch { /* private browsing: this visit only */ } },
};

// A phone used as the remote arrives with the key after the #, which browsers never send anywhere.
// It is taken out of the address at once, so it is not left on show or in a bookmark.
const carried = /^#k=([0-9a-f]{40})$/.exec(location.hash)?.[1];
if (carried) {
  store.set(KEY, carried);
  history.replaceState(null, '', location.pathname);
}
// The try-it page lends a key for its own room, which must not replace the teacher's.
const lent = /^#try=([0-9a-f]{40})$/.exec(location.hash)?.[1];
let hostKey = carried ?? lent ?? store.get(KEY);
let viewKey = '';
let line = null;
let state = null;
let shown = '';
let peek = false;
let catalogue = null;
// The setup form is up for a room that is already open: news from the room waits behind it.
let editing = false;

const wanted = { topics: [], age: 'any', count: 10, secs: 20, speed: true, names: 'typed' };
try { Object.assign(wanted, JSON.parse(store.get(LAST) ?? '{}')); } catch { /* start from the usual choices */ }

const screenUrl = () => `${location.origin}/class/screen/${viewKey}`;
const $ = (query, from = app) => from.querySelector(query);

// ---------------------------------------------------------------- setting up

const chip = (type, name, value, label, checked, extra = '') => `<label class="chip"><input type="${type}" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}${extra}><span>${label}</span></label>`;

function fitting() {
  const topics = wanted.topics.length ? catalogue.topics.filter((t) => wanted.topics.includes(t.id)) : catalogue.topics;
  return topics.reduce((sum, t) => sum + (t.counts[wanted.age] ?? 0), 0);
}

async function setup(error = '') {
  editing = Boolean(error && error.again);
  if (editing) Object.assign(wanted, state.settings); else state = null;
  shown = 'setup';
  sheet.close();
  if (!catalogue) {
    app.innerHTML = '<p class="setup">Getting the question sets...</p>';
    try {
      catalogue = await (await fetch('/class/api/catalogue')).json();
    } catch {
      app.innerHTML = '<div class="setup"><h1>You are offline</h1><p>The class quiz needs an internet connection.</p><button class="go" id="retry">Try again</button></div>';
      $('#retry').onclick = () => setup();
      return;
    }
    if (shown !== 'setup') return;
  }
  wanted.topics = wanted.topics.filter((id) => catalogue.topics.some((t) => t.id === id));
  const again = editing;
  const round = again && state.phase === 'final';
  app.innerHTML = `<form class="setup">
    <h1>${again ? (round ? 'Another round' : 'Change the quiz') : 'Start a class quiz'}</h1>
    <p>Students join on their phones with a code. Put the questions on the big screen and go at your own pace. ${again || lent ? '' : '<a href="/class/try">Try it first with a pretend class</a> or <a href="/class/about">read how it works</a>.'}</p>
    <fieldset><legend>Topics <small>choose any, or leave empty for a mix</small></legend><div class="chips" id="topics"></div></fieldset>
    <fieldset><legend>Age</legend><div class="chips">${[{ id: 'any', label: 'All ages' }, ...catalogue.ages.map((a) => ({ id: a.id, label: `${a.name} <small>${a.label}</small>` }))].map((a) => chip('radio', 'age', a.id, a.label, wanted.age === a.id)).join('')}</div></fieldset>
    <div class="row">
      <fieldset><legend>Questions</legend><div class="chips">${[5, 10, 15, 20].map((n) => chip('radio', 'count', n, n, wanted.count === n)).join('')}</div></fieldset>
      <fieldset><legend>Seconds to answer</legend><div class="chips">${[10, 20, 30, 45].map((n) => chip('radio', 'secs', n, n, wanted.secs === n)).join('')}</div></fieldset>
    </div>
    <label class="switch"><input type="checkbox" name="speed"${wanted.speed ? ' checked' : ''}><span><b>Faster answers earn more</b><small>A right answer is worth 60 to 100 points. Off, every right answer is worth 100, which suits younger children.</small></span></label>
    <label class="switch"><input type="checkbox" name="names"${wanted.names === 'given' ? ' checked' : ''}><span><b>Give everyone a friendly name</b><small>Like "Bright Falcon". Nobody types a name of their own.</small></span></label>
    <div class="start"><button class="go">${again ? (round ? 'Play again' : 'Use these') : 'Open the room'}</button>${again ? '<button type="button" class="link" id="back">Go back</button>' : ''}<p id="fit"></p></div>
    <p class="err" role="alert">${esc(typeof error === 'string' ? error : '')}</p>
  </form>`;
  const form = $('form');
  const refresh = () => {
    $('#topics').innerHTML = catalogue.topics.map((t) => chip('checkbox', 'topics', t.id, `${esc(t.name)} <small>${t.counts[wanted.age] ?? 0}</small>`, wanted.topics.includes(t.id))).join('');
    fitText();
  };
  const fitText = () => {
    const n = fitting();
    $('#fit').textContent = n === 0 ? 'No questions for that choice yet.' : n < wanted.count ? `Only ${n} fit, so the quiz will have ${n}.` : `${n} questions to draw from.`;
    $('.go').disabled = n === 0;
  };
  refresh();
  form.addEventListener('change', (event) => {
    const data = new FormData(form);
    wanted.topics = data.getAll('topics');
    wanted.age = data.get('age');
    wanted.count = Number(data.get('count'));
    wanted.secs = Number(data.get('secs'));
    wanted.speed = data.has('speed');
    wanted.names = data.has('names') ? 'given' : 'typed';
    store.set(LAST, JSON.stringify(wanted));
    if (event.target.name === 'age') refresh(); else fitText();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (again) { editing = false; shown = ''; line.say({ t: 'again', settings: wanted }); } else openRoom();
  });
  if (again) $('#back').onclick = () => { editing = false; shown = ''; draw(); };
}

async function openRoom() {
  const button = $('.go');
  button.disabled = true;
  button.textContent = 'Opening...';
  let answer = null;
  try {
    const response = await fetch('/class/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: hostKey ?? undefined, settings: wanted }) });
    answer = await response.json();
  } catch { answer = { error: 'offline' }; }
  if (!answer.key) {
    return setup(answer.error === 'slow' ? 'Many rooms were opened from here just now. Wait a few minutes and try again.' : 'That did not work. Check your connection and try again.');
  }
  if (hostKey !== answer.key || !line) {
    hostKey = answer.key;
    if (!lent) store.set(KEY, hostKey);
    await connect();
  }
}

// ---------------------------------------------------------------- running it

async function connect() {
  viewKey = await viewFor(hostKey);
  const room = await roomFor(viewKey);
  line?.end();
  line = new Line(room, { t: 'host', key: hostKey }, (message) => {
    if (message.t === 'empty') { setup(); return; }
    if (message.t !== 'host') return;
    if (editing) { state = message; return; }
    const before = state && `${state.phase}${state.n}`;
    state = message;
    if (before !== `${state.phase}${state.n}`) { peek = false; shown = ''; }
    draw();
  }, (up) => { net.hidden = up; });
}

const NEXT = {
  lobby: () => 'Start the quiz', ready: () => 'Show the answers now', open: () => 'Stop and show the answer',
  closed: (s) => (s.n === s.total ? 'Show the final results' : 'Show the leaders'), board: () => 'Next question',
};

function people(s) {
  const here = s.players.filter((p) => p.on).length;
  const list = s.phase === 'lobby' ? [...s.players].sort((a, b) => b.id - a.id) : s.players;
  return `<h2>Students <span>${here === s.players.length ? here : `${here} of ${s.players.length} connected`}</span></h2>${list.length ? `<ul>${list.map((p) => `<li class="${p.done ? 'done' : ''}${p.on ? '' : ' away'}"><span class="dot" title="${p.done ? 'Answered' : 'Not answered'}"></span><b dir="auto" title="${p.on ? '' : 'Not connected'}">${esc(p.name)}</b><i>${s.phase === 'lobby' ? '' : p.score}</i><button data-remove="${p.id}" aria-label="Remove ${esc(p.name)}" title="Remove this name">&times;</button></li>`).join('')}</ul>` : '<p class="empty">Names appear here as students join.</p>'}`;
}

function answers(s) {
  const { q } = s;
  const open = s.counts || peek;
  return `<ul class="answers">${q.options.map((text, i) => `<li class="${open && i === q.answer ? 'yes' : ''}">${badge(i)}<span dir="auto">${esc(text)}</span>${s.counts ? `<em>${s.counts[i]}</em>` : ''}</li>`).join('')}</ul>
    ${s.counts ? `<p class="explain" dir="auto">${esc(q.explain)}${q.source ? ` <b>${esc(q.source)}</b>` : ''}</p>` : `<button class="link" data-do="peek">${peek ? 'Hide the answer' : 'Show me the answer'}</button>`}`;
}

function stagebox(s) {
  const drive = `<div class="drive"><button class="go" data-do="next"${s.phase === 'lobby' && !s.players.length ? ' disabled' : ''}>${NEXT[s.phase](s)}</button><span class="hint keys">or press <kbd>Space</kbd></span></div>`;
  if (s.phase === 'lobby') {
    return `<div class="step"><span>${s.total} questions, ${s.secs} seconds each</span><button class="link" data-do="change">Change</button></div>
      <p class="big"><b data-n>${s.players.length}</b> <span data-w>${s.players.length === 1 ? 'student is in' : 'students are in'}</span></p>
      <p class="explain">1. Open the big screen and move it to the projector.<br>2. Students go to <b>${esc(location.host)}/class</b> and type the code, or scan it.<br>3. Start when everyone is in. Latecomers can still join.</p>
      <div><button class="btn" data-do="screen">Open the big screen</button> <button class="btn" data-do="help">PowerPoint and remote</button></div>${drive}`;
  }
  const step = `<div class="step"><span>Question <b>${s.n}</b> of ${s.total}</span><span><b data-n>${s.answered}</b> of <span data-p>${s.players.length}</span> answered</span></div>`;
  const timer = s.span ? '<div class="bar"><i></i></div>' : '';
  const ask = `<div class="askrow"><p class="ask" dir="auto">${esc(s.q.prompt)}</p>${s.q.image ? `<img class="pic" src="/${esc(s.q.image.src.replace(/^\/+/, ''))}" alt="${esc(s.q.image.alt)}">` : ''}</div>${s.q.arabic ? `<p class="ar" dir="rtl" lang="ar">${esc(s.q.arabic)}</p>` : ''}`;
  if (s.phase === 'board') {
    return `${step}<p class="ask">Leaders so far</p><ul class="answers">${s.players.filter((p) => p.score > 0).slice(0, 5).map((p) => `<li><em>${nth(p.rank)}</em><span dir="auto">${esc(p.name)}</span><em>${p.score}</em></li>`).join('')}</ul>${drive}`;
  }
  return `${step}${timer}${ask}${answers(s)}${drive}`;
}

function results(s) {
  const hardest = s.review.length && s.players.length ? [...s.review].sort((a, b) => a.right - b.right)[0] : null;
  return `<div class="results"><div class="panel"><h1>Quiz finished</h1><p class="big"><b>${s.share}%</b> of answers were right, across ${s.players.length} students.</p>
    ${hardest ? `<p class="explain">Worth going over again: "${esc(hardest.prompt)}" The answer is ${esc(hardest.answer)}, and ${hardest.right} of ${s.players.length} knew it.</p>` : ''}
    <div class="start"><button class="go" data-do="again">Play again with this class</button><button class="btn" data-do="finish">Close the room and delete it</button></div>
    <p class="hint">Only you can see this page. Names and answers are deleted by themselves half an hour after the quiz ends.</p></div>
    <div class="live"><div class="panel wide"><table><thead><tr><th>Student</th><th>Right</th><th>Points</th></tr></thead><tbody>${s.players.map((p) => `<tr><td dir="auto">${esc(p.name)}</td><td>${p.correct} of ${s.review.length}</td><td>${p.score}</td></tr>`).join('')}</tbody></table></div>
    <div class="panel wide"><table><thead><tr><th>Question</th><th>Right</th></tr></thead><tbody>${s.review.map((q) => `<tr><td dir="auto">${esc(q.prompt)}<small>${esc(q.answer)}</small></td><td>${q.right}</td></tr>`).join('')}</tbody></table></div></div></div>`;
}

function draw() {
  const s = state;
  if (!s) return;
  if (s.phase === 'final') {
    shown = 'final';
    app.innerHTML = results(s);
    return;
  }
  const now = `${s.phase}${s.n}${peek}`;
  if (shown === now) {
    // Only the numbers moved. Leaving the rest alone keeps the timer running and a finger on Next.
    $('.people').innerHTML = people(s);
    const n = $('[data-n]');
    if (n) n.textContent = s.phase === 'lobby' ? s.players.length : s.answered;
    const w = $('[data-w]');
    if (w) w.textContent = s.players.length === 1 ? 'student is in' : 'students are in';
    const p = $('[data-p]');
    if (p) p.textContent = s.players.length;
    const go = $('[data-do="next"]');
    if (s.phase === 'lobby' && go) go.disabled = !s.players.length;
    $('#lock').checked = s.locked;
    return;
  }
  shown = now;
  app.innerHTML = `<div class="live"><div class="bar1"><p class="code"><span>${esc(location.host)}/class</span><b>${spaced(s.code)}</b></p>
      ${s.phase === 'lobby' ? '' : '<button class="btn" data-do="screen">Big screen</button><button class="btn" data-do="help">PowerPoint and remote</button>'}
      <label class="switch"><input type="checkbox" id="lock"${s.locked ? ' checked' : ''}><span><b>Close the door</b></span></label>
      <button class="btn" data-do="end">${s.phase === 'lobby' ? 'Cancel' : 'End quiz'}</button></div>
    <section class="panel stagebox">${stagebox(s)}</section><aside class="panel people">${people(s)}</aside></div>`;
  $('#lock').onchange = (event) => line.say({ t: 'lock', on: event.target.checked });
  runBar($('.bar i'), s.left, s.span);
}

// ---------------------------------------------------------------- actions

function open(html) {
  sheet.innerHTML = `<button class="x" aria-label="Close" data-close>&times;</button>${html}`;
  if (!sheet.open) sheet.showModal();
}

function confirm(title, text, yes, act) {
  open(`<h2>${title}</h2><p>${text}</p><button class="go" id="yes">${yes}</button> <button class="btn" data-close>Not now</button>`);
  $('#yes', sheet).onclick = () => { sheet.close(); act(); };
}

async function copy(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch { button.textContent = text; }
}

function help() {
  open(`<h2>Showing the quiz</h2>
    <h3>Beside PowerPoint, on any computer</h3>
    <p>Open the big screen in its own window, move it to the projector and press F11 for full screen. Switch between it and your slides with Alt and Tab (Command and Tab on a Mac).</p>
    <button class="btn" data-do="screen">Open the big screen</button>
    <h3>From a button on a slide</h3>
    <p>Copy the link, then in PowerPoint choose Insert, Link. The link is the same every lesson, so one slide lasts all year.</p>
    <button class="btn" data-do="copy">Copy the big screen link</button>
    <h3>Inside a slide</h3>
    <p>This needs our PowerPoint add-in. Many schools let only their IT team add one, so ask them first and give them this file.</p>
    <ol><li>PowerPoint on the web: Home, Add-ins, More Settings, Upload My Add-in.</li><li>Paste the big screen link in the box that appears on the slide.</li></ol>
    <a class="btn" href="/class/powerpoint.xml" download>Get the add-in file</a>
    <h3>Use your phone as the remote</h3>
    <p>Scan a code to run the quiz from your phone. Keep it off the projector: whoever scans it can run your quizzes.</p>
    <button class="btn" data-do="remote">Show my remote code</button>`);
}

const actions = {
  next() { if (state) line.say({ t: 'next', from: `${state.phase}:${state.n - 1}` }); },
  peek() { peek = !peek; draw(); },
  screen() { window.open(screenUrl(), 'halaqa-screen', 'popup,width=1280,height=720'); },
  help,
  copy(button) { copy(screenUrl(), button); },
  remote() {
    open(`<h2>Your phone as the remote</h2><p>Scan this with your own phone only.</p>${qrSvg(`${location.origin}/class/teach#k=${hostKey}`, 'QR code for the teacher remote')}`);
  },
  change() { setup({ again: true }); },
  again() { setup({ again: true }); },
  end() {
    if (state.phase === 'lobby') confirm('Close this room?', 'The code stops working and everyone who joined is sent out.', 'Close it', () => line.say({ t: 'finish' }));
    else confirm('End the quiz here?', 'The results so far are shown on the big screen.', 'End the quiz', () => line.say({ t: 'end' }));
  },
  finish() { confirm('Close and delete this room?', 'Names, answers and results are deleted now and cannot be brought back.', 'Close and delete', () => line.say({ t: 'finish' })); },
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if ('close' in button.dataset) { sheet.close(); return; }
  if (button.dataset.remove) {
    const player = state.players.find((p) => p.id === Number(button.dataset.remove));
    if (player) confirm(`Remove "${esc(player.name)}"?`, 'They are asked to choose another name, and their points so far are cleared.', 'Remove', () => line.say({ t: 'remove', id: player.id }));
    return;
  }
  actions[button.dataset.do]?.(button);
});
sheet.addEventListener('click', (event) => { if (event.target === sheet) sheet.close(); });

// Space, the right arrow and Page Down move on: the last two are what a presentation clicker sends.
document.addEventListener('keydown', (event) => {
  if (event.repeat || sheet.open || !state || state.phase === 'final' || editing || shown === 'setup') return;
  if (event.target.closest?.('button, input, a, select') && event.key === ' ') return;
  if ([' ', 'ArrowRight', 'PageDown'].includes(event.key)) {
    event.preventDefault();
    actions.next();
  }
});

if (hostKey) connect(); else setup();
