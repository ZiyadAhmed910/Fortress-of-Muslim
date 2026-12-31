import { frame, glow, grad, receding, rng, shadow, S } from './parts.mjs';
// Putting on a garment: a robe on its peg beside a shelf of folded clothes.
const r = rng(2);
const fold = (x, y, w, h, c, d) => `<path d="M${x + 5} ${y} H${x + w - 5} Q${x + w + 3} ${y + h / 2} ${x + w - 5} ${y + h} H${x + 5} Q${x - 3} ${y + h / 2} ${x + 5} ${y} Z" fill="${c}"/><path d="M${x + 3} ${y + h * 0.52} H${x + w - 10}" stroke="${d}" stroke-width="2" fill="none"/><path d="M${x + 5} ${y + h - 1} H${x + w - 5}" stroke="${d}" stroke-width="1.6"/>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/><circle cx="120" cy="60" r="330" fill="url(#light)"/>
  <rect y="420" width="${S}" height="8" fill="#c7a877"/><rect y="428" width="${S}" height="90" fill="url(#floor)"/>${receding(428, '#7a5433', { rows: [446, 474], width: 1.2 })}
  <!-- rail with pegs -->
  <rect x="50" y="86" width="196" height="16" rx="4" fill="#8a5c36"/><rect x="50" y="86" width="196" height="5" rx="2" fill="#a97548"/>
  ${[84, 148, 212].map((x) => `<path d="M${x} 96 V112" stroke="#5e3c22" stroke-width="7" stroke-linecap="round"/><circle cx="${x}" cy="112" r="6" fill="#b98350"/>`).join('')}
  <!-- the robe, hung from the middle peg on a wooden hanger -->
  <path d="M116 158 Q148 140 180 158 Q208 168 226 200 L236 296 Q226 304 212 300 L200 236 L212 412 Q148 426 84 412 L96 236 L84 300 Q70 304 60 296 L70 200 Q88 168 116 158 Z" fill="#000" fill-opacity="0.12" transform="translate(9 7)"/>
  <path d="M148 116 V134 Q148 140 154 142" stroke="#4a4a4a" stroke-width="3" fill="none"/><path d="M106 162 Q148 126 190 162" stroke="#8a5c36" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M116 152 Q130 146 136 146 L148 158 L160 146 Q166 146 180 152 Q208 164 226 200 L236 296 Q226 304 212 300 L200 236 L212 412 Q148 424 84 412 L96 236 L84 300 Q70 304 60 296 L70 200 Q88 164 116 152 Z" fill="url(#robe)"/>
  <path d="M136 146 L148 158 L160 146 L156 143 Q148 148 140 143 Z" fill="#d9d2c4"/>
  <path d="M148 158 V262" stroke="#c9bfae" stroke-width="2"/>${[176, 198, 220, 242].map((y) => `<circle cx="148" cy="${y}" r="2.6" fill="#b98f3e"/>`).join('')}
  <path d="M136 146 L144 164 V250 H152 V164 L160 146" stroke="#b98f3e" stroke-width="1.6" fill="none" opacity="0.8"/>
  <path d="M96 236 L98 200 M200 236 L198 200 M112 300 Q108 360 104 410 M130 290 Q128 360 126 416 M170 290 Q172 360 172 416 M186 300 Q190 360 194 410" stroke="#cfc6b6" stroke-width="2" fill="none"/>
  <path d="M61 288 Q72 296 85 292 M235 288 Q224 296 211 292" stroke="#b98f3e" stroke-width="2.4" fill="none"/>
  <!-- the cupboard with folded clothes -->
  ${shadow(382, 436, 116, 10, 0.3)}
  <rect x="284" y="120" width="192" height="314" rx="4" fill="url(#wood)"/><rect x="296" y="132" width="168" height="290" fill="#5a3a22"/>
  <rect x="276" y="108" width="208" height="14" rx="3" fill="#a87348"/><path d="M286 434 V446 M474 434 V446" stroke="#5a3a22" stroke-width="12"/>
  ${[[222, 0], [316, 0], [410, 0]].map(([y]) => `<rect x="296" y="${y}" width="168" height="10" fill="#a87348"/><rect x="296" y="${y + 10}" width="168" height="6" fill="#000" fill-opacity="0.2"/>`).join('')}
  ${fold(306, 200, 74, 22, '#2f7466', '#1f5449')}${fold(308, 180, 70, 20, '#4a9582', '#2f7466')}${fold(311, 162, 64, 18, '#e7d5ae', '#c1a878')}
  ${fold(390, 202, 66, 20, '#8a3f4a', '#642a34')}${fold(393, 184, 60, 18, '#b9606a', '#8a3f4a')}
  ${fold(306, 294, 66, 22, '#46608f', '#2f446c')}${fold(308, 274, 62, 20, '#7f97bf', '#5a739e')}
  ${fold(384, 296, 72, 20, '#e7d5ae', '#c1a878')}${fold(386, 278, 68, 18, '#f3ead6', '#cfc0a0')}${fold(389, 260, 62, 18, '#c98a4a', '#9c6530')}
  <!-- a basket and a rolled prayer mat below -->
  <path d="M306 352 H374 L368 408 H312 Z" fill="#c79a5c"/><path d="M304 346 H376 V356 H304 Z" fill="#a87b42"/>${[366, 378, 390, 400].map((y) => `<path d="M308 ${y} H372" stroke="#9a6f3a" stroke-width="2" stroke-dasharray="6 4"/>`).join('')}
  <path d="M310 346 Q322 330 338 340 Q352 328 370 346 Z" fill="#dfe6e2"/>
  <rect x="388" y="376" width="70" height="32" rx="4" fill="#8f2f3a"/><path d="M388 382 H458 M388 402 H458" stroke="#e0b45c" stroke-width="2.4"/><circle cx="392" cy="392" r="16" fill="#a93d49"/><path d="M392 392 m-9 0 a9 9 0 1 1 9 9 m-4 -9 a4 4 0 1 1 4 4" stroke="#e0b45c" stroke-width="2" fill="none"/>
`, { sky: ['#e8d3a8', '#e8d3a8', '#e8d3a8'], lattice: false, defs: `
  ${glow('light', 0.5, 0.5, 0.5, '#fff6da', 0.7)}
  ${grad('wall', [[0, '#e9d5ad'], [1, '#d9bd8b']])}${grad('floor', [[0, '#a57547'], [1, '#7a5230']])}${grad('wood', [[0, '#9a663b'], [1, '#754a29']])}
  ${grad('robe', [[0, '#fbf7ee'], [1, '#e6ddcd']])}` });
