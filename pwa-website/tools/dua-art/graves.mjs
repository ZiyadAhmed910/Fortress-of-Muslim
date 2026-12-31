import { archPath, cloud, frame, glow, grad, meadow, ridgePath, rng, S } from './parts.mjs';
// Dying, burial, condolence and visiting graves: plain stones on a quiet hillside as the day ends.
const r = rng(58);
const cypress = (x, y, h, c = ['#2c5348', '#3a6a58']) => `<ellipse cx="${x + h * 0.050}" cy="${y}" rx="${h * 0.170}" ry="${h * 0.030}" fill="#000" fill-opacity="0.18"/><rect x="${x - h * 0.018}" y="${y - h * 0.100}" width="${h * 0.036}" height="${h * 0.100}" fill="#4d3828"/><path d="M${x} ${y - h} C${x + h * 0.080} ${y - h * 0.700} ${x + h * 0.160} ${y - h * 0.300} ${x + h * 0.090} ${y - h * 0.070} Q${x} ${y - h * 0.030} ${x - h * 0.090} ${y - h * 0.070} C${x - h * 0.160} ${y - h * 0.300} ${x - h * 0.080} ${y - h * 0.700} ${x} ${y - h} Z" fill="${c[0]}"/><path d="M${x} ${y - h} C${x - h * 0.020} ${y - h * 0.650} ${x - h * 0.020} ${y - h * 0.300} ${x - h * 0.030} ${y - h * 0.060} Q${x - h * 0.070} ${y - h * 0.050} ${x - h * 0.090} ${y - h * 0.070} C${x - h * 0.160} ${y - h * 0.300} ${x - h * 0.080} ${y - h * 0.700} ${x} ${y - h} Z" fill="${c[1]}"/>`;
// A low mound with a plain rounded stone at its head.
const grave = (x, y, q) => `<ellipse cx="${x + 34 * q}" cy="${y + 3 * q}" rx="${50 * q}" ry="${8 * q}" fill="#000" fill-opacity="0.18"/><path d="M${x - 6 * q} ${y + 3 * q} Q${x + 6 * q} ${y - 17 * q} ${x + 36 * q} ${y - 16 * q} Q${x + 70 * q} ${y - 13 * q} ${x + 82 * q} ${y + 5 * q} Q${x + 36 * q} ${y + 12 * q} ${x - 6 * q} ${y + 3 * q} Z" fill="#8f7d5c"/><path d="M${x + 2 * q} ${y - 6 * q} Q${x + 14 * q} ${y - 16 * q} ${x + 38 * q} ${y - 14 * q} Q${x + 62 * q} ${y - 12 * q} ${x + 72 * q} ${y - 4 * q}" stroke="#b4a07a" stroke-width="${3 * q}" fill="none"/>
  <path d="M${x - 16 * q} ${y + 4 * q} V${y - 34 * q} Q${x - 16 * q} ${y - 48 * q} ${x - 4 * q} ${y - 48 * q} Q${x + 8 * q} ${y - 48 * q} ${x + 8 * q} ${y - 34 * q} V${y + 4 * q} Z" fill="#e4ddcd"/><path d="M${x + 1 * q} ${y - 47 * q} Q${x + 8 * q} ${y - 44 * q} ${x + 8 * q} ${y - 34 * q} V${y + 4 * q} H${x + 1 * q} Z" fill="#b9b09c"/>`;
export default () => frame(`
  <circle cx="352" cy="214" r="240" fill="url(#sunglow)"/><circle cx="352" cy="222" r="28" fill="#fff2cd"/>
  ${cloud(120, 96, 200, '#f7d3bd', 0.6)}${cloud(400, 120, 170, '#ffe1c0', 0.65)}${cloud(250, 160, 120, '#ffe1c0', 0.45)}
  <path d="${ridgePath(246, [[16, 0.015], [7, 0.041]], 6)}" fill="#a890a0"/><path d="${ridgePath(276, [[12, 0.02], [5, 0.05]], 3)}" fill="#7f8b86"/>
  <path d="M-20 320 Q130 278 280 304 Q420 280 532 300 V540 H-20 Z" fill="url(#hill)"/>
  ${cypress(470, 312, 118)}${cypress(436, 308, 92)}${cypress(502, 318, 96)}
  ${meadow(r, { y0: 322, y1: 384, n: 70, blade: ['#6f8f60', '#587c56'] })}
  <!-- rows of simple graves, all facing one way -->
  ${[[204, 326, 0.420], [272, 322, 0.420], [340, 324, 0.420], [158, 362, 0.620], [262, 358, 0.620], [364, 360, 0.620]].map(([x, y, q]) => grave(x, y, q)).join('')}
  <path d="M-20 390 Q150 372 300 392 Q420 404 532 380 V540 H-20 Z" fill="url(#near)"/>
  ${grave(126, 430, 1.050)}${grave(314, 436, 1.050)}
  ${meadow(r, { y0: 404, y1: 516, n: 190, flowers: 34, blade: ['#5c8558', '#42694a', '#7a9e66'], petals: ['#fff8e6', '#f6e6b0', '#e8c4c0'] })}
  <!-- a jar of water someone left, and a leafy branch laid on the near mound -->
  <path d="M158 412 Q178 402 204 410" stroke="#4c7a4a" stroke-width="3" fill="none"/>${[[166, 406, -40], [176, 402, 20], [186, 402, -30], [196, 405, 24], [206, 410, 60]].map(([x, y, a]) => `<ellipse transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y}" rx="8" ry="3.400" fill="#5f9a5a"/>`).join('')}
  ${cypress(44, 420, 280, ['#24463e', '#30594c'])}
`, { sky: ['#8c93b8', '#e6b6a4', '#ffe0ac'], lattice: false, defs: `
  ${glow('sunglow', 0.5, 0.5, 0.5, '#ffe3aa', 0.95)}${grad('hill', [[0, '#93a878'], [1, '#6d8f63']])}${grad('near', [[0, '#7d9c69'], [1, '#456b4d']])}` });
