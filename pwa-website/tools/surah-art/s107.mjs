import { frame, rng, S } from './common.mjs';
// 107 Al-Ma'un: small kindnesses (107:7) — at an open doorway at dusk, a bowl of dates and
// bread and a clay jug of water set out on the step, warm light spilling from inside.
const r = rng(1070);
const stones = (x0, y0, x1, y1, h, c) => { let g = ''; let row = 0; for (let y = y0; y < y1; y += h, row++) { let x = x0 - (row % 2) * 22; while (x < x1) { const w = 34 + r() * 22; g += `<rect x="${x.toFixed(1)}" y="${y}" width="${(w - 2).toFixed(1)}" height="${h - 2}" rx="2" fill="${c[Math.floor(r() * c.length)]}"/>`; x += w; } } return g; };
export default () => frame(`
  <rect width="${S}" height="${S}" fill="#4a3a3a"/>
  <!-- stone house front -->
  <g clip-path="url(#wall107)">${stones(-20, -6, 540, 440, 22, ['#b8906c', '#c49c78', '#ac8462', '#c8a682', '#b48c68'])}</g>
  <rect width="${S}" height="440" fill="url(#dusk107)"/>
  <!-- door frame: stone arch with a carved keystone -->
  <path d="M150 430 V190 Q150 96 256 86 Q362 96 362 190 V430 Z" fill="#d8c0a0"/>
  <path d="M168 430 V196 Q168 114 256 106 Q344 114 344 196 V430 Z" fill="#c4a684"/>
  ${Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); const x1 = 256 - Math.cos(a) * 106, y1 = 190 - Math.sin(a) * 104 + (i === 0 || i === 12 ? 0 : 0); const x2 = 256 - Math.cos(a) * 88, y2 = 196 - Math.sin(a) * 90; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#a88a6a" stroke-width="1.4"/>`; }).join('')}
  <path d="M244 84 L268 84 L264 110 L248 110 Z" fill="#e8d4b4"/><path d="M256 90 L261 97 L256 104 L251 97 Z" fill="none" stroke="#b89a76" stroke-width="1.2"/>
  <!-- the warm room seen through the open door -->
  <path d="M180 430 V200 Q180 126 256 118 Q332 126 332 200 V430 Z" fill="url(#in107)"/>
  <path d="M190 300 H322 V430 H190 Z" fill="#c88a50" opacity="0.35"/>
  <!-- a hanging lamp inside -->
  <path d="M256 118 V168" stroke="#5a3a20" stroke-width="1.2"/>
  <circle cx="256" cy="182" r="60" fill="url(#lg107)"/>
  <path d="M244 168 h24 l-4 22 h-16 Z" fill="#b8843a"/><path d="M248 172 h16 l-3 14 h-10 Z" fill="#fff0b8"/>
  <!-- the open door leaf, swung inward on the left -->
  <path d="M180 430 V200 Q180 150 214 132 L226 140 L226 424 Z" fill="url(#door107)"/>
  ${[172, 232, 292, 352].map((y) => `<path d="M184 ${y + 6} L222 ${y}" stroke="#4a2a16" stroke-width="2"/>`).join('')}
  <circle cx="220" cy="300" r="3" fill="#c8a050"/>
  <!-- floor light spilling out onto the step -->
  <path d="M180 430 L332 430 L392 484 L130 484 Z" fill="#ffd890" opacity="0.28"/>
  <!-- steps and street -->
  <rect x="-20" y="430" width="552" height="110" fill="#6a5448"/>
  <path d="M136 430 H376 L392 452 H120 Z" fill="#c8b094"/><path d="M120 452 H392 V460 H120 Z" fill="#9a8270"/>
  <path d="M100 460 H412 L428 486 H84 Z" fill="#b8a086"/><path d="M84 486 H428 V494 H84 Z" fill="#8a7262"/>
  ${Array.from({ length: 22 }, () => { const x = r() * 512, y = 496 + r() * 40; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(10 + r() * 14).toFixed(1)}" ry="${(3 + r() * 3).toFixed(1)}" fill="#7a6456" opacity="0.6"/>`; }).join('')}
  <!-- on the top step: a tray with a bowl of dates and bread, a clay jug and a cup -->
  <ellipse cx="250" cy="444" rx="62" ry="9" fill="#3a2418" opacity="0.35"/>
  <ellipse cx="250" cy="440" rx="58" ry="10" fill="#8a6a3a"/><ellipse cx="250" cy="438" rx="54" ry="8.5" fill="#c8a058"/><ellipse cx="250" cy="438" rx="44" ry="6.5" fill="none" stroke="#a07a34" stroke-width="1"/>
  <!-- bowl -->
  <path d="M206 424 Q210 442 232 442 Q254 442 258 424 Z" fill="url(#bowl107)"/>
  <ellipse cx="232" cy="424" rx="26" ry="6" fill="#7a4a2a"/>
  ${Array.from({ length: 11 }, (_, i) => { const x = 214 + (i % 6) * 7 + (i > 5 ? 3 : 0), y = 423 - (i > 5 ? 4 : 0) - r() * 2; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.2" ry="2.6" transform="rotate(${(r() * 60 - 30).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${r() < 0.5 ? '#6a2e18' : '#8a3e1e'}"/><path d="M${(x - 2).toFixed(1)} ${(y - 1).toFixed(1)} h2.6" stroke="#c87a4a" stroke-width="0.8" opacity="0.7"/>`; }).join('')}
  <!-- round flatbread leaning on the bowl -->
  <ellipse cx="208" cy="428" rx="8" ry="14" transform="rotate(-18 208 428)" fill="#d8a868"/><ellipse cx="208" cy="428" rx="6" ry="11" transform="rotate(-18 208 428)" fill="#e8c080"/>
  ${[[206, 422], [210, 430], [205, 434]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#a8743a"/>`).join('')}
  <!-- clay jug -->
  <path d="M272 440 C262 440 260 420 266 410 C270 402 272 398 270 390 L288 390 C286 398 288 402 292 410 C298 420 296 440 286 440 Z" fill="url(#jug107)"/>
  <ellipse cx="279" cy="390" rx="10" ry="3" fill="#7a3e22"/><ellipse cx="279" cy="390" rx="7" ry="2" fill="#3a1e10"/>
  <path d="M290 398 Q302 400 300 412 Q298 420 292 418" stroke="#9a5430" stroke-width="3" fill="none"/>
  <path d="M266 416 Q279 420 292 416" stroke="#e8a878" stroke-width="1" fill="none" opacity="0.6"/>
  <path d="M268 412 Q268 428 272 434" stroke="#f8c8a0" stroke-width="2" fill="none" opacity="0.5" stroke-linecap="round"/>
  <!-- small cup -->
  <path d="M296 440 L298 426 L312 426 L314 440 Z" fill="#a85e34"/><ellipse cx="305" cy="426" rx="7" ry="2" fill="#5a3a50"/><ellipse cx="305" cy="426" rx="5" ry="1.4" fill="#8ab0c8"/>
  <!-- a potted plant and a wall lamp beside the door -->
  <path d="M386 452 L392 424 L428 424 L434 452 Z" fill="#a85e34"/><rect x="388" y="420" width="44" height="6" fill="#c07040"/>
  ${Array.from({ length: 14 }, (_, i) => { const a = -1.4 + i * 0.21, l = 30 + r() * 18; return `<path d="M410 422 q${(Math.sin(a) * l * 0.4).toFixed(1)} ${(-l * 0.6).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)} ${(-Math.cos(a) * l).toFixed(1)}" stroke="${i % 2 ? '#3e6a3a' : '#5a8a48'}" stroke-width="3" fill="none" stroke-linecap="round"/>`; }).join('')}
  <path d="M392 200 h16 v-8 h-16 Z" fill="#3a2a20"/><path d="M400 192 v-10" stroke="#3a2a20" stroke-width="2"/>
  <circle cx="400" cy="214" r="56" fill="url(#lg107)"/>
  <path d="M390 200 h20 l-2 26 h-16 Z" fill="#5a3a20"/><path d="M393 204 h14 l-1.5 18 h-11 Z" fill="#ffe8a8"/>
  <circle cx="112" cy="214" r="56" fill="url(#lg107)"/>
  <path d="M104 200 h16 v-8 h-16 Z" fill="#3a2a20"/>
  <path d="M102 200 h20 l-2 26 h-16 Z" fill="#5a3a20"/><path d="M105 204 h14 l-1.5 18 h-11 Z" fill="#ffe8a8"/>
  <!-- a small window up on the left with a lit lattice -->
  <path d="M40 120 V80 Q40 56 64 54 Q88 56 88 80 V120 Z" fill="#ffd890" opacity="0.85"/>
  ${[52, 64, 76].map((x) => `<path d="M${x} 56 V120" stroke="#5a3a20" stroke-width="2"/>`).join('')}${[76, 98].map((y) => `<path d="M40 ${y} H88" stroke="#5a3a20" stroke-width="2"/>`).join('')}
  <path d="M34 122 H94 V128 H34 Z" fill="#c8b094"/>
  <rect width="${S}" height="${S}" fill="url(#vig107)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <clipPath id="wall107"><rect x="0" y="0" width="${S}" height="440"/></clipPath>
  <linearGradient id="dusk107" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1e3a" stop-opacity="0.4"/><stop offset="1" stop-color="#2a1e3a" stop-opacity="0.1"/></linearGradient>
  <radialGradient id="in107" cx="0.5" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffe4a8"/><stop offset="0.6" stop-color="#e8a860"/><stop offset="1" stop-color="#a86a38"/></radialGradient>
  <linearGradient id="door107" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3218"/><stop offset="1" stop-color="#8a5228"/></linearGradient>
  <linearGradient id="bowl107" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a8aa0"/><stop offset="0.5" stop-color="#8ab8c8"/><stop offset="1" stop-color="#3a6a80"/></linearGradient>
  <linearGradient id="jug107" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a4424"/><stop offset="0.4" stop-color="#c8784a"/><stop offset="1" stop-color="#7a3a20"/></linearGradient>
  <radialGradient id="lg107" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd890" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig107" cx="0.5" cy="0.55" r="0.7"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient>` });
