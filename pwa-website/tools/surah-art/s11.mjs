import { frame, glow, ridgePath, S, C } from './common.mjs';
// 11 Hud: the ark come to rest on the mountain as the flood waters go down (11:44).
const ripples = Array.from({ length: 10 }, (_, i) => {
  const y = 410 + i * 10;
  return [40, 180, 320, 440].map((x) => `<path d="M${x + ((i * 29) % 50)} ${y} q16 -3 32 0"/>`).join('');
}).join('');
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#light)"/>
  <!-- the last clouds breaking up, a clear sky behind -->
  <g fill="#e9eef0" fill-opacity="0.55"><ellipse cx="90" cy="90" rx="110" ry="22"/><ellipse cx="420" cy="70" rx="120" ry="20"/><ellipse cx="460" cy="110" rx="70" ry="14"/></g>
  <!-- far ranges in haze -->
  <path d="M-20 404 L40 300 L90 330 L130 280 L170 320 L170 404 Z M532 404 L480 290 L430 330 L390 296 L350 330 L350 404 Z" fill="#9fb2b0" fill-opacity="0.7"/>
  <!-- the mountain: a broad massif with a wide ledge near the top where the ark has come to rest -->
  <path d="M10 404 L60 340 L96 300 L112 270 L128 252 L150 236 L170 226 L190 236 L222 244 L292 244 L330 236 L352 210 L372 226 L396 256 L414 286 L446 330 L502 404 Z" fill="url(#mount)"/>
  <!-- a peak rising behind the ledge on the right -->
  <path d="M310 246 L336 212 L352 190 L372 214 L392 252 Z" fill="#8a8572"/><path d="M110 270 L134 226 L156 206 L172 226 L190 250 Z" fill="#938d78"/>
  <path d="M352 190 L360 220 L348 246 L376 246 L372 214 Z" fill="#000" fill-opacity="0.14"/>
  <!-- light and shade on the rock faces -->
  <path d="M128 252 L150 236 L170 226 L160 290 L140 340 L110 404 L40 404 L96 300 Z" fill="#fff1cf" fill-opacity="0.12"/>
  <path d="M292 240 L330 300 L360 360 L380 404 L482 404 L430 340 L382 268 L344 220 L326 232 L312 244 Z" fill="#000" fill-opacity="0.16"/>
  <g stroke="#4e4a3e" stroke-opacity="0.45" stroke-width="2" fill="none" stroke-linecap="round">
    <path d="M206 262 L190 300 L196 330"/><path d="M262 266 L270 300 L256 340"/><path d="M318 270 L330 310"/><path d="M140 320 L120 360"/><path d="M400 330 L420 370"/>
  </g>
  <!-- the ledge itself, flat rock the hull has settled into -->
  <path d="M176 258 Q${C} 246 336 256 L330 272 Q${C} 264 182 274 Z" fill="#6e6a58"/>
  <!-- greenery on the lower slopes -->
  <path d="M70 380 Q110 350 150 360 Q190 330 230 352 Q280 334 320 354 Q370 336 410 362 Q440 360 470 396 L470 404 L50 404 Z" fill="#5a7a54" fill-opacity="0.75"/>
  <!-- the ark resting on the summit: a curved hull of planks, a rail, a two-tier house with a pitched roof -->
  <g transform="translate(${C} 244)">
    <ellipse cx="0" cy="22" rx="96" ry="9" fill="#2a2a22" fill-opacity="0.4"/>
    <!-- hull, bow and stern rising -->
    <path d="M-124 -34 Q-112 -8 -96 2 Q-70 24 -40 28 H40 Q70 24 96 2 Q112 -8 126 -36 Q90 -16 0 -16 Q-90 -16 -124 -34 Z" fill="url(#hull)"/>
    <g stroke="#3d2614" stroke-width="1.3" fill="none" stroke-opacity="0.8">
      <path d="M-118 -24 Q-60 -6 0 -6 Q60 -6 120 -26"/>
      <path d="M-108 -10 Q-56 6 0 6 Q56 6 110 -12"/>
      <path d="M-92 4 Q-50 16 0 17 Q50 16 94 4"/>
      ${[-84, -60, -36, -12, 12, 36, 60, 84].map((x) => `<line x1="${x}" y1="${-14 + Math.abs(x) * 0.02}" x2="${x * 0.92}" y2="${24 - Math.abs(x) * 0.08}" stroke-opacity="0.45"/>`).join('')}
    </g>
    <path d="M-124 -34 Q-90 -16 0 -16 Q90 -16 126 -36" stroke="#a87448" stroke-width="4" fill="none"/>
    <!-- rail along the deck -->
    <path d="M-110 -40 Q-80 -24 0 -24 Q80 -24 112 -42" stroke="#7a5030" stroke-width="2.4" fill="none"/>
    ${[-100, -80, -60, 60, 80, 100].map((x) => `<line x1="${x}" y1="${-20 - Math.abs(x) * 0.12}" x2="${x}" y2="${-28 - Math.abs(x) * 0.12}" stroke="#7a5030" stroke-width="2"/>`).join('')}
    <!-- lower house -->
    <rect x="-66" y="-58" width="132" height="40" fill="url(#cabin)"/>
    <g stroke="#5a3a20" stroke-width="1" stroke-opacity="0.6">${[-48, -38, -28].map((y) => `<line x1="-66" y1="${y}" x2="66" y2="${y}"/>`).join('')}</g>
    ${[-50, -26, 26, 50].map((x) => `<rect x="${x - 6}" y="-50" width="12" height="10" rx="1" fill="#ffd98a" fill-opacity="0.85" stroke="#3d2614" stroke-width="1.4"/>`).join('')}
    <rect x="-10" y="-52" width="20" height="34" fill="#3d2614"/><line x1="0" y1="-52" x2="0" y2="-18" stroke="#5a3a20" stroke-width="1"/>
    <!-- upper house -->
    <rect x="-40" y="-84" width="80" height="26" fill="url(#cabin)"/>
    ${[-22, 0, 22].map((x) => `<rect x="${x - 5}" y="-78" width="10" height="9" rx="1" fill="#ffd98a" fill-opacity="0.85" stroke="#3d2614" stroke-width="1.3"/>`).join('')}
    <!-- roofs with shingle rows -->
    <path d="M-76 -58 L-44 -72 H44 L76 -58 Z" fill="#5a3a20"/>
    <path d="M-50 -84 L0 -110 L50 -84 Z" fill="#4a2e18"/>
    <g stroke="#2e1c0e" stroke-width="1" stroke-opacity="0.7"><line x1="-62" y1="-64" x2="62" y2="-64"/><line x1="-36" y1="-91" x2="36" y2="-91"/><line x1="-22" y1="-98" x2="22" y2="-98"/></g>
    <path d="M-50 -84 L0 -110 L50 -84" stroke="#a87448" stroke-width="2" fill="none"/>
    <path d="M0 -110 V-118" stroke="#4a2e18" stroke-width="2"/>
    <!-- light from the sky catching the left side -->
    <path d="M-124 -34 Q-112 -8 -96 2 Q-70 24 -40 28 H-30 Q-64 18 -88 -4 Q-104 -16 -112 -30 Z" fill="#f3d9a8" fill-opacity="0.25"/>
  </g>
  <path d="M112 268 Q150 258 190 268 Q230 280 ${C} 276 Q290 280 330 268 Q370 258 404 270 L414 300 Q${C} 290 104 300 Z" fill="#7d7864"/>
  <path d="M112 268 Q150 258 190 268 Q230 280 ${C} 276 Q290 280 330 268 Q370 258 404 270" stroke="#a9a28a" stroke-width="2" fill="none"/>
  ${[[130, 266, 16], [176, 272, 12], [214, 280, 9], [300, 280, 10], [344, 270, 13], [388, 268, 15]].map(([x, y, rr]) => `<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr * 0.55}" fill="#8f8973"/>`).join('')}
  <!-- the waters going down, a line on the rock where they stood -->
  <path d="M60 396 Q${C} 386 452 396" stroke="#d8e7e4" stroke-opacity="0.5" stroke-width="2" fill="none"/>
  <path d="M-20 404 H532 V532 H-20 Z" fill="url(#water)"/>
  <g stroke="#e9fff6" stroke-opacity="0.35" stroke-width="1.3" fill="none">${ripples}</g>
  <path d="M190 404 L322 404 L360 512 L150 512 Z" fill="#fff4d0" fill-opacity="0.12"/>
  <!-- an olive sprig floating -->
  <g transform="translate(380 456) rotate(-18)"><path d="M0 0 H40" stroke="#5a4a2a" stroke-width="2"/>${[6, 16, 26, 34].map((x, i) => `<ellipse cx="${x}" cy="${i % 2 ? 5 : -5}" rx="6" ry="2.6" fill="#6f8f4a"/>`).join('')}</g>
`, { sky: ['#7fb1c4', '#c9dfd8', '#f4e2b4'], lattice: false, defs: `
  ${glow('light', 0.5, 0.3, 0.6, '#fff6d8', 0.75)}
  <linearGradient id="mount" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f8a76"/><stop offset="1" stop-color="#5e6a56"/></linearGradient>
  <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a32"/><stop offset="1" stop-color="#4a2e18"/></linearGradient>
  <linearGradient id="cabin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a87448"/><stop offset="1" stop-color="#7a5030"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d93a0"/><stop offset="1" stop-color="#1e4f5e"/></linearGradient>` });
