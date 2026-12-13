import { frame, rng, S } from './common.mjs';
// 87 Al-A'la: He who brings out the pasture, then turns it to dark, dry stubble (87:4-5): one
// field passing from lush green on the left to golden, withered stalks on the right.
const r = rng(870);
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const T = (x) => Math.min(1, Math.max(0, (x - 140) / 240));
export default () => frame(`
  <!-- soft afternoon clouds -->
  ${[[110, 90, 140], [380, 70, 170], [250, 140, 100]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y} Q${x - w / 3} ${y - 18} ${x - w / 8} ${y - 12} Q${x} ${y - 30} ${x + w / 5} ${y - 14} Q${x + w / 3} ${y - 22} ${x + w / 2} ${y} Z" fill="#ffffff" opacity="0.8"/>`).join('')}
  <!-- the far hills, green on one side and parched on the other -->
  <path d="M-20 290 Q100 262 220 278 Q340 258 532 284 V532 H-20 Z" fill="url(#hills)"/>
  <path d="M-20 330 Q160 306 300 318 Q420 328 532 310 V532 H-20 Z" fill="url(#ground)"/>
  <!-- a tree on each side: one in full leaf, one with its leaves turned and falling -->
  <path d="M96 326 Q92 296 98 270" stroke="#5a3e26" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${[[96, 250, 30, '#3e7a3a'], [76, 262, 20, '#4a8a42'], [116, 260, 22, '#4a8a42'], [96, 236, 20, '#5a9a4c'], [84, 246, 14, '#5a9a4c']].map(([x, y, rr, c]) => `<ellipse cx="${x}" cy="${y}" rx="${rr * 1.15}" ry="${rr * 0.9}" fill="${c}"/>`).join('')}
  <g stroke="#6a4a30" fill="none" stroke-linecap="round"><path d="M420 322 Q416 290 422 262" stroke-width="7"/><path d="M420 290 Q404 276 394 262 M421 280 Q436 266 448 258 M422 266 Q420 250 426 238 M398 268 Q390 262 384 252 M440 262 Q450 256 456 246" stroke-width="3"/></g>
  ${Array.from({ length: 16 }, () => { const x = 384 + r() * 76, y = 236 + r() * 40; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.4" ry="2" fill="${['#d8a040', '#c88a30', '#b87428'][Math.floor(r() * 3)]}" transform="rotate(${(r() * 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')}
  ${Array.from({ length: 6 }, () => { const x = 400 + r() * 90, y = 280 + r() * 50; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3" ry="1.8" fill="#c88a30" transform="rotate(${(r() * 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')}
  <!-- the field itself: blades from green to gold to dark -->
  ${Array.from({ length: 900 }, () => { const x = r() * 560 - 20, y = 330 + Math.pow(r(), 0.75) * 200, t = T(x + (r() - 0.5) * 60), h = 8 + (y - 320) * 0.22 + r() * 8; const green = mix(['#4e8a3a', '#62a046', '#3e7a32'][Math.floor(r() * 3)], '#d8b45a', Math.min(1, t * 1.4)); const c = t > 0.75 && r() < 0.35 ? '#6a5236' : green; const bend = t > 0.6 ? (r() - 0.3) * h * 0.9 : (r() - 0.5) * h * 0.3; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(bend * 0.3).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${bend.toFixed(1)} ${(-h * (t > 0.6 ? 0.75 : 1)).toFixed(1)}" stroke="${c}" stroke-width="${(0.9 + (y - 330) / 120).toFixed(2)}" fill="none" stroke-linecap="round"/>`; }).join('')}
  <!-- a few flowers on the living side, seed heads on the dry side -->
  ${Array.from({ length: 22 }, () => { const x = r() * 160, y = 360 + r() * 160; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 + r() * 1.2).toFixed(1)}" fill="${['#fff6dc', '#f2a7b8', '#f3e6a0', '#c9a0e0'][Math.floor(r() * 4)]}"/>`; }).join('')}
  ${Array.from({ length: 26 }, () => { const x = 360 + r() * 160, y = 360 + r() * 160, h = 14 + (y - 330) * 0.2; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q2 ${(-h / 2).toFixed(1)} 5 ${(-h).toFixed(1)}" stroke="#7a5e3a" stroke-width="1.1" fill="none"/><ellipse cx="${(x + 5).toFixed(1)}" cy="${(y - h - 3).toFixed(1)}" rx="1.6" ry="4" fill="#8a6a40" transform="rotate(20 ${(x + 5).toFixed(1)} ${(y - h).toFixed(1)})"/>`; }).join('')}
`, { sky: ['#6aa8dc', '#a8cfe8', '#f0ecd8'], lattice: false, defs: `
  <linearGradient id="hills" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7aa860"/><stop offset="0.35" stop-color="#8aac62"/><stop offset="0.7" stop-color="#c8b070"/><stop offset="1" stop-color="#b8986a"/></linearGradient>
  <linearGradient id="ground" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4e8a3a"/><stop offset="0.3" stop-color="#5e9640"/><stop offset="0.65" stop-color="#c8a84e"/><stop offset="1" stop-color="#9a7a48"/></linearGradient>` });
