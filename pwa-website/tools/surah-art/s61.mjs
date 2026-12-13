import { frame, glow, rng, S, C } from './common.mjs';
// 61 As-Saff: a long, solid stone wall running into the distance, block fitted on block, row on row (61:4).
const r = rng(611);
const VX = 520, VY = 250, X0 = -30, K = 5.5;
const yTop0 = 40, yBot0 = 520, ROWS = 11;
const P = (u, v) => { const z = 1 + u * K; const y0 = yTop0 + (yBot0 - yTop0) * v; return [VX + (X0 - VX) / z, VY + (y0 - VY) / z]; };
const quad = (u1, u2, v1, v2) => [P(u1, v1), P(u2, v1), P(u2, v2), P(u1, v2)].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
const blocks = [];
for (let row = 0; row < ROWS; row += 1) {
  const v1 = row / ROWS, v2 = (row + 1) / ROWS;
  let u = row % 2 ? -0.03 : 0;
  while (u < 1) {
    const w = 0.055 + r() * 0.015; const u2 = Math.min(1, u + w); const g = 0.004;
    const tone = ['#cc9e6a', '#c49464', '#d2a672', '#be8e5e'][Math.floor(r() * 4)];
    const a = Math.max(0, u) + g, b = u2 - g, c = v1 + 0.008, d = v2 - 0.008;
    if (b > a) blocks.push(`<path d="M${quad(a, b, c, d)} Z" fill="${tone}"/><path d="M${quad(a, b, c, c + 0.012)} Z" fill="#ecc896" fill-opacity="0.7"/>`);
    u = u2;
  }
}
export default () => frame(`
  <path d="M-20 ${VY + 6} Q200 ${VY - 4} 532 ${VY + 2} V532 H-20 Z" fill="#d6b07c"/>
  <path d="M-20 ${VY + 6} Q120 ${VY - 14} 260 ${VY - 2} Q400 ${VY - 16} 532 ${VY + 2} V${VY + 10} H-20 Z" fill="#b89a78" fill-opacity="0.6"/>
  <!-- shadow of the wall on the ground -->
  <path d="M${P(0, 1)[0]} ${P(0, 1)[1]} L${P(1, 1)[0]} ${P(1, 1)[1]} L${P(1, 1)[0] + 30} ${P(1, 1)[1] + 6} L300 560 L-20 560 Z" fill="#a8804e" fill-opacity="0.55"/>
  <!-- mortar body of the wall -->
  <path d="M${quad(0, 1, 0, 1)} Z" fill="#7e5634"/>
  ${blocks.join('')}
  <!-- the wall's far end, its thickness showing -->
  <path d="M${P(1, 0)[0]} ${P(1, 0)[1]} L${P(1, 0)[0] + 14} ${P(1, 0)[1] - 2} L${P(1, 1)[0] + 14} ${P(1, 1)[1] + 1} L${P(1, 1)[0]} ${P(1, 1)[1]} Z" fill="#e0b880"/>
  <!-- coping along the top -->
  <path d="M${quad(0, 1, -0.04, 0)} Z" fill="#d6aa76"/>
  <rect x="0" y="0" width="${S}" height="${S}" fill="url(#sunwash)"/>
`, { sky: ['#8cbce0', '#bcd8ea', '#ece8d4'], lattice: false, defs: `
  <linearGradient id="sunwash" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2d0" stop-opacity="0.18"/><stop offset="1" stop-color="#3a2410" stop-opacity="0.15"/></linearGradient>` });
