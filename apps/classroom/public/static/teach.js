import { Line, OWN_WHY, badge, byline, esc, letter, nth, roomFor, runBar, saw, seen, spaced, viewFor } from './common.js';
import { qrSvg } from './qr.js';

// Three screens. Setting up holds every choice. The lobby is the board itself, made to be shown, with
// the teacher's controls under it. Then the quiz, either on this same screen or run from here while
// the board is on another one.

const app = document.getElementById('app');
const net = document.getElementById('net');
const sheet = document.getElementById('sheet');
const board = document.getElementById('board');
const frame = board.querySelector('iframe');
const dock = board.querySelector('.dock');
const tell = board.querySelector('.tell');
const KEY = 'classTeacher';
const LAST = 'classSettings';

const store = {
  get(name) { try { return localStorage.getItem(name); } catch { return null; } },
  set(name, value) { try { localStorage.setItem(name, value); } catch { /* private browsing: this visit only */ } },
};

// A phone about to be the remote arrives with a ticket after the #, good for one use. It asks the
// teacher for control of just this lesson. It never receives the teacher's key.
const borrowing = /^#b=([a-z2-9]{20})\.([a-z2-9]{20})$/.exec(location.hash);
if (borrowing) history.replaceState(null, '', location.pathname);
// The try-it page lends a key for its own room, which must not replace the teacher's.
const lent = /^#try=([0-9a-f]{40})$/.exec(location.hash)?.[1];
let hostKey = lent ?? store.get(KEY);
let viewKey = '';
let line = null;
let state = null;
let shown = '';
let peek = false;
let catalogue = null;
// The setup form is up for a room that is already open: news from the room waits behind it.
let editing = false;
// The results are up in place of the board's last picture.
let aside = false;
// The ticket now on show for a phone to become the remote, and whether one has asked with it.
let lending = null;

// way: 'join', students answer on their own devices; 'board', the class guesses out loud.
// show: where the class sees it: 'here', 'other' (another computer) or 'ppt'.
const wanted = { way: 'join', show: 'here', topics: [], age: 'any', count: 10, secs: 20, timer: 0, speed: true, names: 'typed' };
if (!lent) try { Object.assign(wanted, JSON.parse(store.get(LAST) ?? '{}')); } catch { /* start from the usual choices */ }
if (borrowing) wanted.show = 'other';
const remember = () => {
  if (lent) return;
  store.set(LAST, JSON.stringify(wanted));
  if (builder()) store.set(OWN, JSON.stringify(mine));
};

// Teachers' own quizzes (OWN-QUIZZES.md), only where the catalogue says they are on.
// source: 'site', 'own' or 'both'. pick: one of this browser's quizzes, or 'share:' and a shared one.
const OWN = 'classOwn';
const mine = { source: 'site', pick: '', order: 'mine', extra: 5 };
if (!lent) try { Object.assign(mine, JSON.parse(store.get(OWN) ?? '{}')); } catch { /* start from the usual choices */ }
const builder = () => Boolean(catalogue?.own) && !lent;
// Sent here by a link to one quiz: it is chosen, and stays out of the address bar.
const link = new URLSearchParams(location.search);
let pointed = /^[\w-]{1,40}$/.test(link.get('own') ?? '') ? link.get('own') : /^[a-z2-9]{20}$/.test(link.get('quiz') ?? '') ? `share:${link.get('quiz')}` : '';
const came = Boolean(pointed);
if (link.has('own') || link.has('quiz')) history.replaceState(null, '', location.pathname + location.hash);
// A lesson was still open when that link was followed.
let still = false;
// own-store.js, once the builder is known to be on; what it answered: { error, list, note }.
let keeper = null;
let shelf = null;
const picked = () => shelf?.list.find((z) => z.id === mine.pick);
/** Which questions the lesson being set up, or changed, is made of. */
const source = () => (editing ? (owned(state) ? (state.settings.extra ? 'both' : 'own') : 'site') : builder() ? mine.source : 'site');
const owned = (s) => Boolean(s?.quiz?.own);
const share = () => (mine.pick.startsWith('share:') ? mine.pick.slice(6) : '');
const ownBody = () => (share() ? { share: share() } : { ...keeper.who(), quiz: mine.pick });
const ownSettings = () => ({ order: source() === 'own' ? mine.order : 'mine', extra: source() === 'both' ? mine.extra : 0 });
/** What the server is asked for. Nobody joins a lesson that is only on another computer's board. */
const lesson = () => {
  const solo = wanted.way === 'board' && wanted.show === 'other';
  if (!solo && source() === 'site') return wanted;
  return { ...wanted, ...(solo ? { solo: true, secs: wanted.timer } : {}), ...(source() === 'site' ? {} : ownSettings()) };
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const why = (error) => { const [what, then] = OWN_WHY[error] ?? OWN_WHY.offline; return `${what}. ${then}`; };

const screenUrl = () => `${location.origin}/class/screen/${viewKey}`;
const boardUrl = () => {
  const query = new URLSearchParams({ age: wanted.age, count: wanted.count });
  if (wanted.topics.length) query.set('topics', wanted.topics.join(','));
  if (wanted.timer) query.set('secs', wanted.timer);
  if (source() !== 'site') {
    query.delete('count');
    if (source() === 'own') for (const name of ['age', 'topics']) query.delete(name);
    query.set(share() ? 'quiz' : 'own', share() || mine.pick);
    const { order, extra } = ownSettings();
    if (order === 'mixed') query.set('order', order);
    if (extra) query.set('extra', extra);
  }
  return `${location.origin}/class/board?${query}`;
};
const $ = (query, from = app) => from.querySelector(query);
const ICON = {
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
};

// ---------------------------------------------------------------- setting up

const chip = (type, name, value, label, checked, extra = '') => `<label class="chip"><input type="${type}" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}${extra}><span>${label}</span></label>`;
const chips = (name, list, from = wanted) => `<div class="chips">${list.map(([value, label]) => chip('radio', name, value, label, String(from[name]) === String(value))).join('')}</div>`;
const card = (name, now, value, picture, title, text) => `<label class="way"><input type="radio" name="${name}" value="${value}"${now === value ? ' checked' : ''}><span>${picture}<b>${title}</b><small>${text}</small></span></label>`;
const PHONES = '<svg viewBox="0 0 96 60" aria-hidden="true"><rect x="8" y="14" width="22" height="38" rx="4"/><rect x="37" y="8" width="22" height="38" rx="4"/><rect x="66" y="14" width="22" height="38" rx="4"/><path d="M14 26h10M14 34h10M43 20h10M43 28h10M72 26h10M72 34h10"/></svg>';
const BOARD = '<svg viewBox="0 0 96 60" aria-hidden="true"><rect x="12" y="6" width="72" height="40" rx="4"/><path d="M24 18h34M24 28h20M54 28h18M24 37h20M54 37h18M40 46l-6 10M56 46l6 10"/></svg>';
const READY = '<svg viewBox="0 0 96 60" aria-hidden="true"><path d="M30 8h36v44l-18-11-18 11z"/><path d="M40 20h16M40 28h10"/></svg>';
const PEN = '<svg viewBox="0 0 96 60" aria-hidden="true"><path d="M26 52l4-13 27-27 9 9-27 27zM52 17l9 9M62 52h14"/></svg>';
const BOTH = '<svg viewBox="0 0 96 60" aria-hidden="true"><rect x="22" y="10" width="34" height="34" rx="4"/><rect x="40" y="18" width="34" height="34" rx="4"/></svg>';

/** Gets this browser's quizzes, and the shared one when that is the choice. */
async function getShelf() {
  shelf = null;
  keeper ??= await import('./own-store.js').catch(() => null);
  if (!keeper) { shelf = { error: 'offline', list: [], note: '' }; return; }
  const [open, shared] = await Promise.all([keeper.who() ? keeper.askMine('open') : null, share() ? keeper.ask('shared', { share: share() }) : null]);
  const error = open?.error ?? (open?.role === 'old' ? 'old' : '');
  const list = error || !open ? [] : open.quizzes.filter((z) => !z.gone && (z.ready || z.id === pointed));
  if (shared && !shared.error) list.unshift({ id: mine.pick, title: shared.title, by: 'Shared with you', ready: shared.questions.length, count: shared.questions.length });
  shelf = { error, list, note: shared?.error ? why(shared.error) : '', empty: Boolean(open?.quizzes?.length) };
}

/** The choices when the page opens: what a link asked for, or what was chosen last time if it is still there. */
async function startOwn() {
  if (pointed) Object.assign(mine, { source: 'own', pick: pointed });
  if (mine.source === 'site') return;
  await getShelf();
  if (pointed) {
    if (!picked() && !shelf.error && !shelf.note) shelf.note = why('key');
    remember();
  } else if (!picked() && !shelf.error) mine.source = 'site';
}

function quizPicker() {
  if (!shelf) return '<p class="hint">Getting your quizzes...</p>';
  const { error, list, note, empty } = shelf;
  const fresh = !list.length && !empty && !error && !note;
  const links = `<div class="pair"><a class="btn" href="/class/my${fresh ? '#new' : ''}">${fresh ? 'Make a new quiz' : 'Make or change a quiz'}</a><a class="btn" href="/class/my#enter">I have a link or code</a></div>`;
  const said = note || (error ? (error === 'key' ? 'The private link in this browser does not work. Open My quizzes with the right one.' : why(error)) : '');
  return `${said ? `<p class="err">${esc(said)}</p>` : ''}${error && !['old', 'key'].includes(error) ? '<button type="button" class="btn" data-do="shelf">Try again</button>' : ''}
    ${list.length ? `<div class="mine">${list.map((z) => chip('radio', 'pick', z.id, `<span dir="auto">${esc(z.title) || 'No name yet'}${z.by ? `<small>${esc(z.by)}</small>` : ''}</span><small>${plural(z.ready, 'question')}</small>`, z.id === mine.pick)).join('')}</div><p class="hint">Use a quiz with as many classes as you like. Every start is a new lesson.</p>`
    : said ? '' : `<p>${empty ? 'None of your quizzes has a finished question yet.' : 'This browser has no quizzes yet.'}</p>`}
    ${links}`;
}

function fitting() {
  const topics = wanted.topics.length ? catalogue.topics.filter((t) => wanted.topics.includes(t.id)) : catalogue.topics;
  return topics.reduce((sum, t) => sum + (t.counts[wanted.age] ?? 0), 0);
}

const ADDIN = `<details><summary>Inside the slide itself, with an add-in</summary>
  <p>This shows the live quiz on the slide. Many schools let only their IT team add one, so give them this file first. We have not tried it on a school computer yet.</p>
  <ol><li>PowerPoint on the web: Home, Add-ins, More Settings, Upload My Add-in.</li><li>Paste the board link in the box that appears on the slide.</li></ol>
  <a class="btn" href="/class/powerpoint.xml" download>Get the add-in file</a></details>`;

/** What the chosen place needs, said right under the choice. */
function placeHelp() {
  if (wanted.way === 'board') {
    if (wanted.show === 'other') return `<p>On the computer that is joined to the board, open <b class="addr">${esc(location.host)}/class/screen</b> and type the code you get next. You run the quiz from this screen.</p>`;
    if (wanted.show === 'here' && source() !== 'site' && !share()) return '<p>The questions open on this screen. Tap to show each answer. This quiz opens only in this browser. To give it to another teacher, share it from <a href="/class/my">My quizzes</a>.</p>';
    return wanted.show === 'ppt'
      ? '<p>You get a PowerPoint file with two slides for each question: the question, then the answer. It works without internet, and you can edit it.</p>'
      : `<p>The questions open on this screen. Tap to show each answer.</p><button type="button" class="btn" data-do="copyboard">Copy a link to this quiz</button>`;
  }
  if (wanted.show === 'here') return '<p>Share or mirror this screen to the board. The class sees the code, the questions and the leaders, and your buttons sit under them.</p>';
  if (wanted.show === 'other') return `<p>On the computer that is joined to the board, open <b class="addr">${esc(location.host)}/class/screen</b> and type the code you get next. This screen stays yours, with every student's score.</p>`;
  return `<p>Put this link on a slide with Insert, Link. It opens the board, and it is the same every lesson, so one slide lasts all year.</p><button type="button" class="btn" data-do="copy">Copy the board link</button>${ADDIN}`;
}

const topicPicker = () => catalogue.topics.map((t) => chip('checkbox', 'topics', t.id, `${esc(t.name)} <small>${t.counts[wanted.age] ?? 0}</small>`, wanted.topics.includes(t.id))).join('');

/** Takes over the choices of the room that is open. */
function take({ solo, order, extra, ...settings }) {
  if (solo) Object.assign(settings, { timer: settings.secs, secs: wanted.secs });
  if (owned(state)) { delete settings.count; Object.assign(mine, { order: order ?? mine.order, extra: extra || mine.extra }); }
  Object.assign(wanted, settings);
}

async function setup(error = '') {
  editing = Boolean(error && error.again);
  if (editing) take(state.settings); else state = null;
  shown = 'setup';
  sheet.close();
  boarding(false);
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
  // The teacher's key is made here, so the board link is ready to copy before the first room is.
  if (!hostKey) {
    hostKey = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join('');
    store.set(KEY, hostKey);
  }
  viewKey = await viewFor(hostKey);
  if (editing) { wanted.way = state.solo ? 'board' : 'join'; if (state.solo) wanted.show = 'other'; }
  if (builder() && !editing) {
    await startOwn();
    if (shown !== 'setup' || editing) return;
  }
  form(typeof error === 'string' ? error : '');
}

function form(error = '') {
  const again = editing;
  const round = again && state.phase === 'final';
  const join = wanted.way === 'join';
  const own = source();
  if (!join && wanted.show === 'other' && !builder() && !state?.solo) wanted.show = 'here';
  const go = again ? (round ? 'Play again' : 'Use these') : join ? 'Go to the lobby' : wanted.show === 'ppt' ? 'Download the slides' : wanted.show === 'other' ? 'Get the code' : 'Start on this screen';
  app.innerHTML = `<form class="setup">${came && !again && builder() ? BACK : ''}
    <h1>${again ? (round ? 'Another round' : 'Change the quiz') : 'Set up the quiz'}</h1>
    ${again || lent ? '' : '<p class="lead"><a href="/class/about">How it works</a> <a href="/class/try">Try it with a pretend class</a></p>'}${still && !again ? STILL : ''}
    ${!again && !lent && builder() && !came ? '<a class="btn create-quiz" href="/class/my#new">Make a new quiz</a>' : ''}
    ${again ? '' : `<fieldset><legend>How will the class answer?</legend><div class="ways">
      ${card('way', wanted.way, 'join', PHONES, 'On phones or tablets', 'Scan the code to join.')}
      ${card('way', wanted.way, 'board', BOARD, 'Smart board only', 'Answer out loud. No phones needed.')}</div></fieldset>`}${again || !builder() ? '' : `
    <fieldset><legend>Which questions?</legend><div class="ways three">
      ${card('source', mine.source, 'site', READY, 'Ready made', 'From Fortress of Muslim, by topic and age.')}
      ${card('source', mine.source, 'own', PEN, 'My own quiz', 'Questions you wrote or chose.')}
      ${card('source', mine.source, 'both', BOTH, 'Both', 'Yours first, then some ready ones.')}</div></fieldset>
    ${own === 'site' ? '' : `<fieldset><legend>My quizzes</legend>${quizPicker()}</fieldset>`}`}
    ${own === 'own' || (again && own === 'both') ? '' : `<fieldset><legend>${own === 'both' ? 'Topics for the ready ones' : 'Topics'} <small>pick any, or none for a mix</small></legend><div class="chips" id="topics">${topicPicker()}</div></fieldset>
    <fieldset><legend>Age</legend>${chips('age', [['any', 'All ages'], ...catalogue.ages.map((a) => [a.id, `${esc(a.name)} <small>${esc(a.label)}</small>`])])}</fieldset>`}
    <div class="row">
      ${own === 'site' ? `<fieldset><legend>Questions</legend>${chips('count', [5, 10, 15, 20].map((n) => [n, n]))}</fieldset>` : own === 'own' ? `<fieldset><legend>Order</legend>${chips('order', [['mine', 'As I wrote them'], ['mixed', 'Mixed up']], mine)}</fieldset>` : again ? '' : `<fieldset><legend>How many ready ones?</legend>${chips('extra', [3, 5, 10].map((n) => [n, n]), mine)}</fieldset>`}
      ${join ? `<fieldset><legend>Seconds to answer</legend>${chips('secs', [10, 20, 30, 45].map((n) => [n, n]))}</fieldset>`
    : wanted.show === 'ppt' ? '' : `<fieldset><legend>Countdown <small>in seconds</small></legend>${chips('timer', [[0, 'None'], [10, 10], [20, 20], [30, 30], [45, 45]])}</fieldset>`}
    </div>
    ${again ? '' : `<fieldset><legend>Where will the class see it?</legend>${chips('show', [['here', 'This screen'], ...(join || builder() ? [['other', 'Another computer']] : []), ['ppt', 'PowerPoint']])}<div class="place">${placeHelp()}</div></fieldset>`}
    ${join ? `<label class="switch"><input type="checkbox" name="speed"${wanted.speed ? ' checked' : ''}><span><b>Faster answers earn more</b><small>Off, every right answer is worth the same, which suits younger children.</small></span></label>
    <label class="switch"><input type="checkbox" name="names"${wanted.names === 'given' ? ' checked' : ''}><span><b>Give everyone a friendly name</b><small>Like "Bright Falcon", so nobody types a name.</small></span></label>` : ''}
    <div class="start"><button class="go">${go}</button>${again ? '<button type="button" class="link" id="back">Go back</button>' : ''}<p id="fit"></p></div>
    <p class="err" role="alert">${esc(error)}</p>
  </form>`;
  const fitText = () => {
    const n = fitting();
    if (own !== 'site') {
      const quiz = picked();
      const unfinished = quiz ? quiz.count - quiz.ready : 0;
      $('.go').disabled = !again && !quiz?.ready;
      $('#fit').textContent = again ? '' : !quiz ? (shelf?.list.length ? 'Choose one of the quizzes above.' : '') : !quiz.ready ? 'Nothing in this quiz is finished yet.'
        : `${plural(quiz.ready + (own === 'both' ? Math.min(mine.extra, n) : 0), 'question')}${unfinished ? `. ${unfinished} not finished, so left out` : ''}.`;
      return;
    }
    $('#fit').textContent = n === 0 ? 'No questions for that choice yet.' : n < wanted.count ? `Only ${n} fit, so the quiz will have ${n}.` : `${n} questions to draw from.`;
    $('.go').disabled = n === 0;
  };
  fitText();
  const el = $('form');
  el.addEventListener('change', ({ target }) => {
    const data = new FormData(el);
    if ($('#topics')) wanted.topics = data.getAll('topics');
    for (const name of ['source', 'pick', 'order']) if (data.has(name)) mine[name] = data.get(name);
    if (data.has('extra')) mine.extra = Number(data.get('extra'));
    for (const name of ['way', 'show', 'age']) if (data.has(name)) wanted[name] = data.get(name);
    for (const name of ['count', 'secs', 'timer']) if (data.has(name)) wanted[name] = Number(data.get(name));
    if (wanted.way === 'join') {
      wanted.speed = data.has('speed');
      wanted.names = data.has('names') ? 'given' : 'typed';
    }
    remember();
    if (['way', 'show', 'source', 'pick'].includes(target.name)) {
      if (target.name === 'source' && mine.source !== 'site') {
        if (!shelf) fillShelf(); else if (!picked()) mine.pick = shelf.list[0]?.id ?? mine.pick;
      }
      const from = scrollY;
      form();
      scrollTo(0, from);
      $(`[name="${target.name}"]:checked`)?.focus({ preventScroll: true });
      return;
    }
    if (target.name === 'age') $('#topics').innerHTML = topicPicker();
    fitText();
  });
  el.addEventListener('submit', (event) => {
    event.preventDefault();
    if (again) { const settings = lesson(); editing = false; shown = ''; line.say({ t: 'again', settings }); return; }
    if (wanted.way === 'join' || wanted.show === 'other') openRoom();
    else if (wanted.show === 'ppt') slides();
    else location.assign(boardUrl());
  });
  if (again) $('#back').onclick = () => { editing = false; shown = ''; draw(); };
}

const BACK = '<a class="backto" href="/class/my"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>My quizzes</a>';
const STILL = '<div class="place still"><p>Your last lesson is still open. Starting this one closes it.</p><button type="button" class="btn" data-do="lesson">Go back to it</button></div>';

/** Gets the quizzes for a form that is already up, and puts them in it. */
async function fillShelf() {
  await getShelf();
  if (shown !== 'setup' || editing) return;
  if (!picked() && !share()) mine.pick = shelf.list[0]?.id ?? '';
  const from = scrollY;
  form();
  scrollTo(0, from);
}

/** The questions as a PowerPoint file, made here in the browser. */
async function slides() {
  const button = $('.go');
  button.disabled = true;
  button.textContent = 'Making the slides...';
  try {
    const { download } = await import('./slides.js');
    const names = catalogue.topics.filter((t) => wanted.topics.includes(t.id)).map((t) => t.name);
    if (source() === 'site') await download(wanted, names); else await download(lesson(), names, ownBody());
    form();
    $('#fit').textContent = 'Saved. Open the file in PowerPoint and present it as usual.';
  } catch (problem) {
    if (source() !== 'site' && OWN_WHY[problem.message]) { form(why(problem.message)); return; }
    form('The slides could not be made. Check your connection and try again.');
  }
}

async function openRoom() {
  const button = $('.go');
  button.disabled = true;
  button.textContent = 'Opening...';
  let answer = null;
  try {
    const response = await fetch('/class/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: hostKey ?? undefined, settings: lesson(), seen: seen(), ...(source() === 'site' ? {} : { own: ownBody() }) }) });
    answer = await response.json();
  } catch { answer = { error: 'offline' }; }
  pointed = '';
  if (!answer.key) {
    if (source() !== 'site') return setup(why(answer.error));
    return setup(answer.error === 'slow' ? 'Many rooms were opened from here just now. Wait a few minutes and try again.' : 'That did not work. Check your connection and try again.');
  }
  still = false;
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
    // The room is gone, so there is nothing to stay connected to until the next one is opened.
    if (message.t === 'empty') { line.end(); line = null; state = null; net.hidden = true; setup(); return; }
    if (message.t === 'offered' && lending?.ticket === message.ticket && sheet.open) {
      const ticket = message.ticket;
      open(`<h2>Your phone as the remote</h2><p>Scan this with your own phone. Check the number on both screens before you say yes. The code works once, for two minutes.</p>${qrSvg(`${location.origin}/class/teach#b=${line.room}.${ticket}`, 'QR code for the teacher remote')}`);
      return;
    }
    if (message.t === 'borrow') { asked(message.ticket, message.number); return; }
    if (message.t !== 'host') return;
    if (pointed) { still = message.phase !== 'final'; line.end(); line = null; net.hidden = true; setup(); return; }
    if (message.phase === 'open' && message.q.id && !message.q.own && !lent) saw(message.q.id);
    if (editing) { state = message; return; }
    const before = state && `${state.phase}${state.n}`;
    state = message;
    if (before !== `${state.phase}${state.n}`) { peek = false; shown = ''; aside = false; }
    draw();
  }, (up) => { net.hidden = up; });
}

const NEXT = {
  ready: () => 'Show the answers now', open: () => 'Show the answer',
  closed: (s) => (s.n === s.total ? 'Show the final results' : 'Show the leaders'), board: () => 'Next question',
};

// With nobody joining there are no leaders between the questions.
const SOLO = { open: NEXT.open, closed: (s) => (s.n === s.total ? 'Finish' : 'Next question') };

/** For a lesson with a teacher's own quiz: its questions, and the same quiz again with other students. */
const ownLinks = (s) => (!borrowing && owned(s) ? `${canChange() ? `<a class="btn" href="/class/my${opens()}">Change the quiz</a>` : ''}<button class="btn" data-do="another">Use with another class</button>` : '');
// Not on a phone that is only the remote, nor for a quiz somebody else shared.
/** My quizzes, at the quiz being played. */
const opens = () => (mine.pick && !share() ? `#quiz-${esc(mine.pick)}` : '');
const canChange = () => Boolean(keeper?.who()) && !share();

/** The lobby of a lesson that nobody joins: what to do on the other computer. */
const soloLobby = (s) => `<div class="results"><div class="panel"><h1>Show it on the other computer</h1>
  ${s.quiz?.title ? `<p class="big" dir="auto">${esc(s.quiz.title)}</p>${s.quiz.own ? `<p class="hint">${byline(s.quiz.own)}</p>` : ''}` : ''}
  <p class="big">On it, open <b class="addr">${esc(location.host)}/class/screen</b> and type</p><p class="bigcode">${spaced(s.code)}</p>
  <p class="hint">When the board shows that the quiz starts soon, start it from here. That computer only shows the board.</p>
  <div class="start"><button class="go" data-do="next">Start</button><button class="btn" data-do="more">More</button></div></div></div>`;
const soloFinal = (s) => `<div class="results"><div class="panel"><h1>Quiz finished</h1>
  <div class="start"><button class="go" data-do="again">Play again</button>${ownLinks(s)}<button class="btn" data-do="finish">Close it</button></div></div></div>`;

function people(s) {
  const here = s.players.filter((p) => p.on).length;
  const list = s.phase === 'lobby' ? [...s.players].sort((a, b) => b.id - a.id) : s.players;
  return `<h2>Students <span>${here === s.players.length ? here : `${here} of ${s.players.length} connected`}</span></h2>${list.length ? `<ul>${list.map((p) => `<li class="${p.done ? 'done' : ''}${p.on ? '' : ' away'}"><span class="dot" title="${p.done ? 'Answered' : 'Not answered'}"></span><b dir="auto" title="${p.on ? '' : 'Not connected'}">${esc(p.name)}</b><i>${s.phase === 'lobby' || !board.hidden ? '' : p.score}</i><button data-remove="${p.id}" aria-label="Remove ${esc(p.name)}" title="Remove this name">&times;</button></li>`).join('')}</ul>` : '<p class="empty">Names appear here as students join.</p>'}`;
}

function answers(s) {
  const { q } = s;
  const counts = s.solo ? null : s.counts;
  const over = s.solo ? s.phase === 'closed' : counts;
  const open = over || peek;
  return `<ul class="answers">${q.options.map((text, i) => `<li class="${open && i === q.answer ? 'yes' : ''}">${badge(i)}${letter(i)}<span dir="auto">${esc(text)}</span>${counts ? `<em>${counts[i]}</em>` : ''}</li>`).join('')}</ul>
    ${over ? (q.explain || q.source ? `<p class="explain" dir="auto">${esc(q.explain)}${q.source ? ` <b>${esc(q.source)}</b>` : ''}</p>` : '') : `<button class="link" data-do="peek">${peek ? 'Hide the answer' : s.solo ? 'Show the answer only to me' : 'Show me the answer'}</button>`}`;
}

// Keep Space and Show the leaders unchanged. A teacher can also continue directly.
const directNext = (s) => !s.solo && s.phase === 'closed' && s.n < s.total
  ? '<button class="btn" data-do="direct">Next question</button>' : '';

function stagebox(s) {
  const drive = `<div class="drive"><button class="go" data-do="next">${(s.solo ? SOLO : NEXT)[s.phase](s)}</button>${directNext(s)}<span class="hint keys">or press <kbd>Space</kbd></span></div>`;
  const step = `<div class="step"><span>Question <b>${s.n}</b> of ${s.total}</span>${s.solo ? '' : `<span><b data-n>${s.answered}</b> of <span data-p>${s.players.length}</span> answered</span>`}</div>`;
  const timer = s.span ? '<div class="bar"><i></i></div>' : '';
  const ask = `<div class="askrow"><p class="ask" dir="auto">${esc(s.q.prompt)}</p>${s.q.image ? `<img class="pic" src="/${esc(s.q.image.src.replace(/^\/+/, ''))}" alt="${esc(s.q.image.alt)}">` : ''}</div>${s.q.arabic ? `<p class="ar" dir="rtl" lang="ar">${esc(s.q.arabic)}</p>${s.q.ref ? `<p class="hint">Quran ${esc(s.q.ref)}</p>` : ''}` : ''}`;
  if (s.phase === 'board') {
    return `${step}<p class="ask">Leaders so far</p><ul class="answers">${s.players.filter((p) => p.score > 0).slice(0, 5).map((p) => `<li><em>${nth(p.rank)}</em><span dir="auto">${esc(p.name)}</span><em>${p.score}</em></li>`).join('')}</ul>${drive}`;
  }
  return `${step}${timer}${ask}${answers(s)}${drive}`;
}

function results(s) {
  const hardest = s.review.length && s.players.length ? [...s.review].sort((a, b) => a.right - b.right)[0] : null;
  return `<div class="results"><div class="panel"><h1>Quiz finished</h1><p class="big"><b>${s.share}%</b> of answers were right, across ${plural(s.players.length, 'student')}.</p>
    ${hardest ? `<p class="explain">Worth going over again: "${esc(hardest.prompt)}" The answer is ${esc(hardest.answer)}, and ${hardest.right} of ${s.players.length} knew it.</p>` : ''}
    <div class="start"><button class="go" data-do="again">Play again with this class</button>${wanted.show === 'here' ? '<button class="btn" data-do="results">Back to the board</button>' : ''}${ownLinks(s)}<button class="btn" data-do="finish">Close the room and delete it</button></div>
    <p class="hint">${wanted.show === 'here' ? 'This page names every student, so keep it off the board.' : 'Only you can see this page.'} Names and answers are deleted by themselves half an hour after the quiz ends.</p></div>
    <div class="live"><div class="panel wide"><table><thead><tr><th>Student</th><th>Right</th><th>Points</th></tr></thead><tbody>${s.players.map((p) => `<tr><td dir="auto">${esc(p.name)}</td><td>${p.correct} of ${s.review.length}</td><td>${p.score}</td></tr>`).join('')}</tbody></table></div>
    <div class="panel wide"><table><thead><tr><th>Question</th><th>Right</th></tr></thead><tbody>${s.review.map((q) => `<tr><td dir="auto">${esc(q.prompt)}<small>${esc(q.answer)}</small></td><td>${q.right}</td></tr>`).join('')}</tbody></table></div></div></div>`;
}

/** Swaps between the teacher's page and the board with controls under it. The board is loaded once. */
function boarding(on) {
  document.body.classList.toggle('boarding', on);
  board.hidden = !on;
  if (on && !frame.src) frame.src = screenUrl();
}
frame.addEventListener('load', () => frame.contentWindow.addEventListener('keydown', keys));

const count = (n) => `${n} ${n === 1 ? 'student' : 'students'}`;

function drawDock(s) {
  const main = s.phase === 'lobby' ? [s.players.length ? `Start with ${count(s.players.length)}` : 'Waiting for students', 'next', !s.players.length]
    : s.phase === 'final' ? ['Play again', 'again'] : [NEXT[s.phase](s), 'next'];
  const side = s.phase === 'final' ? '<button data-do="results">Results</button>' : directNext(s);
  // The buttons themselves stay put while names and answers pour in: one replaced between a finger
  // going down and coming up would lose the press.
  const same = `${main[1]} ${main[2]} ${side}`;
  if (dock.dataset.same === same) { $('.main', dock).textContent = main[0]; return; }
  dock.dataset.same = same;
  dock.innerHTML = `<button data-do="more" aria-label="More">${ICON.more}<span class="word">More</span></button>
    <button class="main" data-do="${main[1]}"${main[2] ? ' disabled' : ''}>${main[0]}</button>${side}
    ${document.fullscreenEnabled ? `<button data-do="full" aria-label="Full screen">${ICON.full}</button>` : ''}`;
}

/** A lesson on another computer's board: this page is only its remote. */
function drawSolo(s) {
  boarding(false);
  const now = `solo ${s.phase}${s.n}${peek}`;
  if (shown === now) return;
  shown = now;
  app.innerHTML = s.phase === 'lobby' ? soloLobby(s) : s.phase === 'final' ? soloFinal(s)
    : `<div class="live alone"><div class="bar1"><p class="code"><span>Smart board</span></p><button class="btn" data-do="more">More</button></div><section class="panel stagebox">${stagebox(s)}</section></div>`;
  runBar($('.bar i'), s.left, s.span);
}

function draw() {
  const s = state;
  if (!s) return;
  if (!borrowing && owned(s) && !keeper) {
    import('./own-store.js').then((own) => { keeper = own; if (shown === 'final' || shown.startsWith('solo final')) { shown = ''; draw(); } }, () => {});
  }
  if (s.solo) { drawSolo(s); return; }
  if (borrowing && s.phase === 'lobby') {
    // The permanent board address belongs only to the teacher's device.
    if (shown !== 'remote lobby') {
      shown = 'remote lobby';
      app.innerHTML = `<div class="live alone"><div class="bar1"><p class="code">Code <b>${spaced(s.code)}</b></p><button class="btn" data-do="more">More</button></div>
        <button class="go" data-do="next">Start</button><section class="panel people"></section></div>`;
    }
    $('[data-do="next"]', app).disabled = !s.players.length;
    $('.people', app).innerHTML = people(s);
    return;
  }
  const list = sheet.open && $('.people', sheet);
  if (list) list.innerHTML = people(s);
  const onBoard = s.phase === 'lobby' || (wanted.show === 'here' && !aside);
  boarding(onBoard);
  // Not on a phone that has just become the remote: the board is already up somewhere.
  tell.hidden = !onBoard || s.phase !== 'lobby' || wanted.show === 'here' || Boolean(borrowing);
  if (!tell.hidden) {
    tell.innerHTML = wanted.show === 'ppt' ? 'To show this to the class, open the board link on your slide.'
      : `On the board's computer, open <b>${esc(location.host)}/class/screen</b> and type <b>${spaced(s.code)}</b>`;
  }
  if (onBoard) { shown = 'board'; drawDock(s); return; }
  if (s.phase === 'final') {
    shown = 'final';
    app.innerHTML = results(s);
    return;
  }
  const now = `${s.phase}${s.n}${peek}`;
  if (shown === now) {
    // Only the numbers moved. Leaving the rest alone keeps the timer running and a finger on Next.
    $('.people').innerHTML = people(s);
    $('[data-n]').textContent = s.answered;
    $('[data-p]').textContent = s.players.length;
    return;
  }
  shown = now;
  app.innerHTML = `<div class="live"><div class="bar1"><p class="code"><span>Code</span><b>${spaced(s.code)}</b></p><button class="btn" data-do="more">More</button></div>
    <section class="panel stagebox">${stagebox(s)}</section><aside class="panel people">${people(s)}</aside></div>`;
  runBar($('.bar i'), s.left, s.span);
}

// ---------------------------------------------------------------- actions

function open(html) {
  sheet.innerHTML = `<button class="x" aria-label="Close" data-close>&times;</button>${html}`;
  if (!sheet.open) sheet.showModal();
}

/** A phone has come with a ticket. Only the one on show counts, and only once. */
function asked(ticket, number) {
  if (!lending || lending.ticket !== ticket || lending.asked || !/^\d{6}$/.test(number)) return;
  lending.asked = true;
  confirm(`Does your phone show ${spaced(number)}?`, 'Only say yes if the numbers match. This phone can then run this lesson. To stop it, choose More, then Disconnect phone.', 'Yes, they match', () => {
    lending = null;
    line.say({ t: 'lend', ticket, number });
  });
}
sheet.addEventListener('close', () => {
  if (lending) line?.say({ t: 'lend', ticket: lending.ticket });
  lending = null;
});

/** The lesson token lives only in this tab, including while reconnecting. */
function borrow([, room, ticket]) {
  const word = (title, text) => { app.innerHTML = `<div class="setup"><h1>${title}</h1><p>${text}</p></div>`; };
  word('Connecting to the lesson', 'Wait for a number to appear.');
  const timeout = setTimeout(stop, 120000);
  function stop() {
    clearTimeout(timeout);
    line.end();
    state = null;
    sheet.close();
    net.hidden = true;
    word('This remote is off', 'To connect, open More on the other screen, choose "Run it from my phone" and scan the new code.');
  }
  line = new Line(room, { t: 'borrow', ticket }, (message) => {
    if (message.t === 'match') {
      word(spaced(message.number), 'Check this number on your other screen. Only say yes if the numbers match.');
    } else if (message.t === 'lent') {
      clearTimeout(timeout);
      line.hello = { t: 'remote', token: message.token };
    } else if (message.t === 'host') {
      if (state?.phase !== message.phase || state.n !== message.n) { peek = false; shown = ''; }
      state = message;
      draw();
    } else stop();
  }, (up) => { net.hidden = up; });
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

const item = (action, title, text) => `<button class="item" data-do="${action}"><b>${title}</b><small>${text}</small></button>`;

const actions = {
  next() { if (state) line.say({ t: 'next', from: `${state.phase}:${state.n - 1}` }); },
  direct() {
    if (state?.phase === 'closed') line.say({ t: 'next', from: `closed:${state.n - 1}`, skipBoard: true });
  },
  peek() { peek = !peek; draw(); },
  more() {
    const lobby = state.phase === 'lobby';
    if (borrowing) {
      open(`<h2>More</h2><div class="items">
        ${state.solo ? '' : item('students', 'Students', 'See who is in, and remove a name')}
        ${lobby ? item('finish', 'Close the room', 'The code stops working') : item('end', 'End the quiz here', 'Show the final results')}</div>`);
      return;
    }
    const remote = state.remote ? item('revoke', 'Disconnect phone', 'Stop the phone controlling this lesson') : item('remote', 'Run it from my phone', 'Scan a code to use your phone as the remote');
    const change = owned(state) ? `${item('change', 'Time and choices', 'What you set for this lesson')}${canChange() ? '<a class="item" href="/class/my' + opens() + '"><b>Change the quiz</b><small>This lesson keeps the questions it opened with</small></a>' : ''}`
      : item('change', 'Change the quiz', state.solo ? 'Topics, age, questions and countdown' : 'Topics, age, questions and time');
    if (state.solo) {
      open(`<h2>More</h2><div class="items">${lobby ? change : ''}
        ${item('elsewhere', 'Show it on another screen', 'The address and the code for the board')}
        ${remote}
        ${lobby ? item('finish', 'Close it', 'The code stops working') : item('end', 'End the quiz here', 'The board goes to its last page')}</div>`);
      return;
    }
    open(`<h2>More</h2><div class="items">
      ${item('students', `Students, ${state.players.length}`, 'See who is in, and remove a name')}
      ${lobby ? change : ''}
      ${item('elsewhere', 'Show it on another screen', 'A smart board, a projector or PowerPoint')}
      ${lobby ? '' : wanted.show === 'here' ? item('mine', 'Use this screen as my own', 'Scores and answers only you should see') : item('here', 'Show the board on this screen', 'For sharing or mirroring it')}
      ${remote}
      ${state.phase === 'final' ? item('finish', 'Close the room', 'Deletes every name and answer now') : item('end', lobby ? 'Close the room' : 'End the quiz here', lobby ? 'The code stops working' : 'Goes to the final results')}
    </div>${state.phase === 'final' ? '' : `<label class="switch"><input type="checkbox" id="lock"${state.locked ? ' checked' : ''}><span><b>Stop more students joining</b></span></label>`}`);
    const lock = $('#lock', sheet);
    if (lock) lock.onchange = () => line.say({ t: 'lock', on: lock.checked });
  },
  students() { open(`<div class="people">${people(state)}</div>`); },
  elsewhere() {
    open(`<h2>Show it on another screen</h2>
      <h3>A smart board or another computer</h3>
      <p>Open <b class="addr">${esc(location.host)}/class/screen</b> on it and type <b class="addr">${spaced(state.code)}</b></p>
      <h3>A projector joined to this computer</h3>
      <p>Open the board in its own window, move it across and press F11.</p>
      <button class="btn" data-do="window">Open the board in a window</button>
      <h3>PowerPoint</h3>
      <p>Put this link on a slide with Insert, Link. It is the same every lesson.</p>
      <button class="btn" data-do="copy">Copy the board link</button>${ADDIN}
      ${wanted.show === 'here' && state.phase !== 'lobby' ? '' : '<p>This screen then stays yours while the quiz runs.</p>'}`);
  },
  window() { sheet.close(); wanted.show = 'other'; window.open(screenUrl(), 'class-board', 'popup,width=1280,height=720'); draw(); },
  mine() { sheet.close(); wanted.show = 'other'; draw(); },
  here() { sheet.close(); wanted.show = 'here'; shown = ''; draw(); },
  results() {
    const swap = () => { aside = !aside; draw(); };
    if (aside || board.hidden) swap();
    else confirm('Can the class see this screen?', 'The results name every student and show their score.', 'Show the results', swap);
  },
  full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  },
  copy(button) { copy(screenUrl(), button); },
  copyboard(button) { copy(boardUrl(), button); },
  revoke() { sheet.close(); line.say({ t: 'revoke' }); },
  remote() {
    const letters = 'abcdefghijkmnpqrstuvwxyz23456789';
    const ticket = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => letters[b % 32]).join('');
    if (!line.say({ t: 'offer', ticket })) return open('<h2>Wait for the connection, then try again.</h2>');
    lending = { ticket, asked: false };
    setTimeout(() => { if (lending?.ticket === ticket) sheet.close(); }, 120000);
    open('<h2>Making a code for your phone…</h2>');
  },
  change() { setup({ again: true }); },
  again() { if (borrowing) line.say({ t: 'again' }); else setup({ again: true }); },
  /** Sets up a new lesson. The one that is open stays until that one starts. */
  another() { sheet.close(); line?.end(); line = null; net.hidden = true; setup(); },
  shelf() { shelf = null; form(); fillShelf(); },
  lesson() { pointed = ''; still = false; shown = ''; app.innerHTML = ''; connect(); },
  end() {
    if (state.solo) { confirm('End the quiz here?', state.n === 1 && state.phase === 'open' ? 'The board goes back to its first page.' : 'The board goes to its last page.', 'End the quiz', () => line.say({ t: 'end' })); return; }
    if (state.phase === 'lobby') confirm('Close this room?', 'The code stops working and everyone who joined is sent out.', 'Close it', () => line.say({ t: 'finish' }));
    else confirm('End the quiz here?', state.n === 1 && ['ready', 'open'].includes(state.phase) ? 'No question has been finished yet, so there are no results. The class goes back to the lobby.' : 'The results so far are shown on the board.', 'End the quiz', () => line.say({ t: 'end' }));
  },
  finish() {
    if (state.solo) { confirm('Close it?', 'The code stops working, and the board waits for the next one.', 'Close it', () => line.say({ t: 'finish' })); return; }
    confirm('Close and delete this room?', 'Names, answers and results are deleted now and cannot be brought back.', 'Close and delete', () => line.say({ t: 'finish' }));
  },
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
function keys(event) {
  if (event.repeat || sheet.open || !state || state.phase === 'final' || editing || shown === 'setup') return;
  if (event.target.closest?.('button, input, a, select, summary') && event.key === ' ') return;
  if ([' ', 'ArrowRight', 'PageDown'].includes(event.key)) {
    event.preventDefault();
    if (state.phase !== 'lobby' || state.solo || state.players.length) actions.next();
  }
}
document.addEventListener('keydown', keys);
if ('BroadcastChannel' in window) {
  // The same keys pressed in the board's own window, when it is this teacher's board.
  new BroadcastChannel('class-keys').onmessage = ({ data }) => {
    if (data?.board === viewKey && viewKey) keys({ key: data.key, target: document.body, preventDefault() {} });
  };
}

if (borrowing) borrow(borrowing); else if (hostKey) connect(); else setup();
