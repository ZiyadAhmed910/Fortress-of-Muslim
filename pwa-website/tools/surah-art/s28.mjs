import { frame, glow, ridgePath, rng, cloud, featherPalm, S, C } from './common.mjs';
// 28 Al-Qasas: a covered basket floating on a wide river among reeds and papyrus in the morning (28:7).
const r = rng(280);
const FR = [[200, 110, 40], [230, 100, 30], [260, 90, 20], [300, 100, 25], [330, 110, 40], [-10, 110, 50], [160, 110, 60], [20, 100, 60]];
const papyrus = (x, y, h, s = 1) => `<path d="M${x} ${y} q${(r() - 0.5) * 6} ${-h / 2} ${(r() - 0.5) * 8} ${-h}" stroke="#4f7a36" stroke-width="${1.6 * s}" fill="none"/>
  <path d="M${x - 9 * s} ${y - h - 6 * s} L${x} ${y - h + 4 * s} L${x + 9 * s} ${y - h - 6 * s} Q${x} ${y - h - 12 * s} ${x - 9 * s} ${y - h - 6 * s} Z" fill="#6a9a44"/>
  <g stroke="#7aaa50" stroke-width="${0.8 * s}">${Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (1.1 + i * 0.13); return `<line x1="${x}" y1="${y - h + 2 * s}" x2="${(x + Math.cos(a) * 12 * s).toFixed(1)}" y2="${(y - h + 2 * s + Math.sin(a) * 10 * s).toFixed(1)}"/>`; }).join('')}</g>`;
const reedBed = (x0, x1, y, n, hmin, hmax, s) => Array.from({ length: n }, () => { const x = x0 + r() * (x1 - x0); const h = hmin + r() * (hmax - hmin); return r() > 0.55 ? papyrus(x, y + r() * 8, h, s) : `<path d="M${x.toFixed(1)} ${(y + r() * 8).toFixed(1)} q${((r() - 0.5) * 6).toFixed(1)} ${(-h / 2).toFixed(1)} ${((r() - 0.5) * 10).toFixed(1)} ${(-h).toFixed(1)}" stroke="#5f8a3c" stroke-width="${(1.3 * s).toFixed(1)}" fill="none"/>`; }).join('');
export default () => frame(`
  <circle cx="120" cy="150" r="170" fill="url(#sun)"/>
  <circle cx="120" cy="156" r="22" fill="#fff6dc"/>
  ${cloud(330, 80, 190, '#ffffff', 0.5)}${cloud(120, 60, 130, '#fff2e0', 0.4)}
  <!-- the far bank: palms and a low palace -->
  <path d="${ridgePath(236, [[4, 0.02], [2, 0.08]], 2)}" fill="#a6b886"/>
  <g fill="#c8b48a"><rect x="350" y="210" width="90" height="26"/><rect x="370" y="196" width="50" height="14"/><rect x="342" y="204" width="10" height="32"/><rect x="438" y="204" width="10" height="32"/></g>
  ${[[40, 238, 0.35], [70, 240, 0.3], [250, 238, 0.32], [480, 238, 0.35], [300, 240, 0.28]].map(([x, y, s]) => featherPalm(r, { base: [x, y], top: [x + 4, y - 70 * s * 2.4], bend: 4, width: 4, scale: s, fronds: FR, dark: '#6a8a58', light: '#7a9a66', trunkFill: '#8a7a5a' })).join('')}
  <!-- the river -->
  <path d="M-20 238 H532 V532 H-20 Z" fill="url(#river)"/>
  <g stroke="#fffaf0" stroke-opacity="0.4" stroke-width="1.2" fill="none">${Array.from({ length: 30 }, () => { const y = 246 + r() * 270; const k = (y - 238) / 294; const x = r() * S; const w = 6 + k * 34; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(w / 4).toFixed(1)} -${(1 + k * 2).toFixed(1)} ${(w / 2).toFixed(1)} 0 t${(w / 2).toFixed(1)} 0"/>`; }).join('')}</g>
  <!-- the basket: woven, with a cloth over it, and its reflection and ripples -->
  <g transform="translate(262 386) scale(1.2)">
    <ellipse cx="0" cy="16" rx="70" ry="12" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.4"/>
    <ellipse cx="0" cy="18" rx="98" ry="17" fill="none" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1.2"/>
    <ellipse cx="0" cy="24" rx="52" ry="10" fill="#5a4024" fill-opacity="0.35"/>
    <path d="M-50 0 Q-52 22 -30 26 H30 Q52 22 50 0 Z" fill="url(#basket)"/>
    <g stroke="#7a5428" stroke-width="1.2" fill="none">${Array.from({ length: 5 }, (_, i) => `<path d="M-50 ${3 + i * 4.6} Q0 ${10 + i * 4.6} 50 ${3 + i * 4.6}"/>`).join('')}${Array.from({ length: 13 }, (_, i) => `<line x1="${-44 + i * 7.4}" y1="${2 + Math.abs(i - 6) * 0.3}" x2="${-38 + i * 6}" y2="25"/>`).join('')}</g>
    <path d="M-52 0 Q0 -8 52 0 Q0 8 -52 0 Z" fill="#a8783e"/>
    <path d="M-44 -2 Q-30 -22 0 -24 Q30 -22 44 -2 Q20 4 0 4 Q-20 4 -44 -2 Z" fill="url(#cloth)"/>
    <path d="M-30 -10 Q-10 -20 14 -18" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2" fill="none"/>
    <path d="M-44 -2 Q-48 4 -40 6 M44 -2 Q48 4 40 6" stroke="#e8e0d0" stroke-width="3" fill="none"/>
  </g>
  <!-- reeds and papyrus in front and at the sides -->
  <!-- muddy banks on both sides, thick with reeds and papyrus -->
  <path d="M-20 300 Q40 296 80 330 Q120 380 110 450 Q104 500 130 532 H-20 Z" fill="url(#bank)"/>
  <path d="M532 290 Q470 290 440 330 Q410 380 430 450 Q440 500 420 532 H532 Z" fill="url(#bank)"/>
  ${[300, 340, 380, 420, 460, 500, 540].map((y, i) => reedBed(-20, 70 + i * 8, y, 8 + i, 40 + i * 6, 80 + i * 10, 0.7 + i * 0.12)).join('')}
  ${[300, 340, 380, 420, 460, 500, 540].map((y, i) => reedBed(450 - i * 6, 532, y, 8 + i, 40 + i * 6, 80 + i * 10, 0.7 + i * 0.12)).join('')}
  ${reedBed(170, 360, 540, 10, 30, 60, 1.3)}
`, { sky: ['#8ec0dc', '#f2e6c8', '#fbd6a2'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff2cc', 0.8)}
  <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8d8d0"/><stop offset="0.5" stop-color="#5a9aa0"/><stop offset="1" stop-color="#2e6a74"/></linearGradient>
  <linearGradient id="bank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a8a52"/><stop offset="1" stop-color="#4a5a34"/></linearGradient>
  <linearGradient id="basket" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4a058"/><stop offset="1" stop-color="#8a5e2c"/></linearGradient>
  <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf6ea"/><stop offset="1" stop-color="#d8cdb8"/></linearGradient>` });
