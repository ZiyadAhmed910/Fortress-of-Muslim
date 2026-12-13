import { frame, rng, archPath, ridgePath, S } from './common.mjs';
// 74 Al-Muddaththir: a folded cloak laid on a bench beside an open doorway, the first
// light of dawn coming in (74:1-2, 74:34).
const r = rng(740);
const DOOR = [214, 354, 404, 196, 104];
export default () => frame(`
  <!-- room -->
  <rect width="${S}" height="${S}" fill="#3a2c2a"/>
  <rect x="0" y="0" width="${S}" height="404" fill="url(#wall)"/>
  <g stroke="#4a3a34" stroke-width="1" opacity="0.6">${[60, 120, 180, 240, 300, 360].map((y, i) => `<line x1="0" y1="${y}" x2="${S}" y2="${y}"/>${Array.from({ length: 7 }, (_, j) => `<line x1="${j * 84 + (i % 2) * 42}" y1="${y - 60}" x2="${j * 84 + (i % 2) * 42}" y2="${y}"/>`).join('')}`).join('')}</g>
  <path d="M0 404 H${S} V${S} H0 Z" fill="url(#floor)"/>
  <!-- the doorway and the dawn outside -->
  <path d="${archPath(DOOR[0] - 14, DOOR[1] + 14, 404, DOOR[3], DOOR[4] - 14)}" fill="#5a463c"/>
  <path d="${archPath(...DOOR)}" fill="url(#dawn)"/>
  <g clip-path="url(#door)">
    <circle cx="300" cy="336" r="70" fill="url(#sun)"/>
    <path d="M286 336 A14 14 0 0 1 314 336 Z" fill="#fff2c8"/>
    <path d="${ridgePath(332, [[6, 0.03], [3, 0.09]], 4.1)}" fill="#7a5a62"/>
    <path d="M200 360 Q260 348 300 356 Q340 364 370 352 V420 H200 Z" fill="#5a4450"/>
    <path d="M200 382 Q280 372 370 384 V420 H200 Z" fill="#6a5248"/>
    <path d="M262 410 Q272 392 292 384 Q306 378 300 368 Q296 362 304 358 L307 358 Q302 364 306 370 Q312 382 300 390 Q290 398 296 410 Z" fill="#9a7a60" opacity="0.8"/>
    ${Array.from({ length: 6 }, () => `<circle cx="${(220 + r() * 120).toFixed(1)}" cy="${(120 + r() * 60).toFixed(1)}" r="0.9" fill="#fff" opacity="${(0.3 + r() * 0.4).toFixed(2)}"/>`).join('')}
  </g>
  <!-- open door leaf against the inner wall -->
  <path d="M354 404 L354 196 Q354 150 384 128 L404 124 L404 418 Z" fill="#6a4a2e"/>
  <path d="M362 396 L362 200 Q362 166 384 148 L396 146 L396 406 Z" fill="none" stroke="#4e3420" stroke-width="2"/>
  <circle cx="370" cy="300" r="3" fill="#c8a058"/>
  <!-- threshold and the dawn light spilling in -->
  <rect x="200" y="402" width="168" height="8" fill="#7a6250"/>
  <path d="M214 410 L354 410 L420 ${S} L150 ${S} Z" fill="url(#spill)"/>
  <!-- low wooden bench beside the door -->
  <rect x="64" y="384" width="132" height="12" rx="2" fill="#7a5434"/>
  <rect x="64" y="384" width="132" height="3" fill="#9a7048"/>
  <rect x="74" y="396" width="10" height="44" fill="#5e3e24"/><rect x="176" y="396" width="10" height="44" fill="#5e3e24"/>
  <rect x="80" y="420" width="100" height="6" fill="#5e3e24"/>
  <ellipse cx="130" cy="442" rx="74" ry="6" fill="#1e1614" opacity="0.5"/>
  <!-- the folded cloak: wool layers with a woven border, one end hanging over the bench -->
  <path d="M86 384 Q84 410 92 432 Q104 438 118 432 Q114 408 116 384 Z" fill="#5a3226"/>
  <path d="M86 384 Q84 410 92 432" stroke="#e8d6b0" stroke-width="3" fill="none"/>
  <path d="M100 386 Q98 410 104 434" stroke="#46261c" stroke-width="1.5" fill="none"/>${[94, 100, 106, 112].map((x) => `<path d="M${x} 434 l${(x - 103) * 0.2} 8" stroke="#e8d6b0" stroke-width="1.4" stroke-linecap="round"/>`).join('')}
  <!-- the folded body of the cloak, seen a little from above: top face and soft folded layers -->
  ${[[344, 357, '#5a3024'], [357, 370, '#64362a'], [370, 384, '#5a3024']].map(([y0, y1, c], i) => `<path d="M${82 - i} ${y0} Q${80 - i} ${(y0 + y1) / 2} ${84 - i} ${y1} Q134 ${y1 + 2} ${186 + i} ${y1} Q${190 + i} ${(y0 + y1) / 2} ${186 + i} ${y0} Z" fill="${c}"/>
    <path d="M${84 - i} ${y1 - 1} Q134 ${y1 + 1} ${186 + i} ${y1 - 1}" stroke="#3a1e16" stroke-width="1.4" fill="none"/>
    <path d="M${86 - i} ${y0 + 3} Q134 ${y0 + 5} ${184 + i} ${y0 + 3}" stroke="#8a5240" stroke-width="1" fill="none" opacity="0.7"/>`).join('')}
  <path d="M82 344 Q80 334 94 326 H174 Q190 334 186 344 Q134 348 82 344 Z" fill="url(#wool)"/>
  <path d="M100 330 Q134 338 172 330" stroke="#5a3024" stroke-width="1.2" fill="none" opacity="0.6"/>
  <!-- woven border across the top fold and down the side -->
  <path d="M158 327 Q166 336 170 345" stroke="#e8d6b0" stroke-width="3" fill="none"/>
  <path d="M152 327 Q159 336 162 345" stroke="#2e1a14" stroke-width="1.2" fill="none"/>
  <path d="M170 345 V384 M162 346 V384" stroke-width="0" fill="none"/>
  <path d="M168 346 Q170 364 169 384" stroke="#e8d6b0" stroke-width="2.4" fill="none" opacity="0.9"/>
  <!-- warm light on the bench side facing the door -->
  <path d="M150 336 Q176 340 186 350 L188 384 L160 384 Z" fill="#ffd8a0" opacity="0.12"/>
  <!-- wall peg -->
  <rect x="122" y="256" width="16" height="6" rx="2" fill="#6a4a2e"/><circle cx="130" cy="259" r="5" fill="#7e5834"/>
`, { sky: ['#3a2c2a', '#3a2c2a', '#3a2c2a'], lattice: false, defs: `
  <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3e302c"/><stop offset="0.55" stop-color="#6a5246"/><stop offset="1" stop-color="#4a3a34"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a32"/><stop offset="1" stop-color="#2e2420"/></linearGradient>
  <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a6a"/><stop offset="0.45" stop-color="#8a7aa4"/><stop offset="0.75" stop-color="#f0a88a"/><stop offset="1" stop-color="#ffd8a0"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#fff0c0" stop-opacity="0.9"/><stop offset="0.4" stop-color="#ffc888" stop-opacity="0.4"/><stop offset="1" stop-color="#ffc888" stop-opacity="0"/></radialGradient>
  <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0a0" stop-opacity="0.45"/><stop offset="1" stop-color="#ffd0a0" stop-opacity="0.05"/></linearGradient>
  <linearGradient id="wool" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a5c42"/><stop offset="0.7" stop-color="#7e4634"/><stop offset="1" stop-color="#6a3a2c"/></linearGradient>
  <clipPath id="door"><path d="${archPath(...DOOR)}"/></clipPath>` });
