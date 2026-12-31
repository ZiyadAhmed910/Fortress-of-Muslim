import { archPath, bedFrame, crescent, frame, glow, grad, ridgePath, rng, shadow, slippers, stars, S } from './parts.mjs';
// Going to sleep: a made bed under an arched window at night, and a small oil lamp burning low.
const r = rng(28);
const pane = archPath(178, 338, 252, 150, 62);
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  <circle cx="452" cy="330" r="250" fill="url(#lampwide)"/>
  <clipPath id="pane"><path d="${pane}"/></clipPath>
  <g clip-path="url(#pane)">
    <rect x="170" y="50" width="180" height="210" fill="url(#night)"/>
    ${stars(r, 46, { x0: 178, x1: 338, y0: 66, y1: 220 })}
    <circle cx="288" cy="132" r="62" fill="url(#halo)"/>${crescent(288, 132, 20, { evening: true })}
    <path d="${ridgePath(226, [[7, 0.03], [3, 0.07]], 4)}" fill="#1c2b52"/><path d="${ridgePath(240, [[5, 0.028]], 9)}" fill="#121d3c"/>
  </g>
  <path d="M258 70 V252 M180 168 H336" stroke="#5b4a68" stroke-width="5"/>
  <path d="${pane}" fill="none" stroke="#6d5877" stroke-width="13"/><path d="${pane}" fill="none" stroke="#8d7590" stroke-width="3"/>
  <rect x="160" y="250" width="196" height="12" rx="2" fill="#7d6786"/><rect x="160" y="259" width="196" height="4" fill="#3c2f4c"/>
  <!-- moonlight falling on the bed -->
  <path d="M184 262 H334 L402 436 H112 Z" fill="url(#moonbeam)"/>
  <rect y="436" width="${S}" height="90" fill="url(#floor)"/>
  ${shadow(256, 470, 214, 16, 0.4)}
  <g>${bedFrame}
  <!-- the cover, drawn up to the pillow -->
  <path d="M200 374 Q212 350 252 348 Q330 344 418 360 Q428 400 420 432 Q310 442 206 434 Q194 404 200 374 Z" fill="url(#cover)"/>
  <path d="M200 374 Q212 350 252 348 Q262 390 254 437 Q226 437 206 434 Q194 404 200 374 Z" fill="#cfc7cf"/><path d="M252 348 Q262 390 254 437" stroke="#8d8496" stroke-width="2.4" fill="none"/>
  <path d="M222 360 Q230 396 226 434" stroke="#cfc3b6" stroke-width="2" fill="none"/>
  <path d="M296 350 Q306 392 300 438 M340 352 Q350 394 344 437 M382 357 Q392 396 386 435" stroke="#1d2c58" stroke-width="2.4" stroke-opacity="0.55" fill="none"/>
  <path d="M258 414 Q340 422 422 410" stroke="#d9b765" stroke-width="4" fill="none"/>
  </g>
  <!-- bedside table and lamp -->
  <path d="M462 470 V398 M502 470 V398" stroke="#4d3022" stroke-width="8"/><rect x="452" y="386" width="62" height="13" rx="2" fill="#7a4e33"/>
  <path d="M462 384 Q464 370 482 369 Q502 370 504 384 Z" fill="#c1903f"/><path d="M466 376 Q452 372 448 366 Q458 366 470 370 Z" fill="#a87a30"/><ellipse cx="483" cy="370" rx="9" ry="2.6" fill="#7d5a22"/>
  <circle cx="447" cy="354" r="46" fill="url(#flameglow)"/><path d="M447 367 q-8 -10 0 -25 q9 13 0 25 Z" fill="#ffc95c"/><path d="M447 366 q-3.500 -5 0 -13 q4 7 0 13 Z" fill="#fff6d2"/>
  ${slippers(150, 488)}
`, { sky: ['#2b2145', '#2b2145', '#2b2145'], lattice: false, defs: `
  ${glow('halo', 0.5, 0.5, 0.5, '#fff2c8', 0.4)}${glow('flameglow', 0.5, 0.5, 0.5, '#ffc46a', 0.8)}${glow('lampwide', 0.5, 0.5, 0.5, '#e79a52', 0.5)}
  ${grad('wall', [[0, '#342a54'], [1, '#4b3a62']])}${grad('night', [[0, '#0c1638'], [1, '#2d4a80']])}${grad('floor', [[0, '#3b2a3c'], [1, '#251a2c']])}
  ${grad('wood', [[0, '#7d5236'], [1, '#553522']])}${grad('cover', [[0, '#3c5494'], [1, '#26386c']])}${grad('moonbeam', [[0, '#cfe0ff', 0.26], [1, '#cfe0ff', 0.02]])}` });
