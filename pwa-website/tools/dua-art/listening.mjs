import { archPath, frame, glow, grad, shadow, S } from './parts.mjs';
// A recitation whose surah isn't named, as in the quiz: an open Quran on its stand, in a niche.
const page = (s) => { const x = (d) => 256 + s * d; let g = `<path d="M${x(0)} 268 C${x(30)} 246 ${x(84)} 244 ${x(134)} 258 L${x(146)} 336 C${x(92)} 322 ${x(34)} 326 ${x(0)} 348 Z" fill="${s < 0 ? '#fffaf0' : '#f8efdc'}"/><path d="M${x(14)} 276 C${x(40)} 260 ${x(84)} 258 ${x(124)} 269 L${x(133)} 326 C${x(88)} 314 ${x(42)} 318 ${x(14)} 332 Z" fill="none" stroke="#c9a24a" stroke-width="2"/>`;
  for (let i = 0; i < 5; i += 1) { const k = i * 10; g += `<path d="M${x(23)} ${282 + k} C${x(48)} ${270 + k} ${x(84)} ${268 + k} ${x(116 + i * 1.500)} ${277 + k}" stroke="#6d6350" stroke-opacity="0.75" stroke-width="2.600" stroke-dasharray="${[17, 23, 12, 20, 15][i]} 5 9 4" fill="none" stroke-linecap="round"/>`; } return g; };
export default () => frame(`
  <path d="${archPath(76, 436, 420, 224, 40)}" fill="#0a3b32"/><path d="${archPath(76, 436, 420, 224, 40)}" fill="none" stroke="#e2bd62" stroke-width="7"/><path d="${archPath(94, 418, 420, 230, 62)}" fill="url(#niche)"/><path d="${archPath(94, 418, 420, 230, 62)}" fill="none" stroke="#e2bd62" stroke-opacity="0.7" stroke-width="2"/>
  <circle cx="256" cy="244" r="190" fill="url(#light)"/>
  <!-- a star of eight points above the book -->
  ${[0, 45].map((a) => `<rect transform="rotate(${a} 256 156)" x="233" y="133" width="46" height="46" fill="none" stroke="#f0d48a" stroke-width="3"/>`).join('')}<circle cx="256" cy="156" r="11" fill="#f0d48a"/>
  <path d="M-20 420 H532 V540 H-20 Z" fill="url(#carpet)"/><path d="M-20 420 H532" stroke="#e2bd62" stroke-width="4"/>
  <path d="M-20 484 H532 M-20 506 H532" stroke="#e2bd62" stroke-opacity="0.8" stroke-width="2.400"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${4 + i * 36} 487 l8 8 l-8 8 l-8 -8 Z" fill="#e2bd62" fill-opacity="0.85"/>`).join('')}
  <!-- the folding stand: two crossed boards, then the book resting in it -->
  ${shadow(256, 462, 122, 12, 0.32)}
  <path d="M346 326 L370 332 L190 462 H158 Z" fill="#7a4a28"/><path d="M166 326 L142 332 L322 462 H354 Z" fill="url(#wood)"/><path d="M166 326 L142 332 L322 462" stroke="#d9a064" stroke-width="2" fill="none"/><circle cx="256" cy="402" r="6" fill="#e2bd62"/>
  <path d="M256 360 C222 338 160 334 100 350 L112 256 L122 258 L112 338 C164 326 224 328 256 350 C288 328 348 326 400 338 L390 258 L400 256 L412 350 C352 334 290 338 256 360 Z" fill="#8f2f35"/>
  <path d="M256 354 C224 332 164 330 107 343 L110 336 C164 322 224 326 256 348 C288 326 348 322 402 336 L405 343 C348 330 288 332 256 354 Z" fill="#e6d6b0"/>
  ${page(-1)}${page(1)}<path d="M256 268 V348" stroke="#b59c6c" stroke-width="2.500"/><path d="M256 270 Q264 296 260 352 L262 382 L257 376 L252 382 Z" fill="#c8463f"/>
`, { sky: ['#0c3b33', '#125648', '#1a7a62'], defs: `
  ${glow('light', 0.5, 0.5, 0.5, '#ffe7a8', 0.75)}${grad('niche', [[0, '#125a4b'], [1, '#2c8f76']])}${grad('carpet', [[0, '#8f2f35'], [1, '#5f1d26']])}${grad('wood', [[0, '#a8683a'], [1, '#8a5228']])}` });
