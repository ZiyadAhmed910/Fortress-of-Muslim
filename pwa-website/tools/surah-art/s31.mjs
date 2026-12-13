import { frame, glow, ridgePath, rng, cloud, meadow, bush, S, C } from './common.mjs';
// 31 Luqman: a quiet mountain path in the morning, a single walking staff resting against a rock beside it (31:18-19).
const r = rng(310);
const pine = (x, y, h, c1 = '#2f5a3a', c2 = '#3d6e48') => { const w = h * 0.34; return `<rect x="${x - 1.5}" y="${y - h * 0.15}" width="3" height="${h * 0.15}" fill="#4a3424"/>${[0, 1, 2].map((k) => { const top = y - h + k * h * 0.26; const bw = w * (0.6 + k * 0.22); return `<path d="M${x} ${top} L${x + bw} ${top + h * 0.42} L${x - bw} ${top + h * 0.42} Z" fill="${k % 2 ? c2 : c1}"/>`; }).join('')}`; };
export default () => frame(`
  <circle cx="380" cy="120" r="150" fill="url(#sun)"/>
  ${cloud(120, 80, 190, '#ffffff', 0.55)}${cloud(400, 60, 140, '#ffffff', 0.45)}
  <!-- snowy peaks far off -->
  <path d="M-20 240 L60 170 L110 200 L170 130 L230 190 L290 150 L350 200 L420 140 L480 190 L532 170 V260 H-20 Z" fill="#a8bccc"/>
  <path d="M150 148 L170 130 L188 148 L178 152 L170 144 L160 154 Z M400 158 L420 140 L438 156 L428 160 L420 152 L410 162 Z M278 160 L290 150 L302 160 L294 164 Z" fill="#ffffff" fill-opacity="0.85"/>
  <path d="${ridgePath(250, [[20, 0.014], [8, 0.05]], 4)}" fill="#8aa896"/>
  ${Array.from({ length: 20 }, () => pine(r() * S, 262 + r() * 24, 12 + r() * 8, '#6a9480', '#78a28c')).join('')}
  <path d="${ridgePath(300, [[16, 0.013], [6, 0.05]], 7)}" fill="#6a9a5a"/>
  <!-- the path winding up from the foreground -->
  <path d="M200 532 Q230 470 300 440 Q370 410 330 370 Q300 340 330 318 Q350 304 340 296 L352 296 Q366 306 346 322 Q322 344 352 372 Q400 414 320 452 Q262 482 270 532 Z" fill="url(#path)"/>
  ${Array.from({ length: 24 }, () => { const t = r(); const y = 300 + t * 232; const x = 340 - t * 60 + (r() - 0.5) * 60 * t; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(1 + t * 4).toFixed(1)}" ry="${(0.6 + t * 2).toFixed(1)}" fill="#9a8a6a" fill-opacity="0.6"/>`; }).join('')}
  <!-- slopes either side -->
  <path d="M-20 340 Q80 320 170 350 Q230 380 220 532 H-20 Z" fill="url(#slopeL)"/>
  <path d="M532 330 Q450 330 400 370 Q360 420 340 532 H532 Z" fill="url(#slopeR)"/>
  ${pine(60, 360, 60)}${pine(100, 372, 48)}${pine(470, 360, 70)}${pine(430, 380, 46)}
  ${meadow(r, { y0: 380, y1: 520, n: 90, flowers: 40, x1: 200 })}${meadow(r, { y0: 400, y1: 520, n: 70, flowers: 30, x0: 360 })}
  <!-- the rock and the staff resting on it -->
  <ellipse cx="150" cy="486" rx="78" ry="10" fill="#1e3a20" fill-opacity="0.45"/>
  <path d="M76 488 Q70 440 98 416 Q126 394 168 398 Q208 402 222 432 Q232 462 224 488 Z" fill="url(#rock)"/>
  <path d="M98 416 Q126 394 168 398 Q208 402 222 432 Q190 414 150 414 Q118 416 98 430 Z" fill="#d8d0be"/>
  <path d="M96 450 Q120 444 136 456 M170 440 Q190 448 210 444 M120 470 L150 476" stroke="#5e5646" stroke-opacity="0.55" stroke-width="1.8" fill="none"/>
  <path d="M190 490 L232 318" stroke="#5a3c22" stroke-width="7" stroke-linecap="round"/>
  <path d="M189 488 L230 320" stroke="#b08850" stroke-width="2" stroke-linecap="round"/>
  <path d="M232 318 Q238 302 252 306" stroke="#5a3c22" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${[[214, 392], [222, 360]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="1.4" transform="rotate(-76 ${x} ${y})" fill="#3a2614"/>`).join('')}
  ${meadow(r, { y0: 478, y1: 520, n: 60, flowers: 14, x0: 60, x1: 240 })}
`, { sky: ['#8cc0e0', '#d6eaee', '#f6e4b8'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff4d0', 0.7)}
  <linearGradient id="path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8c8a0"/><stop offset="1" stop-color="#b8a07a"/></linearGradient>
  <linearGradient id="slopeL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9a4c"/><stop offset="1" stop-color="#2c5a30"/></linearGradient>
  <linearGradient id="slopeR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9a4c"/><stop offset="1" stop-color="#2c5a30"/></linearGradient>
  <linearGradient id="rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4ac98"/><stop offset="1" stop-color="#7a7262"/></linearGradient>` });
