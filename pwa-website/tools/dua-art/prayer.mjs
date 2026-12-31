import { archPath, C, frame, glow, grad, lantern, rng, S } from './parts.mjs';
// The prayer itself: the quiet front of a prayer hall, a mat laid out toward the mihrab.
const r = rng(16);
const mihrab = archPath(186, 326, 330, 176, 74);
const star = (x, y, q, fill) => `<path d="${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; const k = i % 2 ? q * 0.62 : q; return `${i ? 'L' : 'M'}${(x + Math.sin(a) * k).toFixed(1)} ${(y - Math.cos(a) * k).toFixed(1)}`; }).join('')} Z" fill="${fill}"/>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  <!-- tall side windows -->
  ${[74, 438].map((x) => `<path d="${archPath(x - 36, x + 36, 236, 128, 74)}" fill="url(#dawn)"/><path d="M${x} 80 V236 M${x - 36} 142 H${x + 36} M${x - 36} 190 H${x + 36}" stroke="#d9c79c" stroke-width="4"/><path d="${archPath(x - 36, x + 36, 236, 128, 74)}" fill="none" stroke="#e9dab4" stroke-width="9"/>`).join('')}
  <!-- tiled dado -->
  <rect y="262" width="${S}" height="68" fill="#24697a"/>${Array.from({ length: 15 }, (_, i) => `${star(4 + i * 36, 296, 14, '#e9dab4')}${star(4 + i * 36, 296, 8, '#c8924a')}`).join('')}<rect y="258" width="${S}" height="7" fill="#e9dab4"/><rect y="326" width="${S}" height="7" fill="#e9dab4"/>
  <!-- the mihrab in its frame -->
  <rect x="160" y="38" width="192" height="294" fill="#1f5f6e"/><rect x="166" y="44" width="180" height="288" fill="none" stroke="#e2bf72" stroke-width="3"/>
  ${Array.from({ length: 9 }, (_, i) => star(176, 66 + i * 32, 7, '#e2bf72') + star(336, 66 + i * 32, 7, '#e2bf72')).join('')}
  <path d="${mihrab}" fill="url(#niche)"/><clipPath id="m"><path d="${mihrab}"/></clipPath>
  <g clip-path="url(#m)"><path d="M212 330 V190 Q212 120 256 96 Q300 120 300 190 V330 Z" fill="#fff1c6" fill-opacity="0.55"/><path d="M186 176 H326" stroke="#c79a54" stroke-width="3"/>${Array.from({ length: 7 }, (_, i) => `<path d="M256 74 Q${196 + i * 20} 120 ${190 + i * 22} 176" stroke="#c79a54" stroke-opacity="0.5" stroke-width="1.600" fill="none"/>`).join('')}</g>
  <path d="${mihrab}" fill="none" stroke="#e2bf72" stroke-width="6"/>
  ${lantern(C, 76, 142, 0.95)}
  ${[110, 402].map((x) => lantern(x, -4, 34, 0.7)).join('')}
  <!-- the carpet, its rows running across, and a mat laid on it -->
  <rect y="332" width="${S}" height="190" fill="url(#carpet)"/>
  ${[[346, 3], [368, 4], [398, 5], [438, 7], [490, 9]].map(([y, h]) => `<rect y="${y}" width="${S}" height="${h}" fill="#e2bf72" fill-opacity="0.75"/><rect y="${y + h + 2}" width="${S}" height="${h * 0.35}" fill="#e2bf72" fill-opacity="0.45"/>`).join('')}
  <path d="M208 352 H304 L352 504 H160 Z" fill="#000" fill-opacity="0.25" transform="translate(0 6)"/>
  <path d="M208 352 H304 L352 504 H160 Z" fill="#8c2f3a"/><path d="M214 358 H298 L342 497 H170 Z" fill="none" stroke="#e8c880" stroke-width="2.6"/><path d="M219 364 H293 L333 490 H179 Z" fill="#a63d47"/>
  <path d="M196 482 L209 410 Q214 386 256 374 Q298 386 303 410 L316 482 Z" fill="#23606c"/><path d="M196 482 L209 410 Q214 386 256 374 Q298 386 303 410 L316 482 Z" fill="none" stroke="#e8c880" stroke-width="2.4"/>
  ${star(256, 446, 20, '#e8c880')}${star(256, 446, 12, '#a63d47')}${star(256, 446, 5, '#e8c880')}
  ${Array.from({ length: 24 }, (_, i) => `<path d="M${163 + i * 8.100} 504 l${(i - 12) * 0.25} 9" stroke="#f0e0b8" stroke-width="2"/>`).join('')}${Array.from({ length: 14 }, (_, i) => `<path d="M${211 + i * 7} 352 v-5" stroke="#f0e0b8" stroke-width="1.600"/>`).join('')}
`, { sky: ['#e4d3ab', '#e4d3ab', '#e4d3ab'], lattice: false, defs: `
  ${glow('lampglow', 0.5, 0.5, 0.5, '#ffe09a', 0.8)}
  ${grad('wall', [[0, '#efe2c2'], [1, '#dcc799']])}${grad('dawn', [[0, '#8fc0d8'], [0.7, '#f7dcae'], [1, '#fbe9c4']])}${grad('niche', [[0, '#c98f48'], [0.5, '#f4d490'], [1, '#fff0c4']])}${grad('carpet', [[0, '#1d5a50'], [1, '#143f3a']])}` });
