import { frame, rng, ridgePath, S } from './common.mjs';
// 89 Al-Fajr: by the dawn (89:1): first light breaking along the horizon over still water,
// mist lying in the valley, the last stars fading.
const r = rng(890);
const H = 300;
export default () => frame(`
  <!-- last stars fading in the upper sky -->
  ${Array.from({ length: 40 }, () => { const x = r() * S, y = r() * 120; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + r() * 0.7).toFixed(2)}" fill="#eef2ff" opacity="${((1 - y / 120) * (0.3 + r() * 0.5)).toFixed(2)}"/>`; }).join('')}
  <!-- the dawn light along the horizon -->
  <rect x="0" y="150" width="${S}" height="${H - 150}" fill="url(#band)"/>
  <ellipse cx="300" cy="${H}" rx="220" ry="60" fill="url(#breaking)"/>
  <!-- thin lit clouds -->
  ${[[150, 200, 160], [380, 180, 200], [300, 236, 120]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y} Q${x} ${y - 6} ${x + w / 2} ${y} Q${x} ${y + 4} ${x - w / 2} ${y} Z" fill="#ffc8a8" opacity="0.7"/>`).join('')}
  <!-- far hills, layered and blue -->
  <path d="${ridgePath(262, [[16, 0.012], [6, 0.03], [2, 0.08]], 3.3)}" fill="#6a6a94" opacity="0.6"/>
  <path d="M-20 300 V266 Q60 246 130 262 Q190 274 230 284 Q250 292 270 300 Z" fill="#4a4a74"/>
  <path d="M350 300 Q370 290 400 278 Q450 256 532 266 V300 Z" fill="#4a4a74"/>
  <ellipse cx="310" cy="298" rx="90" ry="22" fill="url(#breaking)"/>
  <path d="M262 299 Q310 294 356 299" stroke="#fff8e8" stroke-width="2.4" fill="none"/>
  <!-- the still lake with the dawn held in it -->
  <rect x="-20" y="${H}" width="552" height="${S - H + 20}" fill="url(#lake)"/>
  <path d="M-20 300 V334 Q60 354 130 338 Q190 326 230 316 Q250 308 270 300 Z" fill="#3a3a62" opacity="0.55"/>
  <path d="M350 300 Q370 310 400 322 Q450 344 532 334 V300 Z" fill="#3a3a62" opacity="0.55"/>
  ${Array.from({ length: 14 }, (_, i) => `<rect x="${(300 - 30 - i * 8).toFixed(1)}" y="${H + 4 + i * 9}" width="${(60 + i * 16 * (0.6 + r() * 0.4)).toFixed(1)}" height="1.4" fill="#ffe8c8" opacity="${(0.6 - i * 0.04).toFixed(2)}"/>`).join('')}
  <!-- mist lying on the water -->
  ${[[150, 312, 200], [360, 322, 240], [240, 346, 260]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="9" fill="url(#mist)"/>`).join('')}
  <!-- reeds on the near shore in silhouette -->
  <path d="M-20 532 V476 Q60 466 130 476 Q170 486 200 532 Z" fill="#1e1a30"/>
  <path d="M532 532 V484 Q470 472 420 482 Q390 490 372 532 Z" fill="#1e1a30"/>
  ${Array.from({ length: 110 }, () => { const left = r() < 0.55, x = left ? r() * 170 : 384 + r() * 140, y = left ? 476 + r() * 14 : 484 + r() * 10, h = 24 + r() * 70, b = (r() - 0.5) * 12; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(b / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${b.toFixed(1)} ${(-h).toFixed(1)}" stroke="#1e1a30" stroke-width="${(1.4 + r()).toFixed(1)}" fill="none" stroke-linecap="round"/>${r() < 0.35 ? `<ellipse cx="${(x + b).toFixed(1)}" cy="${(y - h + 6).toFixed(1)}" rx="2.4" ry="7" fill="#1e1a30"/>` : ''}`; }).join('')}
`, { sky: ['#1c2450', '#6a5a8a', '#f0a890'], lattice: false, defs: `
  <linearGradient id="band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a890" stop-opacity="0"/><stop offset="1" stop-color="#ffd0a0" stop-opacity="0.7"/></linearGradient>
  <radialGradient id="breaking" cx="0.5" cy="1" r="1"><stop offset="0" stop-color="#fff4d8"/><stop offset="0.3" stop-color="#ffd8a8" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb890" stop-opacity="0"/></radialGradient>
  <radialGradient id="mist"><stop offset="0" stop-color="#f4e8f0" stop-opacity="0.5"/><stop offset="1" stop-color="#f4e8f0" stop-opacity="0"/></radialGradient>
  <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8b0a0"/><stop offset="0.35" stop-color="#8a7aa0"/><stop offset="1" stop-color="#2a2a50"/></linearGradient>` });
