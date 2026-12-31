import { frame, glow, grad, ridgePath, rng, S } from './parts.mjs';
// Wind and thunder: trees leaning in a gale under a black sky split by lightning.
const r = rng(61);
const bank = (y, fill, seed, h) => { const q = rng(seed); return Array.from({ length: 15 }, (_, i) => `<ellipse cx="${(i * 40 - 26 + q() * 18).toFixed(0)}" cy="${(y + q() * 24).toFixed(0)}" rx="${(46 + q() * 36).toFixed(0)}" ry="${(h + q() * 18).toFixed(0)}" fill="${fill}"/>`).join(''); };
// A palm bent by wind from the left: the trunk curves and every frond streams to the right.
const windPalm = (x, y, h, q) => { const lean = h * 0.34; const tx = x + lean; const ty = y - h; const w = 8 * q; let g = `<path d="M${x - w} ${y} Q${x - w * 0.6 + lean * 0.18} ${y - h * 0.55} ${tx - w * 0.55} ${ty} L${tx + w * 0.55} ${ty} Q${x + w + lean * 0.24} ${y - h * 0.5} ${x + w} ${y} Z" fill="#3a2f34"/>`;
  for (let i = 1; i < 16; i += 1) { const t = i / 16; const cx = x + lean * (0.42 * t + 0.58 * t * t); g += `<path d="M${(cx - w * 0.8).toFixed(1)} ${(y - h * t).toFixed(1)} q${(w * 0.8).toFixed(1)} 4 ${(w * 1.6).toFixed(1)} 1" stroke="#1f1a22" stroke-opacity="0.6" stroke-width="1.6" fill="none"/>`; }
  for (const [dx, dy, bend] of [[150, -44, -34], [168, -10, -30], [166, 24, -22], [146, 56, -8], [104, 82, 12], [108, -72, -30], [52, -74, -28], [54, 90, 30], [-34, 34, -26], [-20, -46, -16]]) {
    const ex = tx + dx * q; const ey = ty + dy * q; const mx = tx + dx * q * 0.5; const my = ty + dy * q * 0.5 + bend * q;
    g += `<path d="M${tx} ${ty} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#22423d" stroke-width="${2.6 * q}" fill="none"/>`;
    for (let k = 2; k < 17; k += 1) { const t = k / 17; const px = (1 - t) ** 2 * tx + 2 * t * (1 - t) * mx + t * t * ex; const py = (1 - t) ** 2 * ty + 2 * t * (1 - t) * my + t * t * ey; const l = (30 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 6) * q; g += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} q${(l * 0.7).toFixed(1)} ${(-l * 0.1).toFixed(1)} ${(l * 1.1).toFixed(1)} ${(l * 0.42).toFixed(1)}" stroke="${k % 2 ? '#2f5a50' : '#234840'}" stroke-width="${2.2 * q}" fill="none" stroke-linecap="round"/>`; } }
  return g; };
const gust = (x, y, w, curl, o) => `<path d="M${x} ${y} C${x + w * 0.3} ${y - 14} ${x + w * 0.62} ${y + 10} ${x + w} ${y - 4} ${curl ? `c${18} ${-6} ${20} ${-28} ${3} ${-27} c${-14} ${1} ${-12} ${18} ${0} ${15}` : ''}" stroke="#dfe8f4" stroke-opacity="${o}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
export default () => frame(`
  <circle cx="70" cy="215" r="250" fill="url(#flash)"/>
  ${bank(132, '#59627f', 5, 34)}${bank(92, '#454d69', 9, 42)}${bank(38, '#30364f', 3, 50)}
  <!-- the lightning, forking toward the hills -->
  <g transform="translate(-122 -4)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M196 128 L182 164 L198 180 L172 222 L186 236 L160 296" stroke="#cfd6ff" stroke-opacity="0.4" stroke-width="13"/><path d="M196 128 L182 164 L198 180 L172 222 L186 236 L160 296" stroke="#fffbe4" stroke-width="5"/><path d="M198 180 L226 204 L220 224 L240 246 M172 222 L146 242 L142 262" stroke="#fffbe4" stroke-width="2.600"/></g>
  <path d="${ridgePath(300, [[16, 0.016], [7, 0.043]], 8)}" fill="#4b5872"/><path d="${ridgePath(332, [[11, 0.021], [5, 0.055]], 2)}" fill="#38485a"/>
  ${gust(20, 236, 150, true, 0.6)}${gust(250, 210, 170, true, 0.55)}${gust(70, 318, 190, false, 0.5)}${gust(300, 316, 160, true, 0.5)}
  <path d="M-20 392 Q140 356 300 380 Q420 396 532 372 V540 H-20 Z" fill="url(#ground)"/>
  ${windPalm(96, 418, 196, 0.8)}${windPalm(286, 426, 160, 0.62)}
  <!-- grass lying over, leaves in the air -->
  ${Array.from({ length: 150 }, () => { const x = r() * 520 - 10; const y = 408 + r() * 108; const k = (y - 400) / 110; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(5 + k * 6).toFixed(1)} ${(-7 - k * 7).toFixed(1)} ${(15 + k * 15).toFixed(1)} ${(-6 - k * 5).toFixed(1)}" stroke="${['#4f7a62', '#3c6353', '#638b6b'][Math.floor(r() * 3)]}" stroke-width="${(1 + k * 1.200).toFixed(1)}" fill="none" stroke-linecap="round"/>`; }).join('')}
  ${Array.from({ length: 16 }, () => { const x = 130 + r() * 370; const y = 230 + r() * 170; return `<ellipse transform="rotate(${(r() * 70 - 50).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(4 + r() * 4).toFixed(1)}" ry="2.400" fill="${['#9aa85c', '#b98a4a', '#6f8f58'][Math.floor(r() * 3)]}"/>`; }).join('')}
`, { sky: ['#262b42', '#56607e', '#9099a8'], lattice: false, defs: `${glow('flash', 0.5, 0.5, 0.5, '#e9ecff', 0.75)}${grad('ground', [[0, '#47705d'], [1, '#213c38']])}` });
