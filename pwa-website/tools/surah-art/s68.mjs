import { frame, glow, rng, S, C } from './common.mjs';
// 68 Al-Qalam: a reed pen and an inkwell beside an open page with lines of writing, seen from above (68:1).
const r = rng(680);
// abstract flowing script: a line of strokes and dots, not real words
const script = (x0, x1, y) => { let d = ''; let x = x1; const dots = [];
  while (x > x0 + 24) {
    const w = Math.min(14 + r() * 26, x - x0 - 6);
    d += `M${x.toFixed(1)} ${y} `;
    const n = 1 + Math.floor(w / 10);
    for (let i = 0; i < n; i += 1) { const sx = w / n; d += r() < 0.5 ? `q${(-sx / 2).toFixed(1)} -5 ${(-sx).toFixed(1)} 0 ` : `h${(-sx).toFixed(1)} `; }
    const ex = x - w;
    if (r() < 0.45) d += `q-6 10 -2 14 q4 2 8 -2 `;
    if (r() < 0.5) { const ax = x - w * (0.2 + r() * 0.6); d += `M${ax.toFixed(1)} ${y} v-14 `; }
    if (r() < 0.6) dots.push([ex + w * r(), y + (r() < 0.5 ? -8 : 6)]);
    if (r() < 0.25) dots.push([ex + w * r(), y - 9]);
    x = ex - 6 - r() * 5;
  }
  return `<path d="${d}" stroke="#2a1e18" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${dots.map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="1.5" fill="#2a1e18"/>`).join('')}`; };
export default () => frame(`
  <!-- wooden desk -->
  <rect x="0" y="0" width="${S}" height="${S}" fill="#6a4426"/>
  <g stroke="#5a3820" stroke-width="2" fill="none">${Array.from({ length: 16 }, (_, i) => `<path d="M-10 ${i * 34 + 8} q128 ${(r() - 0.5) * 16} 256 0 t280 0"/>`).join('')}</g>
  <g transform="translate(0 -30)">
  <!-- the open book -->
  <path d="M64 120 Q160 104 252 124 V452 Q160 432 64 448 Z" fill="#f4ead2"/>
  <path d="M448 120 Q352 104 260 124 V452 Q352 432 448 448 Z" fill="#f8efda"/>
  <path d="M252 124 Q256 118 260 124 V452 Q256 446 252 452 Z" fill="#d8c8a4"/>
  <path d="M64 448 Q160 432 252 452 L252 460 Q160 440 60 456 Z M448 448 Q352 432 260 452 L260 460 Q352 440 452 456 Z" fill="#d6c6a0"/>
  <rect x="80" y="136" width="158" height="298" fill="none" stroke="#c8a050" stroke-width="2"/>
  <rect x="274" y="136" width="158" height="298" fill="none" stroke="#c8a050" stroke-width="2"/>
  ${Array.from({ length: 11 }, (_, i) => script(92, 226, 166 + i * 25)).join('')}
  ${Array.from({ length: 6 }, (_, i) => script(286, 420, 166 + i * 25)).join('')}
  <!-- the reed pen lying across the right page, its cut nib wet with ink -->
  <g transform="rotate(-32 360 360)">
    <rect x="250" y="352" width="200" height="14" rx="6" fill="url(#reed)"/>
    ${[290, 350, 410].map((x) => `<rect x="${x}" y="351" width="5" height="16" rx="2" fill="#a8844a"/>`).join('')}
    <path d="M250 352 L214 359 L250 366 Z" fill="#c8a466"/>
    <path d="M230 357 L214 359 L230 361 Z" fill="#1a1210"/>
    <path d="M232 359 H246" stroke="#7a5a30" stroke-width="1"/>
  </g>
  </g>
  <!-- inkwell -->
  <ellipse cx="404" cy="462" rx="38" ry="12" fill="#2a1810" fill-opacity="0.5"/>
  <circle cx="400" cy="448" r="34" fill="#3a4a5a"/>
  <circle cx="400" cy="448" r="34" fill="url(#glass)"/>
  <circle cx="400" cy="448" r="15" fill="#6a7a88"/>
  <circle cx="400" cy="448" r="11" fill="#0e0a0a"/>
  <path d="M384 436 Q390 424 404 422" stroke="#fff" stroke-opacity="0.4" stroke-width="3" fill="none"/>
  
`, { sky: ['#6a4426', '#6a4426', '#6a4426'], lattice: false, defs: `
  <linearGradient id="reed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c88a"/><stop offset="1" stop-color="#a8844a"/></linearGradient>
  <radialGradient id="glass" cx="0.35" cy="0.3" r="0.7"><stop offset="0" stop-color="#9ab0c4" stop-opacity="0.7"/><stop offset="1" stop-color="#1a2430" stop-opacity="0.6"/></radialGradient>` });
