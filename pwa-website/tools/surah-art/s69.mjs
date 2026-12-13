import { frame, glow, rng, S, C } from './common.mjs';
// 69 Al-Haqqah: a mountain range lifted and struck, breaking apart and crumbling into dust (69:14).
const r = rng(691);
// rugged mountain silhouette from list of [x,y] ridge points, closed down to base
const mass = (pts, base, fill) => `<path d="M${pts[0][0]} ${base} ${pts.map(([x, y]) => `L${x} ${y}`).join(' ')} L${pts[pts.length - 1][0]} ${base} Z" fill="${fill}"/>`;
// shadowed faces: from each peak, a facet down to the right
const faces = (pts, base, fill) => pts.slice(1, -1).map(([x, y], i) => { const [nx, ny] = pts[i + 2]; if (ny < y) return ''; return `<path d="M${x} ${y} L${nx} ${ny} L${nx - (nx - x) * 0.6} ${ny + (base - ny) * 0.55} L${x + (nx - x) * 0.05} ${y + (base - y) * 0.35} Z" fill="${fill}"/>`; }).join('');
const chunk = (x, y, s, rot, c = '#6a4a40') => `<g transform="rotate(${rot} ${x} ${y})"><path d="M${x - s} ${y - s * 0.4} L${x - s * 0.3} ${y - s} L${x + s * 0.8} ${y - s * 0.6} L${x + s} ${y + s * 0.3} L${x + s * 0.1} ${y + s} L${x - s * 0.8} ${y + s * 0.6} Z" fill="${c}"/><path d="M${x - s * 0.3} ${y - s} L${x + s * 0.8} ${y - s * 0.6} L${x + s * 0.1} ${y} Z" fill="#9a7060"/></g>`;
const puff = (x, y, w, h, n, col, op) => '<g filter="url(#blur)">' + Array.from({ length: n }, () => `<ellipse cx="${(x + (r() - 0.5) * w).toFixed(0)}" cy="${(y + (r() - 0.5) * h).toFixed(0)}" rx="${(12 + r() * 22).toFixed(0)}" ry="${(9 + r() * 14).toFixed(0)}" fill="${col}" fill-opacity="${op}"/>`).join('') + '</g>';
const L = [[-20, 330], [30, 280], [70, 300], [120, 200], [160, 240], [200, 150], [236, 210]];
const R = [[262, 200], [300, 140], [340, 220], [380, 180], [420, 260], [470, 230], [532, 320]];
const back = [[-20, 300], [60, 250], [140, 270], [220, 230], [300, 260], [380, 236], [460, 262], [532, 250]];
export default () => frame(`
  <circle cx="400" cy="120" r="150" fill="url(#sun)"/>
  ${mass(back, 440, '#7a5660')}
  ${puff(256, 250, 520, 30, 16, '#c89a8a', 0.3)}
  <!-- the two halves of the range, cracked apart along a jagged split, tilting away -->
  <g transform="rotate(-3 120 440) translate(-10 4)">${mass(L.concat([[246, 260], [232, 320], [250, 380], [236, 440]]), 440, '#8e5e4e')}${faces(L, 440, '#6a4440')}
    <path d="M120 200 l8 30 l-10 24 l14 36 M200 150 l-6 40 l10 30 l-8 40 M60 296 l10 30 l-6 30" stroke="#3a2220" stroke-width="2.4" fill="none"/></g>
  <g transform="rotate(4 400 440) translate(12 8)">${mass([[262, 440], [276, 380], [258, 320], [272, 260]].concat(R), 440, '#986656')}${faces(R, 440, '#6e4a44')}
    <path d="M300 140 l-6 36 l10 30 l-6 40 M380 180 l8 30 l-8 26 l10 40 M470 232 l-8 30 l6 36" stroke="#3a2220" stroke-width="2.4" fill="none"/></g>
  <!-- rocks breaking off the peaks and edges -->
  ${[[254, 180, 12, 20], [280, 120, 8, -30], [230, 112, 6, 50], [258, 250, 10, 10], [196, 116, 7, 0], [318, 100, 9, 40], [118, 170, 7, 15], [382, 150, 8, -20], [258, 320, 11, 70], [90, 220, 6, 30], [440, 210, 7, 60], [160, 90, 5, 10], [350, 70, 5, 0]].map(([x, y, s, a]) => chunk(x, y, s * 1.5, a)).join('')}
  <!-- dust pouring from the crack and rising from the base -->
  ${puff(256, 230, 50, 220, 22, '#e2bca6', 0.45)}
  ${puff(256, 420, 540, 50, 34, '#d6ae98', 0.55)}
  <rect x="0" y="440" width="${S}" height="100" fill="#a07a66"/>
  ${puff(256, 450, 560, 30, 30, '#ecccb6', 0.55)}
  ${Array.from({ length: 120 }, () => `<circle cx="${(r() * S).toFixed(0)}" cy="${(60 + r() * 420).toFixed(0)}" r="${(0.6 + r() * 1.4).toFixed(1)}" fill="#ecccb6" fill-opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`).join('')}
`, { sky: ['#3e2a3a', '#7e5250', '#c08a6e'], lattice: false, defs: `<filter id="blur" x="-0.2" y="-0.5" width="1.4" height="2"><feGaussianBlur stdDeviation="7"/></filter>${glow('sun', 0.5, 0.5, 0.5, '#f4c090', 0.45)}` });
