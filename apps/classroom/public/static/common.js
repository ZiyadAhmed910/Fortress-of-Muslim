// Shared by the teacher's page and the big screen.
import { openPipe } from './pipe.js';

export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const spaced = (code) => `${String(code).slice(0, 3)} ${String(code).slice(3)}`;
export const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
export const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

export const GOLD = '<linearGradient id="gold" x1=".15" y1="0" x2=".75" y2="1"><stop stop-color="#fff0c5"/><stop offset=".45" stop-color="#e7c581"/><stop offset="1" stop-color="#bd8c4e"/></linearGradient>';
export const MARK = `<svg class="mark" viewBox="0 0 128 128" aria-hidden="true"><defs>${GOLD}</defs><g fill="url(#gold)"><path d="M64.26 17.06A45 45 0 1 0 106.94 59.74A40 40 0 1 1 64.26 17.06Z"/><path d="M94 24L97 31 104 34 97 37 94 44 91 37 84 34 91 31Z"/><path d="M65 74V63C65 53 74 50 78 44C82 50 91 53 91 63V74H84V63C84 59 80 57 78 55C76 57 72 59 72 63V74Z"/></g></svg>`;

// Each answer has a letter, a shape and a colour, so none has to be told apart by one alone. The
// student's page (student.html) carries its own copy, to stay a single file.
const SHAPES = [
  ['#1c6b68', '<path d="M50 3L61.5 22.2 83.2 16.8 77.8 38.5 97 50 77.8 61.5 83.2 83.2 61.5 77.8 50 97 38.5 77.8 16.8 83.2 22.2 61.5 3 50 22.2 38.5 16.8 16.8 38.5 22.2Z"/>'],
  ['#93482a', '<path d="M10 97V48C10 24 38 22 50 3C62 22 90 24 90 48V97Z"/>'],
  ['#5a4889', '<circle cx="50" cy="50" r="46"/>'],
  ['#7d6015', '<path d="M50 3L92 26V74L50 97 8 74V26Z"/>'],
  ['#26578d', '<rect x="6" y="6" width="88" height="88" rx="10"/>'],
];
/** The letter on an answer's badge, for screen readers: the badge itself is a picture. */
export const letter = (i) => `<b class="sr">${'ABCDE'[i]}.</b>`;
export const badge = (i) => `<svg class="badge" viewBox="0 0 100 100" aria-hidden="true"><g fill="${SHAPES[i][0]}">${SHAPES[i][1]}</g><text x="50" y="${i === 1 ? 74 : 66}" text-anchor="middle" font-size="${i ? 46 : 42}" font-weight="800" fill="#fff">${'ABCDE'[i]}</text></svg>`;

export const lantern = (cls = '') => `<svg class="lantern ${cls}" viewBox="0 0 60 80" aria-hidden="true"><path class="l-hang" d="M30 1V11"/><path class="l-cap" d="M17 24C19 16 27 16 30 11C33 16 41 16 43 24Z"/><path class="l-glass" d="M17 24H43L50 36V58L43 69H17L10 58V36Z"/><path class="l-bars" d="M22 36V58M38 36V58"/><path class="l-flame" d="M30 35C37 45 39 50 36 56C34 61 26 61 24 56C21 50 27 46 30 35Z"/><path class="l-cap" d="M20 69H40L38 76H22Z"/></svg>`;

/** Starts a bar at the share of time left and lets it run out, all in CSS. */
export function runBar(bar, left, span) {
  if (!bar || !span) return;
  bar.style.transition = 'none';
  bar.style.transform = `scaleX(${Math.max(0, left / span)})`;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
    // No sliding: the bar steps down once a second instead.
    const end = performance.now() + left;
    const step = setInterval(() => {
      if (!bar.isConnected) { clearInterval(step); return; }
      bar.style.transform = `scaleX(${Math.max(0, (end - performance.now()) / span)})`;
    }, 1000);
    return;
  }
  bar.getBoundingClientRect();
  bar.style.transition = `transform ${left}ms linear`;
  bar.style.transform = 'scaleX(0)';
}

/** The connection to a room: says hello, reconnects by itself, notices when a sleeping laptop wakes. */
export class Line {
  constructor(room, hello, onMessage, onState) {
    Object.assign(this, { room, hello, onMessage, onState, pipe: null, up: false, tries: 0, ended: false, waiting: 0 });
    this.beat = setInterval(() => this.check(), 10000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.check(); });
    window.addEventListener('offline', () => { this.pipe?.close(); });
    window.addEventListener('online', () => { this.tries = 0; this.open(); });
    this.open();
  }

  open() {
    if (this.ended || this.pipe) return;
    const mine = openPipe(this.room, {
      open: () => {
        this.up = true;
        this.tries = 0;
        this.waiting = 0;
        this.onState(true);
        this.say(this.hello);
      },
      message: (text) => {
        if (this.pipe !== mine) return;
        if (text === 'pong') { this.waiting = 0; return; }
        this.onMessage(JSON.parse(text));
      },
      close: () => {
        if (this.pipe !== mine) return;
        this.pipe = null;
        this.up = false;
        if (this.ended) return;
        this.onState(false);
        setTimeout(() => this.open(), Math.min(8000, 500 * 1.7 ** this.tries) * (0.7 + Math.random() * 0.6));
        this.tries += 1;
      },
    });
    this.pipe = mine;
  }

  say(message) {
    if (!this.up) return false;
    this.pipe.send(JSON.stringify(message));
    return true;
  }

  check() {
    if (!this.up || this.waiting) return;
    this.waiting = Date.now();
    this.pipe.send('ping');
    setTimeout(() => { if (this.waiting) this.pipe?.close(); }, 5000);
  }

  end() {
    this.ended = true;
    clearInterval(this.beat);
    this.pipe?.close();
  }
}

// Which questions this teacher's classes have had, so that the next quiz brings others. Kept in this
// browser only.
const SEEN = 'classSeen';
export const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) ?? '[]'); } catch { return []; } };
export const saw = (...ids) => { try { localStorage.setItem(SEEN, JSON.stringify([...seen().filter((x) => !ids.includes(x)), ...ids].slice(-400))); } catch { /* private browsing */ } };

/** Why a teacher's own quiz (OWN-QUIZZES.md) could not be had: what happened, then what to do. */
export const OWN_WHY = {
  gone: ['That quiz is not there any more', 'It was deleted, or its teacher stopped sharing it.'],
  paused: ['That quiz is paused', 'Somebody reported it, so it cannot be used just now.'],
  key: ['This browser does not have that quiz', 'Open My quizzes here with your private link, then start it again.'],
  old: ['Your private link was replaced', 'Open My quizzes here with your new link.'],
  slow: ['That was a lot of tries', 'Wait a few minutes and try again.'],
  full: ['Too many people are using this today', 'Please try again tomorrow.'],
  'no questions': ['That quiz has no finished questions yet', 'Finish at least one in My quizzes.'],
  offline: ['That did not work', 'Check your connection and try again.'],
};
export const BY = 'Written by the teacher';
/** For a whole quiz: 'all' of its questions are the teacher's, or 'some'. */
export const byline = (own) => (own === 'some' ? 'Some questions written by the teacher' : 'Questions written by the teacher');

/** The room a big screen's key belongs to; the same steps as src/keys.ts. */
export async function roomFor(viewKey) {
  const letters = 'abcdefghijkmnpqrstuvwxyz23456789';
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fortress-classroom:room:${viewKey}`)));
  return [...hash.slice(0, 20)].map((b) => letters[b % 32]).join('');
}
export async function viewFor(hostKey) {
  const letters = 'abcdefghijkmnpqrstuvwxyz23456789';
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fortress-classroom:view:${hostKey}`)));
  return [...hash.slice(0, 20)].map((b) => letters[b % 32]).join('');
}
