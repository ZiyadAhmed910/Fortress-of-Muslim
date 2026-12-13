import { frame, glow, rng, ridgePath, S, C } from './common.mjs';
// 13 Ar-Ra'd: thunderheads over a wide plain at dusk, a bolt of lightning, the first rain (13:12-13).
const r = rng(13);
const rain = Array.from({ length: 90 }, () => {
  const x = 40 + r() * 440; const y = 250 + r() * 140; const l = 12 + r() * 14;
  return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - l * 0.15).toFixed(1)}" y2="${(y + l).toFixed(1)}"/>`;
}).join('');
const puff = (x, y, rr, fill) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${fill}"/>`;
export default () => frame(`
  <!-- towering clouds, lit from inside by the lightning -->
  ${[[90, 170, 70], [170, 120, 84], [260, 96, 96], [350, 120, 84], [430, 170, 72], [210, 200, 80], [320, 206, 80], [C, 160, 90]].map(([x, y, rr]) => puff(x, y, rr, '#3a3f5e')).join('')}
  ${[[180, 140, 50], [300, 120, 56], [C, 180, 60]].map(([x, y, rr]) => puff(x, y, rr, '#4d5378')).join('')}
  <circle cx="290" cy="190" r="110" fill="url(#flash)"/>
  ${[[110, 236, 60], [200, 250, 70], [300, 252, 70], [400, 236, 60]].map(([x, y, rr]) => puff(x, y, rr * 0.6, '#2a2e48')).join('')}
  <!-- the bolt -->
  <path d="M300 210 L276 268 L296 268 L262 340 L284 340 L244 420" fill="none" stroke="#fff6d8" stroke-width="4" stroke-linejoin="round"/>
  <path d="M300 210 L276 268 L296 268 L262 340 L284 340 L244 420" fill="none" stroke="#c9d4ff" stroke-width="10" stroke-opacity="0.25" stroke-linejoin="round"/>
  <path d="M276 268 L250 296 M284 340 L310 372" stroke="#fff6d8" stroke-width="2" fill="none"/>
  <g stroke="#c9d4ee" stroke-opacity="0.32" stroke-width="1.3" stroke-linecap="round">${rain}</g>
  <!-- the plain far below, a band of light at the horizon -->
  <path d="M-20 386 H532 V420 H-20 Z" fill="url(#horizon)"/>
  <path d="${ridgePath(392, [[5, 0.02], [3, 0.07]], 2)}" fill="#2c3a34"/>
  <path d="${ridgePath(430, [[6, 0.012], [3, 0.05]], 6)}" fill="#1e2b26"/>
  ${[[90, 436, 1], [130, 432, 0.8], [400, 434, 1.1], [446, 438, 0.8]].map(([x, y, k]) => `<rect x="${x - 2 * k}" y="${y - 14 * k}" width="${4 * k}" height="${14 * k}" fill="#121a16"/><circle cx="${x}" cy="${y - 22 * k}" r="${12 * k}" fill="#16211c"/>`).join('')}
  <circle cx="244" cy="424" r="30" fill="url(#strike)"/>
`, { sky: ['#0f1228', '#262a4a', '#5a4a5e'], lattice: false, defs: `
  ${glow('flash', 0.5, 0.5, 0.5, '#c9d4ff', 0.6)}
  ${glow('strike', 0.5, 0.5, 0.5, '#fff6d8', 0.7)}
  <linearGradient id="horizon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2b880" stop-opacity="0.8"/><stop offset="1" stop-color="#f2b880" stop-opacity="0"/></linearGradient>` });
