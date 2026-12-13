import { frame, rng, bush, meadow, S } from './common.mjs';
// 76 Al-Insan: deep garden shade, fruit hanging low, a spring running through a stone
// channel, and silver cups and a jug set out beside it (76:13-18).
const r = rng(760);
// a silver cup: simple goblet with a bright highlight
const cup = (x, y, k) => `<ellipse cx="${x}" cy="${y + 34 * k}" rx="${13 * k}" ry="${3 * k}" fill="#1e2a20" opacity="0.5"/>
  <path d="M${x - 11 * k} ${y + 33 * k} Q${x} ${y + 29 * k} ${x + 11 * k} ${y + 33 * k} L${x + 3 * k} ${y + 30 * k} V${y + 20 * k} Q${x + 16 * k} ${y + 14 * k} ${x + 16 * k} ${y} H${x - 16 * k} Q${x - 16 * k} ${y + 14 * k} ${x - 3 * k} ${y + 20 * k} V${y + 30 * k} Z" fill="url(#silver)"/>
  <ellipse cx="${x}" cy="${y}" rx="${16 * k}" ry="${4 * k}" fill="#e8eef2"/><ellipse cx="${x}" cy="${y + 0.6 * k}" rx="${13 * k}" ry="${2.8 * k}" fill="#bfe6f8"/>
  <path d="M${x - 10 * k} ${y + 4 * k} Q${x - 9 * k} ${y + 12 * k} ${x - 4 * k} ${y + 16 * k}" stroke="#ffffff" stroke-width="${2 * k}" fill="none" opacity="0.8"/>`;
const jug = (x, y) => `<ellipse cx="${x}" cy="${y + 66}" rx="26" ry="4" fill="#1e2a20" opacity="0.5"/>
  <path d="M${x - 8} ${y} H${x + 8} Q${x + 6} ${y + 10} ${x + 10} ${y + 18} Q${x + 26} ${y + 30} ${x + 22} ${y + 50} Q${x + 18} ${y + 64} ${x} ${y + 66} Q${x - 18} ${y + 64} ${x - 22} ${y + 50} Q${x - 26} ${y + 30} ${x - 10} ${y + 18} Q${x - 6} ${y + 10} ${x - 8} ${y} Z" fill="url(#silver)"/>
  <path d="M${x - 8} ${y} Q${x - 18} ${y - 6} ${x - 22} ${y - 2} L${x - 10} ${y + 3}" fill="#c8d0d6"/>
  <path d="M${x + 14} ${y + 22} Q${x + 34} ${y + 22} ${x + 30} ${y + 40} Q${x + 26} ${y + 50} ${x + 18} ${y + 50}" stroke="#a8b2ba" stroke-width="4" fill="none"/>
  <ellipse cx="${x}" cy="${y}" rx="8" ry="2.4" fill="#e8eef2"/>
  <path d="M${x - 14} ${y + 26} Q${x - 18} ${y + 40} ${x - 12} ${y + 54}" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.75"/>
  <path d="M${x - 18} ${y + 40} H${x + 18}" stroke="#8a949c" stroke-width="1.2" opacity="0.6"/>`;
const grapes = (x, y, k) => `<path d="M${x} ${y - 6 * k} V${y}" stroke="#4a3a20" stroke-width="1.4"/>${[[0, 0], [-5, 4], [5, 4], [-8, 9], [0, 9], [8, 9], [-4, 14], [4, 14], [0, 19]].map(([dx, dy]) => `<circle cx="${x + dx * k}" cy="${y + dy * k}" r="${3.4 * k}" fill="#6a3a7a"/><circle cx="${x + dx * k - k}" cy="${y + dy * k - k}" r="${1 * k}" fill="#b88ac8"/>`).join('')}`;
export default () => frame(`
  <!-- bright garden beyond the shade -->
  <path d="M0 238 Q130 226 256 234 Q390 242 ${S} 230 V300 H0 Z" fill="url(#beyond)"/>
  ${[[30, 232, 0.5], [110, 226, 0.45], [300, 228, 0.42], [410, 230, 0.48], [500, 226, 0.45]].map(([x, y, s]) => bush(x, y, s, { leaf: ['#7aaa6a', '#8aba78', '#9aca86'] })).join('')}
  ${[[60, 262, 0.9], [170, 252, 0.7], [350, 252, 0.75], [460, 262, 0.9]].map(([x, y, s]) => bush(x, y, s, { leaf: ['#5a9a54', '#6aaa5e', '#7cba6a'], fruit: '#f0c040' })).join('')}
  <!-- the ground in shade -->
  <path d="M0 290 Q256 270 ${S} 290 V${S} H0 Z" fill="url(#ground)"/>
  ${meadow(r, { y0: 300, y1: 360, n: 90, flowers: 14, blade: ['#3a6a3a', '#2e5a32', '#4a7a44'] })}
  <!-- the spring: water welling up in a stone basin and running away in a channel -->
  <ellipse cx="256" cy="330" rx="70" ry="16" fill="#8a8274"/>
  <ellipse cx="256" cy="326" rx="62" ry="12" fill="url(#water)"/>
  <path d="M244 326 Q248 300 256 296 Q264 300 268 326" fill="#cdeefc" opacity="0.85"/>
  ${[-14, -6, 6, 14].map((d) => `<path d="M256 300 Q${256 + d * 1.6} ${304 - Math.abs(d) / 2} ${256 + d * 2.2} 324" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.7"/>`).join('')}
  <ellipse cx="256" cy="324" rx="20" ry="4" fill="#ffffff" opacity="0.5"/>
  <path d="M236 340 L276 340 L312 ${S} L200 ${S} Z" fill="#8a8274"/>
  <path d="M242 340 L270 340 L298 ${S} L214 ${S} Z" fill="url(#water)"/>
  <g stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.3" fill="none">${[372, 404, 440, 480].map((y, i) => `<path d="M${248 - i * 6 + (i % 2) * 8} ${y} q8 -3 16 0"/>`).join('')}</g>
  <!-- stone ledges on either side with the silver vessels -->
  ${[[20, 200], [312, 492]].map(([a, b]) => `<path d="M${a + 8} 408 H${b - 8} L${b} 426 H${a} Z" fill="#c4baa8"/>
    <rect x="${a}" y="426" width="${b - a}" height="${S - 426}" fill="#9a9082"/>
    <g stroke="#847a6c" stroke-width="1.2">${[456, 488].map((y) => `<line x1="${a}" y1="${y}" x2="${b}" y2="${y}"/>`).join('')}${[0, 1, 2, 3].map((j) => `<line x1="${a + 22 + j * 46}" y1="426" x2="${a + 22 + j * 46}" y2="456"/><line x1="${a + 44 + j * 46}" y1="456" x2="${a + 44 + j * 46}" y2="488"/>`).join('')}</g>
    <path d="M${a} 426 H${b}" stroke="#7a7062" stroke-width="2"/>`).join('')}
  ${jug(100, 352)}
  ${cup(162, 384, 1)}
  ${cup(362, 382, 1.05)}${cup(428, 388, 0.9)}
  <!-- overhanging branches close over the shade, fruit hanging low -->
  <path d="M-20 0 H532 V60 Q460 120 380 96 Q320 130 256 104 Q190 132 130 98 Q60 124 -20 70 Z" fill="#244a2c"/>
  ${Array.from({ length: 60 }, () => { const x = r() * S, y = 20 + r() * 100; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(10 + r() * 14).toFixed(0)}" ry="${(6 + r() * 6).toFixed(0)}" fill="${['#2c5a34', '#356a3c', '#3e7a44'][Math.floor(r() * 3)]}" transform="rotate(${(r() * 60 - 30).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }).join('')}
  <path d="M-10 40 Q80 70 160 60 M520 50 Q440 80 360 66" stroke="#4a3420" stroke-width="7" fill="none"/>
  ${grapes(60, 116, 1.1)}${grapes(140, 124, 1)}${grapes(390, 124, 1)}${grapes(470, 112, 1.1)}
  ${[[220, 120], [300, 118]].map(([x, y]) => `<path d="M${x} ${y - 14} V${y - 6}" stroke="#4a3420" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="8" fill="#d8403a"/><path d="M${x - 2} ${y - 8} l2 -3 l2 3" fill="#a83030"/><circle cx="${x - 3}" cy="${y - 3}" r="2" fill="#f08a80"/>`).join('')}
  <!-- dappled light on the ground -->
  ${Array.from({ length: 18 }, () => `<ellipse cx="${(r() * S).toFixed(0)}" cy="${(300 + r() * 120).toFixed(0)}" rx="${(4 + r() * 8).toFixed(0)}" ry="${(1.5 + r() * 2.5).toFixed(0)}" fill="#fff6c8" opacity="0.25"/>`).join('')}
`, { sky: ['#cfe8c8', '#e8f2d0', '#f4f0d0'], lattice: false, defs: `
  <linearGradient id="beyond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aed49a"/><stop offset="1" stop-color="#86b876"/></linearGradient>
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a7a44"/><stop offset="1" stop-color="#2c4a2c"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad6f0"/><stop offset="1" stop-color="#4a9ac0"/></linearGradient>
  <linearGradient id="silver" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a949c"/><stop offset="0.3" stop-color="#e8eef2"/><stop offset="0.6" stop-color="#b8c2ca"/><stop offset="1" stop-color="#6a747c"/></linearGradient>` });
