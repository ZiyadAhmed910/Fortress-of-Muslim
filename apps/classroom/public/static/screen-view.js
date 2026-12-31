// Draws the board. The big screen and the PowerPoint box draw what the room says; the smart board only
// page (board.js) has no room and draws its own questions, marked `solo`.
import { MARK, badge, esc, lantern, letter, nth, runBar, seconds, spaced } from './common.js';
import { qrSvg } from './qr.js';

const STAR = '<svg viewBox="-3 -3 106 106" aria-hidden="true"><path stroke-linejoin="round" d="M50 3L61.5 22.2 83.2 16.8 77.8 38.5 97 50 77.8 61.5 83.2 83.2 61.5 77.8 50 97 38.5 77.8 16.8 83.2 22.2 61.5 3 50 22.2 38.5 16.8 16.8 38.5 22.2Z"/></svg>';
const ARCH = '<svg viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M2 160V52C2 26 36 24 50 3C64 24 98 26 98 52V160" fill="rgba(231,197,129,.13)" stroke="#e7c581" stroke-width="2.5"/></svg>';

const TICK = '<svg class="mark2" viewBox="0 0 24 24" role="img" aria-label="Right"><path d="M4 13l5 5L20 6"/></svg>';
const CROSS = '<svg class="mark2" viewBox="0 0 24 24" role="img" aria-label="Not this one"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export function screenView(stage) {
  let drawn = '';
  let names = new Set();
  let ticking = 0;

  const long = (q) => (q.prompt.length > 75 || q.arabic || q.image ? ' long' : '');
  const words = (q) => `<h1 class="ask${long(q)}" dir="auto">${esc(q.prompt)}</h1>`;
  const arabic = (q) => (q.arabic ? `<p class="ar" dir="rtl" lang="ar">${esc(q.arabic)}</p>` : '');
  const picture = (q) => (q.image ? `<img class="pic" src="/${esc(q.image.src.replace(/^\/+/, ''))}" alt="${esc(q.image.alt)}">` : '');
  const top = (v) => `<div class="top"><span>Question <b>${v.n}</b> of ${v.total}</span>${v.locked || v.solo ? '' : `<span><i>Join late: ${esc(location.host)}/class</i> <em>Code</em> <b>${spaced(v.code)}</b></span>`}</div>`;
  const show = (key, html) => {
    const fresh = key !== drawn;
    drawn = key;
    stage.innerHTML = html;
    stage.classList.toggle('enter', false);
    if (fresh) { stage.getBoundingClientRect(); stage.classList.add('enter'); }
    return fresh;
  };

  function lobby(v) {
    const joined = v.names ?? [];
    // Once there are more than fit, the newest come first: that is who is looking for their name.
    const list = joined.length > 22 ? [...joined].reverse() : joined;
    const size = list.length > 60 ? ' crowd' : list.length > 22 ? ' many' : '';
    const digits = (part) => `<span>${[...part].map((d) => `<i>${d}</i>`).join('')}</span>`;
    show('lobby', `<div class="lobby"><div class="scan">${qrSvg(`${location.origin}/class/${v.code}`, 'QR code to join')}<p>Scan to join</p></div>
      <div class="type"><p>Or go to</p><h1>${esc(location.host)}/class</h1><p>and type this code</p><p class="code" aria-label="${v.code}">${digits(v.code.slice(0, 3))}${digits(v.code.slice(3))}</p></div></div>
      <div class="rope"><p class="count">${list.length === 0 ? 'Names appear here as students join' : `${list.length} joined`}</p>
      <ul class="names${size}">${list.map((name) => `<li class="${names.has(name) ? '' : 'new'}">${lantern()}<span dir="auto">${esc(name)}</span></li>`).join('')}</ul></div>`);
    names = new Set(list);
  }

  function ready(v) {
    show(`ready${v.n}`, `${top(v)}<div class="bar"><i></i></div><div class="reading">${picture(v.q)}${words(v.q)}${arabic(v.q)}</div>`);
    runBar(stage.querySelector('.bar i'), v.left, v.span);
  }

  const options = (v, extra) => `<div class="opts">${v.q.options.map((text, i) => extra(i, `${badge(i)}${letter(i)}<span dir="auto">${esc(text)}</span>`, text.length > 42 ? ' long' : '')).join('')}</div>`;

  function lamps(v) {
    // Past fifty, one lantern stands for several students, so they stay large enough to see.
    const each = Math.ceil(v.players / 50) || 1;
    const all = Math.ceil(v.players / each);
    const lit = v.answered >= v.players ? all : Math.floor(v.answered / each);
    return { all, lit };
  }

  function open(v) {
    if (drawn !== `open${v.n}`) {
      const { all } = lamps(v);
      show(`open${v.n}`, `${top(v)}<div class="bar${v.span ? '' : ' still'}"><i></i></div>
        <div class="askrow">${picture(v.q)}<div class="ask-wrap">${words(v.q)}${arabic(v.q)}</div>${v.span ? `<div class="clock" aria-hidden="true">${STAR}<b></b></div>` : ''}</div>
        ${options(v, (i, inner, cls) => (v.solo ? `<button class="opt${cls}" data-pick="${i}">${inner}</button>` : `<div class="opt${cls}">${inner}</div>`))}
        ${v.solo ? '' : `<div class="foot"><div class="lamps">${lantern('dim').repeat(all)}</div><p class="say"></p></div>`}`);
      runBar(stage.querySelector('.bar i'), v.left, v.span);
      const end = performance.now() + v.left;
      clearInterval(ticking);
      if (!v.span) return;
      const tick = () => {
        const clock = stage.querySelector('.clock');
        if (!clock) { clearInterval(ticking); return; }
        const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
        clock.querySelector('b').textContent = left;
        clock.classList.toggle('soon', left <= 5);
      };
      tick();
      ticking = setInterval(tick, 200);
    }
    if (v.solo) return;
    const { all, lit } = lamps(v);
    const row = stage.querySelector('.lamps');
    while (row.children.length < all) row.insertAdjacentHTML('beforeend', lantern('dim'));
    while (row.children.length > all) row.lastElementChild.remove();
    [...row.children].forEach((el, i) => {
      el.classList.toggle('dim', i >= lit);
      el.classList.toggle('lit', i < lit);
    });
    stage.querySelector('.say').textContent = `${v.answered} of ${v.players} answered`;
  }

  function closed(v) {
    const most = Math.max(1, ...(v.counts ?? []));
    clearInterval(ticking);
    show(`closed${v.n}`, `${top(v)}<div class="askrow">${picture(v.q)}<div class="ask-wrap">${words(v.q)}${arabic(v.q)}</div></div>
      ${options(v, (i, inner, cls) => `<div class="opt${cls} ${i === v.q.answer ? 'yes' : 'no'}${i === v.picked ? ' picked' : ''}">${v.counts ? '<i class="fill"></i>' : ''}${inner}${v.counts ? `<em>${v.counts[i]}</em>` : i === v.q.answer ? TICK : i === v.picked ? CROSS : ''}</div>`)}
      <div class="foot"><p class="know" dir="auto">${esc(v.q.explain)}${v.q.source ? `<small>${esc(v.q.source)}</small>` : ''}</p>${v.fastest ? `<p class="fast">Fastest right answer<b><bdi>${esc(v.fastest.name)}</bdi>, ${seconds(v.fastest.ms)}</b></p>` : ''}</div>`);
    requestAnimationFrame(() => stage.querySelectorAll('.fill').forEach((el, i) => { el.style.transform = `scaleX(${v.counts[i] / most})`; }));
  }

  const more = (v) => (v.more ? `<p class="more">and ${v.more.n} more in ${nth(v.more.rank)} place</p>` : '');

  function board(v) {
    const most = Math.max(1, ...v.top.map((p) => p.score));
    const fresh = show(`board${v.n}`, `<div class="board top"><h1>Leaders so far</h1><span>After question <b>${v.n}</b> of ${v.total}</span></div>
      ${v.top.length ? `<ol class="rows">${v.top.map((p) => `<li><i class="grow"></i><span class="rk">${nth(p.rank)}</span><span dir="auto">${esc(p.name)}</span><span class="up">${p.up > 0 ? `up ${p.up}` : ''}</span><span class="pt">${p.score}</span></li>`).join('')}</ol>${more(v)}` : '<div class="center"><h1>No points yet</h1><p>The next question is a new chance.</p></div>'}`);
    const bars = stage.querySelectorAll('.grow');
    bars.forEach((el, i) => { el.style.transform = `scaleX(${(fresh ? v.top[i].was : v.top[i].score) / most})`; });
    if (fresh) setTimeout(() => bars.forEach((el, i) => { el.style.transform = `scaleX(${v.top[i].score / most})`; }), 250);
  }

  function final(v) {
    if (v.solo) {
      show('final', `<div class="center">${MARK}<h1>Ma sha Allah, well done everyone</h1><p>That was the last question.</p></div>`);
      return;
    }
    const share = `<p class="share">${v.share >= 50 ? `Together the class got <b>${v.share}%</b> of the answers right.` : 'Every question is something new learned together.'}</p>`;
    if (v.tied) {
      const all = v.top.length + v.more.n;
      show('final', `<div class="end"><h1>Ma sha Allah, well done everyone</h1><p class="share"><b>${all} students</b> share first place, with ${v.top[0].score} points each.</p></div>
        <ul class="names winners${all > 12 ? ' many' : ''}">${v.tied.map((name) => `<li>${lantern()}<span dir="auto">${esc(name)}</span></li>`).join('')}</ul><div class="end">${share}</div>`);
      return;
    }
    const [one, two, three] = v.top;
    const arch = (p, cls) => (p ? `<div class="arch ${cls}">${ARCH}${lantern()}<b dir="auto">${esc(p.name)}</b><i>${nth(p.rank)}, ${p.score} points</i></div>` : '');
    show('final', `<div class="end"><h1>Ma sha Allah, well done everyone</h1></div>
      ${one ? `<div class="arches">${arch(two, 'a2')}${arch(one, 'a1')}${arch(three, 'a3')}</div>` : `<div class="center">${MARK}</div>`}
      <div class="end">${more(v)}${share}</div>`);
  }

  return {
    draw(v) { ({ lobby, ready, open, closed, board, final })[v.phase]?.(v); },
    waiting(title = 'The quiz has not started yet', text = 'This screen wakes up by itself when the teacher opens a room.') {
      clearInterval(ticking);
      names = new Set();
      show('waiting', `<div class="center">${MARK}<h1>${esc(title)}</h1><p>${esc(text)}</p></div>`);
    },
  };
}
