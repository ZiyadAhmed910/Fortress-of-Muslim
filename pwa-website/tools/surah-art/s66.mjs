import { frame, glow, rng, bush, featherPalm, meadow, archPath, S, C } from './common.mjs';
// 66 At-Tahrim: a house in a garden, seen through an open garden gate in a wall (66:11).
const r = rng(660);
const fr = [[195, 60, 22], [225, 66, 12], [258, 56, 2], [290, 56, 2], [322, 66, 12], [352, 60, 22], [174, 46, 30], [8, 46, 30]];
const X0 = 150, X1 = 362, YB = 450, YS = 240, YT = 176;
export default () => frame(`
  <!-- view through the gate: garden and a house beyond -->
  <clipPath id="gate"><path d="${archPath(X0, X1, YB, YS, YT)}"/></clipPath>
  <g clip-path="url(#gate)">
    <rect x="0" y="0" width="${S}" height="${S}" fill="url(#sky2)"/>
    <path d="M-20 300 Q256 290 532 300 V532 H-20 Z" fill="#7ab860"/>
    <!-- the house: domed roof, arched door, windows -->
    <rect x="196" y="236" width="120" height="74" fill="#f2e8d2"/>
    <rect x="196" y="236" width="40" height="74" fill="#e2d6bc"/>
    <path d="M220 236 Q220 196 ${C} 190 Q292 196 292 236 Z" fill="#e8dcc0"/>
    <path d="M${C} 190 V180" stroke="#c8a050" stroke-width="2"/>
    <path d="${archPath(244, 268, 310, 286, 274)}" fill="#7a5030"/>
    <path d="${archPath(208, 226, 286, 266, 256)}" fill="#5a7a88"/><path d="${archPath(286, 304, 286, 266, 256)}" fill="#5a7a88"/>
    ${featherPalm(r, { base: [180, 312], top: [180, 200], bend: 0, scale: 0.45, fronds: fr, dates: 4 })}
    ${featherPalm(r, { base: [336, 312], top: [336, 206], bend: 0, scale: 0.42, fronds: fr, dates: 4 })}
    <!-- path to the house and flowering beds -->
    <path d="M246 312 L268 312 L300 460 H212 Z" fill="#e8dcc0"/>
    ${[[176, 360, 0.55, '#e8503a'], [338, 360, 0.55, '#f0b840'], [160, 430, 0.8, '#e8503a'], [352, 430, 0.8, '#9a4ab8']].map(([x, y, s, f]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: f })).join('')}
    ${meadow(r, { y0: 320, y1: 450, n: 80, flowers: 40, x0: 140, x1: 230 })}${meadow(r, { y0: 320, y1: 450, n: 80, flowers: 40, x0: 284, x1: 372 })}
  </g>
  <!-- the garden wall and its gateway, seen from outside -->
  <path d="M0 160 H${S} V${YB} H0 Z M${archPath(X0, X1, YB, YS, YT).slice(1)}" fill="#d6c4a0" fill-rule="evenodd"/>
  <clipPath id="wall"><path d="M0 160 H${S} V${YB} H0 Z M${archPath(X0, X1, YB, YS, YT).slice(1)}" clip-rule="evenodd"/></clipPath>
  <g clip-path="url(#wall)">${Array.from({ length: 7 }, (_, row) => Array.from({ length: 6 }, (_, c) => { const x = c * 96 - (row % 2) * 48, y = 160 + row * 42; return `<rect x="${x + 2}" y="${y + 2}" width="92" height="38" fill="none" stroke="#bca880" stroke-width="2"/>`; }).join('')).join('')}</g>
  <path d="${archPath(X0, X1, YB, YS, YT)}" fill="none" stroke="#b89a6a" stroke-width="14"/>
  <path d="${archPath(X0, X1, YB, YS, YT)}" fill="none" stroke="#e8d6b0" stroke-width="4"/>
  <rect x="-10" y="148" width="${S + 20}" height="16" fill="#c8b48a"/>
  <!-- climbing vine over the wall -->
  ${Array.from({ length: 40 }, () => { const x = r() < 0.5 ? 20 + r() * 110 : 380 + r() * 110; const y = 164 + r() * 120; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(5 + r() * 6).toFixed(1)}" fill="${['#3a7a40', '#4c904a', '#2e6a36'][Math.floor(r() * 3)]}"/>`; }).join('')}
  ${Array.from({ length: 14 }, () => { const x = r() < 0.5 ? 30 + r() * 100 : 390 + r() * 100; const y = 168 + r() * 110; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6" fill="#f2a0b8"/>`; }).join('')}
  <!-- the two gate leaves swung open inward, a little visible at the sides -->
  <path d="M${X0 + 8} ${YB} V${YS + 6} L${X0 + 20} ${YS + 12} V${YB - 4} Z" fill="#6a4426"/>
  <path d="M${X1 - 8} ${YB} V${YS + 6} L${X1 - 20} ${YS + 12} V${YB - 4} Z" fill="#6a4426"/>
  <!-- ground outside -->
  <rect x="0" y="${YB}" width="${S}" height="80" fill="#c8b088"/>
  <path d="M${X0} ${YB} L${X1} ${YB} L${X1 + 40} 532 L${X0 - 40} 532 Z" fill="#e2d2b0"/>
  ${meadow(r, { y0: YB + 4, y1: 520, n: 60, flowers: 10, x1: X0 - 40 })}${meadow(r, { y0: YB + 4, y1: 520, n: 60, flowers: 10, x0: X1 + 40 })}
`, { sky: ['#78b6e0', '#b4daec', '#eef2dc'], lattice: false, defs: `
  <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ccaea"/><stop offset="1" stop-color="#eef2dc"/></linearGradient>
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>` });
