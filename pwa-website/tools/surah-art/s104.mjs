import { frame, rng, S } from './common.mjs';
// 104 Al-Humazah: the one who gathers wealth and counts it, thinking it will make him
// last forever (104:2-3) — stacks of gold coins beside an hourglass whose sand runs out.
const r = rng(1040);
const TY = 380; // table front edge line
function stack(x, y, n, rx = 30, ry = 8, h = 6) {
  let g = `<ellipse cx="${x}" cy="${y + 2}" rx="${rx + 10}" ry="${ry + 3}" fill="#120806" opacity="0.5"/>`;
  for (let i = 0; i < n; i++) {
    const dx = (r() - 0.5) * 3, cy = y - i * h;
    g += `<path d="M${x - rx + dx} ${cy} v${-h} a${rx} ${ry} 0 0 0 ${rx * 2} 0 v${h} a${rx} ${ry} 0 0 1 ${-rx * 2} 0 Z" fill="url(#edge104)"/>`;
    g += Array.from({ length: 9 }, (_, k) => { const xx = x - rx + dx + 3 + k * (rx * 2 - 6) / 8; return `<path d="M${xx.toFixed(1)} ${(cy + Math.sqrt(Math.max(0, 1 - ((xx - x - dx) / rx) ** 2)) * ry - 1).toFixed(1)} v${-h + 2}" stroke="#8a5a14" stroke-width="0.7" opacity="0.55"/>`; }).join('');
    if (i === n - 1) g += `<ellipse cx="${x + dx}" cy="${cy - h}" rx="${rx}" ry="${ry}" fill="url(#face104)"/><ellipse cx="${x + dx}" cy="${cy - h}" rx="${rx - 5}" ry="${ry - 1.6}" fill="none" stroke="#b07a1c" stroke-width="1"/><ellipse cx="${x + dx}" cy="${cy - h}" rx="${rx * 0.4}" ry="${ry * 0.4}" fill="none" stroke="#c8902a" stroke-width="0.9"/><path d="M${x + dx - rx * 0.6} ${cy - h - ry * 0.3} q${rx * 0.4} ${-ry * 0.5} ${rx * 0.9} 0" stroke="#fff4c0" stroke-width="1.4" fill="none" opacity="0.8"/>`;
  }
  return g;
}
const loose = (x, y, rx, rot) => `<g transform="rotate(${rot} ${x} ${y})"><ellipse cx="${x}" cy="${y + 2}" rx="${rx}" ry="${rx * 0.3}" fill="#8a5a14"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.3}" fill="url(#face104)"/><ellipse cx="${x}" cy="${y}" rx="${rx * 0.78}" ry="${rx * 0.22}" fill="none" stroke="#b07a1c" stroke-width="0.9"/></g>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#bg104)"/>
  <g transform="translate(-64 -10) scale(1.25)">
  <!-- a dim arched niche in the wall behind -->
  <path d="M150 330 V150 Q150 70 256 60 Q362 70 362 150 V330 Z" fill="#1c100c"/>
  <path d="M164 330 V156 Q164 86 256 76 Q348 86 348 156 V330 Z" fill="#26160f"/>
  <circle cx="380" cy="170" r="220" fill="url(#lamp104)"/>
  <!-- table top and edge -->
  <path d="M-40 300 L560 300 L560 ${TY} L-40 ${TY} Z" fill="url(#top104)"/>
  ${Array.from({ length: 6 }, (_, i) => `<path d="M-40 ${310 + i * 12} C120 ${306 + i * 12} 300 ${316 + i * 12} 560 ${308 + i * 12}" stroke="#2a140a" stroke-width="1" opacity="0.35" fill="none"/>`).join('')}
  <rect x="-40" y="${TY}" width="620" height="18" fill="#3a1e10"/><rect x="-40" y="${TY}" width="620" height="3" fill="#7a4a24"/>
  <rect x="-40" y="${TY + 18}" width="620" height="${S - TY}" fill="url(#under104)"/>
  <!-- hourglass on the right: wooden frame, glass bulbs, the last of the sand running -->
  <g>
    <ellipse cx="380" cy="352" rx="62" ry="10" fill="#120806" opacity="0.55"/>
    <rect x="322" y="334" width="116" height="16" rx="3" fill="url(#wood104)"/><rect x="322" y="334" width="116" height="3" fill="#b07a44"/>
    <rect x="322" y="122" width="116" height="16" rx="3" fill="url(#wood104)"/><rect x="322" y="122" width="116" height="3" fill="#b07a44"/>
    <path d="M346 138 C346 196 372 216 376 236 C372 256 346 276 346 334 L414 334 C414 276 388 256 384 236 C388 216 414 196 414 138 Z" fill="#d8e8f0" opacity="0.16"/>
    <!-- sand left in the top bulb, nearly gone -->
    <path d="M362 200 Q380 212 398 200 C394 216 386 226 381 234 L379 234 C374 226 366 216 362 200 Z" fill="url(#sand104)"/>
    <path d="M379.3 234 L380.7 234 L380.7 312 L379.3 312 Z" fill="#e8b860"/>
    <!-- a tall heap of sand below -->
    <path d="M348 334 C352 312 366 304 380 300 C394 304 408 312 412 334 Z" fill="url(#sand104)"/>
    <path d="M362 320 Q380 302 398 320" stroke="#f8dca0" stroke-width="1.2" fill="none" opacity="0.6"/>
    <path d="M346 138 C346 196 372 216 376 236 C372 256 346 276 346 334 M414 138 C414 196 388 216 384 236 C388 256 414 276 414 334" stroke="#e8f4ff" stroke-width="1.6" fill="none" opacity="0.55"/>
    <path d="M354 150 C356 190 368 206 372 220" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.4" stroke-linecap="round"/>
    <path d="M354 320 C356 290 364 274 370 262" stroke="#ffffff" stroke-width="2.4" fill="none" opacity="0.3" stroke-linecap="round"/>
    ${[328, 426].map((x) => `<rect x="${x}" y="138" width="7" height="196" fill="url(#post104)"/>${[180, 236, 292].map((y) => `<ellipse cx="${x + 3.5}" cy="${y}" rx="5.5" ry="4" fill="#7a4a24"/>`).join('')}`).join('')}
  </g>
  <!-- coin stacks of different heights, and a few loose coins -->
  ${stack(196, 366, 16, 30, 8, 6)}
  ${stack(120, 360, 10, 28, 7.5, 6)}
  ${stack(262, 362, 7, 26, 7, 6)}
  ${loose(276, 372, 16, -6)}${loose(306, 366, 13, 8)}${loose(150, 374, 14, 4)}
  <!-- one coin leaning against a stack -->
  <g transform="rotate(-62 236 352)"><ellipse cx="236" cy="352" rx="18" ry="5" fill="#8a5a14"/><ellipse cx="237.5" cy="350" rx="18" ry="5" fill="url(#face104)"/></g>
  ${loose(80, 376, 12, -4)}${loose(100, 384, 11, 6)}${loose(66, 386, 10, -10)}
  <!-- glints -->
  ${[[196, 266], [120, 296], [262, 318], [380, 300]].map(([x, y]) => `<path d="M${x - 7} ${y} H${x + 7} M${x} ${y - 7} V${y + 7}" stroke="#fffbe0" stroke-width="1.2" opacity="0.8"/><circle cx="${x}" cy="${y}" r="3" fill="#fffbe0" opacity="0.6"/>`).join('')}
  </g>
  <rect width="${S}" height="${S}" fill="url(#vig104)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="bg104" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0e0a"/><stop offset="1" stop-color="#3a2216"/></linearGradient>
  <radialGradient id="lamp104" cx="380" cy="170" r="220" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffcf80" stop-opacity="0.28"/><stop offset="1" stop-color="#ffcf80" stop-opacity="0"/></radialGradient>
  <linearGradient id="top104" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2814"/><stop offset="1" stop-color="#6e3e1e"/></linearGradient>
  <linearGradient id="under104" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a140a"/><stop offset="1" stop-color="#120806"/></linearGradient>
  <linearGradient id="edge104" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a14"/><stop offset="0.45" stop-color="#e8b840"/><stop offset="0.7" stop-color="#ffe48a"/><stop offset="1" stop-color="#b07a1c"/></linearGradient>
  <linearGradient id="face104" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="0.5" stop-color="#f0c450"/><stop offset="1" stop-color="#c08a24"/></linearGradient>
  <linearGradient id="wood104" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5430"/><stop offset="1" stop-color="#4a2814"/></linearGradient>
  <linearGradient id="post104" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2814"/><stop offset="0.6" stop-color="#a06a3c"/><stop offset="1" stop-color="#5a321a"/></linearGradient>
  <linearGradient id="sand104" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8d48a"/><stop offset="1" stop-color="#c8904a"/></linearGradient>
  <linearGradient id="purse104" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2410"/><stop offset="0.6" stop-color="#8a4a22"/><stop offset="1" stop-color="#5a2c12"/></linearGradient>
  <radialGradient id="vig104" cx="0.5" cy="0.5" r="0.7"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>` });
