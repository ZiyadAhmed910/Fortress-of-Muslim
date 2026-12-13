import { frame, glow, rng, ridgePath, S, C } from './common.mjs';
// 8 Al-Anfal: rain falling on the desert plain of Badr, the clouds parting (8:11).
const r = rng(8);
const rain = Array.from({ length: 140 }, () => {
  const x = r() * 560 - 30; const y = 90 + r() * 300; const l = 12 + r() * 16;
  return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - l * 0.2).toFixed(1)}" y2="${(y + l).toFixed(1)}"/>`;
}).join('');
const cloud = (x, y, s, fill) => `<g fill="${fill}">${[[-60, 8, 40], [-24, -6, 48], [20, -12, 54], [64, 4, 40], [0, 18, 56]].map(([dx, dy, rr]) => `<ellipse cx="${x + dx * s}" cy="${y + dy * s}" rx="${rr * s}" ry="${rr * 0.62 * s}"/>`).join('')}</g>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#break)"/>
  <!-- sunbeams through the gap -->
  <g fill="#fff3d2" fill-opacity="0.16"><path d="M${C} 110 L150 420 H210 Z"/><path d="M${C} 110 L290 420 H360 Z"/><path d="M${C} 110 L220 420 H260 Z"/></g>
  ${cloud(90, 70, 1.4, '#4a5560')}${cloud(430, 64, 1.5, '#434d58')}
  ${cloud(70, 112, 1.1, '#5d6873')}${cloud(452, 110, 1.1, '#56616c')}
  <g stroke="#dfe9ee" stroke-opacity="0.38" stroke-width="1.5" stroke-linecap="round" clip-path="url(#sides)">${rain}</g>
  <!-- the hills round the plain, and the plain -->
  <path d="${ridgePath(330, [[18, 0.012], [8, 0.03]], 1)}" fill="#8a6a52"/>
  <path d="${ridgePath(356, [[8, 0.016], [4, 0.06]], 5)}" fill="#c49a6c"/>
  <path d="M-20 384 H532 V532 H-20 Z" fill="url(#sand)"/>
  <!-- rain pools catching the light, the ground made firm -->
  ${[[150, 420, 60, 8], [330, 440, 80, 9], [230, 476, 110, 12], [420, 488, 50, 6], [70, 470, 46, 6]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#pool)"/>`).join('')}
  ${[[60, 400], [460, 410], [380, 396]].map(([x, y]) => `<path d="M${x} ${y} q-6 -12 -2 -20 M${x} ${y} q6 -10 10 -16 M${x} ${y} q0 -14 2 -22" stroke="#6f7f4a" stroke-width="2" fill="none"/>`).join('')}
`, { sky: ['#2f3a44', '#7d8a8c', '#e7c98e'], lattice: false, defs: `
  ${glow('break', 0.5, 0.22, 0.4, '#fff6d8', 0.9)}
  <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a173"/><stop offset="1" stop-color="#8a6644"/></linearGradient>
  <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1cf" stop-opacity="0.85"/><stop offset="1" stop-color="#9fb8c0" stop-opacity="0.7"/></linearGradient>
  <clipPath id="sides"><path d="M0 0 H150 L${C} 110 L362 0 H${S} V400 H0 Z"/></clipPath>` });
