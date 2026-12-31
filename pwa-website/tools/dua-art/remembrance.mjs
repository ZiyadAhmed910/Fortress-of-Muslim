import { archPath, frame, glow, grad, ridgePath, rng, shadow, stars, turned, S } from './parts.mjs';
// Remembering Allah: a closed Quran by a burning lamp, the last light in the window.
const r = rng(130);
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  <clipPath id="w"><path d="${archPath(156, 356, 300, 164, 40)}"/></clipPath><g clip-path="url(#w)"><rect x="150" y="30" width="212" height="280" fill="url(#eve)"/>${stars(r, 34, { x0: 160, x1: 352, y0: 60, y1: 180 })}<path d="${ridgePath(264, [[11, 0.024], [5, 0.06]], 7)}" fill="#6b4c7a"/><path d="M150 286 Q256 270 362 284 V310 H150 Z" fill="#4b3a66"/></g>
  <path d="${archPath(156, 356, 300, 164, 40)}" fill="none" stroke="#e9cf98" stroke-width="11"/><path d="${archPath(144, 368, 300, 164, 24)}" fill="none" stroke="#b98f4a" stroke-width="2"/><rect x="134" y="298" width="244" height="13" rx="2" fill="#e9cf98"/><rect x="134" y="308" width="244" height="4" fill="#9a743c"/>
  <circle cx="398" cy="262" r="190" fill="url(#lamp)"/>
  <!-- the table top -->
  <path d="M-20 352 H532 V540 H-20 Z" fill="url(#wood)"/><path d="M-20 352 H532 V358 H-20 Z" fill="#c98e56"/>${[392, 440, 494].map((y, i) => `<path d="M-20 ${y} Q${140 + i * 60} ${y - 6} 532 ${y + 4}" stroke="#5f3a20" stroke-opacity="0.45" stroke-width="2" fill="none"/>`).join('')}
  <!-- an oil lamp: foot, bowl, glass and flame -->
  ${shadow(400, 386, 48, 8, 0.3)}<path d="M364 386 Q366 374 392 370 V350 H408 V370 Q434 374 436 386 Z" fill="url(#brass)"/>${turned(400, [[308, 20], [318, 36], [336, 38], [350, 20], [354, 10]], 'url(#brass)')}<rect x="378" y="300" width="44" height="10" rx="3" fill="#d8ac54"/>
  <path d="M384 300 Q364 274 376 246 Q386 226 387 200 H413 Q414 226 424 246 Q436 274 416 300 Z" fill="#fff3cf" fill-opacity="0.5"/><path d="M400 292 Q384 276 400 240 Q416 276 400 292 Z" fill="#ffb648"/><path d="M400 290 Q391 278 400 258 Q409 278 400 290 Z" fill="#fff7d6"/><path d="M380 262 Q384 246 390 236" stroke="#fff" stroke-opacity="0.8" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="400" cy="200" rx="13" ry="3" fill="none" stroke="#fff3cf" stroke-width="2"/>
  <!-- the closed Quran, lying flat with its cover to the viewer's side -->
  <g transform="translate(-225 -122) scale(1.25)"><ellipse cx="366" cy="478" rx="116" ry="13" fill="#000" fill-opacity="0.25"/>
  <path d="M286 420 L438 420 L474 462 H254 Z" fill="#1c6a56"/><path d="M296 424.500 L430 424.500 L458 457 H272 Z" fill="none" stroke="#e2bd62" stroke-width="2.400"/><path d="M364 428 L402 440.500 L364 453 L326 440.500 Z" fill="#e2bd62"/><path d="M364 432 L388 440.500 L364 449 L340 440.500 Z" fill="#1c6a56"/><path d="M364 435.500 L377 440.500 L364 445.500 L351 440.500 Z" fill="#e2bd62"/>
  <path d="M254 462 H474 V468 H254 Z" fill="#14503f"/><path d="M260 468 H470 V484 H260 Z" fill="#f4e8cc"/>${[472, 476, 480].map((y) => `<path d="M260 ${y} H470" stroke="#cdb88c" stroke-width="1"/>`).join('')}<path d="M254 484 H474 V490 H254 Z" fill="#14503f"/><path d="M340 468 h7 v32 l-3.500 -5 l-3.500 5 Z" fill="#b8453c"/></g>
`, { sky: ['#4a3560', '#4a3560', '#4a3560'], lattice: false, defs: `
  ${glow('lamp', 0.5, 0.5, 0.5, '#ffd07a', 0.8)}${grad('wall', [[0, '#4a3a58'], [1, '#7c5a62']])}${grad('eve', [[0, '#262b62'], [0.6, '#8a5f92'], [1, '#f2a884']])}${grad('wood', [[0, '#a86c3e'], [1, '#6f4324']])}${grad('brass', [[0, '#a87a30'], [0.4, '#ecca76'], [1, '#a0722c']], [1, 0])}` });
