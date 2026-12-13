import { frame, glow, S, C } from './common.mjs';
// 5 Al-Ma'idah: a table spread with bread and fruit under a soft light from above.
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#beam)"/>
  <path d="M206 0 L306 0 L420 330 L92 330 Z" fill="#fff3d2" fill-opacity="0.08"/>
  <!-- the table -->
  <ellipse cx="${C}" cy="352" rx="210" ry="58" fill="#5b3a20"/>
  <ellipse cx="${C}" cy="340" rx="210" ry="58" fill="url(#cloth)"/>
  <path d="M46 340 Q60 396 ${C} 404 Q452 396 466 340" fill="none" stroke="#d6b26a" stroke-opacity="0.7" stroke-width="2.5"/>
  <path d="M120 386 L110 470 M392 386 L402 470 M${C} 404 L${C} 486" stroke="#4a3020" stroke-width="12" stroke-linecap="round"/>
  <!-- the food -->
  <ellipse cx="${C}" cy="334" rx="76" ry="20" fill="#c9a25a"/><ellipse cx="${C}" cy="330" rx="68" ry="16" fill="#e8d3a0"/>
  <g transform="translate(${C} 316)">
    <ellipse cx="-22" cy="0" rx="34" ry="16" fill="#c98a42"/><path d="M-44 -4 Q-22 -12 0 -4 M-40 4 Q-22 -4 -4 4" stroke="#a96d2e" stroke-width="2" fill="none"/>
    <ellipse cx="26" cy="4" rx="28" ry="13" fill="#d99c52"/><path d="M8 2 Q26 -6 44 2" stroke="#a96d2e" stroke-width="2" fill="none"/>
  </g>
  <g transform="translate(150 330)"><ellipse cx="0" cy="8" rx="40" ry="11" fill="#c9a25a"/>
    <circle cx="-16" cy="-4" r="12" fill="#c84a3a"/><circle cx="6" cy="-8" r="12" fill="#e8a33b"/><circle cx="22" cy="0" r="10" fill="#b8333a"/></g>
  <g transform="translate(362 330)"><ellipse cx="0" cy="8" rx="40" ry="11" fill="#c9a25a"/>
    ${[[-14, -2], [-4, -10], [6, -2], [16, -8], [-8, 4], [4, 4], [14, 2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#6e2f7a"/>`).join('')}
    <circle cx="-22" cy="0" r="6" fill="#8a4a2a"/><circle cx="24" cy="2" r="6" fill="#8a4a2a"/></g>
  <circle cx="${C}" cy="60" r="70" fill="url(#top)"/>
`, { defs: `
  ${glow('beam', 0.5, 0.0, 0.85, '#ffe2a6', 0.45)}
  ${glow('top', 0.5, 0.5, 0.5, '#fff6dc', 0.7)}
  <linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7ecd2"/><stop offset="1" stop-color="#dcc79c"/></linearGradient>` });
