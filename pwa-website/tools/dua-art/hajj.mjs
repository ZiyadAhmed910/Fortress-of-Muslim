import { archPath, frame, glow, grad, lantern, rng, stars, S } from './parts.mjs';
// Hajj and umrah: the Kaaba before dawn, seen from under the arcade across the courtyard.
const r = rng(115);
const minaret = (x, base, h, w) => `<rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="#d9cfc4"/><rect x="${x + w * 0.12}" y="${base - h}" width="${w * 0.38}" height="${h}" fill="#4a4a7a" fill-opacity="0.3"/>${[0.38, 0.68, 0.96].map((k) => `<path d="M${x - w / 2 - 4} ${base - h * k} h${w + 8} l-4 6 h-${w} Z" fill="#f3e6cb"/>`).join('')}<path d="M${x - w / 2} ${base - h} Q${x - w * 0.5} ${base - h - w * 1.200} ${x} ${base - h - w * 1.900} Q${x + w * 0.5} ${base - h - w * 1.200} ${x + w / 2} ${base - h} Z" fill="#e8d9b8"/><path d="M${x} ${base - h - w * 1.800} v-12" stroke="#d9b45a" stroke-width="2"/>${[0.2, 0.52, 0.82].map((k) => `<path d="${archPath(x - 2.500, x + 2.500, base - h * k + 8, base - h * k, base - h * k - 5)}" fill="#ffd98a"/>`).join('')}`;
const hole = `${archPath(66, 446, 470, 236, 56)}`;
export default () => frame(`
  ${stars(r, 50, { y1: 170 })}<circle cx="256" cy="300" r="260" fill="url(#lights)"/>
  ${minaret(134, 286, 92, 13)}${minaret(378, 286, 92, 13)}
  <!-- the far arcades, two floors of lit arches -->
  <rect x="40" y="230" width="432" height="80" fill="#d8cbb8"/><rect x="40" y="226" width="432" height="7" fill="#f2e6cd"/><rect x="40" y="268" width="432" height="4" fill="#f2e6cd"/>
  ${Array.from({ length: 20 }, (_, i) => `<path d="${archPath(50 + i * 21, 64 + i * 21, 266, 250, 240)}" fill="#ffdf98"/><path d="${archPath(50 + i * 21, 64 + i * 21, 308, 288, 277)}" fill="#ffe9b8"/>`).join('')}
  <!-- the white marble, with the light on it -->
  <path d="M40 308 H472 V476 H40 Z" fill="url(#marble)"/>${[0, 1, 2, 3, 4].map((k) => `<ellipse cx="256" cy="392" rx="${140 + k * 34}" ry="${24 + k * 13}" fill="none" stroke="#8f8fb0" stroke-opacity="0.45" stroke-width="1.500"/>`).join('')}
  <ellipse cx="256" cy="400" rx="132" ry="15" fill="#23254a" fill-opacity="0.3"/>
  <!-- the Kaaba, square on to the side of its door -->
  <path d="M158 396 H354 L362 406 H150 Z" fill="#c9bda6"/><path d="M150 406 H362 V410 H150 Z" fill="#9c907c"/>
  <rect x="164" y="190" width="184" height="206" fill="url(#kiswa)"/><path d="M164 190 L175 183 H337 L348 190 Z" fill="#34343c"/>
  ${Array.from({ length: 11 }, (_, i) => `<path d="M${180 + i * 15.200} 192 V394" stroke="#fff" stroke-opacity="0.045" stroke-width="3"/>`).join('')}
  <rect x="164" y="232" width="184" height="23" fill="url(#gold)"/><path d="M164 236 H348 M164 251 H348" stroke="#fff0b8" stroke-opacity="0.85" stroke-width="1.300"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${170 + i * 12} 246 q3 -7 6 0 q3 -5 5 -1" stroke="#7c5b1a" stroke-width="1.500" fill="none" stroke-linecap="round"/>`).join('')}
  ${[184, 256, 328].map((x) => `<path d="M${x} 264 l7 7 l-7 7 l-7 -7 Z" fill="#d6ac4c"/>`).join('')}
  <!-- the golden door, up off the ground and toward the corner of the Black Stone, on the left -->
  <rect x="200" y="306" width="36" height="58" rx="1.500" fill="#8f6a22"/><rect x="203" y="309" width="30" height="55" fill="url(#gold)"/><path d="M218 309 V364 M206.500 315 h8 v19 h-8 Z M221.500 315 h8 v19 h-8 Z M206.500 340 h8 v19 h-8 Z M221.500 340 h8 v19 h-8 Z" stroke="#8f6a22" stroke-width="1.500" fill="none"/>
  <rect x="164" y="386" width="184" height="10" fill="#efe4cc"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${175 + i * 20.300}" cy="391" r="1.800" fill="#b08a38"/>`).join('')}
  <!-- the arcade the viewer stands under -->
  <path fill-rule="evenodd" d="M-20 -20 H532 V532 H-20 Z M${hole.slice(1)}" fill="url(#stone)"/><path d="${hole}" fill="none" stroke="#f4e3bd" stroke-width="7"/><path d="${archPath(54, 458, 470, 232, 40)}" fill="none" stroke="#c9a45c" stroke-width="2"/>
  ${Array.from({ length: 13 }, (_, i) => `<path d="M${40 + i * 36} 14 l9 9 l-9 9 l-9 -9 Z" fill="none" stroke="#c9a45c" stroke-opacity="0.8" stroke-width="1.800"/>`).join('')}
  ${[[20, 1], [492, -1]].map(([x]) => `<rect x="${x - 34}" y="214" width="68" height="13" fill="#f0dfba"/><rect x="${x - 34}" y="222" width="68" height="4" fill="#a58a62"/><path d="M${x - 28} 238 h56 v210 h-56 Z" fill="none" stroke="#c9a45c" stroke-opacity="0.55" stroke-width="2"/>`).join('')}
  <path d="M-20 470 H532 V540 H-20 Z" fill="url(#floor)"/><path d="M-20 470 H532" stroke="#f4e3bd" stroke-width="3"/><path d="M100 470 L40 532 M200 470 L178 532 M312 470 L334 532 M412 470 L472 532" stroke="#8a7a72" stroke-opacity="0.5" stroke-width="1.500"/>
  ${lantern(256, 40, 92, 0.85)}
`, { sky: ['#171c4a', '#3f4384', '#a884a4'], lattice: false, defs: `
  ${glow('lampglow', 0.5, 0.5, 0.5, '#ffd98a', 0.7)}${glow('lights', 0.5, 0.5, 0.5, '#ffe0a8', 0.5)}
  ${grad('marble', [[0, '#f3ead9'], [1, '#b9b4c6']])}${grad('kiswa', [[0, '#26262c'], [0.45, '#1b1b20'], [1, '#101014']], [1, 0])}${grad('gold', [[0, '#c4963a'], [0.5, '#eccb74'], [1, '#bd8f36']], [1, 0])}${grad('stone', [[0, '#8f7a68'], [1, '#c4a987']])}${grad('floor', [[0, '#b09a88'], [1, '#7f6e6a']])}` });
