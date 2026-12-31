import { bush, cloud, frame, glow, grad, meadow, ridgePath, rng, S } from './parts.mjs';
// Worry, debt, a mishap, a hard affair: heavy cloud drawing back from a green valley, and the way out into the light.
const r = rng(34);
const bank = (x, y, q, fill) => `<g fill="${fill}">${[[0, 0, 90, 34], [-58, 10, 60, 26], [62, 12, 66, 26], [-24, -22, 50, 28], [30, -26, 58, 30], [100, 20, 44, 18], [-104, 20, 44, 17]].map(([dx, dy, a, b]) => `<ellipse cx="${x + dx * q}" cy="${y + dy * q}" rx="${a * q}" ry="${b * q}"/>`).join('')}</g>`;
export default () => frame(`
  <circle cx="300" cy="176" r="260" fill="url(#sunglow)"/>
  ${[-62, -40, -18, 4, 27, 50, 74].map((a, i) => `<path transform="rotate(${a} 300 160)" d="M296 160 H304 L${330 + (i % 3) * 8} 520 H${270 - (i % 3) * 8} Z" fill="url(#ray)"/>`).join('')}
  <circle cx="300" cy="162" r="34" fill="#fffbe6"/>
  ${cloud(420, 226, 110, '#fff', 0.7)}${cloud(226, 236, 90, '#fff', 0.6)}
  ${bank(66, 70, 1.250, '#6f7c95')}${bank(30, 40, 1.300, '#566179')}${bank(470, 44, 1.050, '#7f8ba2')}${bank(500, 20, 1.100, '#667189')}${bank(250, 14, 0.900, '#8f9ab0')}
  <path d="${ridgePath(290, [[22, 0.014], [9, 0.038]], 5)}" fill="#8fb0b4"/><path d="${ridgePath(318, [[14, 0.02], [6, 0.05]], 2)}" fill="#6f9c84"/>
  <path d="M-20 352 Q120 318 262 340 Q400 318 532 346 V540 H-20 Z" fill="url(#field)"/>
  ${[[60, 356, 0.500], [104, 350, 0.420], [402, 348, 0.420], [452, 354, 0.550], [150, 346, 0.340]].map(([x, y, q]) => bush(x, y, q)).join('')}
  <!-- the road, from the shaded foreground to the light -->
  <path d="M294 338 H306 Q320 362 286 384 Q240 414 268 444 Q300 480 330 532 H150 Q168 478 178 446 Q186 408 258 380 Q300 362 294 338 Z" fill="url(#road)"/>
  <path d="M-20 540 V432 Q60 414 122 452 Q170 486 168 540 Z" fill="#3d6a52"/><path d="M532 540 V420 Q450 418 398 462 Q360 498 356 540 Z" fill="#3d6a52"/>
  ${meadow(r, { y0: 440, y1: 516, n: 110, x1: 158, flowers: 18, blade: ['#4f8560', '#3c6d50', '#6fa06a'] })}${meadow(r, { y0: 436, y1: 516, n: 110, x0: 372, flowers: 22, blade: ['#4f8560', '#3c6d50', '#6fa06a'] })}${meadow(r, { y0: 358, y1: 430, n: 90, x0: 320, flowers: 16 })}
  ${bush(452, 470, 1.350)}
`, { sky: ['#7f93b4', '#c4d8e0', '#fff0c4'], lattice: false, defs: `
  ${glow('sunglow', 0.5, 0.5, 0.5, '#fff0b8', 1)}
  ${grad('ray', [[0, '#fff6d6', 0.5], [0.55, '#fff6d6', 0.12], [1, '#fff6d6', 0]])}${grad('field', [[0, '#b2d28a'], [1, '#4f8a55']])}${grad('road', [[0, '#fff0c6'], [1, '#c2a273']])}` });
