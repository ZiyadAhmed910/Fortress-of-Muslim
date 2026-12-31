import { archPath, frame, glow, grad, meadow, ridgePath, rng, S } from './parts.mjs';
// Seeking protection: a fortress on its hill, lit from within, unmoved while a storm passes over.
const r = rng(36);
const crenels = (x0, x1, y, w = 12) => { let g = ''; for (let x = x0; x < x1 - w / 2; x += w * 1.700) g += `<rect x="${x.toFixed(1)}" y="${y - 12}" width="${w}" height="13" fill="#c9ad84"/><rect x="${x.toFixed(1)}" y="${y - 12}" width="${w}" height="3" fill="#ecd6ab"/>`; return g; };
const blocks = (x0, x1, y0, y1) => Array.from({ length: Math.round((x1 - x0) * (y1 - y0) / 900) }, () => { const x = x0 + r() * (x1 - x0 - 18); const y = y0 + Math.floor(r() * ((y1 - y0) / 11)) * 11; return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(10 + r() * 9).toFixed(0)}" height="7" rx="1.500" fill="${r() < 0.5 ? '#e2c698' : '#8f7450'}" fill-opacity="0.3"/>`; }).join('');
const tower = (x, w, top, base) => `<path d="M${x - w} ${base} L${x - w * 0.9} ${top} H${x + w * 0.9} L${x + w} ${base} Z" fill="url(#stone)"/>${blocks(x - w * 0.8, x + w * 0.8, top + 16, base - 6)}<rect x="${x - w * 1.050}" y="${top - 8}" width="${w * 2.100}" height="10" fill="#d9bd90"/><rect x="${x - w * 1.050}" y="${top}" width="${w * 2.100}" height="3" fill="#6d5538" fill-opacity="0.6"/>${crenels(x - w * 1.050, x + w * 1.050, top - 7, 11)}
  <path d="${archPath(x - 7, x + 7, top + 52, top + 36, top + 24)}" fill="#ffd98a"/><circle cx="${x}" cy="${top + 38}" r="30" fill="url(#windowglow)"/>`;
const cloudBank = (y, fill, seed, h) => { const q = rng(seed); return Array.from({ length: 15 }, (_, i) => `<ellipse cx="${(i * 40 - 26 + q() * 18).toFixed(0)}" cy="${(y + q() * 22).toFixed(0)}" rx="${(44 + q() * 34).toFixed(0)}" ry="${(h + q() * 16).toFixed(0)}" fill="${fill}"/>`).join(''); };
export default () => frame(`
  ${cloudBank(112, '#5d6a86', 5, 34)}${cloudBank(74, '#47536f', 9, 40)}${cloudBank(30, '#333d58', 3, 46)}
  <!-- the sky clears low down, behind the walls -->
  <circle cx="256" cy="262" r="236" fill="url(#breakglow)"/>
  <path d="${ridgePath(330, [[18, 0.016], [8, 0.04]], 4)}" fill="#52617a"/>
  <!-- rain on both sides, not on the fortress -->
  ${Array.from({ length: 90 }, () => { const left = r() < 0.5; const x = left ? r() * 140 - 10 : 384 + r() * 140; const y = 130 + r() * 230; const l = 10 + r() * 14; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${(-l * 0.32).toFixed(1)} ${l.toFixed(1)}" stroke="#cfdcf0" stroke-opacity="${(0.25 + r() * 0.35).toFixed(2)}" stroke-width="1.500"/>`; }).join('')}
  <circle cx="470" cy="180" r="90" fill="url(#flash)"/><path d="M478 116 L468 146 L477 160 L460 192 L468 204 L456 236" stroke="#fbf8e2" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" fill="none"/><path d="M477 160 L492 180 L488 196 M460 192 L446 208" stroke="#fbf8e2" stroke-width="1.800" stroke-linecap="round" fill="none"/>
  <!-- the hill -->
  <path d="M-20 470 Q70 404 146 372 Q256 336 366 372 Q440 402 532 462 V540 H-20 Z" fill="url(#hill)"/>
  <!-- outer wall, towers, keep, gate -->
  <rect x="204" y="188" width="104" height="110" fill="url(#stone)"/>${blocks(210, 302, 204, 290)}<rect x="198" y="180" width="116" height="10" fill="#d9bd90"/><rect x="198" y="188" width="116" height="3" fill="#6d5538" fill-opacity="0.6"/>${crenels(198, 314, 181, 12)}
  ${[232, 280].map((x) => `<path d="${archPath(x - 8, x + 8, 246, 228, 214)}" fill="#ffd98a"/><circle cx="${x}" cy="230" r="34" fill="url(#windowglow)"/>`).join('')}
  <path d="M256 169 V128" stroke="#6b4a2c" stroke-width="3.500"/><path d="M257 130 Q276 124 292 132 Q282 141 293 150 Q275 146 257 152 Z" fill="#2f8a6e"/>
  <rect x="136" y="266" width="240" height="116" fill="url(#stone)"/>${blocks(150, 210, 284, 374)}${blocks(302, 362, 284, 374)}<rect x="130" y="258" width="252" height="9" fill="#d9bd90"/><rect x="130" y="266" width="252" height="3" fill="#6d5538" fill-opacity="0.6"/>${crenels(132, 382, 259, 12)}
  ${tower(128, 30, 226, 392)}${tower(384, 30, 226, 392)}
  <path d="${archPath(212, 300, 386, 322, 280)}" fill="#e6cda0"/><path d="${archPath(222, 290, 386, 326, 292)}" fill="#6a4426"/><path d="M256 294 V386" stroke="#3f2612" stroke-width="3"/>${[322, 346, 370].map((y) => `<path d="M223 ${y} H289" stroke="#2f2a26" stroke-width="4"/>${[230, 244, 268, 282].map((x) => `<circle cx="${x}" cy="${y}" r="2.200" fill="#c9a86a"/>`).join('')}`).join('')}
  ${[202, 310].map((x) => `<path d="M${x} 344 V328" stroke="#5d4026" stroke-width="4"/><circle cx="${x}" cy="320" r="32" fill="url(#windowglow)"/><path d="M${x} 330 q-8 -10 0 -24 q8 14 0 24 Z" fill="#ffb84a"/><path d="M${x} 329 q-3.500 -5 0 -12 q4 7 0 12 Z" fill="#fff3c4"/>`).join('')}
  <!-- the road up to the gate -->
  <path d="M222 386 H290 Q300 420 262 450 Q232 476 268 532 H150 Q150 474 204 442 Q236 420 222 386 Z" fill="url(#road)"/>
  ${meadow(r, { y0: 438, y1: 516, n: 90, x1: 150, blade: ['#5d8a5c', '#3f6e4c', '#75a068'] })}${meadow(r, { y0: 430, y1: 516, n: 110, x0: 300, blade: ['#5d8a5c', '#3f6e4c', '#75a068'] })}
`, { sky: ['#2b3450', '#6b7894', '#c9b9a0'], lattice: false, defs: `
  ${glow('windowglow', 0.5, 0.5, 0.5, '#ffd27a', 0.6)}${glow('breakglow', 0.5, 0.5, 0.5, '#ffdf9e', 0.85)}${glow('flash', 0.5, 0.5, 0.5, '#e8ecff', 0.45)}
  ${grad('hill', [[0, '#5d8757'], [1, '#2f5642']])}${grad('road', [[0, '#d9c193'], [1, '#a58a60']])}
  ${grad('stone', [[0, '#a98c62'], [0.42, '#dcc092'], [1, '#8f7450']], [1, 0])}` });
