import { cloud, frame, glow, grad, rng, shadow, turned, S } from './parts.mjs';
// Being unwell, and visiting someone who is: honey, dates, water and flowers by a sunny window.
const r = rng(49);
const [X0, X1, Y0, Y1] = [70, 300, 44, 262];
const flower = (x, y, q, c) => `<g>${Array.from({ length: 7 }, (_, i) => `<ellipse transform="rotate(${i * 51.400} ${x} ${y})" cx="${x}" cy="${y - 9 * q}" rx="${5 * q}" ry="${9 * q}" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y}" r="${5 * q}" fill="#f0bd4a"/></g>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  <clipPath id="p"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/></clipPath>
  <g clip-path="url(#p)"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="url(#sky2)"/><circle cx="118" cy="92" r="110" fill="url(#sunglow)"/>${cloud(228, 104, 110, '#fff', 0.85)}${cloud(130, 156, 80, '#fff', 0.7)}
    <path d="M60 232 Q140 196 220 220 Q280 206 310 214 V280 H60 Z" fill="#8fbf84"/><path d="M60 250 Q160 226 310 246 V280 H60 Z" fill="#6aa468"/></g>
  <path d="M185 ${Y0} V${Y1} M${X0} 146 H${X1}" stroke="#fbf5e6" stroke-width="7"/><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="none" stroke="#fbf5e6" stroke-width="13"/><rect x="${X0 - 7}" y="${Y0 - 7}" width="${X1 - X0 + 14}" height="${Y1 - Y0 + 14}" fill="none" stroke="#a9bfae" stroke-width="2"/>
  <rect x="${X0 - 22}" y="${Y1 + 6}" width="${X1 - X0 + 44}" height="13" rx="2" fill="#fbf5e6"/><rect x="${X0 - 22}" y="${Y1 + 16}" width="${X1 - X0 + 44}" height="4" fill="#a9bfae"/>
  <path d="M96 270 H280 L470 512 H190 Z" fill="url(#beam)"/>
  <!-- the table -->
  <rect y="392" width="${S}" height="22" fill="#b98354"/><rect y="392" width="${S}" height="6" fill="#d8a673"/><rect y="414" width="${S}" height="110" fill="url(#wood)"/><path d="M0 446 H512 M0 482 H512" stroke="#7d5230" stroke-opacity="0.4" stroke-width="2"/>
  <path d="M96 392 H436 L450 440 Q440 446 430 440 Q420 446 410 440 Q400 446 390 440 Q380 446 370 440 Q360 446 350 440 Q340 446 330 440 Q320 446 310 440 Q300 446 290 440 Q280 446 270 440 Q260 446 250 440 Q240 446 230 440 Q220 446 210 440 Q200 446 190 440 Q180 446 170 440 Q160 446 150 440 Q140 446 130 440 Q120 446 110 440 Q100 446 84 440 Z" fill="#f7f0e0"/><path d="M92 420 H444" stroke="#5a9a8c" stroke-width="3"/><path d="M90 427 H446" stroke="#5a9a8c" stroke-width="1.400"/>
  <!-- flowers in a jug -->
  ${shadow(394, 392, 40, 6, 0.2)}
  ${[[-34, -112], [-12, -146], [16, -128], [38, -104], [2, -98]].map(([dx, dy]) => `<path d="M${394 + dx * 0.150} 306 Q${394 + dx * 0.400} ${330 + dy * 0.500} ${394 + dx} ${334 + dy}" stroke="#4c8a55" stroke-width="3" fill="none"/>`).join('')}
  ${[[360, 268, -40], [430, 262, 36], [380, 246, -20], [414, 236, 24]].map(([x, y, a]) => `<ellipse transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y}" rx="6" ry="17" fill="#5f9f62"/>`).join('')}
  ${flower(360, 222, 1.250, '#fffaf0')}${flower(382, 188, 1.350, '#f3b7b0')}${flower(410, 206, 1.250, '#fffaf0')}${flower(432, 230, 1.200, '#f3b7b0')}${flower(396, 236, 1.150, '#f7d58c')}
  ${turned(394, [[290, 20], [300, 17], [318, 22], [350, 36], [376, 32], [392, 24]], 'url(#glaze)')}<path d="M362 342 Q394 352 426 342 M366 366 Q394 374 422 366" stroke="#fff" stroke-opacity="0.6" stroke-width="2" fill="none"/>
  <!-- honey, its wooden dipper across the top -->
  ${shadow(168, 393, 46, 6, 0.2)}
  <path d="M130 326 Q122 334 122 346 V378 Q122 392 136 392 H200 Q214 392 214 378 V346 Q214 334 206 326 Z" fill="url(#honey)"/><path d="M132 338 Q128 346 128 356 V378" stroke="#fff6d8" stroke-opacity="0.8" stroke-width="5" stroke-linecap="round" fill="none"/>
  <rect x="128" y="314" width="80" height="14" rx="3" fill="#f3e3b8" fill-opacity="0.95"/><ellipse cx="168" cy="314" rx="38" ry="6" fill="#d9912c"/>
  <path d="M176 312 L226 262" stroke="#a87443" stroke-width="6" stroke-linecap="round"/><g transform="rotate(45 170 314)">${[0, 1, 2, 3].map((i) => `<ellipse cx="170" cy="${302 + i * 6}" rx="${11 - Math.abs(i - 1.500) * 2.500}" ry="3" fill="${i % 2 ? '#8f5e32' : '#b9834e'}"/>`).join('')}</g>
  <path d="M142 348 H194 V382 H142 Z" fill="#fdf3d4"/>${[[161, 360], [175, 360], [168, 371]].map(([x, y]) => `<path d="M${x} ${y - 6} l6 3 v6 l-6 3 l-6 -3 v-6 Z" fill="#efb64a" stroke="#b9781f" stroke-width="1.400"/>`).join('')}
  <!-- a glass of water -->
  ${shadow(262, 393, 26, 5, 0.2)}<path d="M238 318 H286 L281 386 Q280 392 274 392 H250 Q244 392 243 386 Z" fill="#e8f6f8" fill-opacity="0.75"/><path d="M240 338 H284 L281 386 Q280 392 274 392 H250 Q244 392 243 386 Z" fill="#8fcbdc" fill-opacity="0.75"/><ellipse cx="262" cy="338" rx="22" ry="4" fill="#c6eaf2"/><ellipse cx="262" cy="318" rx="24" ry="4.500" fill="none" stroke="#fff" stroke-width="2"/><path d="M247 330 L250 382" stroke="#fff" stroke-opacity="0.9" stroke-width="3" stroke-linecap="round"/>
  <!-- a dish of dates -->
  ${shadow(318, 402, 46, 5, 0.2)}${[[-24, 0], [-8, -3], [9, -2], [25, 1], [-15, -13], [1, -16], [17, -13], [2, -27]].map(([dx, dy], i) => `<ellipse transform="rotate(${(i * 37) % 60 - 30} ${318 + dx} ${380 + dy})" cx="${318 + dx}" cy="${380 + dy}" rx="11" ry="6.500" fill="${['#7a3c20', '#96502b', '#6a3119'][i % 3]}"/><path transform="rotate(${(i * 37) % 60 - 30} ${318 + dx} ${380 + dy})" d="M${312 + dx} ${377 + dy} h9" stroke="#e0a070" stroke-opacity="0.7" stroke-width="1.600"/>`).join('')}
  <path d="M272 382 H364 Q358 402 334 404 H302 Q278 402 272 382 Z" fill="url(#glaze)"/><path d="M280 390 H356" stroke="#fff" stroke-opacity="0.5" stroke-width="2"/>
`, { sky: ['#dfe9dc', '#dfe9dc', '#dfe9dc'], lattice: false, defs: `
  ${glow('sunglow', 0.5, 0.5, 0.5, '#fff6d0', 1)}
  ${grad('wall', [[0, '#d5e2d2'], [1, '#e9ecd9']])}${grad('sky2', [[0, '#8ecbe4'], [1, '#e6f3e2']])}${grad('beam', [[0, '#fffbe2', 0.6], [1, '#fffbe2', 0.05]])}${grad('wood', [[0, '#a8744a'], [1, '#86583a']])}
  ${grad('honey', [[0, '#e8a43a'], [0.5, '#f5bf55'], [1, '#c57c1e']], [1, 0])}${grad('glaze', [[0, '#2f7f82'], [0.4, '#66b5b0'], [1, '#27696e']], [1, 0])}` });
