import { frame, glow, rng, cloud, bush, featherPalm, meadow, S, C } from './common.mjs';
// 34 Saba: a great stone dam closing a valley, the lake behind it, and two gardens either side of the channel below (34:15).
const r = rng(340);
const blocks = (x0, x1, y0, y1, rows) => { let out = ''; const h = (y1 - y0) / rows; for (let j = 0; j < rows; j += 1) { let x = x0 - (j % 2) * 14; while (x < x1) { const w = 22 + r() * 14; const sh = 0.85 + r() * 0.3; out += `<rect x="${Math.max(x, x0).toFixed(1)}" y="${(y0 + j * h).toFixed(1)}" width="${(Math.min(x + w, x1) - Math.max(x, x0) - 1.2).toFixed(1)}" height="${(h - 1.2).toFixed(1)}" fill="rgb(${(196 * sh) | 0},${(170 * sh) | 0},${(128 * sh) | 0})"/>`; x += w; } } return out; };
export default () => frame(`
  ${cloud(110, 70, 170, '#ffffff', 0.6)}${cloud(390, 96, 150, '#ffffff', 0.5)}
  <!-- distant mountains and the lake held behind the dam -->
  <path d="M-20 190 L40 120 L90 150 L150 96 L210 160 L300 150 L360 100 L420 140 L470 110 L532 150 V240 H-20 Z" fill="#a89a86"/>
  <path d="M-20 196 Q120 180 256 186 Q400 180 532 196 V244 H-20 Z" fill="url(#lake)"/>
  <g stroke="#e8f4f8" stroke-opacity="0.5" stroke-width="1.2">${Array.from({ length: 14 }, () => { const x = r() * 480 + 10, y = 192 + r() * 36; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x + 10 + r() * 20).toFixed(0)}" y2="${y.toFixed(0)}"/>`; }).join('')}</g>
  <!-- rocky valley sides -->
  <path d="M-20 160 Q40 170 70 220 Q96 260 110 300 L-20 330 Z" fill="url(#cliffL)"/>
  <path d="M532 160 Q470 172 442 220 Q418 262 402 300 L532 330 Z" fill="url(#cliffR)"/>
  <!-- the dam wall -->
  <path d="M90 228 L422 228 L432 300 L80 300 Z" fill="#8a7454"/>
  <g clip-path="url(#damClip)">${blocks(80, 432, 228, 300, 6)}</g>
  <rect x="88" y="222" width="336" height="8" fill="#d8c49a"/>
  <!-- sluice gate and its water -->
  <rect x="236" y="262" width="40" height="38" fill="#3a3024"/>
  <path d="M240 296 Q256 300 272 296 L280 330 Q256 340 232 330 Z" fill="url(#fall)"/>
  <!-- valley floor -->
  <path d="M-20 300 H532 V532 H-20 Z" fill="url(#floor)"/>
  <!-- the channel running down the middle -->
  <path d="M236 316 Q246 360 226 420 Q206 480 190 532 L330 532 Q306 480 290 420 Q272 360 278 316 Z" fill="url(#water)"/>
  <g stroke="#f2fbff" stroke-opacity="0.55" stroke-width="1.4" fill="none">${Array.from({ length: 10 }, (_, i) => { const y = 330 + i * 20; const w = 8 + i * 4; return `<path d="M${256 - w / 2 + (i % 2) * 8} ${y} q${w / 4} -3 ${w / 2} 0"/>`; }).join('')}</g>
  <path d="M236 316 Q246 360 226 420 Q206 480 190 532" stroke="#7a6a48" stroke-width="3" fill="none"/>
  <path d="M278 316 Q272 360 290 420 Q306 480 330 532" stroke="#7a6a48" stroke-width="3" fill="none"/>
  <!-- left garden -->
  ${[[40, 330, 0.55], [110, 336, 0.6], [170, 342, 0.5], [20, 380, 0.8], [96, 392, 0.85], [168, 400, 0.7]].map(([x, y, s]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: '#e0503a' })).join('')}
  ${featherPalm(r, { base: [60, 470], top: [80, 300], fronds: [[200, 70, 20], [230, 76, 14], [270, 60, 4], [310, 76, 14], [340, 70, 22], [175, 54, 30], [5, 56, 30]], dates: 3 })}
  <!-- right garden -->
  ${[[350, 340, 0.55], [410, 334, 0.6], [474, 330, 0.55], [350, 398, 0.75], [420, 392, 0.85], [496, 384, 0.8]].map(([x, y, s]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: '#f0b840' })).join('')}
  ${featherPalm(r, { base: [460, 474], top: [440, 296], bend: -16, fronds: [[200, 70, 22], [230, 76, 14], [270, 60, 4], [310, 76, 14], [340, 70, 20], [175, 54, 30], [5, 56, 30]], dates: 3 })}
  ${meadow(r, { y0: 420, y1: 530, n: 70, flowers: 30, x1: 190 })}${meadow(r, { y0: 420, y1: 530, n: 70, flowers: 30, x0: 330 })}
`, { sky: ['#7ab4dc', '#b8daea', '#eaf0e0'], lattice: false, defs: `
  <clipPath id="damClip"><path d="M90 228 L422 228 L432 300 L80 300 Z"/></clipPath>
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>
  <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9ac0"/><stop offset="1" stop-color="#3a7a9c"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6aaed0"/><stop offset="1" stop-color="#3a86b0"/></linearGradient>
  <linearGradient id="fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8f0fa"/><stop offset="1" stop-color="#6aaed0"/></linearGradient>
  <linearGradient id="cliffL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b09a78"/><stop offset="1" stop-color="#7a6648"/></linearGradient>
  <linearGradient id="cliffR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b09a78"/><stop offset="1" stop-color="#7a6648"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6aa05a"/><stop offset="1" stop-color="#3c7038"/></linearGradient>` });
