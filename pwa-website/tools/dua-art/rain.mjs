import { bush, frame, glow, grad, meadow, ridgePath, rng, S } from './parts.mjs';
// Asking for rain, rain, after rain, and clear skies: a shower over green terraces, a rainbow behind it.
const r = rng(63);
const bank = (y, fill, seed, h, x0 = -26, n = 15) => { const q = rng(seed); return Array.from({ length: n }, (_, i) => `<ellipse cx="${(x0 + i * 40 + q() * 18).toFixed(0)}" cy="${(y + q() * 20).toFixed(0)}" rx="${(44 + q() * 32).toFixed(0)}" ry="${(h + q() * 14).toFixed(0)}" fill="${fill}"/>`).join(''); };
const terrace = (y, h, fill, edge, seed) => { const q = rng(seed); const a = 10 + q() * 8; const p = q() * 6; const pts = Array.from({ length: 28 }, (_, i) => { const x = -20 + i * 21; return `${x} ${(y + Math.sin(x * 0.012 + p) * a).toFixed(1)}`; }); return `<path d="M${pts.join(' L')} V540 H-20 Z" fill="${fill}"/><path d="M${pts.join(' L')}" stroke="${edge}" stroke-width="${h}" fill="none"/>`; };
export default () => frame(`
  <circle cx="420" cy="170" r="230" fill="url(#sunglow)"/>
  <!-- the rainbow -->
  ${['#e88a7a', '#f0b46a', '#f4e08a', '#8fcf9a', '#7fb6dc', '#a99ad0'].map((c, i) => `<path d="M${58 + i * 9} 350 A${206 - i * 9} ${206 - i * 9} 0 0 1 ${470 - i * 9} 350" stroke="${c}" stroke-opacity="0.62" stroke-width="9.500" fill="none"/>`).join('')}
  ${bank(74, '#a3b0c0', 6, 30)}${bank(48, '#8492a8', 2, 34)}${bank(12, '#6b7a94', 8, 38)}
  <path d="${ridgePath(300, [[20, 0.015], [8, 0.04]], 3)}" fill="#86aba6"/>
  <!-- terraces with a channel of water between them -->
  ${terrace(330, 5, '#8fbf72', '#c3da92', 4)}${[[70, 330, 0.460], [118, 326, 0.380], [410, 334, 0.460], [456, 330, 0.380]].map(([x, y, q]) => bush(x, y, q)).join('')}
  ${terrace(364, 6, '#76ad62', '#b4d286', 11)}${terrace(404, 7, '#5f9a56', '#a2c67a', 5)}${terrace(452, 8, '#4a8650', '#8db86c', 17)}
  <path d="M250 334 Q266 352 246 368 Q224 388 254 408 Q290 432 252 458 Q220 482 236 540 H330 Q300 486 322 458 Q346 428 296 404 Q262 386 276 366 Q288 350 272 334 Z" fill="url(#water)"/><path d="M262 340 Q272 354 258 370 Q240 388 270 406 Q312 430 282 460 Q256 488 278 530" stroke="#fff" stroke-opacity="0.55" stroke-width="2.400" fill="none"/>
  ${[[60, 392], [150, 396], [380, 392], [470, 388], [90, 438], [180, 440], [370, 434], [450, 440]].map(([x, y]) => Array.from({ length: 4 }, (_, i) => `<path d="M${x + i * 21 - 32} ${y} q-3 -8 -7 -10 M${x + i * 21 - 32} ${y} q0 -10 0 -14 M${x + i * 21 - 32} ${y} q3 -8 7 -10" stroke="#d2e79a" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('')).join('')}
  ${meadow(r, { y0: 474, y1: 518, n: 130, flowers: 30 })}
  <!-- the shower -->
  ${Array.from({ length: 170 }, () => { const x = r() * 540; const y = 70 + r() * 400; const l = 13 + r() * 15; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${(-l * 0.2).toFixed(1)} ${l.toFixed(1)}" stroke="#f2faff" stroke-opacity="${(0.35 + r() * 0.4).toFixed(2)}" stroke-width="1.700" stroke-linecap="round"/>`; }).join('')}
  ${Array.from({ length: 12 }, () => { const x = 240 + r() * 76; const y = 412 + r() * 96; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="7" ry="2.200" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.300"/>`; }).join('')}
`, { sky: ['#8fa3ba', '#bcd6dc', '#f0efcf'], lattice: false, defs: `${glow('sunglow', 0.5, 0.5, 0.5, '#fff3bf', 0.8)}${grad('water', [[0, '#cfeef2'], [1, '#5fa9c4']])}` });
