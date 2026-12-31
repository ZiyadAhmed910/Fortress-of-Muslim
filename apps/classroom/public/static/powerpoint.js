// The big screen inside a PowerPoint slide. The link is saved in the presentation itself, and the
// link is the same every lesson, so a teacher sets this up once.
import { Line, roomFor } from './common.js';
import { screenView } from './screen-view.js';

const byId = (id) => document.getElementById(id);
const view = screenView(byId('stage'));
const setup = byId('setup');
let line = null;

const office = window.Office;
const ready = office ? await new Promise((resolve) => {
  office.onReady((info) => resolve(Boolean(info?.host)));
  setTimeout(() => resolve(false), 6000);
}) : false;
const settings = ready ? office.context.document.settings : null;

async function start(key) {
  setup.hidden = true;
  line?.end();
  if (key.startsWith('/class/board')) {
    const quiz = document.createElement('iframe');
    quiz.className = 'quiz';
    quiz.title = 'Class quiz';
    quiz.src = key;
    byId('stage').replaceChildren(quiz);
    return;
  }
  view.waiting();
  line = new Line(await roomFor(key), { t: 'screen', key },
    (message) => (message.t === 'screen' ? view.draw(message) : view.waiting()),
    (up) => { byId('net').hidden = up; });
}

setup.addEventListener('submit', (event) => {
  event.preventDefault();
  const typed = byId('link').value;
  // The board of a class that joins, or a quiz for the smart board only.
  const key = /\/class\/screen\/([a-z2-9]{20})\b/.exec(typed)?.[1] ?? /\/class\/board\?[\w=&,%.-]*/.exec(typed)?.[0];
  if (!key) {
    byId('why').textContent = 'That is not a board link. It has /class/screen/ or /class/board in it.';
    return;
  }
  settings?.set('screen', key);
  settings?.saveAsync();
  start(key);
});
byId('change').addEventListener('click', () => { setup.hidden = false; });

// While presenting, only the quiz shows; the button to change it is for when the slide is edited.
function showMode() {
  if (!ready) return;
  office.context.document.getActiveViewAsync((result) => {
    byId('change').hidden = result.value !== office.ActiveView.Edit;
  });
}
showMode();
if (ready) office.context.document.addHandlerAsync(office.EventType.ActiveViewChanged, showMode);

const saved = settings?.get('screen');
if (saved) start(saved);
else setup.hidden = false;
