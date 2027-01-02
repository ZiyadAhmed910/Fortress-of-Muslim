// How a question looks on the board, for the picture beside the editor and "See it on the board".
import { badge, esc, letter } from './common.js';
import { shown } from './my-sets.js';

const TICK = '<svg class="mark2" viewBox="0 0 24 24" role="img" aria-label="Right"><path d="M4 13l5 5L20 6"/></svg>';
const CROSS = '<svg class="mark2" viewBox="0 0 24 24" role="img" aria-label="Not this one"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const LAST = /^(all|none|both|neither) (of|the)\b|\u062c\u0645\u064a\u0639 \u0645\u0627 \u0633\u0628\u0642/i;

/** The answers as a class may see them: mixed up, the same way each time, "All of these" last. */
function options(x) {
  if (x.kind === 'tf') return ['True', 'False'];
  const all = (x.unsure ?? [x.right, ...x.wrong]).map((t) => t.trim()).filter(Boolean);
  const turn = [...x.id].reduce((n, c) => n + c.charCodeAt(0), all.length) % (all.length || 1);
  const mixed = [...all.slice(turn), ...all.slice(0, turn)];
  return [...mixed.filter((t) => !LAST.test(t)), ...mixed.filter((t) => LAST.test(t))];
}

/** `live` makes the answers buttons, to try the question out. */
export function face(question, n, total, { answered = false, chosen = null, live = false } = {}) {
  const x = shown(question);
  const list = options(x);
  // Where the ayah is from would give away a "which surah" question, so it waits for the answer.
  const hint = !answered && /surah|\u0633\u0648\u0631\u0629/i.test(x.ask);
  const long = x.ask.length > 75 || x.ar || x.image ? ' long' : '';
  return `<div class="top"><span>Question <b>${n}</b> of ${total}</span><span class="who">${x.from ? 'From Fortress of Muslim' : 'Written by the teacher'}</span></div>
    <div class="askrow">${x.image ? `<img class="pic" src="/${esc(x.image.src.replace(/^\/+/, ''))}" alt="${esc(x.image.alt)}">` : ''}<div class="ask-wrap"><p class="ask${long}" dir="auto">${esc(x.ask) || 'Your question'}</p>${x.ar ? `<p class="ar${x.ar.length > 140 ? ' long' : ''}" dir="rtl" lang="ar">${esc(x.ar)}</p>${x.ref && !hint ? `<p class="ref">Quran ${esc(x.ref)}</p>` : ''}` : ''}</div></div>
    <div class="opts">${(list.length ? list : ['Right answer', 'Wrong answer']).slice(0, 5).map((text, i) => {
    const right = !x.unsure && text === x.right.trim();
    const cls = `opt${text.length > 42 ? ' long' : ''}${answered ? (right ? ' yes' : ' no') : ''}${answered && chosen === i && !right ? ' picked' : ''}`;
    const inner = `${badge(i)}${letter(i)}<span dir="auto">${esc(text)}</span>${answered ? (right ? TICK : chosen === i ? CROSS : '') : ''}`;
    return live && !answered ? `<button class="${cls}" data-choose="${i}">${inner}</button>` : `<div class="${cls}">${inner}</div>`;
  }).join('')}</div>
    <div class="foot"><p class="know" dir="auto">${answered ? `${esc(x.note)}${x.source ? `<small>${esc(x.source)}</small>` : ''}` : ''}</p></div>`;
}

export const preview = (x, n, total) => `<aside class="preview" aria-label="How it looks on the board"><p class="lab">On the board<i>before the answer</i></p><div class="pv"><div class="stage">${face(x, n, total)}</div></div>
  <p class="lab">After you show the answer</p><div class="pv"><div class="stage">${face(x, n, total, { answered: true })}</div></div></aside>`;
