import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 48 Al-Fath: Makkah seen from a hill at sunrise; one viewpoint, looking down and across the valley at the Haram and the Kaaba.
const r = rng(481);
// a house seen from slightly above: front face, flat roof as a thin top, a door or window
const house = (x, base, w, h, k) => { const roof = 2 + 4 * k; const sh = 0.86 + r() * 0.16; const c = (a, b, d) => `rgb(${(a * sh) | 0},${(b * sh) | 0},${(d * sh) | 0})`; return `<rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${c(214, 186, 150)}"/><rect x="${x.toFixed(1)}" y="${(base - h - roof).toFixed(1)}" width="${w.toFixed(1)}" height="${roof.toFixed(1)}" fill="${c(236, 214, 182)}"/>${Array.from({ length: Math.max(1, Math.floor(w / (9 + 6 * k))) }, (_, i) => `<rect x="${(x + 3 + i * (9 + 6 * k)).toFixed(1)}" y="${(base - h * 0.62).toFixed(1)}" width="${(2 + 2 * k).toFixed(1)}" height="${(3 + 3 * k).toFixed(1)}" fill="#6a5040"/>`).join('')}`; };
const row = (base, k, skip) => { let out = ''; let x = -20; while (x < 540) { const w = (14 + r() * 16) * (0.6 + k); const h = (8 + r() * 10) * (0.6 + k); if (!(skip && x + w > skip[0] && x < skip[1])) out += house(x, base + r() * 3, w, h, k); x += w + 1; } return out; };
// the Haram: courtyard seen from above at an angle; back and front colonnades as rows of arches with small domes
const colonnade = (x0, x1, base, h, n, dome) => { const w = (x1 - x0) / n; return `<rect x="${x0}" y="${base - h}" width="${x1 - x0}" height="${h}" fill="#e8dcc4"/>${Array.from({ length: n }, (_, i) => { const x = x0 + i * w; return `<path d="${archPath(x + w * 0.15, x + w * 0.85, base, base - h * 0.5, base - h * 0.8)}" fill="#8a6e52"/><path d="M${(x + w * 0.1).toFixed(1)} ${base - h} Q${(x + w / 2).toFixed(1)} ${(base - h - dome).toFixed(1)} ${(x + w * 0.9).toFixed(1)} ${base - h} Z" fill="#d8c8a8"/>`; }).join('')}`; };
const minaret = (x, base, h) => `<rect x="${x - 3}" y="${base - h}" width="6" height="${h}" fill="#efe4cc"/><rect x="${x - 5}" y="${base - h * 0.7}" width="10" height="3" fill="#d8c8a8"/><path d="M${x - 3} ${base - h} L${x} ${base - h - 14} L${x + 3} ${base - h} Z" fill="#c8b490"/>`;
export default () => frame(`
  <circle cx="330" cy="190" r="210" fill="url(#sun)"/>
  <circle cx="330" cy="190" r="30" fill="#fff0c8"/>
  <path d="M-20 250 L50 190 L100 220 L170 160 L230 214 L270 200 L300 222 L360 176 L420 214 L470 180 L532 214 V320 H-20 Z" fill="#b48070"/>
  <path d="M-20 280 L40 240 L110 266 L170 236 L220 270 H300 L360 240 L420 262 L480 232 L532 256 V330 H-20 Z" fill="#9a6a5a"/>
  <path d="M-20 290 H532 V532 H-20 Z" fill="#c8a07e"/>
  ${row(296, 0.0, null)}${row(312, 0.1, [150, 362])}
  <!-- the Haram -->
  <path d="M150 352 L178 318 H334 L362 352 Z" fill="#f2e8d4"/>
  ${colonnade(178, 334, 320, 10, 12, 4)}
  <path d="M150 352 L178 318 L178 328 L154 356 Z" fill="#d8c8a8"/><path d="M362 352 L334 318 L334 328 L358 356 Z" fill="#c8b490"/>
  ${minaret(168, 322, 44)}${minaret(344, 322, 44)}
  <ellipse cx="${C}" cy="336" rx="54" ry="10" fill="none" stroke="#e0d0b0" stroke-width="1.2"/>
  <!-- the Kaaba: front face and a thin top, the same viewpoint as everything else -->
  <rect x="${C - 15}" y="324" width="30" height="20" fill="#1a1a1e"/>
  <path d="M${C - 15} 324 L${C - 11} 320 H${C + 19} L${C + 15} 324 Z" fill="#3a3a40"/>
  <path d="M${C + 15} 324 L${C + 19} 320 V340 L${C + 15} 344 Z" fill="#2a2a30"/>
  <rect x="${C - 15}" y="328" width="30" height="3" fill="#d8b860"/><path d="M${C + 15} 328 L${C + 19} 324 V327 L${C + 15} 331 Z" fill="#b89840"/>
  ${colonnade(146, 366, 372, 18, 14, 6)}
  ${minaret(140, 374, 70)}${minaret(372, 374, 70)}
  ${row(392, 0.3, null)}${row(420, 0.5, null)}
  <!-- the hilltop in front of us -->
  <path d="M-20 440 Q100 420 210 434 Q320 448 420 428 Q480 418 532 426 V532 H-20 Z" fill="url(#hill)"/>
  ${Array.from({ length: 12 }, () => { const x = r() * 540 - 20, y = 452 + r() * 70, s = 6 + r() * 12; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(s * 0.3).toFixed(0)} -${s.toFixed(0)} ${s.toFixed(0)} -${(s * 0.6).toFixed(0)} q${(s * 0.6).toFixed(0)} 0 ${(s * 0.8).toFixed(0)} ${(s * 0.6).toFixed(0)} z" fill="#5a3a30" fill-opacity="0.7"/>`; }).join('')}
  <circle cx="${C}" cy="320" r="220" fill="url(#morning)"/>
`, { sky: ['#5a6a9a', '#e8a08a', '#fcd8a0'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff0c8', 0.75)}
  ${glow('morning', 0.5, 0.3, 0.5, '#ffe2b0', 0.16)}
  <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5e4c"/><stop offset="1" stop-color="#4a3028"/></linearGradient>` });
