import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 32 As-Sajdah: a prayer mat laid on the floor of a quiet room at night, facing a softly lit prayer niche.
const r = rng(320);
const star8 = (x, y, s, fill, op = 1) => { const p = []; for (let i = 0; i < 16; i += 1) { const a = Math.PI / 8 * i; const rr = i % 2 ? s * 0.62 : s; p.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`); } return `<polygon points="${p.join(' ')}" fill="${fill}" fill-opacity="${op}"/>`; };
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  <!-- windows either side with the night sky and a crescent -->
  ${[[60, 'L'], [452, 'R']].map(([x, k]) => `<path d="${archPath(x - 34, x + 34, 260, 120, 80)}" fill="#c9a24a"/><path d="${archPath(x - 30, x + 30, 258, 122, 86)}" fill="url(#night)"/>
    ${Array.from({ length: 10 }, () => `<circle cx="${(x - 26 + r() * 52).toFixed(1)}" cy="${(96 + r() * 150).toFixed(1)}" r="${(0.5 + r() * 0.8).toFixed(1)}" fill="#fff" fill-opacity="0.8"/>`).join('')}
    <line x1="${x}" y1="86" x2="${x}" y2="258" stroke="#c9a24a" stroke-width="2"/><line x1="${x - 30}" y1="190" x2="${x + 30}" y2="190" stroke="#c9a24a" stroke-width="2"/>`).join('')}
  <path d="M446 120 A10 10 0 1 0 458 134 A8 8 0 1 1 446 120 Z" fill="#fff3d6"/>
  <!-- the niche (mihrab) -->
  <path d="${archPath(150, 362, 380, 170, 50)}" fill="#c9a24a"/>
  <path d="${archPath(158, 354, 380, 174, 62)}" fill="#3a2a3e"/>
  <g clip-path="url(#archClip)">${[0, 1, 2, 3].map((j) => [0, 1, 2, 3, 4].map((i) => star8(178 + i * 39 + (j % 2) * 19, 100 + j * 36, 9, '#f0c870', 0.8)).join('')).join('')}</g>
  <path d="${archPath(186, 326, 380, 210, 110)}" fill="url(#niche)"/>
  <path d="${archPath(186, 326, 380, 210, 110)}" fill="none" stroke="#e8c070" stroke-width="2.4"/>
  <!-- a hanging lamp in the niche -->
  <line x1="${C}" y1="110" x2="${C}" y2="200" stroke="#a88838" stroke-width="1.4"/>
  <circle cx="${C}" cy="226" r="90" fill="url(#lampGlow)"/>
  <path d="M${C - 20} 204 H${C + 20} L${C + 14} 246 Q${C} 260 ${C - 14} 246 Z" fill="#ffe7b0"/>
  <rect x="${C - 22}" y="200" width="44" height="5" fill="#c9a24a"/>
  <!-- the floor: a deep carpet -->
  <path d="M-20 380 H532 V532 H-20 Z" fill="url(#floor)"/>
  <g stroke="#c9a24a" stroke-opacity="0.25" stroke-width="1.2" fill="none">${Array.from({ length: 6 }, (_, i) => `<line x1="-20" y1="${392 + i * i * 4}" x2="532" y2="${392 + i * i * 4}"/>`).join('')}</g>
  <!-- the prayer mat, seen in perspective, its own small arch pointing to the niche -->
  <path d="M206 392 L306 392 L360 520 L152 520 Z" fill="#000" fill-opacity="0.25" transform="translate(4 6)"/>
  <path d="M206 392 L306 392 L360 520 L152 520 Z" fill="url(#mat)"/>
  <path d="M212 398 L300 398 L348 512 L164 512 Z" fill="none" stroke="#e8c070" stroke-width="2"/>
  <path d="M222 470 L218 430 Q228 404 ${C} 400 Q284 404 294 430 L290 470 Z" fill="#7a1e2a"/>
  <path d="M222 470 L218 430 Q228 404 ${C} 400 Q284 404 294 430 L290 470" fill="none" stroke="#e8c070" stroke-width="1.6"/>
  ${star8(C, 430, 8, '#e8c070', 0.8)}
  <g stroke="#e8c070" stroke-opacity="0.6" stroke-width="1.2">${Array.from({ length: 9 }, (_, i) => `<line x1="${160 + i * 24}" y1="500" x2="${168 + i * 22}" y2="508"/>`).join('')}</g>
  <g stroke="#e8c070" stroke-width="1.4">${Array.from({ length: 12 }, (_, i) => `<line x1="${154 + i * 18.5}" y1="520" x2="${154 + i * 18.5}" y2="528"/>`).join('')}</g>
  <circle cx="${C}" cy="420" r="160" fill="url(#floorGlow)"/>
`, { sky: ['#3a2a3e', '#3a2a3e', '#3a2a3e'], lattice: false, defs: `
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#ffe2a0', 0.65)}
  ${glow('floorGlow', 0.5, 0.3, 0.5, '#ffd98a', 0.15)}
  <clipPath id="archClip"><path d="${archPath(158, 354, 380, 174, 62)}"/></clipPath>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2440"/><stop offset="1" stop-color="#4a3a52"/></linearGradient>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1030"/><stop offset="1" stop-color="#22305a"/></linearGradient>
  <radialGradient id="niche" cx="0.5" cy="0.3" r="0.8"><stop offset="0" stop-color="#ffe8b8"/><stop offset="0.6" stop-color="#c89a6a"/><stop offset="1" stop-color="#6a4a46"/></radialGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a34"/><stop offset="1" stop-color="#2a1820"/></linearGradient>
  <linearGradient id="mat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e5a4a"/><stop offset="1" stop-color="#0e3a30"/></linearGradient>` });
