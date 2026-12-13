import { frame, rng, S } from './common.mjs';
// 83 Al-Mutaffifin: a merchant's counter set for fair dealing: a level balance with grain in
// one pan and weights in the other, a row of measures, and open sacks behind (83:1-3).
const r = rng(830);
const TOP = 330;
// an open sack with its contents heaped at the mouth
const sack = (x, y, w, h, fill, dots) => `<path d="M${x - w / 2} ${y} Q${x - w / 2 - 6} ${y - h * 0.5} ${x - w / 2 + 4} ${y - h} Q${x} ${y - h - 6} ${x + w / 2 - 4} ${y - h} Q${x + w / 2 + 6} ${y - h * 0.5} ${x + w / 2} ${y} Z" fill="#c8a878"/>
  <path d="M${x - w / 2 + 4} ${y - h} Q${x - w / 2 - 6} ${y - h - 6} ${x - w / 2 + 2} ${y - h - 12} M${x + w / 2 - 4} ${y - h} Q${x + w / 2 + 6} ${y - h - 6} ${x + w / 2 - 2} ${y - h - 12}" stroke="#a88a5a" stroke-width="4" fill="none" stroke-linecap="round"/>
  <ellipse cx="${x}" cy="${y - h - 2}" rx="${w / 2 - 4}" ry="9" fill="${fill}"/>
  <path d="M${x - w / 2 + 6} ${y - h - 2} Q${x} ${y - h - 22} ${x + w / 2 - 6} ${y - h - 2} Z" fill="${fill}"/>
  ${Array.from({ length: 14 }, () => `<circle cx="${(x + (r() - 0.5) * (w - 16)).toFixed(1)}" cy="${(y - h - 4 - r() * 12).toFixed(1)}" r="1.4" fill="${dots}"/>`).join('')}
  <path d="M${x - w / 2 + 6} ${y - h * 0.6} Q${x} ${y - h * 0.55} ${x + w / 2 - 6} ${y - h * 0.6}" stroke="#a88a5a" stroke-width="1.2" fill="none" opacity="0.7"/>`;
// a measuring vessel: a copper cylinder with rim and a band
const measure = (x, w, h) => `<ellipse cx="${x}" cy="${TOP + 2}" rx="${w / 2 + 3}" ry="3" fill="#3a2414" opacity="0.5"/>
  <path d="M${x - w / 2} ${TOP - h} V${TOP} Q${x} ${TOP + 5} ${x + w / 2} ${TOP} V${TOP - h} Z" fill="url(#copper)"/>
  <ellipse cx="${x}" cy="${TOP - h}" rx="${w / 2}" ry="${w * 0.14}" fill="#6a3a20"/><ellipse cx="${x}" cy="${TOP - h}" rx="${w / 2}" ry="${w * 0.14}" fill="none" stroke="#e8a068" stroke-width="1.6"/>
  <path d="M${x - w / 2} ${TOP - h * 0.35} Q${x} ${TOP - h * 0.35 + 4} ${x + w / 2} ${TOP - h * 0.35}" stroke="#8a4a26" stroke-width="2" fill="none"/>
  <path d="M${x - w / 2 + 4} ${TOP - h + 6} V${TOP - 4}" stroke="#ffd0a0" stroke-width="2" opacity="0.6"/>`;
const BX = 236, PIV = 200, ARM = 96;
const pan = (x, y, heap) => `<g stroke="#8a6a3a" stroke-width="1.2">${[-26, 0, 26].map((d) => `<line x1="${x}" y1="${y - 64}" x2="${x + d}" y2="${y - 4}"/>`).join('')}</g>
  <path d="M${x - 32} ${y - 6} Q${x} ${y + 14} ${x + 32} ${y - 6} Z" fill="url(#brass)"/><ellipse cx="${x}" cy="${y - 6}" rx="32" ry="5" fill="#e0b860"/>${heap}`;
export default () => frame(`
  <!-- the shop behind: wall, shelf and awning edge -->
  <rect x="0" y="0" width="${S}" height="${TOP}" fill="url(#shopwall)"/>
  <path d="M-10 0 H522 V40 ${Array.from({ length: 9 }, (_, i) => `Q${522 - i * 59 - 30} 62 ${522 - (i + 1) * 59} 40`).join(' ')} Z" fill="#b8402e"/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 59 + 6} 0 V40 Q${i * 59 + 35} 62 ${i * 59 + 59} 40 V0 Z" fill="${i % 2 ? '#e8d8b0' : '#b8402e'}"/>`).join('')}
  <rect x="300" y="150" width="200" height="8" fill="#6a4628"/>
  ${[[330, 30, 24, '#d8b048'], [372, 26, 30, '#8a4a2a'], [414, 30, 22, '#e8e0c0'], [458, 28, 26, '#6a8a3a']].map(([x, w, h, c]) => `<path d="M${x - w / 2} 150 V${150 - h} Q${x} ${150 - h - 6} ${x + w / 2} ${150 - h} V150 Z" fill="#b89058"/><ellipse cx="${x}" cy="${150 - h}" rx="${w / 2}" ry="4" fill="${c}"/>`).join('')}
  <!-- open sacks of grain and dates behind the counter -->
  ${sack(64, 346, 96, 100, '#e0b860', '#b8903c')}${sack(404, 346, 88, 92, '#6a2e1e', '#4a1e12')}${sack(474, 350, 76, 84, '#e8d8a8', '#c8b080')}
  <!-- the counter -->
  <rect x="-10" y="${TOP}" width="532" height="16" fill="#9a6a3e"/>
  <rect x="-10" y="${TOP}" width="532" height="4" fill="#b88654"/>
  <rect x="-10" y="${TOP + 16}" width="532" height="${S - TOP}" fill="url(#counter)"/>
  ${[60, 170, 280, 390, 500].map((x) => `<rect x="${x - 40}" y="${TOP + 34}" width="80" height="150" rx="4" fill="none" stroke="#5a3a20" stroke-width="2.5"/><rect x="${x - 30}" y="${TOP + 44}" width="60" height="130" rx="2" fill="#6a4226" opacity="0.5"/>`).join('')}
  <!-- the balance standing level -->
  <ellipse cx="${BX}" cy="${TOP + 2}" rx="46" ry="5" fill="#3a2414" opacity="0.5"/>
  <path d="M${BX - 34} ${TOP} Q${BX} ${TOP - 14} ${BX + 34} ${TOP} Z" fill="url(#brass)"/>
  <rect x="${BX - 4}" y="${PIV}" width="8" height="${TOP - PIV - 6}" fill="url(#brass)"/>
  <rect x="${BX - ARM}" y="${PIV - 3}" width="${ARM * 2}" height="6" rx="3" fill="url(#brass)"/>
  <circle cx="${BX}" cy="${PIV}" r="7" fill="#e0b860"/><path d="M${BX} ${PIV - 28} L${BX + 4} ${PIV - 4} H${BX - 4} Z" fill="#c89838"/>
  ${pan(BX - ARM, PIV + 68, `<path d="M${BX - ARM - 26} ${PIV + 62} Q${BX - ARM} ${PIV + 44} ${BX - ARM + 26} ${PIV + 62} Z" fill="#e0b860"/>${Array.from({ length: 10 }, () => `<circle cx="${(BX - ARM + (r() - 0.5) * 40).toFixed(1)}" cy="${(PIV + 52 + r() * 9).toFixed(1)}" r="1.3" fill="#b8903c"/>`).join('')}`)}
  ${pan(BX + ARM, PIV + 68, `<rect x="${BX + ARM - 16}" y="${PIV + 46}" width="14" height="16" rx="2" fill="#6a6a6a"/><rect x="${BX + ARM - 13}" y="${PIV + 42}" width="8" height="5" rx="1" fill="#7a7a7a"/><rect x="${BX + ARM + 2}" y="${PIV + 52}" width="12" height="10" rx="2" fill="#5a5a5a"/>`)}
  <!-- the row of measures, largest to smallest -->
  ${measure(372, 44, 54)}${measure(420, 36, 42)}${measure(458, 28, 32)}${measure(488, 20, 22)}
  <!-- loose weights on the counter -->
  ${[[60, 16, 16], [84, 12, 11], [102, 9, 8]].map(([x, w, h]) => `<rect x="${x - w / 2}" y="${TOP - h}" width="${w}" height="${h}" rx="2" fill="#6a6a6a"/><rect x="${x - w / 4}" y="${TOP - h - 4}" width="${w / 2}" height="4" rx="1" fill="#7a7a7a"/>`).join('')}
`, { sky: ['#5a3a26', '#5a3a26', '#5a3a26'], lattice: false, defs: `
  <linearGradient id="shopwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b88a"/><stop offset="1" stop-color="#b8946a"/></linearGradient>
  <linearGradient id="counter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4e2c"/><stop offset="1" stop-color="#4a2e18"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a87a28"/><stop offset="0.4" stop-color="#f0d080"/><stop offset="1" stop-color="#9a6e22"/></linearGradient>
  <linearGradient id="copper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a4a26"/><stop offset="0.35" stop-color="#e8a068"/><stop offset="1" stop-color="#7a3e1e"/></linearGradient>` });
