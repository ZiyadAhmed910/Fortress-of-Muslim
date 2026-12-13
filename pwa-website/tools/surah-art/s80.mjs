import { frame, rng, featherPalm, S } from './common.mjs';
// 80 'Abasa: the earth split open for grain, grapes and green plants, olives and palms, and
// gardens thick with trees (80:27-31).
const r = rng(800);
const fr = [[195, 60, 22], [225, 66, 12], [258, 56, 2], [290, 56, 2], [322, 66, 12], [352, 60, 22], [174, 46, 30], [8, 46, 30]];
// an olive tree: twisted trunk, a broad crown of grey-green leaf clusters, small dark olives
const olive = (x, y, k) => `<path d="M${x - 8 * k} ${y} Q${x - 14 * k} ${y - 20 * k} ${x - 4 * k} ${y - 34 * k} Q${x + 4 * k} ${y - 46 * k} ${x - 2 * k} ${y - 58 * k} L${x + 6 * k} ${y - 58 * k} Q${x + 12 * k} ${y - 44 * k} ${x + 6 * k} ${y - 32 * k} Q${x + 2 * k} ${y - 18 * k} ${x + 10 * k} ${y} Z" fill="#6a5a46"/>
  <path d="M${x} ${y - 40 * k} Q${x - 16 * k} ${y - 50 * k} ${x - 26 * k} ${y - 60 * k} M${x + 4 * k} ${y - 44 * k} Q${x + 18 * k} ${y - 52 * k} ${x + 28 * k} ${y - 62 * k}" stroke="#6a5a46" stroke-width="${4 * k}" fill="none" stroke-linecap="round"/>
  ${[[-28, -66, 22], [0, -80, 26], [28, -68, 22], [-14, -88, 18], [16, -90, 18], [-36, -78, 14], [38, -80, 14]].map(([dx, dy, rr], i) => `<ellipse cx="${x + dx * k}" cy="${y + dy * k}" rx="${rr * 1.2 * k}" ry="${rr * 0.8 * k}" fill="${['#7a9070', '#8aa080', '#6a8062'][i % 3]}"/>`).join('')}
  ${Array.from({ length: 14 }, () => `<ellipse cx="${(x + (r() - 0.5) * 70 * k).toFixed(1)}" cy="${(y - (64 + r() * 26) * k).toFixed(1)}" rx="${(5 * k).toFixed(1)}" ry="${(1.6 * k).toFixed(1)}" fill="#a8bca0" transform="rotate(${(r() * 60 - 30).toFixed(0)} ${(x).toFixed(1)} ${(y - 76 * k).toFixed(1)})" opacity="0.8"/>`).join('')}
  ${Array.from({ length: 9 }, () => `<circle cx="${(x + (r() - 0.5) * 60 * k).toFixed(1)}" cy="${(y - (62 + r() * 22) * k).toFixed(1)}" r="${(2.2 * k).toFixed(1)}" fill="#3a3a2a"/>`).join('')}`;
// a vine on a wooden trellis, bunches of grapes hanging under the leaves
const vine = (x0, x1, y, h) => `<g>
  ${[x0, (x0 + x1) / 2, x1].map((x) => `<rect x="${x - 3}" y="${y - h}" width="6" height="${h}" fill="#7a5a3a"/>`).join('')}
  <rect x="${x0 - 6}" y="${y - h - 4}" width="${x1 - x0 + 12}" height="6" fill="#8a6a44"/>
  ${Array.from({ length: 44 }, (_, i) => { const x = x0 - 8 + ((i % 22) + 0.5) * (x1 - x0 + 16) / 22 + (r() - 0.5) * 4, yy = y - h - 2 + (i >= 22 ? 10 : -4) + (r() - 0.5) * 8; return `<path d="M${x.toFixed(1)} ${(yy - 9).toFixed(1)} l8 4 l-2 7 l-6 4 l-6 -4 l-2 -7 Z" fill="${['#3e7a3a', '#4e8a44', '#2e6a32'][i % 3]}"/>`; }).join('')}
  ${[0.18, 0.42, 0.62, 0.86].map((t) => { const x = x0 + t * (x1 - x0), yy = y - h + 12; return `<path d="M${x} ${yy - 4} V${yy}" stroke="#5a4a2a" stroke-width="1.4"/>${[[0, 0], [-4, 4], [4, 4], [-6, 9], [0, 9], [6, 9], [-3, 14], [3, 14], [0, 19]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${yy + dy}" r="3.2" fill="#5a2a6a"/><circle cx="${x + dx - 1}" cy="${yy + dy - 1}" r="0.9" fill="#a87ab8"/>`).join('')}`; }).join('')}
  <path d="M${x0} ${y} q6 -30 -2 -${h - 6} M${x1} ${y} q-6 -30 2 -${h - 6} M${(x0 + x1) / 2} ${y} q5 -30 -1 -${h - 6}" stroke="#4a6a2a" stroke-width="2.4" fill="none"/>${[[x0, 0.35], [x1, 0.5], [(x0 + x1) / 2, 0.3]].map(([x, t]) => `<path d="M${x + 2} ${y - h * t} l8 4 l-2 7 l-6 4 l-6 -4 l-2 -7 Z" fill="#3e7a3a"/>`).join('')}
</g>`;
export default () => frame(`
  <!-- a few fair-weather clouds -->
  ${[[110, 80, 130], [390, 60, 150], [260, 120, 90]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y} Q${x - w / 3} ${y - 18} ${x - w / 8} ${y - 12} Q${x} ${y - 30} ${x + w / 5} ${y - 14} Q${x + w / 3} ${y - 22} ${x + w / 2} ${y} Z" fill="#ffffff" opacity="0.85"/>`).join('')}
  <!-- far hills with orchards -->
  <path d="M-20 260 Q120 236 260 250 Q400 230 532 254 V532 H-20 Z" fill="#9aba82"/>
  ${Array.from({ length: 30 }, () => { const x = r() * S, y = 248 + r() * 18; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="5.5" fill="#6a9a5e"/>`; }).join('')}
  <path d="M-20 300 Q200 280 532 296 V532 H-20 Z" fill="#7aa864"/>
  <!-- olives on the left, palms on the right, the vine between -->
  ${olive(150, 344, 0.95)}${olive(66, 372, 1.35)}
  ${vine(200, 330, 372, 96)}
  ${featherPalm(r, { base: [390, 376], top: [390, 120], bend: 0, scale: 0.85, fronds: fr, dates: 6 })}
  ${featherPalm(r, { base: [474, 366], top: [474, 170], bend: 0, scale: 0.7, fronds: fr, dates: 5 })}
  <!-- tilled earth and green rows -->
  <path d="M-20 372 H532 V412 H-20 Z" fill="#8a6a48"/>
  ${[380, 390, 402].map((y, i) => `<path d="M-20 ${y} H532" stroke="#6a4e34" stroke-width="${1 + i * 0.4}"/>${Array.from({ length: 40 }, (_, j) => `<path d="M${j * 14 + (i % 2) * 7} ${y} q2 -5 0 -${7 + i * 2} M${j * 14 + (i % 2) * 7} ${y} q-3 -4 -5 -${5 + i}" stroke="#5a9a44" stroke-width="1.4" fill="none"/>`).join('')}`).join('')}
  <!-- ripe grain in the foreground -->
  <path d="M-20 410 H532 V532 H-20 Z" fill="url(#grain)"/>
  ${Array.from({ length: 520 }, () => { const x = r() * 560 - 20, y = 418 + Math.pow(r(), 0.7) * 118, h = 16 + (y - 410) * 0.3, k = 0.7 + (y - 410) / 110, lean = (r() - 0.4) * 6; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(lean / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}" stroke="#b8963c" stroke-width="${(0.8 * k).toFixed(2)}" fill="none"/><ellipse cx="${(x + lean).toFixed(1)}" cy="${(y - h - 5 * k).toFixed(1)}" rx="${(2.2 * k).toFixed(1)}" ry="${(6 * k).toFixed(1)}" fill="${r() < 0.5 ? '#e8c060' : '#d8a848'}" transform="rotate(${(lean * 2).toFixed(0)} ${(x + lean).toFixed(1)} ${(y - h).toFixed(1)})"/>`; }).join('')}
`, { sky: ['#6aa8dc', '#a8d0ee', '#eef4e4'], lattice: false, defs: `
  <linearGradient id="grain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b860"/><stop offset="1" stop-color="#a8843c"/></linearGradient>
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>` });
