import { frame, glow, archPath, S, C } from './common.mjs';
// 4 An-Nisa: a family home's inner courtyard at dusk, lamps lit under its arches, a lemon tree.
const FLOOR = 372;
const VP = { x: C, y: 250 };
// Floor tiles in perspective: lines to a vanishing point, rows closing up toward the back wall.
const floorLines = () => {
  const out = [];
  for (let i = -10; i <= 10; i += 1) {
    const xb = C + i * 56;
    const t = (FLOOR - VP.y) / (S + 40 - VP.y);
    out.push(`<line x1="${VP.x + (xb - VP.x) * t}" y1="${FLOOR}" x2="${xb}" y2="${S + 40}"/>`);
  }
  for (let k = 1; k <= 7; k += 1) {
    const y = FLOOR + (S - FLOOR) * ((k / 7) ** 1.7);
    out.push(`<line x1="0" y1="${y.toFixed(1)}" x2="${S}" y2="${y.toFixed(1)}"/>`);
  }
  return out.join('');
};
// A lantern hanging in an arch: chain, a pierced brass body and its glow.
const lantern = (x, y) => `
  <circle cx="${x}" cy="${y + 26}" r="46" fill="url(#lampGlow)"/>
  <line x1="${x}" y1="${y - 26}" x2="${x}" y2="${y + 8}" stroke="#8a6a3a" stroke-width="1.4"/>
  <path d="M${x - 7} ${y + 8} L${x + 7} ${y + 8} L${x + 11} ${y + 20} L${x + 8} ${y + 40} L${x - 8} ${y + 40} L${x - 11} ${y + 20} Z" fill="#ffd98a"/>
  <path d="M${x - 7} ${y + 8} L${x + 7} ${y + 8} L${x + 11} ${y + 20} L${x + 8} ${y + 40} L${x - 8} ${y + 40} L${x - 11} ${y + 20} Z" fill="none" stroke="#8a5f2a" stroke-width="1.4"/>
  <line x1="${x}" y1="${y + 10}" x2="${x}" y2="${y + 40}" stroke="#8a5f2a" stroke-width="1"/>
  <path d="M${x - 9} ${y + 40} L${x} ${y + 48} L${x + 9} ${y + 40}" fill="#8a5f2a"/>`;
// An upper window screened by a mashrabiya lattice, lit from inside.
const screen = (x, y, w, h) => `
  <rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="2" fill="#6b4524"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#win)"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#lattice2)"/>
  <rect x="${x - 8}" y="${y + h + 4}" width="${w + 16}" height="5" fill="#6b4524"/>`;
const tree = (x, y) => `<g transform="translate(${x} ${y})">
  <path d="M-30 -12 H30 L24 38 H-24 Z" fill="url(#pot)"/><rect x="-34" y="-18" width="68" height="10" rx="3" fill="#c98a5a"/>
  <path d="M-3 -16 Q-7 -60 -2 -92 M2 -16 Q6 -52 12 -80" stroke="#4a3320" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="0" cy="-112" rx="50" ry="40" fill="#1f5236"/>
  <ellipse cx="-22" cy="-96" rx="30" ry="22" fill="#2a6a45"/><ellipse cx="24" cy="-102" rx="30" ry="24" fill="#245d3d"/>
  <ellipse cx="4" cy="-134" rx="30" ry="22" fill="#2f7450"/><ellipse cx="-14" cy="-122" rx="18" ry="12" fill="#3b8559"/>
  ${[[-26, -110], [18, -122], [-4, -94], [30, -96], [-34, -128], [10, -146], [-14, -140], [36, -116], [2, -112]].map(([fx, fy]) => `<ellipse cx="${fx}" cy="${fy}" rx="5.6" ry="4.6" fill="#f2cf3a"/><circle cx="${fx - 1.6}" cy="${fy - 1.6}" r="1.4" fill="#fff6c4"/>`).join('')}
</g>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#dusk)"/>
  ${[[86, 36, 1.6], [196, 22, 1.2], [330, 30, 1.4], [440, 54, 1.2], [60, 70, 1]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#fff6dc"/>`).join('')}
  <path d="M404 40 A22 22 0 1 0 426 70 A17 17 0 1 1 404 40 Z" fill="#fff1cf"/>
  <!-- the house, two storeys round the courtyard -->
  <rect x="0" y="96" width="${S}" height="${FLOOR - 96}" fill="url(#stone)"/>
  <g fill="#b89268">${Array.from({ length: 17 }, (_, i) => `<rect x="${i * 32}" y="86" width="20" height="12"/>`).join('')}</g>
  <rect x="0" y="96" width="${S}" height="6" fill="#9c7a52"/>
  <rect x="0" y="200" width="${S}" height="8" fill="#9c7a52"/>
  <rect x="0" y="96" width="${S}" height="${FLOOR - 96}" fill="url(#duskShade)"/>
  ${screen(64, 122, 64, 62)}${screen(224, 118, 64, 66)}${screen(384, 122, 64, 62)}
  <!-- the arcade: three pointed arches, lamps lit inside -->
  ${[[40, 168], [180, 332], [344, 472]].map(([x0, x1]) => `<path d="${archPath(x0, x1, FLOOR, 272, 222)}" fill="url(#arcade)"/><path d="${archPath(x0, x1, FLOOR, 272, 222)}" fill="none" stroke="#7b5a36" stroke-width="5"/><path d="${archPath(x0 + 8, x1 - 8, FLOOR, 276, 232)}" fill="none" stroke="#e2c48e" stroke-opacity="0.45" stroke-width="1.4"/>`).join('')}
  ${lantern(104, 256)}${lantern(256, 252)}${lantern(408, 256)}
  <!-- the floor -->
  <path d="M0 ${FLOOR} H${S} V${S} H0 Z" fill="url(#floor)"/>
  <g stroke="#7d5f3e" stroke-opacity="0.55" stroke-width="1.2">${floorLines()}</g>
  <path d="M0 ${FLOOR} H${S} V${S} H0 Z" fill="url(#spill)"/>
  <!-- the fountain in the middle of the courtyard -->
  <g transform="translate(${C} 450)">
    <ellipse cx="0" cy="10" rx="92" ry="22" fill="#5c4630"/>
    <ellipse cx="0" cy="0" rx="92" ry="22" fill="#d9c09a"/>
    <ellipse cx="0" cy="0" rx="80" ry="16" fill="url(#pool)"/>
    <path d="M-10 -4 L-6 -40 H6 L10 -4 Z" fill="#cdb48c"/><ellipse cx="0" cy="-40" rx="22" ry="6" fill="#d9c09a"/>
    <path d="M0 -46 Q-14 -62 -26 -40 M0 -46 Q14 -62 26 -40" stroke="#dff4f7" stroke-opacity="0.8" stroke-width="2" fill="none"/>
    <ellipse cx="-20" cy="2" rx="18" ry="3" fill="#fff1cf" fill-opacity="0.45"/>
  </g>
  ${tree(78, 468)}
  <g transform="translate(438 476)"><path d="M-18 -8 H18 L14 26 H-14 Z" fill="url(#pot)"/>
    <path d="M0 -8 Q-24 -40 -30 -58 M0 -8 Q-6 -46 -4 -66 M0 -8 Q14 -44 26 -56 M0 -8 Q20 -30 34 -34" stroke="#2f7450" stroke-width="6" fill="none" stroke-linecap="round"/></g>
`, { sky: ['#131b3f', '#3d3566', '#c9806a'], lattice: false, defs: `
  ${glow('dusk', 0.5, 0.3, 0.6, '#f4b06a', 0.25)}
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#ffd98a', 0.8)}
  <linearGradient id="duskShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2350" stop-opacity="0.45"/><stop offset="1" stop-color="#2b2350" stop-opacity="0.12"/></linearGradient>
  ${glow('spill', 0.5, 0.0, 0.8, '#ffd98a', 0.3)}
  <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9946a"/><stop offset="1" stop-color="#d8bb8c"/></linearGradient>
  <linearGradient id="arcade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a22"/><stop offset="0.6" stop-color="#5a3e2a"/><stop offset="1" stop-color="#8a5f3a"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c2a47a"/><stop offset="1" stop-color="#8a6a46"/></linearGradient>
  <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0c4"/><stop offset="1" stop-color="#f3b85a"/></linearGradient>
  <linearGradient id="pot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c4e34"/><stop offset="1" stop-color="#c46a48"/></linearGradient>
  <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb3c2"/><stop offset="1" stop-color="#2f6f86"/></linearGradient>
  <pattern id="lattice2" width="10" height="10" patternUnits="userSpaceOnUse">
    <path d="M5 0 L10 5 L5 10 L0 5 Z" fill="none" stroke="#6b4524" stroke-width="1.6"/>
  </pattern>` });
