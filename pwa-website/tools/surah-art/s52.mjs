import { frame, glow, rng, S, C } from './common.mjs';
// 52 At-Tur: the granite mount of Sinai at dawn, its rugged red peaks catching the first light above a dark valley.
const r = rng(520);
const rocky = (pts, fill) => `<path d="M${pts.map(([x, y]) => `${x} ${y}`).join(' L')} L540 540 L-20 540 Z" fill="${fill}"/>`;
export default () => frame(`
  <circle cx="400" cy="280" r="220" fill="url(#dawn)"/>
  ${[[110, 110, 200], [360, 150, 170], [250, 70, 150]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="8" fill="#ffc8a8" fill-opacity="0.45"/>`).join('')}
  ${rocky([[-20, 330], [40, 300], [80, 320], [130, 290], [180, 316], [240, 300], [300, 320], [360, 296], [420, 318], [480, 300], [540, 314]], '#8a6a78')}
  <!-- the mount -->
  ${rocky([[-20, 400], [40, 330], [80, 350], [120, 270], [150, 290], [190, 180], [212, 196], [236, 120], [258, 140], [276, 104], [300, 150], [326, 170], [356, 230], [390, 250], [430, 300], [470, 310], [540, 360]], 'url(#granite)')}
  <!-- shadowed side of the mount, falling away from the light -->
  <path d="M276 104 L300 150 L326 170 L356 230 L390 250 L430 300 L470 310 L540 360 V540 H330 Q300 420 290 300 Q282 200 276 104 Z" fill="#2a1420" fill-opacity="0.32"/>
  <g fill="none" stroke-linecap="round">${[[276, 108, 250, 260, 290, 430], [236, 124, 210, 240, 180, 380], [190, 186, 170, 280, 130, 400], [300, 152, 330, 260, 350, 420], [356, 232, 390, 320, 420, 430], [120, 274, 110, 340, 80, 420]].map(([x1, y1, x2, y2, x3, y3]) => `<path d="M${x1} ${y1} Q${x2} ${y2} ${x3} ${y3}" stroke="#2a1420" stroke-opacity="0.35" stroke-width="3"/><path d="M${x1 + 3} ${y1 + 6} Q${x2 + 6} ${y2} ${x3 + 8} ${y3}" stroke="#ffd0a8" stroke-opacity="0.25" stroke-width="1.4"/>`).join('')}</g>
  ${Array.from({ length: 40 }, () => { const x = 120 + r() * 300, y = 200 + r() * 220; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${(4 + r() * 8).toFixed(0)} ${(2 + r() * 4).toFixed(0)}" stroke="#3a1e28" stroke-opacity="0.35" stroke-width="1.4"/>`; }).join('')}
  <path d="M236 120 L258 140 L276 104 L300 150 L284 160 L270 130 L252 156 Z" fill="#ffc890" fill-opacity="0.55"/>
  <path d="M190 180 L212 196 L236 120 L226 170 L206 210 Z" fill="#ffc890" fill-opacity="0.35"/>
  <path d="M232 128 L264 128" stroke="#fff4d8" stroke-opacity="0.4"/>
  <!-- old steps winding up the face -->
  <path d="M150 470 Q180 420 170 380 Q160 340 200 310 Q240 280 226 240 Q214 206 246 180 Q262 166 258 144" stroke="#d8b090" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="4 4" fill="none"/>
  <!-- dark valley floor -->
  <path d="M-20 440 Q120 420 256 432 Q400 420 532 436 V532 H-20 Z" fill="#3a2a30"/>
  ${Array.from({ length: 20 }, () => { const x = r() * 540, y = 450 + r() * 70, s = 4 + r() * 10; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${(s * 0.5).toFixed(0)} -${s.toFixed(0)} l${s.toFixed(0)} ${(s * 0.3).toFixed(0)} l${(s * 0.4).toFixed(0)} ${(s * 0.7).toFixed(0)} z" fill="#4e3a40"/>`; }).join('')}
`, { sky: ['#3a4a7a', '#c88a90', '#f8cca0'], lattice: false, defs: `
  ${glow('dawn', 0.5, 0.5, 0.5, '#ffe0b0', 0.6)}
  <linearGradient id="granite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8685a"/><stop offset="0.5" stop-color="#8a4a48"/><stop offset="1" stop-color="#4a2a34"/></linearGradient>` });
