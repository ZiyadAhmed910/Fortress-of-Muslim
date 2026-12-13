import { frame, rng, S } from './common.mjs';
// 101 Al-Qari'ah: the mountains will be like fluffed-up wool (101:5): a rugged range whose
// summits are breaking apart; the pieces lift off as rock, soften as they rise and drift
// away as pale tufts of wool.
const r = rng(1010);
const q = rng(1011);
const crest = [[-20, 330], [30, 280], [80, 236], [120, 290], [160, 250], [210, 196], [250, 228], [300, 150], [346, 220], [380, 262], [430, 206], [470, 250], [532, 300]];
const ol = []; for (let i = 0; i < crest.length - 1; i++) { const [x0, y0] = crest[i], [x1, y1] = crest[i + 1]; for (let k = 0; k < 5; k++) { const t = k / 5; ol.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (k ? (q() - 0.5) * 12 : 0)]); } }
ol.push(crest[crest.length - 1]);
const crestY = (x) => { for (let i = 0; i < ol.length - 1; i++) { const [x0, y0] = ol[i], [x1, y1] = ol[i + 1]; if (x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1); } return 300; };
const P = (a) => a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
function rock(x, y, s, rot, col) {
  const n = 6, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rot, rr = s * (0.7 + q() * 0.5); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]); }
  return `<path d="M${P(pts)} Z" fill="${col}"/><path d="M${P(pts.slice(3, 6))}" stroke="#e8d4c0" stroke-width="1.4" fill="none" opacity="0.7"/>`;
}
function tuft(x, y, w, col) {
  let g = ''; for (let i = 0; i < 7; i++) { const lx = x + (q() - 0.5) * w, ly = y + (q() - 0.5) * w * 0.4, rr = w * (0.2 + q() * 0.15); g += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${rr.toFixed(1)}" fill="${col}"/>`; }
  for (let i = 0; i < 5; i++) { const a = q() * Math.PI * 2, l = w * (0.5 + q() * 0.4); g += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(Math.cos(a) * l * 0.5).toFixed(1)} ${(Math.sin(a) * l * 0.2 - 4).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l * 0.4).toFixed(1)}" stroke="#fbf6ee" stroke-width="1.2" fill="none" opacity="0.6"/>`; }
  return g;
}
export default () => {
  let pieces = '';
  for (let i = 0; i < 90; i++) {
    const t = Math.pow(r(), 0.75), x = 10 + r() * 492, base = crestY(x), y = base - 12 - t * (base - 30), drift = t * 40;
    const X = x + drift;
    if (t < 0.3) pieces += rock(X, y, 10 - t * 12 + r() * 6, r() * 6, ['#7e6a5e', '#8e7868', '#6e5c52'][Math.floor(r() * 3)]);
    else if (t < 0.55) pieces += `<g filter="url(#f1)" opacity="0.95">${rock(X, y, 9 + r() * 5, r() * 6, '#b4a090')}${tuft(X, y, 14, '#c8b8a8')}</g>`;
    else pieces += `<g filter="url(#f2)" opacity="${(1.05 - t * 0.5).toFixed(2)}">${tuft(X, y, 22 + r() * 26, t > 0.8 ? '#fbf6ee' : '#ece2d6')}</g>`;
  }
  // gullies and shaded faces on the range
  let tex = '';
  for (let i = 3; i < ol.length - 3; i += 3) { const [x0, y0] = ol[i]; let d = `M${x0.toFixed(1)} ${(y0 + 4).toFixed(1)}`, x = x0, y = y0 + 4; for (let k = 0; k < 5; k++) { y += (420 - y0) / 5 * (0.5 + q() * 0.4); x += (x0 < 300 ? -1 : 1) * q() * 12 + (q() - 0.5) * 6; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } tex += `<path d="${d}" stroke="#4e3e38" stroke-width="${(1.5 + q() * 2.5).toFixed(1)}" fill="none" opacity="0.4"/>`; }
  [[210, 196, 100], [300, 150, 150], [430, 206, 100], [80, 236, 90]].forEach(([px, py, w]) => { tex += `<path d="M${px} ${py} L${px + w * 0.45} ${py + w * 0.8} L${px + w * 0.3} 420 L${px + 8} 420 Z" fill="#4e3e38" opacity="0.3"/>`; });
  return frame(`
  <rect width="${S}" height="${S}" fill="url(#sk101)"/>
  <circle cx="400" cy="90" r="160" fill="url(#sun101)"/>
  <!-- the range, its broken crest lit along the top -->
  <path d="M${P(ol)} L532 430 L-20 430 Z" fill="url(#mt101)"/>
  ${tex}
  <path d="M${P(ol)}" stroke="#d8c0aa" stroke-width="2" fill="none" opacity="0.7"/>
  <!-- the pieces lifting away: rock near the crest, softening into wool as they rise -->
  ${pieces}
  <!-- the plain below -->
  <path d="M-20 420 Q140 404 300 414 Q420 422 532 408 V532 H-20 Z" fill="url(#pl101)"/>
  ${Array.from({ length: 60 }, () => { const t = Math.pow(r(), 1.5), y = 426 + t * 104, x = r() * 512, s = 1 + t * 7; return `<path d="M${(x - s).toFixed(1)} ${y.toFixed(1)} Q${x.toFixed(1)} ${(y - s).toFixed(1)} ${(x + s).toFixed(1)} ${y.toFixed(1)} Z" fill="#6a5a4e"/>`; }).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk101" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a86a8"/><stop offset="0.55" stop-color="#c8bcc0"/><stop offset="1" stop-color="#ecdcc8"/></linearGradient>
  <radialGradient id="sun101" cx="400" cy="90" r="160" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff4dc" stop-opacity="0.75"/><stop offset="1" stop-color="#fff4dc" stop-opacity="0"/></radialGradient>
  <linearGradient id="mt101" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a8474"/><stop offset="1" stop-color="#6a5a50"/></linearGradient>
  <linearGradient id="pl101" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8987e"/><stop offset="1" stop-color="#7a6a58"/></linearGradient>
  <filter id="f1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
  <filter id="f2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>` });
};
