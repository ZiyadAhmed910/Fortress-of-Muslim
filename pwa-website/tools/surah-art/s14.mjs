import { frame, glow, ridgePath, S, C } from './common.mjs';
// 14 Ibrahim: a barren valley between mountains, a small spring, the first stones of a house (14:37).
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sun)"/>
  <!-- the mountains closing the valley in on both sides -->
  <path d="M-20 360 L40 210 L100 180 L150 240 L210 330 L240 ${S} H-20 Z" fill="#7a5a44"/>
  <path d="M532 360 L470 200 L410 170 L360 240 L300 330 L272 ${S} H532 Z" fill="#6e4f3c"/>
  <path d="M40 210 L100 180 L90 260 L60 330 Z M470 200 L410 170 L420 260 L452 330 Z" fill="#000" fill-opacity="0.15"/>
  <path d="M-20 300 L60 270 L130 300 L190 360 L220 ${S} H-20 Z" fill="#94704f"/>
  <path d="M532 300 L450 266 L380 300 L322 360 L292 ${S} H532 Z" fill="#87654a"/>
  <!-- the valley floor -->
  <path d="M150 360 Q${C} 340 362 360 L420 ${S} H92 Z" fill="url(#floor)"/>
  <!-- the first course of stones, set square -->
  <g transform="translate(${C} 392)">
    <path d="M-60 20 L-34 0 H34 L60 20 Z" fill="#5a4636" fill-opacity="0.35"/>
    ${[[-56, 16, 22], [-32, 16, 20], [-10, 16, 22], [14, 16, 20], [36, 16, 20], [-46, 4, 20], [-24, 4, 22], [0, 4, 20], [22, 4, 22], [-34, -8, 20], [-12, -8, 22], [12, -8, 20]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="11" rx="1.5" fill="#c9b08a" stroke="#7a6248" stroke-width="1"/>`).join('')}
    <rect x="-12" y="-8" width="22" height="11" rx="1.5" fill="#b39672" stroke="#7a6248" stroke-width="1"/>
  </g>
  <!-- the spring welling up and running toward us -->
  <ellipse cx="200" cy="448" rx="34" ry="9" fill="url(#pool)"/>
  <path d="M206 452 C230 470 190 480 216 500 L236 512" stroke="#9fd6e8" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M192 444 q4 -8 8 0 M204 442 q4 -10 8 0" stroke="#e8f8ff" stroke-width="1.6" fill="none"/>
  ${[[176, 438], [226, 436], [168, 452]].map(([x, y]) => `<path d="M${x} ${y} q-2 -8 0 -12 M${x} ${y} q3 -6 6 -9" stroke="#6f8f4a" stroke-width="1.6" fill="none"/>`).join('')}
  ${[[300, 470], [130, 486], [350, 494], [260, 500]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="4" fill="#8a6a4e"/>`).join('')}
`, { sky: ['#9cc3d0', '#f0dcb0', '#f2b07a'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.55, 0.5, '#fff1c4', 0.9)}
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b88a"/><stop offset="1" stop-color="#a5825c"/></linearGradient>
  <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f2f8"/><stop offset="1" stop-color="#5fa8c0"/></linearGradient>` });
