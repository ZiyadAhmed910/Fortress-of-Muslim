import { frame, rng, S } from './common.mjs';
// 93 Ad-Duha: by the morning brightness (93:1): warm morning sun pouring through an open
// window into a quiet room, falling across the wall and floor.
const r = rng(930);
const WX0 = 142, WX1 = 318, WY0 = 92, WY1 = 286; // window opening
export default () => frame(`
  <!-- the wall and the floor -->
  <rect width="${S}" height="388" fill="url(#wall)"/>
  ${Array.from({ length: 60 }, () => { const x = r() * 512, y = r() * 380; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(6 + r() * 16).toFixed(1)}" ry="${(3 + r() * 6).toFixed(1)}" fill="${r() < 0.5 ? '#fff4dc' : '#c8a878'}" opacity="0.06"/>`; }).join('')}
  <path d="M0 388 H512 V512 H0 Z" fill="url(#floor)"/>
  ${Array.from({ length: 9 }, (_, i) => { const x = -100 + i * 90; return `<path d="M${(256 + (x - 256) * 0.55).toFixed(1)} 388 L${x} 512" stroke="#8a5e34" stroke-width="1.2" opacity="0.45"/>`; }).join('')}
  ${[404, 424, 450, 482].map((y) => `<path d="M0 ${y} H512" stroke="#8a5e34" stroke-width="1" opacity="0.3"/>`).join('')}
  <rect y="380" width="${S}" height="10" fill="#b48a5c"/><rect y="380" width="${S}" height="2" fill="#e8c898"/>
  <!-- outside: morning sky, a hill and a leafy branch -->
  <rect x="${WX0}" y="${WY0}" width="${WX1 - WX0}" height="${WY1 - WY0}" fill="url(#out)"/>
  <circle cx="190" cy="150" r="70" fill="url(#sunglow)"/>
  <circle cx="190" cy="150" r="20" fill="#fffbe8"/>
  <path d="M${WX0} 250 Q190 230 240 240 Q290 226 ${WX1} 238 V${WY1} H${WX0} Z" fill="#8cc070"/>
  <path d="M${WX0} 266 Q220 254 ${WX1} 262 V${WY1} H${WX0} Z" fill="#6aa856"/>
  <path d="M${WX1} 118 Q280 126 254 116 Q232 108 214 112" stroke="#5a3e26" stroke-width="4" fill="none"/>
  ${Array.from({ length: 22 }, (_, i) => { const t = i / 21, x = 318 - t * 100 + (r() - 0.5) * 10, y = 118 - Math.sin(t * 3) * 6 + (r() - 0.5) * 18; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8" ry="4" transform="rotate(${(r() * 80 - 40).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${r() < 0.5 ? '#4e8c40' : '#6aa850'}"/>`; }).join('')}
  <!-- deep window reveal and frame with a cross bar -->
  <path d="M${WX0 - 18} ${WY0 - 18} H${WX1 + 18} V${WY1 + 14} H${WX0 - 18} Z M${WX0} ${WY0} V${WY1} H${WX1} V${WY0} Z" fill="#c8a272" fill-rule="evenodd"/>
  <path d="M${WX0 - 18} ${WY0 - 18} H${WX1 + 18} L${WX1} ${WY0} H${WX0} Z" fill="#a8845a"/>
  <path d="M${WX0 - 18} ${WY0 - 18} L${WX0} ${WY0} V${WY1} L${WX0 - 18} ${WY1 + 14} Z" fill="#d8b888"/>
  <path d="M${WX0 - 26} ${WY1 + 14} H${WX1 + 26} V${WY1 + 24} H${WX0 - 26} Z" fill="#8a5e34"/><path d="M${WX0 - 26} ${WY1 + 14} H${WX1 + 26}" stroke="#c89a62" stroke-width="2"/>
  <rect x="${(WX0 + WX1) / 2 - 3}" y="${WY0}" width="6" height="${WY1 - WY0}" fill="#7a4e28"/>
  <rect x="${WX0}" y="${(WY0 + WY1) / 2 - 3}" width="${WX1 - WX0}" height="6" fill="#7a4e28"/>
  <rect x="${WX0}" y="${WY0}" width="${WX1 - WX0}" height="${WY1 - WY0}" fill="none" stroke="#6a4220" stroke-width="6"/>
  <!-- open wooden shutters on either side -->
  <path d="M${WX0 - 22} ${WY0 - 14} L${WX0 - 78} ${WY0 - 2} V${WY1 + 8} L${WX0 - 22} ${WY1 + 14} Z" fill="#7a5a34"/>
  <path d="M${WX1 + 22} ${WY0 - 14} L${WX1 + 78} ${WY0 - 2} V${WY1 + 8} L${WX1 + 22} ${WY1 + 14} Z" fill="#6a4c2c"/>
  ${Array.from({ length: 11 }, (_, i) => { const t = (i + 0.5) / 11, y0 = WY0 - 14 + t * (WY1 - WY0 + 28), y1 = WY0 - 2 + t * (WY1 - WY0 + 10); return `<path d="M${WX0 - 24} ${y0.toFixed(1)} L${WX0 - 76} ${y1.toFixed(1)}" stroke="#4e3418" stroke-width="2" opacity="0.6"/><path d="M${WX1 + 24} ${y0.toFixed(1)} L${WX1 + 76} ${y1.toFixed(1)}" stroke="#3e2810" stroke-width="2" opacity="0.6"/>`; }).join('')}
  <!-- a potted plant on the sill -->
  <path d="M286 ${WY1 + 14} L282 ${WY1 - 10} H310 L306 ${WY1 + 14} Z" fill="#b85e36"/><rect x="280" y="${WY1 - 14}" width="32" height="6" rx="2" fill="#c8704a"/>
  ${Array.from({ length: 9 }, (_, i) => { const a = (-150 + i * 15) * Math.PI / 180; return `<path d="M296 ${WY1 - 14} Q${(296 + Math.cos(a) * 14).toFixed(1)} ${(WY1 - 14 + Math.sin(a) * 26).toFixed(1)} ${(296 + Math.cos(a) * 24).toFixed(1)} ${(WY1 - 14 + Math.sin(a) * 30).toFixed(1)}" stroke="#4e8c40" stroke-width="5" fill="none" stroke-linecap="round"/>`; }).join('')}
  <!-- sunlight streaming in: a soft shaft from the window down to the floor -->
  <path d="M${WX0} ${WY0} L${WX1} ${WY0} L470 470 L250 512 Z" fill="url(#beam)"/>
  <!-- the window's bright shape thrown on the floor, crossed by the frame's shadow -->
  <g opacity="0.75">
    <path d="M244 420 L368 412 L448 482 L292 494 Z" fill="#fff0c4"/>
    <path d="M304 416 L310 416 L374 488 L368 488 Z" fill="#c09060" opacity="0.6"/>
    <path d="M266 452 L400 444 L404 448 L270 456 Z" fill="#c09060" opacity="0.6"/>
  </g>
  ${Array.from({ length: 40 }, () => { const t = r(), x = WX0 + 20 + t * 220 + r() * 60, y = WY0 + 40 + t * 300; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + r() * 0.9).toFixed(1)}" fill="#fff8dc" opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
  <!-- a low table with a clay jug and a cup in the sun -->
  <g transform="translate(120 452)">
    <path d="M-62 0 L62 0 L74 -14 L-50 -14 Z" fill="#a8723e"/><rect x="-62" y="0" width="124" height="8" fill="#7a4e28"/>
    <rect x="-56" y="8" width="7" height="28" fill="#6a4220"/><rect x="49" y="8" width="7" height="28" fill="#6a4220"/>
    <path d="M-18 -10 Q-34 -26 -26 -44 Q-22 -52 -14 -54 V-62 H-4 V-54 Q4 -52 8 -44 Q16 -26 0 -10 Z" fill="#c06a3c"/>
    <path d="M6 -46 Q20 -44 16 -28 Q14 -22 4 -22" stroke="#a85a30" stroke-width="4" fill="none"/>
    <path d="M-24 -40 Q-20 -50 -12 -50" stroke="#e8a070" stroke-width="2.5" fill="none" opacity="0.8"/>
    <path d="M22 -12 L24 -26 H40 L42 -12 Z" fill="#d8c8a8"/><ellipse cx="32" cy="-26" rx="8" ry="2" fill="#8a6a40"/>
  </g>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stop-color="#d8b88a"/><stop offset="0.45" stop-color="#ecd2a4"/><stop offset="1" stop-color="#c8a476"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8784a"/><stop offset="1" stop-color="#8a5e36"/></linearGradient>
  <linearGradient id="out" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad0f0"/><stop offset="1" stop-color="#e8f4fa"/></linearGradient>
  <radialGradient id="sunglow"><stop offset="0" stop-color="#fffbe8" stop-opacity="0.95"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#fff6d8" stop-opacity="0.5"/><stop offset="0.6" stop-color="#fff6d8" stop-opacity="0.18"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0.05"/></linearGradient>` });
