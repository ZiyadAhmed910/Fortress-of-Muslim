// The test site only: shows pages at phone sizes, side by side.
// /class/sizes?at=/class/teach&w=360,390,412&h=780   one page at three widths
// /class/sizes?at=teacher&at=student&w=360&h=780     a pretend class, seen by both
// ...&speed=0                                         the same, with speed not counting
import { pretendClass } from './pretend.js';

const query = new URLSearchParams(location.search);
const h = Math.min(1200, Number(query.get('h')) || 780);
const pages = query.getAll('at').filter((at) => /^(teacher|student|board)$|^\/class(\/|$|\?)/.test(at));
const widths = (query.get('w') ?? '360,390,412').split(',').map(Number).filter((n) => n >= 200 && n <= 2000);

// Another page beside these: what a phone would open after scanning a code in one of them.
const more = document.getElementById('more');
more.addEventListener('submit', (event) => {
  event.preventDefault();
  const at = more.elements.at.value.replace(location.origin, '');
  if (/^\/class(\/|$|\?|#)/.test(at)) { pages.splice(0, pages.length, at); show({}); }
});

function show(where) {
  for (const at of pages.length ? pages : ['/class/teach']) {
    for (const w of widths) {
      const box = document.createElement('div');
      const label = document.createElement('p');
      label.textContent = `${w} by ${h}`;
      const frame = document.createElement('iframe');
      frame.width = w;
      frame.height = h;
      frame.title = label.textContent;
      // Phones lay their scroll bars over the page instead of beside it.
      frame.addEventListener('load', () => frame.contentDocument.documentElement.style.setProperty('scrollbar-width', 'none'));
      frame.src = where[at] ?? at;
      box.append(label, frame);
      document.getElementById('frames').append(box);
    }
  }
}

if (pages.some((at) => !at.startsWith('/'))) {
  pretendClass((room) => show({ teacher: `/class/teach#try=${room.key}`, student: `/class/${room.code}`, board: `/class/screen/${room.view}` }), () => {}, { count: 5, secs: 20, speed: query.get('speed') !== '0' });
} else show({});
