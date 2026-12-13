import { frame, glow, ridgePath, rng, cloud, meadow, featherPalm, bush, S, C } from './common.mjs';
// 19 Maryam: a date palm heavy with ripe dates beside a stream in a quiet valley, dates fallen at its foot (19:23-25).
const r = rng(190);
const FR = [[200, 150, 40], [222, 140, 50], [246, 130, 30], [272, 120, 20], [298, 112, 15], [324, 140, 50], [-20, 150, 60], [-44, 130, 40], [8, 140, 70], [160, 140, 70], [132, 120, 80]];
const smallFR = [[200, 150, 40], [240, 130, 30], [290, 120, 20], [330, 140, 50], [-20, 150, 60], [10, 140, 70], [160, 140, 70]];
const reeds = (x, y, n) => Array.from({ length: n }, (_, i) => { const dx = x + i * 4 + r() * 3; const h = 18 + r() * 16; return `<path d="M${dx.toFixed(1)} ${y} q${(r() * 6 - 3).toFixed(1)} ${(-h / 2).toFixed(1)} ${(r() * 8 - 2).toFixed(1)} ${(-h).toFixed(1)}" stroke="#5f8a3c" stroke-width="1.6" fill="none"/>${r() > 0.6 ? `<ellipse cx="${(dx + 3).toFixed(1)}" cy="${(y - h + 4).toFixed(1)}" rx="1.8" ry="4.5" fill="#7a5530"/>` : ''}`; }).join('');
export default () => frame(`
  <circle cx="380" cy="140" r="170" fill="url(#sun)"/>
  <circle cx="380" cy="140" r="20" fill="#fff8e4" fill-opacity="0.9"/>
  ${cloud(110, 70, 160, '#ffffff', 0.55)}${cloud(440, 60, 120, '#ffffff', 0.45)}${cloud(300, 200, 100, '#fff6e0', 0.35)}
  <!-- the far hills, with small palms -->
  <path d="${ridgePath(286, [[16, 0.012], [6, 0.04]], 1)}" fill="#d6c294"/>
  ${[[60, 290], [84, 294], [430, 284], [452, 290], [470, 286]].map(([x, y], i) => featherPalm(r, { base: [x, y + 2], top: [x + 2, y - 26], bend: 2, width: 3, scale: 0.18, fronds: smallFR, dark: '#7f8f62', light: '#8e9e70', trunkFill: '#8a7a58' })).join('')}
  <path d="${ridgePath(326, [[12, 0.015], [5, 0.05]], 4)}" fill="#b4a070"/>
  <path d="M-20 360 Q${C} 340 532 362 V532 H-20 Z" fill="url(#ground)"/>
  ${bush(120, 372, 0.55, { leaf: ['#5a7a40', '#6a8c4a', '#7a9c56'] })}${bush(420, 372, 0.7, { leaf: ['#5a7a40', '#6a8c4a', '#7a9c56'] })}${bush(470, 380, 0.5, { leaf: ['#5a7a40', '#6a8c4a', '#7a9c56'] })}
  ${meadow(r, { y0: 360, y1: 420, n: 70, blade: ['#8aa860', '#7a9a52'] })}
  <!-- the stream -->
  <path d="M532 398 C460 404 400 420 352 434 C290 452 240 470 170 482 C110 492 50 502 -20 512 L-20 532 C60 520 120 508 182 500 C250 490 300 470 362 452 C[REDACTED-PAN] Z" fill="url(#water)"/>
  <path d="M500 410 Q440 420 400 432 M320 458 Q270 474 220 486 M120 500 Q80 506 40 512" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.6" fill="none"/>
  ${[[340, 452, 8], [362, 444, 6], [150, 494, 7], [90, 504, 5], [470, 410, 6]].map(([x, y, s]) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 0.55}" fill="#8a8a7a"/><ellipse cx="${x - s * 0.3}" cy="${y - s * 0.2}" rx="${s * 0.5}" ry="${s * 0.22}" fill="#bdbcaa"/>`).join('')}
  ${reeds(380, 436, 6)}${reeds(40, 498, 5)}${reeds(470, 412, 4)}
  <!-- the palm -->
  <ellipse cx="236" cy="462" rx="70" ry="10" fill="#3a4a22" fill-opacity="0.25"/>
  ${featherPalm(r, { base: [214, 458], top: [252, 150], bend: 22, width: 11, fronds: FR, dates: 44 })}
  <!-- dates fallen at its foot -->
  ${[[232, 462], [244, 468], [256, 460], [196, 470], [268, 472], [210, 476], [222, 470], [280, 464]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.8" fill="#8a3e18"/><ellipse cx="${x - 1.2}" cy="${y - 1}" rx="1.4" ry="0.8" fill="#d47a44"/>`).join('')}
  ${meadow(r, { y0: 440, y1: 476, n: 60, blade: ['#7a9a52', '#6a8a44'], flowers: 14, petals: ['#fff6dc', '#f6d36a', '#ffffff'], x0: 280, x1: 522 })}
  ${meadow(r, { y0: 420, y1: 470, n: 40, blade: ['#7a9a52', '#6a8a44'], flowers: 10, petals: ['#fff6dc', '#f6d36a', '#ffffff'], x0: -10, x1: 180 })}
`, { sky: ['#9fcbd6', '#f0e6c8', '#f6d49e'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff4d0', 0.75)}
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3c22"/><stop offset="0.5" stop-color="#8a6236"/><stop offset="1" stop-color="#4a301a"/></linearGradient>
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a2aa6e"/><stop offset="1" stop-color="#6a7e44"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4e8f0"/><stop offset="1" stop-color="#5fa4b8"/></linearGradient>` });
