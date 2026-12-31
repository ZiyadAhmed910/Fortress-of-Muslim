import { cloud, crescent, frame, glow, grad, meadow, ridgePath, rng, featherPalm, S } from './parts.mjs';
// Morning and evening: the sun at the edge of the day over still water, and the moon still up.
const r = rng(27);
const birds = Array.from({ length: 7 }, (_, i) => { const x = 150 + i * 17 + r() * 8; const y = 132 + Math.abs(i - 3) * 8 + r() * 4; return `<path d="M${(x - 7).toFixed(1)} ${(y - 3).toFixed(1)} q4 -4 7 2 q3 -6 7 -2" stroke="#5a4a62" stroke-width="1.8" fill="none" stroke-linecap="round"/>`; }).join('');
export default () => frame(`
  ${crescent(404, 74, 19, { colour: '#fff8e2', thin: 0.55 })}
  <circle cx="256" cy="286" r="260" fill="url(#sunglow)"/><circle cx="256" cy="268" r="42" fill="#fff3cb"/>
  ${cloud(108, 118, 190, '#ffd9b8', 0.7)}${cloud(410, 170, 170, '#ffd2ae', 0.7)}${cloud(250, 78, 130, '#f5cdbf', 0.5)}${birds}
  <path d="${ridgePath(268, [[16, 0.017], [6, 0.045]], 2)}" fill="#c08c92"/><path d="${ridgePath(288, [[11, 0.022], [5, 0.05]], 7)}" fill="#96708a"/>
  <!-- the lake, the sun's road across it -->
  <rect x="-20" y="302" width="552" height="230" fill="url(#lake)"/>
  ${Array.from({ length: 30 }, (_, i) => { const y = 306 + i * 5.200; const w = 26 + i * 1.500 + r() * 26; return `<path d="M${(256 - w / 2 + (r() - 0.5) * 10).toFixed(1)} ${y.toFixed(1)} h${w.toFixed(1)}" stroke="#fff0c2" stroke-opacity="${(0.85 - i * 0.018).toFixed(2)}" stroke-width="${(1.600 + i * 0.05).toFixed(1)}" stroke-linecap="round"/>`; }).join('')}
  ${Array.from({ length: 26 }, () => { const x = r() * 512; const y = 312 + r() * 130; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} h${(12 + r() * 30).toFixed(0)}" stroke="#fff" stroke-opacity="0.2" stroke-width="1.400"/>`; }).join('')}
  <!-- the near bank, with palms -->
  <path d="M-20 430 Q90 408 180 444 Q256 470 340 448 Q430 420 532 436 V540 H-20 Z" fill="url(#bank)"/>
  ${meadow(r, { y0: 452, y1: 516, n: 150, flowers: 26, blade: ['#3f6b52', '#58855a', '#2f5548'] })}
  ${[[86, 452, 78, 214, 0.86, 4], [424, 450, 434, 252, 0.72, -4]].map(([bx, by, tx, ty, q, bend]) => featherPalm(r, { base: [bx, by], top: [tx, ty], bend, width: 9, scale: q, dates: 16, trunkFill: '#5a4038', dark: '#2a5247', light: '#3b6b55', fronds: [[-168, 120, 46], [-150, 122, 30], [-122, 108, 14], [-90, 96, 2], [-58, 108, 14], [-30, 122, 30], [-12, 120, 46], [172, 98, 64], [8, 98, 64]] })).join('')}
`, { sky: ['#6f7fb8', '#e8a596', '#ffd79a'], lattice: false, defs: `
  ${glow('sunglow', 0.5, 0.5, 0.5, '#ffe2a0', 0.95)}
  ${grad('lake', [[0, '#f0b48e'], [0.35, '#b58aa4'], [1, '#5a6a9c']])}${grad('bank', [[0, '#5c8258'], [1, '#2c4f44']])}` });
