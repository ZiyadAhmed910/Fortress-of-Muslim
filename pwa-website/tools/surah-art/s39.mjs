import { frame, glow, rng, archPath, bush, meadow, cloud, S, C } from './common.mjs';
// 39 Az-Zumar: the great gates of a garden standing open, paths leading in towards the light (39:73).
const r = rng(390);
const cypress = (x, y, h, c = '#1f5a36') => `<path d="M${x} ${y - h} Q${x + h * 0.14} ${y - h * 0.5} ${x + h * 0.09} ${y} H${x - h * 0.09} Q${x - h * 0.14} ${y - h * 0.5} ${x} ${y - h} Z" fill="${c}"/><path d="M${x} ${y - h} Q${x - h * 0.1} ${y - h * 0.5} ${x - h * 0.07} ${y} H${x - h * 0.09} Q${x - h * 0.14} ${y - h * 0.5} ${x} ${y - h} Z" fill="#000" fill-opacity="0.15"/>`;
export default () => frame(`
  ${cloud(100, 60, 160, '#ffffff', 0.5)}${cloud(420, 80, 140, '#ffffff', 0.45)}
  <!-- the garden beyond, seen through the gateway -->
  <path d="M-20 300 H532 V532 H-20 Z" fill="#6aa856"/>
  <circle cx="${C}" cy="250" r="160" fill="url(#light)"/>
  <!-- wall -->
  <rect x="-20" y="150" width="552" height="250" fill="url(#wallG)"/>
  <rect x="-20" y="142" width="552" height="12" fill="#e8d4a8"/>
  ${Array.from({ length: 23 }, (_, i) => `<path d="M${-14 + i * 24} 142 l12 -12 l12 12 Z" fill="#e8d4a8"/>`).join('')}
  <g stroke="#a88a5c" stroke-opacity="0.35">${Array.from({ length: 9 }, (_, j) => `<line x1="-20" y1="${170 + j * 26}" x2="532" y2="${170 + j * 26}"/>`).join('')}</g>
  <!-- the opening -->
  <path d="${archPath(176, 336, 400, 230, 120)}" fill="#e0b860"/>
  <path d="${archPath(188, 324, 400, 236, 136)}" fill="url(#through)"/>
  <g clip-path="url(#gate)">
    <path d="M188 330 H324 V400 H188 Z" fill="#8ac46a"/>
    ${cypress(214, 330, 90)}${cypress(298, 330, 90)}${cypress(232, 312, 60, '#2a6a44')}${cypress(280, 312, 60, '#2a6a44')}
    <path d="M246 400 L250 300 H262 L266 400 Z" fill="#f0e2c0"/>
    <ellipse cx="${C}" cy="300" rx="16" ry="5" fill="#a8d8ee"/><rect x="${C - 2}" y="282" width="4" height="18" fill="#e8dcc0"/><circle cx="${C}" cy="280" r="5" fill="#cde9f6" fill-opacity="0.9"/>
    ${Array.from({ length: 30 }, () => `<circle cx="${(190 + r() * 134).toFixed(0)}" cy="${(330 + r() * 66).toFixed(0)}" r="1.6" fill="${['#ffffff', '#f6d860', '#f2a0b8'][Math.floor(r() * 3)]}"/>`).join('')}
  </g>
  <circle cx="${C}" cy="280" r="70" fill="url(#light)"/>
  <!-- the two gate leaves swung open towards us -->
  <path d="M188 400 L188 236 Q188 170 214 150 L130 130 Q110 190 110 250 L110 440 Z" fill="url(#leafL)"/>
  <path d="M324 400 L324 236 Q324 170 298 150 L382 130 Q402 190 402 250 L402 440 Z" fill="url(#leafR)"/>
  ${[0, 1, 2, 3].map((i) => `<path d="M${116 + i * 18} ${250 - i * 18 + 6} L${116 + i * 18} ${436 - i * 10}" stroke="#c9a24a" stroke-opacity="0.6" stroke-width="2"/><path d="M${396 - i * 18} ${250 - i * 18 + 6} L${396 - i * 18} ${436 - i * 10}" stroke="#c9a24a" stroke-opacity="0.6" stroke-width="2"/>`).join('')}
  ${[[150, 330], [362, 330]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#e0b860"/><circle cx="${x}" cy="${y}" r="3" fill="#8a6a2a"/>`).join('')}
  <!-- the path leading in, flowers and shrubs along the outside of the wall -->
  <path d="M188 400 H324 L410 532 H102 Z" fill="url(#path)"/>
  <g stroke="#b8a070" stroke-opacity="0.5">${Array.from({ length: 6 }, (_, i) => { const y = 410 + i * i * 4; const k = (y - 400) / 132; return `<line x1="${188 - 86 * k}" y1="${y}" x2="${324 + 86 * k}" y2="${y}"/>`; }).join('')}</g>
  <path d="M-20 400 H188 L102 532 H-20 Z M324 400 H532 V532 H410 Z" fill="url(#lawn)"/>
  ${[[30, 430, 0.8, '#f2a0b8'], [70, 470, 0.9, '#f6d860'], [450, 430, 0.8, '#f6d860'], [490, 480, 0.9, '#f2a0b8']].map(([x, y, s, f]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: f })).join('')}
  ${meadow(r, { y0: 420, y1: 530, n: 50, flowers: 30, x1: 110 })}${meadow(r, { y0: 420, y1: 530, n: 50, flowers: 30, x0: 400 })}
`, { sky: ['#7ab8e0', '#bcdcec', '#f4f0d8'], lattice: false, defs: `
  ${glow('light', 0.5, 0.5, 0.5, '#fff6d8', 0.7)}
  <clipPath id="gate"><path d="${archPath(188, 324, 400, 236, 136)}"/></clipPath>
  <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8c094"/><stop offset="1" stop-color="#b89c6c"/></linearGradient>
  <linearGradient id="through" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4d8"/><stop offset="1" stop-color="#d8eef6"/></linearGradient>
  <linearGradient id="leafL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3a22"/><stop offset="1" stop-color="#8a5e36"/></linearGradient>
  <linearGradient id="leafR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#5a3a22"/><stop offset="1" stop-color="#8a5e36"/></linearGradient>
  <linearGradient id="path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0e0b8"/><stop offset="1" stop-color="#d0b888"/></linearGradient>
  <linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9a4c"/><stop offset="1" stop-color="#2c5e30"/></linearGradient>` });
