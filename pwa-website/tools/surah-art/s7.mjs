import { frame, glow, ridgePath, S, C } from './common.mjs';
// 7 Al-A'raf: a high wall between two lands, one lit and green, the other in shade.
const stones = (x0, x1, y0, y1) => {
  const out = [];
  for (let y = y0, row = 0; y < y1; y += 18, row += 1) {
    out.push(`<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/>`);
    for (let x = x0 + (row % 2 ? 14 : 0); x < x1; x += 28) out.push(`<line x1="${x}" y1="${y}" x2="${x}" y2="${Math.min(y + 18, y1)}"/>`);
  }
  return out.join('');
};
export default () => frame(`
  <!-- left: the lit land -->
  <rect x="0" width="${C}" height="${S}" fill="url(#lit)"/>
  <circle cx="130" cy="110" r="80" fill="url(#sunGlow)"/><circle cx="130" cy="110" r="22" fill="#fffbe8"/>
  <path d="M-20 330 Q60 300 150 320 Q210 334 ${C} 322 V${S} H-20 Z" fill="#6aaa5e"/>
  <path d="M-20 380 Q80 356 ${C} 372 V${S} H-20 Z" fill="#4c9450"/>
  ${[[40, 340], [100, 330], [170, 344], [70, 400], [150, 396]].map(([x, y]) => `<circle cx="${x}" cy="${y - 16}" r="16" fill="#2f7a3f"/><circle cx="${x + 8}" cy="${y - 24}" r="11" fill="#45925a"/><rect x="${x - 2}" y="${y - 4}" width="4" height="10" fill="#5a3e26"/>`).join('')}
  <path d="M30 470 Q120 440 ${C - 30} 470" stroke="#9fe0ef" stroke-width="5" fill="none" stroke-opacity="0.8"/>
  ${[[60, 450], [110, 480], [190, 440], [30, 500]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff6c4"/>`).join('')}
  <!-- right: the land in shade -->
  <rect x="${C}" width="${C}" height="${S}" fill="url(#dark)"/>
  <circle cx="420" cy="420" r="160" fill="url(#ember)"/>
  <path d="${ridgePath(330, [[14, 0.03], [8, 0.07]], 3, 6)}" fill="#2c2a30" clip-path="url(#right)"/>
  <path d="M${C} 396 Q360 376 532 392 V${S} H${C} Z" fill="#1b1a1f"/>
  ${[[340, 392, 1], [450, 384, 1.2], [400, 452, 0.9]].map(([x, y, k]) => `<g stroke="#0e0d12" stroke-width="${3 * k}" fill="none" stroke-linecap="round">
    <path d="M${x} ${y} L${x + 2 * k} ${y - 46 * k}"/><path d="M${x + 1 * k} ${y - 24 * k} L${x - 18 * k} ${y - 44 * k} L${x - 24 * k} ${y - 56 * k}"/>
    <path d="M${x + 2 * k} ${y - 34 * k} L${x + 20 * k} ${y - 52 * k}"/><path d="M${x + 2 * k} ${y - 46 * k} L${x - 6 * k} ${y - 62 * k}"/></g>`).join('')}
  ${[[300, 470], [360, 492], [470, 470], [420, 500]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="6" fill="#2a282e"/>`).join('')}
  <!-- the high wall between them, its top a walkway with a lookout -->
  <path d="M206 ${S} V150 H306 V${S} Z" fill="url(#wall)"/>
  <g stroke="#7a6446" stroke-opacity="0.55" stroke-width="1.2">${stones(206, 306, 150, S)}</g>
  <g fill="#b39770">${[206, 230, 254, 278].map((x) => `<rect x="${x}" y="134" width="14" height="18"/>`).join('')}</g>
  <path d="M232 150 V110 A24 24 0 0 1 280 110 V150 Z" fill="#b39770"/>
  <path d="M244 150 V118 A12 12 0 0 1 268 118 V150 Z" fill="#ffe6a8"/>
  <rect x="${C}" y="150" width="50" height="${S - 150}" fill="#000" fill-opacity="0.32"/>
  <rect x="206" y="150" width="14" height="${S - 150}" fill="#fff1cf" fill-opacity="0.18"/>
`, { lattice: false, defs: `
  <linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0d6"/><stop offset="0.6" stop-color="#f6e7b4"/><stop offset="1" stop-color="#f6e7b4"/></linearGradient>
  <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1b2a"/><stop offset="1" stop-color="#3a2a26"/></linearGradient>
  <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9bf92"/><stop offset="1" stop-color="#a68a62"/></linearGradient>
  ${glow('ember', 0.5, 0.5, 0.5, '#8a3a2a', 0.35)}
  ${glow('sunGlow', 0.5, 0.5, 0.5, '#fff6d8', 0.95)}
  <clipPath id="right"><rect x="${C}" width="${C}" height="${S}"/></clipPath>` });
