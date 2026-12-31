import { Line, roomFor } from './common.js';
import { screenView } from './screen-view.js';

const key = location.pathname.split('/').filter(Boolean).pop();
const net = document.getElementById('net');
const view = screenView(document.getElementById('stage'));
view.waiting();

const room = await roomFor(key);
new Line(room, { t: 'screen', key },
  (message) => (message.t === 'screen' ? view.draw(message) : view.waiting()),
  (up) => { net.hidden = up; });

// A projector that dims in the middle of a question helps nobody.
const stayAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
stayAwake();
document.addEventListener('visibilitychange', () => { if (!document.hidden) stayAwake(); });
// Double-click for full screen, as in a video player.
document.addEventListener('dblclick', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
});
