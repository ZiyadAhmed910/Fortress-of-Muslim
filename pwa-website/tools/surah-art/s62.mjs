import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 62 Al-Jumu'ah: a mosque at midday, its great doors standing open for Friday prayer, seen straight on.
const r = rng(620);
const minaret = (x) => `<rect x="${x - 12}" y="140" width="24" height="230" fill="#f2ead8"/><rect x="${x - 12}" y="140" width="8" height="230" fill="#dcd2bc"/>
  <rect x="${x - 18}" y="200" width="36" height="8" fill="#e2d8c2"/><path d="M${x - 18} 208 h36 l-6 8 h-24 Z" fill="#cfc4ac"/>
  <rect x="${x - 10}" y="104" width="20" height="38" fill="#f6eedc"/><rect x="${x - 14}" y="100" width="28" height="6" fill="#e2d8c2"/>
  <path d="M${x - 10} 100 Q${x - 10} 78 ${x} 66 Q${x + 10} 78 ${x + 10} 100 Z" fill="#3a8a74"/>
  <path d="M${x} 66 V54" stroke="#d8b050" stroke-width="2"/><path d="M${x + 3} 48 a5 5 0 1 0 0 8 a4 4 0 1 1 0 -8" fill="#d8b050"/>
  ${[160, 240, 300].map((y) => `<path d="M${x - 4} ${y + 14} V${y + 4} Q${x} ${y} ${x + 4} ${y + 4} V${y + 14} Z" fill="#5a6a70"/>`).join('')}`;
export default () => frame(`
  <circle cx="${C}" cy="30" r="200" fill="url(#sun)"/>
  <!-- courtyard paving -->
  <path d="M-20 400 H532 V532 H-20 Z" fill="#e6dcc6"/>
  <g stroke="#cfc2a6" stroke-width="1.4">${Array.from({ length: 9 }, (_, i) => `<line x1="${C + (i - 4) * 50}" y1="400" x2="${C + (i - 4) * 150}" y2="532"/>`).join('')}${[420, 448, 484].map((y) => `<line x1="-20" y1="${y}" x2="532" y2="${y}"/>`).join('')}</g>
  ${minaret(70)}${minaret(442)}
  <!-- main dome on its drum -->
  <rect x="176" y="176" width="160" height="40" fill="#efe6d2"/>
  ${Array.from({ length: 7 }, (_, i) => `<path d="M${190 + i * 22} 208 V194 Q${194 + i * 22} 186 ${198 + i * 22} 194 V208 Z" fill="#5a6a70"/>`).join('')}
  <path d="M170 178 Q168 100 ${C} 84 Q344 100 342 178 Z" fill="url(#dome)"/>
  <path d="M${C} 84 V68" stroke="#d8b050" stroke-width="3"/><path d="M${C + 4} 58 a7 7 0 1 0 0 12 a5.6 5.6 0 1 1 0 -12" fill="#d8b050"/>
  <!-- prayer hall facade -->
  <rect x="96" y="214" width="320" height="186" fill="#f4ecda"/>
  <rect x="96" y="214" width="320" height="14" fill="#e2d6bc"/>
  ${Array.from({ length: 20 }, (_, i) => `<path d="M${98 + i * 16} 214 l6 -10 l6 10 Z" fill="#e8dec6"/>`).join('')}
  <!-- side arches -->
  ${[130, 382].map((x) => `<path d="${archPath(x - 26, x + 26, 360, 290, 262)}" fill="#3e5560"/><path d="${archPath(x - 26, x + 26, 360, 290, 262)}" fill="none" stroke="#d8c8a6" stroke-width="4"/>
    ${[x - 12, x, x + 12].map((wx) => `<line x1="${wx}" y1="276" x2="${wx}" y2="360" stroke="#2e4048" stroke-width="2"/>`).join('')}`).join('')}
  <!-- the great doorway, framed in a tall pointed portal with tile border -->
  <rect x="176" y="236" width="160" height="164" fill="#3a8a74"/>
  <g fill="#f2d890">${Array.from({ length: 12 }, (_, i) => `<circle cx="${184 + (i % 2) * 144}" cy="${248 + Math.floor(i / 2) * 26}" r="3"/>`).join('')}</g>
  <path d="${archPath(196, 316, 400, 300, 248)}" fill="#fff2c8"/>
  <path d="${archPath(196, 316, 400, 300, 248)}" fill="url(#inside)"/>
  <!-- inside: rows of carpet and the mihrab glowing at the back -->
  <path d="M206 400 L236 340 H276 L306 400 Z" fill="#b84a3a"/>
  ${[352, 366, 382].map((y, i) => `<line x1="${236 - (y - 340) * 0.5}" y1="${y}" x2="${276 + (y - 340) * 0.5}" y2="${y}" stroke="#e8b84a" stroke-width="1.6"/>`).join('')}
  <path d="${archPath(244, 268, 340, 316, 302)}" fill="#e2b45a"/>
  <!-- the two door leaves swung open -->
  <path d="M196 400 V300 L180 296 V404 Z" fill="#7a4a24"/><path d="M316 400 V300 L332 296 V404 Z" fill="#7a4a24"/>
  ${[310, 340, 370].map((y) => `<path d="M182 ${y} L194 ${y + 2} M318 ${y + 2} L330 ${y}" stroke="#d8b050" stroke-width="2"/>`).join('')}
  <path d="${archPath(196, 316, 400, 300, 248)}" fill="none" stroke="#f2d890" stroke-width="4"/>
  <!-- steps up to the door -->
  <rect x="168" y="400" width="176" height="10" fill="#d6caae"/><rect x="156" y="410" width="200" height="10" fill="#cbbea0"/>
`, { sky: ['#4a9ad8', '#86c0ec', '#d4ecf8'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#ffffff', 0.5)}
  <linearGradient id="dome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2e7a66"/><stop offset="0.45" stop-color="#4aa88c"/><stop offset="1" stop-color="#2a6a58"/></linearGradient>
  <linearGradient id="inside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8d2a2"/><stop offset="1" stop-color="#c8a670"/></linearGradient>` });
