import { frame, glow, palm, bush, ridgePath, S, C } from './common.mjs';
// 6 Al-An'am: gardens of date palms, olives and pomegranates in golden afternoon light (6:99, 6:141).
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sun)"/>
  <circle cx="150" cy="150" r="34" fill="#fff4d0" fill-opacity="0.9"/>
  <path d="${ridgePath(300, [[10, 0.014], [6, 0.04]], 2)}" fill="#a9b77c" fill-opacity="0.7"/>
  ${[60, 110, 400, 450].map((x, i) => palm(x, 318, 80 + (i % 2) * 14, (i % 2 ? 6 : -6), '#5a7d4a', '#7a6248', false)).join('')}
  <path d="${ridgePath(330, [[8, 0.012], [4, 0.05]], 4)}" fill="#7f9a55"/>
  <!-- terraces of olives and pomegranates -->
  ${[40, 120, 200, 300, 380, 470].map((x, i) => bush(x, 350 + (i % 2) * 6, 0.6, { leaf: ['#5d7a4a', '#6d8b55', '#7c9a5e'] })).join('')}
  <path d="${ridgePath(372, [[6, 0.01], [3, 0.06]], 6)}" fill="#5e8a45"/>
  <path d="M0 386 H${S}" stroke="#c9b27a" stroke-opacity="0.6" stroke-width="2"/>
  ${bush(110, 448, 1.15, { fruit: '#c8323a', leaf: ['#2f5e33', '#3b7040', '#4a804a'] })}
  ${bush(404, 452, 1.05, { leaf: ['#56705a', '#687f66', '#7a9174'], fruit: '#3b3f2a' })}
  ${palm(C, 470, 220, 10, '#2f6b3f', '#6b4a2c', true)}
  ${palm(196, 470, 168, -14, '#2a5e38', '#5e4128', true)}
  ${palm(320, 476, 150, 16, '#33713f', '#6b4a2c', false)}
  <path d="M0 448 Q${C} 430 ${S} 448 V${S} H0 Z" fill="url(#ground)"/>
  <path d="M190 512 Q236 470 ${C} 448 Q276 470 322 512 Z" fill="#d9c08a" fill-opacity="0.55"/>
  <path d="M60 470 Q160 462 200 480 M320 482 Q380 466 470 476" stroke="#8fc9d8" stroke-opacity="0.55" stroke-width="3" fill="none"/>
`, { sky: ['#6fa6a0', '#d6d79c', '#f3c47a'], lattice: false, defs: `
  ${glow('sun', 0.3, 0.3, 0.6, '#fff1c4', 0.8)}
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7a3c"/><stop offset="1" stop-color="#1c4a28"/></linearGradient>` });
