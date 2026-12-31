import { archPath, cloud, frame, glow, grad, ridgePath, rng, shadow, palm, S } from './parts.mjs';
// Setting out, the road, arriving and coming home: a road over open country, a town ahead, bags by the wayside.
const r = rng(95);
const hut = (x, y, w, h, c) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x - 1.500}" y="${y - h - 3}" width="${w + 3}" height="3.500" fill="${c}"/><rect x="${x + w * 0.62}" y="${y - h}" width="${w * 0.38}" height="${h}" fill="#000" fill-opacity="0.08"/>${w > 17 ? `<path d="${archPath(x + 5, x + 10, y - h * 0.4, y - h * 0.62, y - h * 0.76)}" fill="#6a4a50"/>` : ''}`;
export default () => frame(`
  <circle cx="318" cy="196" r="230" fill="url(#sunglow)"/><circle cx="318" cy="196" r="30" fill="#fff6d8"/>
  ${cloud(96, 96, 190, '#fff1e0', 0.7)}${cloud(430, 82, 150, '#fff1e0', 0.65)}${cloud(220, 142, 110, '#fff1e0', 0.5)}
  ${[[150, 128], [176, 118], [200, 130], [170, 142]].map(([x, y]) => `<path d="M${x - 9} ${y - 3} q5 -5 9 2 q4 -7 9 -2" stroke="#5f5468" stroke-width="2.200" fill="none" stroke-linecap="round"/>`).join('')}
  <path d="${ridgePath(236, [[24, 0.014], [9, 0.039]], 4)}" fill="#b497ab"/><path d="${ridgePath(262, [[14, 0.02], [6, 0.05]], 9)}" fill="#c99b86"/>
  <!-- the town where the road goes -->
  ${hut(296, 280, 24, 18, '#f0d6ae')}${hut(322, 280, 20, 26, '#e8c99c')}${hut(384, 280, 26, 20, '#f0d6ae')}${hut(410, 280, 18, 14, '#e8c99c')}
  <rect x="344" y="234" width="8" height="48" fill="#c9a87e"/><rect x="344" y="234" width="3" height="48" fill="#e6cca0"/><rect x="341.500" y="246" width="13" height="3" fill="#d8bd92"/><path d="M343 236 Q348 224 353 236 Z" fill="#4f9a86"/><path d="M356 264 Q356 250 368 245 Q380 250 380 264 Z" fill="#4f9a86"/><rect x="354" y="263" width="28" height="19" fill="#f4e2c2"/><path d="M368 245 V240" stroke="#c9a24a" stroke-width="1.600"/>${hut(330, 283, 18, 13, '#f0d6ae')}
  <path d="M-20 288 Q120 266 270 280 Q400 270 532 284 V540 H-20 Z" fill="url(#land)"/>
  <!-- the road, nearer and wider in each bend -->
  <path d="M352 279 Q330 290 360 304 Q396 320 330 342 Q246 368 250 412 Q256 470 190 540 H430 Q400 470 366 420 Q344 380 400 346 Q438 320 392 302 Q352 290 364 279 Z" fill="#f3dfb6"/><path d="M358 280 Q341 291 376 303 Q416 320 364 344 Q292 376 306 414 Q326 470 312 540" stroke="#d2b07e" stroke-width="3" stroke-dasharray="13 12" fill="none"/>
  <path d="M352 279 Q330 290 360 304 Q396 320 330 342 Q246 368 250 412 Q256 470 190 540" stroke="#c99a68" stroke-width="3" fill="none"/><path d="M430 540 Q400 470 366 420 Q344 380 400 346 Q438 320 392 302 Q352 290 364 279" stroke="#c99a68" stroke-width="3" fill="none"/>
  ${Array.from({ length: 42 }, () => { const y = 300 + r() * 210; const left = r() < 0.6; const x = left ? r() * (y > 420 ? 170 : 210) : (y > 420 ? 440 : 440) + r() * 70; const k = (y - 280) / 230; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(-2 - k * 3).toFixed(1)} ${(-4 - k * 8).toFixed(1)} ${(-4 - k * 5).toFixed(1)} ${(-5 - k * 9).toFixed(1)} M${x.toFixed(0)} ${y.toFixed(0)} q0 ${(-5 - k * 9).toFixed(1)} 0 ${(-7 - k * 12).toFixed(1)} M${x.toFixed(0)} ${y.toFixed(0)} q${(2 + k * 3).toFixed(1)} ${(-4 - k * 8).toFixed(1)} ${(4 + k * 5).toFixed(1)} ${(-5 - k * 9).toFixed(1)}" stroke="#8f8a4c" stroke-width="${(1 + k * 1.500).toFixed(1)}" fill="none" stroke-linecap="round"/>`; }).join('')}
  ${shadow(446, 402, 34, 6, 0.2)}${palm(446, 402, 150, 10)}
  <!-- the bags, packed and set down beside the road -->
  ${shadow(118, 474, 98, 12, 0.24)}
  <path d="M74 384 q0 -20 18 -20 h28 q18 0 18 20" stroke="#5a341c" stroke-width="7" fill="none"/><rect x="42" y="382" width="128" height="90" rx="9" fill="url(#leather)"/><rect x="42" y="382" width="128" height="16" rx="8" fill="#fff" fill-opacity="0.13"/><path d="M42 412 H170" stroke="#5a341c" stroke-width="3"/>${[68, 134].map((x) => `<rect x="${x}" y="382" width="11" height="90" fill="#5f371e"/><rect x="${x - 2.500}" y="407" width="16" height="13" rx="2" fill="#e2b75a"/><rect x="${x + 1.500}" y="410.500" width="8" height="6" fill="#5f371e"/>`).join('')}${[[46, 386], [166, 386], [46, 468], [166, 468]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="#e2b75a"/>`).join('')}
  <!-- a rolled mat and a water skin -->
  <rect x="150" y="446" width="76" height="27" rx="13" fill="#2f7a72"/><path d="M168 446 V473 M206 446 V473" stroke="#e2b75a" stroke-width="4"/><ellipse cx="221" cy="459.500" rx="8" ry="13" fill="#245f59"/><path d="M221 451 a5 8.500 0 1 1 -3 13" stroke="#7fc0b2" stroke-width="2" fill="none"/>
`, { sky: ['#8fb9d6', '#f3d2b4', '#ffe7bd'], lattice: false, defs: `${glow('sunglow', 0.5, 0.5, 0.5, '#fff0c0', 0.95)}${grad('land', [[0, '#e3bd84'], [1, '#c08a58']])}${grad('leather', [[0, '#a5663a'], [1, '#7c4726']])}` });
