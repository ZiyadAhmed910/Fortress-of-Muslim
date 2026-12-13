import { frame, glow, rng, bush, featherPalm, meadow, S, C } from './common.mjs';
// 71 Nuh: heavy rain falling on green land, springs bursting from the hillside into streams,
// gardens and rivers (71:11-12).
const r = rng(710);
const fr = [[195, 60, 22], [225, 66, 12], [258, 56, 2], [290, 56, 2], [322, 66, 12], [352, 60, 22], [174, 46, 30], [8, 46, 30]];

// centreline of the river from the far hills to the bottom, with its width at each point
const RIV = [[256, 232, 4], [244, 262, 10], [270, 300, 22], [246, 350, 40], [270, 410, 64], [244, 470, 96], [258, 540, 150]];
function riverPath(k = 1) {
  const pts = [];
  for (let i = 0; i < RIV.length - 1; i++) {
    const p0 = RIV[Math.max(i - 1, 0)], p1 = RIV[i], p2 = RIV[i + 1], p3 = RIV[Math.min(i + 2, RIV.length - 1)];
    for (let t = 0; t < 1; t += 0.1) {
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      pts.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])]);
    }
  }
  pts.push(RIV[RIV.length - 1]);
  const L = pts.map(([x, y, w]) => `${(x - w * k / 2).toFixed(1)} ${y.toFixed(1)}`);
  const R = pts.map(([x, y, w]) => `${(x + w * k / 2).toFixed(1)} ${y.toFixed(1)}`).reverse();
  return `M${L.join(' L')} L${R.join(' L')} Z`;
}
// a spring: water bursting out of a rock face and falling into a small pool, then a stream
function spring(x, y, k, stream) {
  const rock = `<path d="M${x - 40 * k} ${y + 14 * k} Q${x - 42 * k} ${y - 14 * k} ${x - 20 * k} ${y - 22 * k} Q${x} ${y - 30 * k} ${x + 22 * k} ${y - 20 * k} Q${x + 42 * k} ${y - 10 * k} ${x + 40 * k} ${y + 14 * k} Z" fill="#6e6c64"/>
    <path d="M${x - 20 * k} ${y - 22 * k} Q${x} ${y - 30 * k} ${x + 22 * k} ${y - 20 * k} Q${x + 8 * k} ${y - 14 * k} ${x - 10 * k} ${y - 14 * k} Z" fill="#8e8c82"/>
    <path d="M${x - 34 * k} ${y + 4 * k} q8 -10 18 -8 M${x + 18 * k} ${y - 4 * k} q10 -2 16 6" stroke="#55534c" stroke-width="1.5" fill="none"/>
    <path d="M${x - 9 * k} ${y - 8 * k} Q${x} ${y - 13 * k} ${x + 9 * k} ${y - 8 * k} L${x + 9 * k} ${y + 2 * k} H${x - 9 * k} Z" fill="#3e3c36"/>`;
  const fall = `<path d="M${x - 9 * k} ${y - 4 * k} Q${x - 14 * k} ${y + 14 * k} ${x - 12 * k} ${y + 38 * k} H${x + 12 * k} Q${x + 14 * k} ${y + 14 * k} ${x + 9 * k} ${y - 4 * k} Z" fill="#cdeefc"/>
    ${[-5, 0, 5].map((d) => `<path d="M${x + d * k} ${y - 2 * k} Q${x + d * 1.3 * k} ${y + 16 * k} ${x + d * 1.4 * k} ${y + 36 * k}" stroke="#ffffff" stroke-opacity="0.8" stroke-width="${1.6 * k}" fill="none"/>`).join('')}
    <ellipse cx="${x}" cy="${y + 40 * k}" rx="${26 * k}" ry="${7 * k}" fill="#8acae8"/>
    ${[-16, -6, 6, 16].map((d) => `<circle cx="${x + d * k}" cy="${y + (36 - Math.abs(d) / 4) * k}" r="${(4 - Math.abs(d) / 8) * k}" fill="#ffffff" opacity="0.85"/>`).join('')}`;
  return `<path d="${stream}" stroke="#7ec4e6" stroke-width="${8 * k}" fill="none" stroke-linecap="round"/>
    <path d="${stream}" stroke="#bfe6f8" stroke-width="${2 * k}" fill="none" stroke-linecap="round" opacity="0.7"/>${rock}${fall}`;
}
export default () => frame(`
  <!-- heavy rain clouds -->
  ${[[60, 40, 200], [250, 30, 260], [440, 46, 220], [150, 80, 200], [360, 86, 220]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w * 0.2}" fill="#4a5664"/><ellipse cx="${x - w * 0.15}" cy="${y - w * 0.08}" rx="${w * 0.3}" ry="${w * 0.15}" fill="#5a6676"/>`).join('')}
  <!-- hills -->
  <path d="M-20 250 Q80 200 170 220 Q260 180 340 214 Q430 190 532 230 V532 H-20 Z" fill="#4a8a4c"/>
  <path d="M-20 300 Q120 270 220 290 Q340 262 532 296 V532 H-20 Z" fill="#5c9c54"/>
  <!-- the river, born on the far hills, winding down and widening -->
  <path d="${riverPath()}" fill="url(#river)"/>
  <path d="${riverPath(0.55)}" fill="#a8dcf2" opacity="0.5"/>
  <g stroke="#e8f8ff" stroke-opacity="0.6" stroke-width="1.4" fill="none">${[[262, 330], [244, 382], [266, 432], [252, 482], [270, 516]].map(([x, y]) => `<path d="M${x - 10} ${y} q10 -3 20 0"/>`).join('')}</g>
  <!-- springs bursting from rocky hillsides, falling into streams -->
  ${spring(92, 262, 1, 'M92 306 Q110 330 160 334 Q210 336 236 352')}
  ${spring(428, 254, 0.9, 'M428 294 Q410 314 360 316 Q300 318 268 322')}
  <!-- gardens on the banks -->
  ${[[180, 300, 0.55, '#e8503a'], [330, 290, 0.55, '#f0b840'], [50, 400, 1, '#e8503a'], [470, 404, 1, '#9a4ab8']].map(([x, y, s, f]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: f })).join('')}
  ${featherPalm(r, { base: [130, 470], top: [130, 330], bend: 0, scale: 0.6, fronds: fr, dates: 6 })}
  ${featherPalm(r, { base: [392, 474], top: [392, 334], bend: 0, scale: 0.6, fronds: fr, dates: 6 })}
  ${meadow(r, { y0: 440, y1: 530, n: 120, flowers: 20, x1: 200 })}${meadow(r, { y0: 440, y1: 530, n: 120, flowers: 20, x0: 320 })}
  <!-- the rain -->
  <g stroke="#cfe2f2" stroke-linecap="round">${Array.from({ length: 160 }, () => { const x = r() * 560 - 20, y = 60 + r() * 460, l = 10 + r() * 14; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 3).toFixed(0)}" y2="${(y + l).toFixed(0)}" stroke-opacity="${(0.3 + r() * 0.4).toFixed(2)}" stroke-width="1.2"/>`; }).join('')}</g>
`, { sky: ['#5a6676', '#8a98a6', '#c8d2d6'], lattice: false, defs: `
  <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8e0" stop-opacity="0.35"/><stop offset="1" stop-color="#fff8e0" stop-opacity="0"/></linearGradient>
  <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8acae8"/><stop offset="1" stop-color="#3a8ab4"/></linearGradient>
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>` });
