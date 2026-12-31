import { Line, roomFor } from './common.js';
import { screenView } from './screen-view.js';

const byId = (id) => document.getElementById(id);
const last = location.pathname.split('/').filter(Boolean).pop();
const view = screenView(byId('stage'));

function watch(room, hello, nothing) {
  return new Line(room, hello,
    (message) => (message.t === 'screen' ? view.draw(message) : nothing()),
    (up) => { byId('net').hidden = up; });
}

// Space or a clicker pressed while this window is in front is passed to the teacher's page, which
// decides what it means. Inside that page or a slide there is no need.
if (window.top === window && 'BroadcastChannel' in window) {
  const relay = new BroadcastChannel('class-keys');
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.target.closest?.('button, input')) return;
    if ([' ', 'ArrowRight', 'PageDown'].includes(event.key)) { event.preventDefault(); relay.postMessage({ board: last, key: event.key }); }
  });
}

if (last === 'screen') {
  // A smart board, where nobody wants to type a long link: today's code does.
  const form = byId('ask');
  const code = byId('code');
  let line = null;
  const ask = (why = '') => {
    line?.end();
    line = null;
    byId('net').hidden = true;
    byId('stage').hidden = true;
    form.hidden = false;
    byId('why').textContent = why;
    code.focus();
  };
  const find = async (typed) => {
    let found = { error: 'offline' };
    try { found = await (await fetch(`/class/api/code/${typed}`)).json(); } catch { /* said below */ }
    if (!found.room) {
      return ask({ slow: 'Too many tries. Wait a few minutes.', offline: 'No connection. Try again.' }[found.error] ?? 'No class has that code. Check it and try again.');
    }
    form.hidden = true;
    byId('stage').hidden = false;
    line = watch(found.room, { t: 'screen', code: typed, pass: found.pass }, () => { code.value = ''; ask('That class has finished.'); });
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const typed = code.value.replace(/\D/g, '');
    if (typed.length === 6) find(typed); else ask('The code has six numbers.');
  });
  ask();
} else {
  view.waiting();
  watch(await roomFor(last), { t: 'screen', key: last }, () => view.waiting());
}

// A projector that dims in the middle of a question helps nobody.
const stayAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
stayAwake();
document.addEventListener('visibilitychange', () => { if (!document.hidden) stayAwake(); });
// Double-click for full screen, as in a video player.
document.addEventListener('dblclick', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
});
