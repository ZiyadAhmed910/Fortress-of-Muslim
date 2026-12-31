import { archPath, cloud, featherPalm, frame, glow, grad, meadow, rng, S } from './parts.mjs';
// Going to the mosque, entering it and leaving it, and the call to prayer: a garden path to its open door.
const r = rng(13);
const finial = (x, y, s = 1) => `<path d="M${x} ${y} V${y - 14 * s}" stroke="#d3a84a" stroke-width="${2.4 * s}"/><circle cx="${x}" cy="${y - 5 * s}" r="${2.6 * s}" fill="#d3a84a"/><path d="M${x + 4 * s} ${y - 26 * s} a${6 * s} ${6 * s} 0 1 0 ${3 * s} ${9 * s} a${5 * s} ${5 * s} 0 0 1 ${-3 * s} ${-9 * s} Z" fill="#d3a84a"/>`;
const dome = (x, y, w, h, id) => `<path d="M${x - w} ${y} C${x - w * 1.22} ${y - h * 0.5} ${x - w * 0.5} ${y - h * 0.86} ${x} ${y - h} C${x + w * 0.5} ${y - h * 0.86} ${x + w * 1.22} ${y - h * 0.5} ${x + w} ${y} Z" fill="url(#${id})"/>`;
export default () => frame(`
  <circle cx="110" cy="130" r="230" fill="url(#sun)"/><circle cx="110" cy="130" r="24" fill="#fff8e0"/>
  ${cloud(330, 70, 170, '#fff', 0.75)}${cloud(60, 60, 120, '#fff', 0.6)}${cloud(470, 130, 110, '#fff', 0.6)}
  <path d="M-20 330 Q90 296 200 316 Q360 290 532 322 V540 H-20 Z" fill="#7fb08a"/>
  <!-- the minaret, standing behind the right shoulder of the hall -->
  <rect x="376" y="112" width="42" height="246" fill="url(#stone)"/><rect x="368" y="340" width="58" height="28" fill="url(#stone)"/><rect x="368" y="176" width="58" height="9" fill="#e9dcc0"/><path d="M370 185 H424 L418 196 H376 Z" fill="#c9b792"/>
  ${Array.from({ length: 7 }, (_, i) => `<path d="M${371 + i * 8.600} 176 v-12" stroke="#d9c8a2" stroke-width="2.4"/>`).join('')}<rect x="368" y="162" width="58" height="3.500" fill="#e9dcc0"/>
  <path d="${archPath(388, 406, 164, 142, 128)}" fill="#6f8a90"/><path d="${archPath(390, 404, 250, 228, 216)}" fill="#6f8a90"/><path d="${archPath(390, 404, 306, 284, 272)}" fill="#6f8a90"/>
  <rect x="372" y="106" width="50" height="8" fill="#e9dcc0"/>${dome(397, 106, 19, 38, 'dome')}${finial(397, 69, 0.9)}
  <!-- the hall and its domes -->
  <rect x="198" y="168" width="104" height="36" fill="url(#stone)"/>${Array.from({ length: 5 }, (_, i) => `<path d="${archPath(208 + i * 18.500, 218 + i * 18.500, 200, 188, 180)}" fill="#6f8a90"/>`).join('')}
  <rect x="192" y="164" width="116" height="7" fill="#e9dcc0"/>${dome(250, 165, 54, 82, 'dome')}${finial(250, 85, 1.15)}
  ${[142, 358].map((x) => `<rect x="${x - 22}" y="196" width="44" height="12" fill="#e9dcc0"/>${dome(x, 197, 20, 32, 'dome')}${finial(x, 166, 0.7)}`).join('')}
  <rect x="112" y="204" width="276" height="150" fill="url(#hall)"/><rect x="106" y="200" width="288" height="9" fill="#efe3c9"/><rect x="106" y="208" width="288" height="3" fill="#a5916a" fill-opacity="0.5"/>
  ${[140, 178, 322, 360].map((x) => `<path d="${archPath(x - 13, x + 13, 318, 264, 236)}" fill="#567882"/><path d="M${x} 240 V318 M${x - 13} 284 H${x + 13}" stroke="#3f5c66" stroke-width="2"/><path d="${archPath(x - 13, x + 13, 318, 264, 236)}" fill="none" stroke="#d3bf95" stroke-width="3"/>`).join('')}
  <!-- the portal, open, with light inside -->
  <rect x="204" y="212" width="92" height="142" fill="#4d9584"/><rect x="210" y="218" width="80" height="136" fill="none" stroke="#e9cf8c" stroke-width="2"/>
  <path d="${archPath(218, 282, 354, 276, 232)}" fill="url(#inside)"/><path d="${archPath(238, 262, 340, 312, 294)}" fill="#d49a4c"/><path d="M218 354 L238 340 H262 L282 354 Z" fill="#a8443c"/><path d="M218 354 V276 L228 280 V348 Z M282 354 V276 L272 280 V348 Z" fill="#7a4d2b"/>
  <path d="${archPath(218, 282, 354, 276, 232)}" fill="none" stroke="#e9cf8c" stroke-width="3"/>
  <rect x="98" y="352" width="304" height="8" fill="#e4d5b3"/><rect x="90" y="360" width="320" height="8" fill="#cdb98f"/>
  <!-- lawn and path -->
  <path d="M-20 366 H532 V540 H-20 Z" fill="url(#lawn)"/><path d="M216 368 H284 Q296 420 372 532 H128 Q204 420 216 368 Z" fill="url(#path)"/>
  <g stroke="#bda67c" stroke-width="1.4">${[380, 396, 418, 448, 488].map((y) => { const k = (y - 368) / 164; const w = 34 + k * k * 60 + k * 28; return `<path d="M${250 - w} ${y} H${250 + w}"/>`; }).join('')}</g>
  ${meadow(r, { y0: 384, y1: 516, n: 70, x1: 118, flowers: 16 })}${meadow(r, { y0: 384, y1: 516, n: 70, x0: 388, flowers: 16 })}
  ${[[178, 392, 15], [156, 424, 19], [124, 470, 26]].flatMap(([x, y, q]) => [[x, y, q], [500 - x, y, q]]).map(([x, y, q]) => `<ellipse cx="${x}" cy="${y + q * 0.7}" rx="${q}" ry="${q * 0.24}" fill="#000" fill-opacity="0.16"/><circle cx="${x}" cy="${y}" r="${q}" fill="#3f7d4c"/><circle cx="${x - q * 0.25}" cy="${y - q * 0.28}" r="${q * 0.6}" fill="#5b9a5d"/>`).join('')}
  ${featherPalm(r, { base: [52, 440], top: [46, 262], bend: 4, width: 8, scale: 0.72, dates: 14, trunkFill: '#7a5634', fronds: [[-168, 118, 46], [-150, 118, 30], [-122, 104, 14], [-90, 92, 2], [-58, 104, 14], [-30, 118, 30], [-12, 118, 46], [172, 96, 62], [8, 96, 62]] })}
`, { sky: ['#7fc0dc', '#bfe0e4', '#fbeecb'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff1c0', 0.9)}
  ${grad('stone', [[0, '#d9c8a2'], [0.4, '#f8f0dc'], [1, '#d3c199']], [1, 0])}${grad('hall', [[0, '#f8f0dd'], [1, '#e6d8b6']])}${grad('dome', [[0, '#2f7a68'], [0.4, '#63b69c'], [1, '#2a6a5a']], [1, 0])}
  ${grad('inside', [[0, '#fff0c4'], [1, '#f2c272']])}${grad('lawn', [[0, '#7db46a'], [1, '#4c8a4c']])}${grad('path', [[0, '#efe1bd'], [1, '#d5bd8d']])}` });
