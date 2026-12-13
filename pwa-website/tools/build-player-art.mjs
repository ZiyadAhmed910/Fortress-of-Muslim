// Generates the lock-screen artwork for the Quran player: an open mushaf on its stand, under a
// lamp-lit arch, in the same palette and eight-point lattice as the dua cards (build-card-art.mjs).
//
// Square because that is what a media notification asks for, and with the subject kept in the
// middle: Android's player fills its whole card with the picture, cropping the sides and darkening
// it under the title and the controls, so anything near an edge is lost.
//
// Run with `node tools/build-player-art.mjs`; writes icons/player-mushaf.jpg, the 512px picture the
// app hands to the media session. It sits with the icons so deploys stamp it with the build like the
// rest of the media artwork (stamp_version.py). JPEG because the gradients made a PNG of this ten
// times the size.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../icons');
const S = 512;
const C = S / 2;

// Lines of text on a page, as soft strokes: suggested, never legible, so it reads as a mushaf
// without putting any words on screen that could be mistaken for the text itself.
function textLines(x0, x1, yTop, count, gap, side) {
  return Array.from({ length: count }, (_, i) => {
    const y = yTop + i * gap;
    // The page curves down toward the spine, so each line bends with it.
    const sag = side === 'right' ? `Q${(x0 + x1) / 2} ${y + 3} ${x1} ${y + 6}` : `Q${(x0 + x1) / 2} ${y + 3} ${x1} ${y}`;
    const start = side === 'right' ? `M${x0} ${y}` : `M${x0} ${y + 6}`;
    return `<path d="${start} ${sag}" fill="none" stroke="#3d5a4c" stroke-opacity="0.42" stroke-width="2.4" stroke-linecap="round"/>`;
  }).join('');
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="presentation">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#05261f"/>
      <stop offset="0.55" stop-color="#0c4a3e"/>
      <stop offset="1" stop-color="#127a62"/>
    </linearGradient>
    <radialGradient id="lampGlow" cx="0.5" cy="0.34" r="0.46">
      <stop offset="0" stop-color="#ffe2a6" stop-opacity="0.75"/>
      <stop offset="0.4" stop-color="#f4c978" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#f4c978" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pageGlow" cx="0.5" cy="0.72" r="0.32">
      <stop offset="0" stop-color="#fff1cf" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#fff1cf" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vig" cx="0.5" cy="0.48" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.32"/>
    </radialGradient>
    <linearGradient id="page" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fbf3df"/>
      <stop offset="1" stop-color="#e9dcbc"/>
    </linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8a5a32"/>
      <stop offset="1" stop-color="#5b3a20"/>
    </linearGradient>
    <pattern id="lattice" width="112" height="112" patternUnits="userSpaceOnUse" x="32" y="8">
      <g fill="none" stroke="#e9fff6" stroke-opacity="0.09" stroke-width="1.2">
        <polygon points="56,10 67,34 91,23 80,47 104,56 80,65 91,89 67,78 56,102 45,78 21,89 32,65 8,56 32,47 21,23 45,34"/>
      </g>
    </pattern>
  </defs>

  <rect width="${S}" height="${S}" fill="url(#sky)"/>
  <rect width="${S}" height="${S}" fill="url(#lattice)"/>

  <!-- the arch: two pointed outlines, the inner one brighter, as on the Salah card -->
  <path d="M110 470 V250 A190 190 0 0 1 ${C} 56 A190 190 0 0 1 402 250 V470 Z" fill="#e9fff6" fill-opacity="0.12"/>
  <path d="M146 470 V268 A140 140 0 0 1 ${C} 112 A140 140 0 0 1 366 268 V470 Z" fill="#e9fff6" fill-opacity="0.14"/>
  <rect width="${S}" height="${S}" fill="url(#lampGlow)"/>

  <!-- the lamp -->
  <line x1="${C}" y1="112" x2="${C}" y2="158" stroke="#f6e3b8" stroke-opacity="0.6" stroke-width="2.2"/>
  <path d="M${C - 22} 170 Q${C} 146 ${C + 22} 170 Q${C} 228 ${C - 22} 170 Z" fill="#ffe7b0" fill-opacity="0.9"/>
  <path d="M${C - 12} 172 Q${C} 160 ${C + 12} 172" fill="none" stroke="#fff6dc" stroke-width="2" stroke-opacity="0.8"/>

  <rect width="${S}" height="${S}" fill="url(#pageGlow)"/>

  <!-- the rehal: two crossed boards, the open mushaf resting in the V they make -->
  <path d="M150 452 L${C + 8} 352 L${C + 26} 360 L176 462 Z" fill="url(#wood)"/>
  <path d="M362 452 L${C - 8} 352 L${C - 26} 360 L336 462 Z" fill="url(#wood)" opacity="0.9"/>
  <rect x="132" y="456" width="248" height="9" rx="4.5" fill="#e9fff6" fill-opacity="0.35"/>

  <!-- the mushaf: a cover peeking out under two curved pages, gold-edged -->
  <path d="M120 318 Q188 296 ${C} 330 Q324 296 392 318 L392 394 Q324 374 ${C} 408 Q188 374 120 394 Z" fill="#1f5a3f"/>
  <path d="M130 310 Q192 288 ${C - 2} 322 L${C - 2} 398 Q192 366 130 386 Z" fill="url(#page)"/>
  <path d="M382 310 Q320 288 ${C + 2} 322 L${C + 2} 398 Q320 366 382 386 Z" fill="url(#page)"/>
  <path d="M142 316 Q194 298 ${C - 10} 326 L${C - 10} 386 Q194 360 142 378 Z" fill="none" stroke="#c9a25a" stroke-width="2.2"/>
  <path d="M370 316 Q318 298 ${C + 10} 326 L${C + 10} 386 Q318 360 370 378 Z" fill="none" stroke="#c9a25a" stroke-width="2.2"/>
  <g>${textLines(156, C - 22, 330, 6, 9, 'left')}</g>
  <g>${textLines(C + 22, 356, 330, 6, 9, 'right')}</g>
  <line x1="${C}" y1="322" x2="${C}" y2="402" stroke="#b08a4a" stroke-opacity="0.55" stroke-width="2"/>

  <rect width="${S}" height="${S}" fill="url(#vig)"/>
</svg>
`;


// sharp is installed at the repository root; it is only needed to run this tool, never at runtime.
const require = createRequire(import.meta.url);
const sharp = require('sharp');
await sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true }).toFile(resolve(OUT, 'player-mushaf.jpg'));
console.log('wrote icons/player-mushaf.jpg');
