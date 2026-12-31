import { archPath, frame, glow, grad, ridgePath, rng, stars, S, crescent } from './parts.mjs';
// Sighting the new moon: a thread of light low in the west, over the roofs of a town.
const r = rng(67);
const house = (x, y, w, h, c, lit) => { let g = `<rect x="${x}" y="${y}" width="${w}" height="${540 - y}" fill="${c}"/><rect x="${x - 3}" y="${y - 6}" width="${w + 6}" height="7" fill="${c}"/><rect x="${x - 3}" y="${y - 6}" width="${w + 6}" height="2" fill="#a98bb0" fill-opacity="0.5"/>`; for (let yy = y + 16; yy < y + h; yy += 32) for (let xx = x + 11; xx < x + w - 12; xx += 25) g += `<path d="${archPath(xx, xx + 11, yy + 18, yy + 8, yy)}" fill="${r() < lit ? '#ffd27c' : '#231f42'}"/>`; return g; };
export default () => frame(`
  <circle cx="400" cy="372" r="330" fill="url(#west)"/>
  ${stars(r, 60, { y1: 100 })}${stars(r, 14, { y0: 100, y1: 200, x1: 170 })}
  <circle cx="250" cy="150" r="150" fill="url(#moonglow)"/><circle cx="250" cy="150" r="43" fill="#8d86b8" fill-opacity="0.16"/>
  <!-- the new crescent: very thin, lit on its lower right, the side where the sun has just set -->
  <path transform="rotate(-38 250 150)" d="M207 150 A43 43 0 0 0 293 150 A44.500 36 0 0 1 207 150 Z" fill="#fff8dc"/>
  <path d="M398 98 l2.200 7.800 l7.800 2.200 l-7.800 2.200 l-2.200 7.800 l-2.200 -7.800 l-7.800 -2.200 l7.800 -2.200 Z" fill="#fff"/>
  <path d="${ridgePath(352, [[14, 0.016], [6, 0.044]], 5)}" fill="#6a4f7c"/>
  <!-- the town: back row, then front -->
  ${house(-14, 384, 70, 60, '#4a3c68', 0.3)}${house(62, 366, 58, 70, '#4a3c68', 0.3)}${house(196, 376, 66, 60, '#4a3c68', 0.3)}${house(268, 390, 60, 50, '#4a3c68', 0.3)}${house(392, 372, 60, 70, '#4a3c68', 0.3)}${house(456, 388, 74, 60, '#4a3c68', 0.3)}
  <g fill="#3f345e"><rect x="136" y="260" width="26" height="280"/><rect x="129" y="304" width="40" height="8"/><path d="M131 312 H167 L162 320 H136 Z"/><rect x="131" y="256" width="36" height="6"/><path d="M136 256 C132 240 142 232 149 222 C156 232 166 240 162 256 Z"/><path d="M149 222 V210" stroke="#3f345e" stroke-width="2.500"/></g><path d="${archPath(143, 155, 300, 282, 272)}" fill="#ffd27c"/><path d="${archPath(144, 154, 356, 342, 334)}" fill="#231f42"/><path d="M151.500 203 a4.500 4.500 0 1 0 2 7 a3.800 3.800 0 0 1 -2 -7 Z" fill="#e6c06a"/>
  <g fill="#3f345e"><path d="M318 398 C308 356 338 340 356 322 C374 340 404 356 394 398 Z"/><rect x="314" y="396" width="84" height="150"/><path d="M356 322 V308" stroke="#3f345e" stroke-width="3"/></g><path d="M359.500 300 a5.500 5.500 0 1 0 2.500 8.500 a4.600 4.600 0 0 1 -2.500 -8.500 Z" fill="#e6c06a"/>${[328, 349, 370].map((x) => `<path d="${archPath(x, x + 14, 428, 414, 404)}" fill="#ffd27c"/>`).join('')}
  ${house(-20, 434, 96, 90, '#30284e', 0.45)}${house(84, 418, 80, 100, '#352c55', 0.45)}${house(172, 446, 92, 80, '#30284e', 0.45)}${house(272, 432, 74, 90, '#352c55', 0.45)}${house(354, 450, 84, 80, '#30284e', 0.45)}${house(446, 428, 90, 100, '#352c55', 0.45)}
`, { sky: ['#1d2350', '#6d5690', '#f0a58a'], lattice: false, defs: `${glow('west', 0.5, 0.5, 0.5, '#ffc18f', 0.8)}${glow('moonglow', 0.5, 0.5, 0.5, '#fff0d0', 0.42)}` });
