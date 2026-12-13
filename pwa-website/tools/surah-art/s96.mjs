import { frame, rng, S } from './common.mjs';
// 96 Al-'Alaq: the first revelation came in the cave of Hira: a steep rocky mountain at
// night, a small cave near its summit glowing with soft light, and a valley of lamps below.
const r = rng(960);
const q = rng(961);
const crest = [[30, 540], [70, 486], [104, 420], [140, 330], [170, 220], [200, 170], [226, 128], [246, 104], [262, 96], [282, 110], [306, 140], [334, 190], [370, 250], [400, 320], [436, 410], [480, 540]];
const ol = []; for (let i = 0; i < crest.length - 1; i++) { const [x0, y0] = crest[i], [x1, y1] = crest[i + 1]; for (let k = 0; k < 5; k++) { const t = k / 5; ol.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (k ? (q() - 0.5) * 10 - q() * 7 : 0)]); } }
ol.push(crest[crest.length - 1]);
const P = (a) => a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
const CX = 286, CY = 200;
const crestY = (x) => { for (let i = 0; i < ol.length - 1; i++) { const [x0, y0] = ol[i], [x1, y1] = ol[i + 1]; if (x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1); } return 600; }; // the cave mouth
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#nt)"/>
  ${Array.from({ length: 260 }, () => { const x = r() * 512, y = Math.pow(r(), 1.3) * 380; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 1.2).toFixed(2)}" fill="#eef2ff" opacity="${(0.25 + r() * 0.75).toFixed(2)}"/>`; }).join('')}
  <!-- far hills with the lamps of the valley -->
  <path d="M-20 420 Q90 396 200 410 Q330 390 532 414 V532 H-20 Z" fill="#141a34"/>
  ${Array.from({ length: 160 }, () => { const side = r() < 0.5, x = side ? r() * 120 : 400 + r() * 112, y = 418 + Math.pow(r(), 0.8) * 100; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + r() * 1.4).toFixed(1)}" fill="#ffcf7a" opacity="${(0.6 + r() * 0.4).toFixed(2)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#ffcf7a" opacity="0.12"/>`; }).join('')}
  <!-- the mountain: dark granite, faintly lit by the stars, with boulders and gullies -->
  <path d="M${P(ol)} Z" fill="#2a2a3e"/>
  <path d="M262 96 L282 110 L306 140 L334 190 L370 250 L400 320 L436 410 L480 540 H420 L380 470 L370 400 L330 330 L318 260 L292 190 L276 140 Z" fill="#1c1c2c" opacity="0.8"/>
  ${(() => { let g = ''; for (let i = 3; i < ol.length - 3; i += 3) { const [x0, y0] = ol[i]; let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`, x = x0, y = y0; for (let k = 0; k < 6; k++) { y += (532 - y0) / 6 * (0.3 + q() * 0.35); x += (x0 < 262 ? -1 : 1) * (q() * 10) + (q() - 0.5) * 10; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } g += `<path d="${d}" stroke="#121220" stroke-width="${(2 + q() * 3).toFixed(1)}" fill="none" opacity="0.35"/>`; } return g; })()}
  ${Array.from({ length: 34 }, () => { const t = q(), x = 60 + q() * 400, y = 200 + t * 300; if (y < crestY(x) + 24 || Math.hypot(x - CX, y - CY) < 70) return ''; const w = 8 + t * 22, h = 6 + t * 14; return `<path d="M${(x - w).toFixed(1)} ${y.toFixed(1)} Q${(x - w * 0.8).toFixed(1)} ${(y - h).toFixed(1)} ${x.toFixed(1)} ${(y - h * 1.1).toFixed(1)} Q${(x + w * 0.8).toFixed(1)} ${(y - h * 0.9).toFixed(1)} ${(x + w).toFixed(1)} ${y.toFixed(1)} Z" fill="#20202e"/><path d="M${(x - w * 0.6).toFixed(1)} ${(y - h * 0.6).toFixed(1)} Q${x.toFixed(1)} ${(y - h * 1.05).toFixed(1)} ${(x + w * 0.4).toFixed(1)} ${(y - h * 0.8).toFixed(1)}" stroke="#4a4a66" stroke-width="1.4" fill="none" opacity="0.8"/>`; }).join('')}
  <path d="M${P(ol)}" stroke="#7a80b0" stroke-width="1.5" fill="none" opacity="0.6"/>
  <!-- the cave near the summit: stacked boulders around a dark opening, light pouring out -->
  <circle cx="${CX}" cy="${CY}" r="110" fill="url(#cg)"/>
  <ellipse cx="${CX}" cy="${CY + 40}" rx="70" ry="36" fill="url(#cg2)"/>
  <path d="M${CX - 34} ${CY + 18} Q${CX - 44} ${CY - 6} ${CX - 30} ${CY - 26} Q${CX - 10} ${CY - 44} ${CX + 16} ${CY - 34} Q${CX + 40} ${CY - 20} ${CX + 36} ${CY + 2} Q${CX + 30} ${CY + 18} ${CX + 20} ${CY + 22} Z" fill="#3a3448"/>
  <path d="M${CX - 24} ${CY + 18} L${CX - 26} ${CY + 4} L${CX - 18} ${CY - 6} L${CX - 14} ${CY - 16} L${CX - 2} ${CY - 20} L${CX + 8} ${CY - 14} L${CX + 18} ${CY - 12} L${CX + 20} ${CY + 2} L${CX + 26} ${CY + 18} Z" fill="#e8b060"/>
  <path d="M${CX - 14} ${CY + 18} L${CX - 14} ${CY + 6} L${CX - 8} ${CY - 6} L${CX + 2} ${CY - 10} L${CX + 10} ${CY - 2} L${CX + 14} ${CY + 18} Z" fill="#ffe8b0"/><path d="M${CX - 26} ${CY + 18} L${CX - 18} ${CY + 8} L${CX - 4} ${CY + 12} L${CX + 12} ${CY + 6} L${CX + 26} ${CY + 18} Z" fill="#3a3448" opacity="0.6"/>
  <path d="M${CX - 40} ${CY - 20} Q${CX - 36} ${CY - 50} ${CX - 6} ${CY - 54} Q${CX + 30} ${CY - 56} ${CX + 46} ${CY - 30} Q${CX + 50} ${CY - 18} ${CX + 36} ${CY - 14} Q${CX + 10} ${CY - 30} ${CX - 20} ${CY - 22} Z" fill="#33334a"/>
  <path d="M${CX - 34} ${CY - 34} Q${CX - 16} ${CY - 52} ${CX + 20} ${CY - 50}" stroke="#6a6a90" stroke-width="1.6" fill="none"/>
  ${[[CX - 46, CY + 20, 16], [CX + 40, CY + 22, 14], [CX - 60, CY + 6, 11], [CX + 54, CY + 4, 12]].map(([x, y, s]) => `<path d="M${x - s} ${y} Q${x - s * 0.9} ${y - s * 0.9} ${x} ${y - s} Q${x + s * 0.9} ${y - s * 0.7} ${x + s} ${y} Z" fill="#2c2c40"/><path d="M${x - s * 0.6} ${y - s * 0.6} Q${x} ${y - s} ${x + s * 0.5} ${y - s * 0.7}" stroke="#d8b878" stroke-width="1.4" fill="none" opacity="0.7"/>`).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="nt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050818"/><stop offset="0.6" stop-color="#121a3c"/><stop offset="1" stop-color="#1e2650"/></linearGradient>
  <radialGradient id="cg" cx="${CX}" cy="${CY}" r="110" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd890" stop-opacity="0.45"/><stop offset="0.4" stop-color="#ffd890" stop-opacity="0.12"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
  <radialGradient id="cg2"><stop offset="0" stop-color="#ffd890" stop-opacity="0.3"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient><linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd890" stop-opacity="0.35"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></linearGradient>
  <linearGradient id="ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4d0" stop-opacity="0.35"/><stop offset="1" stop-color="#fff4d0" stop-opacity="0"/></linearGradient>` });
