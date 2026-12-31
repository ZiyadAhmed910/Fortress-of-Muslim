import { frame, glow, grad, rng, shadow, S, crescent } from './parts.mjs';
// A birth, and children placed under Allah's protection: a cradle by a warm lamp, soft cloths ready.
const r = rng(47);
const sprig = (x, y, q) => `<g stroke="#c9a877" stroke-opacity="0.45" stroke-width="1.600" fill="none"><path d="M${x} ${y} v${-14 * q} M${x} ${y - 6 * q} l${-5 * q} ${-5 * q} M${x} ${y - 6 * q} l${5 * q} ${-5 * q}"/><circle cx="${x}" cy="${y - 17 * q}" r="${2.400 * q}" fill="#c9a877" fill-opacity="0.45"/></g>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  ${Array.from({ length: 42 }, (_, i) => sprig(24 + (i % 7) * 78 + (Math.floor(i / 7) % 2) * 39, 50 + Math.floor(i / 7) * 62, 1)).join('')}
  <circle cx="436" cy="226" r="260" fill="url(#lampwide)"/>
  <rect y="398" width="${S}" height="9" fill="#f7ecd9"/><rect y="407" width="${S}" height="110" fill="url(#floor)"/>
  <!-- a round rug -->
  <ellipse cx="226" cy="458" rx="214" ry="36" fill="#d9a48c"/><ellipse cx="226" cy="457" rx="196" ry="31" fill="#f5e4cc"/><ellipse cx="226" cy="456" rx="150" ry="22" fill="none" stroke="#d9a48c" stroke-width="3"/>
  ${shadow(214, 454, 142, 14, 0.24)}
  <!-- the hood's drape, from a hook -->
  <path d="M104 96 V120" stroke="#8a5f3c" stroke-width="4"/><circle cx="104" cy="92" r="6" fill="#8a5f3c"/>
  <path d="M104 116 Q82 220 62 330 Q90 344 122 336 Q200 330 262 344 Q172 262 104 116 Z" fill="#fffaf0" fill-opacity="0.85"/><path d="M104 118 Q98 230 92 338 M106 122 Q126 230 150 334 M107 122 Q150 236 206 336" stroke="#e2d2b8" stroke-width="2" fill="none"/><path d="M94 124 Q104 134 114 124 L111 114 H97 Z" fill="#6aa596"/>
  <!-- the cradle: two turned ends on rockers, a slatted side -->
  <path d="M78 446 Q92 460 112 452 M316 452 Q336 460 350 446" stroke="#7a4e2c" stroke-width="0" fill="none"/>
  <path d="M60 436 Q86 462 124 448 L122 438 Q90 448 68 428 Z" fill="#7a4e2c"/><path d="M368 436 Q342 462 304 448 L306 438 Q338 448 360 428 Z" fill="#7a4e2c"/>
  <path d="M84 446 L66 300 Q68 288 80 288 Q90 290 92 300 L106 446 Z" fill="url(#wood)"/><path d="M344 446 L362 300 Q360 288 348 288 Q338 290 336 300 L322 446 Z" fill="url(#wood)"/><circle cx="78" cy="284" r="8" fill="#b67c4c"/><circle cx="350" cy="284" r="8" fill="#b67c4c"/>
  <path d="M82 336 H346 L338 424 H92 Z" fill="#8d5c36"/>
  <!-- bedding above the rail -->
  <path d="M88 340 Q90 314 122 308 Q152 304 170 320 Q176 330 172 342 Z" fill="#fffdf6"/><path d="M98 326 Q128 314 160 324" stroke="#e6dac4" stroke-width="2" fill="none"/>
  <path d="M160 342 Q176 312 232 312 Q308 310 340 342 Z" fill="#7fb8aa"/><path d="M160 342 Q172 318 204 313 Q212 326 208 342 Z" fill="#fffdf6"/><path d="M236 312 Q246 326 244 342 M276 312 Q288 326 288 342" stroke="#5c9688" stroke-width="2" fill="none"/>
  <rect x="80" y="334" width="268" height="12" rx="5" fill="#c08a58"/><rect x="80" y="334" width="268" height="4" rx="2" fill="#dcae7d"/>
  ${Array.from({ length: 13 }, (_, i) => { const x = 98 + i * 19.400; return `<path d="M${x} 346 L${(214 + (x - 214) * 0.94).toFixed(1)} 414" stroke="#d3a06d" stroke-width="7" stroke-linecap="round"/><circle cx="${(214 + (x - 214) * 0.97).toFixed(1)}" cy="380" r="5" fill="#c08a58"/>`; }).join('')}
  <path d="M88 412 H340 L336 428 H92 Z" fill="#c08a58"/>
  <!-- a stool with folded cloths and a lamp -->
  ${shadow(436, 462, 62, 8, 0.25)}
  <path d="M396 460 L402 356 M476 460 L470 356" stroke="#8a5c36" stroke-width="9" stroke-linecap="round"/><path d="M400 420 H472" stroke="#8a5c36" stroke-width="6"/><rect x="386" y="340" width="100" height="16" rx="4" fill="#c08a58"/><rect x="386" y="340" width="100" height="5" rx="2" fill="#dcae7d"/>
  ${[['#fffaf0', '#dccdb4', 0, 58], ['#f0b9a4', '#cf8d78', 14, 54], ['#a9d0c4', '#79a89b', 28, 50]].map(([c, d, up, w]) => `<path d="M${394 + (58 - w) / 2} ${326 - up} H${394 + (58 + w) / 2} q5 7 0 14 H${394 + (58 - w) / 2} q-5 -7 0 -14 Z" fill="${c}"/><path d="M${396 + (58 - w) / 2} ${333 - up} h${w - 12}" stroke="${d}" stroke-width="1.800"/>`).join('')}
  <path d="M464 340 Q458 330 464 322 V286 H472 V322 Q478 330 472 340 Z" fill="#b98a48"/><path d="M446 288 L456 244 H480 L490 288 Z" fill="#fff0c2"/><path d="M446 288 H490 L488 281 H448 Z M456 244 H480 L481 250 H455 Z" fill="#e9c478"/><circle cx="468" cy="268" r="92" fill="url(#lampglow)"/>
  <!-- a hanging of stars and a moon over the cradle -->
  <path d="M186 -4 V54 M250 -4 V36 M314 -4 V62" stroke="#b58a56" stroke-width="1.600"/>
  ${crescent(262, 57, 21, { colour: '#e9b85c', thin: 0.4, turn: -20 })}
  ${[[186, 68, 14], [314, 76, 14]].map(([x, y, q]) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; const k = i % 2 ? q * 0.48 : q; return `${i ? 'L' : 'M'}${(x + Math.sin(a) * k).toFixed(1)} ${(y - Math.cos(a) * k).toFixed(1)}`; }).join('')} Z" fill="#e9b85c"/>`).join('')}
`, { sky: ['#f3dcc0', '#f3dcc0', '#f3dcc0'], lattice: false, defs: `
  ${glow('lampglow', 0.5, 0.5, 0.5, '#fff0b8', 0.7)}${glow('lampwide', 0.5, 0.5, 0.5, '#fff3cf', 0.85)}
  ${grad('wall', [[0, '#eccfb0'], [1, '#f5e2c8']])}${grad('floor', [[0, '#b98a62'], [1, '#93683f']])}${grad('wood', [[0, '#c08a58'], [1, '#94633a']])}` });
