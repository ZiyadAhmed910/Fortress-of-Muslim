import { frame, glow, archPath, S, C } from './common.mjs';
// 3 Aal-i-Imran: a prayer niche (mihrab) with winter fruit beside it in a quiet sanctuary (3:37).
export default () => frame(`
  <path d="M0 0 H${S} V420 H0 Z" fill="#0a3a2f" fill-opacity="0.6"/>
  <rect width="${S}" height="${S}" fill="url(#halo)"/>
  <!-- the mihrab: a frame of gold bands round a deep niche -->
  <rect x="128" y="96" width="256" height="324" fill="#0c4537" stroke="#d6b26a" stroke-opacity="0.7" stroke-width="2.5"/>
  <rect x="140" y="108" width="232" height="312" fill="none" stroke="#d6b26a" stroke-opacity="0.35" stroke-width="1.2"/>
  <path d="${archPath(168, 344, 420, 236, 128)}" fill="url(#niche)"/>
  <path d="${archPath(168, 344, 420, 236, 128)}" fill="none" stroke="#d6b26a" stroke-opacity="0.85" stroke-width="2.5"/>
  <path d="${archPath(184, 328, 420, 244, 150)}" fill="none" stroke="#d6b26a" stroke-opacity="0.3" stroke-width="1"/>
  <g fill="#d6b26a" fill-opacity="0.55">${[150, 362].map((x) => `<circle cx="${x}" cy="124" r="4"/>`).join('')}</g>
  <!-- the hanging lamp -->
  <line x1="${C}" y1="150" x2="${C}" y2="196" stroke="#a88346" stroke-width="1.6"/>
  <path d="M${C - 18} 206 Q${C} 188 ${C + 18} 206 L${C + 10} 232 Q${C} 240 ${C - 10} 232 Z" fill="#ffd98a"/>
  <circle cx="${C}" cy="214" r="34" fill="url(#lamp)"/>
  <!-- the floor -->
  <path d="M0 420 H${S} V${S} H0 Z" fill="#0b3b30"/>
  <path d="M120 420 H392 L430 512 H82 Z" fill="#7a2f2a" fill-opacity="0.85"/>
  <path d="M136 432 H376 L404 500 H108 Z" fill="none" stroke="#d6b26a" stroke-opacity="0.45" stroke-width="1.6"/>
  <!-- the bowl of fruit beside the niche -->
  <g transform="translate(${C} 404)">
    <circle cx="-26" cy="-8" r="13" fill="#b8333a"/><circle cx="-22" cy="-21" r="2.5" fill="#6b1d22"/>
    <circle cx="2" cy="-14" r="14" fill="#e8a33b"/><circle cx="24" cy="-8" r="12" fill="#c84a3a"/>
    ${[[-8, -2], [0, 2], [8, -2], [-4, 6], [4, 6]].map(([x, y]) => `<circle cx="${x + 40}" cy="${y - 4}" r="4" fill="#7b3f88"/>`).join('')}
    <path d="M-48 -2 H62 Q56 20 8 22 Q-42 20 -48 -2 Z" fill="#c9a25a"/>
    <path d="M-48 -2 H62" stroke="#f3dca6" stroke-width="2"/>
  </g>
`, { defs: `
  ${glow('halo', 0.5, 0.42, 0.55, '#ffe2a6', 0.35)}
  ${glow('lamp', 0.5, 0.5, 0.5, '#fff0c4', 0.8)}
  <linearGradient id="niche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#155e4a"/><stop offset="1" stop-color="#0a3a2f"/></linearGradient>` });
