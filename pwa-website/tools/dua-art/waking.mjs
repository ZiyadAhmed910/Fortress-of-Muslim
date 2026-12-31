import { bedFrame, frame, glow, grad, cloud, ridgePath, shadow, slippers, S } from './parts.mjs';
// Waking up: an empty bed with the cover turned back, under a window full of early light.
const [X0, X1, Y0, Y1] = [146, 366, 62, 250];
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  <clipPath id="pane"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/></clipPath>
  <g clip-path="url(#pane)">
    <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="url(#dawn)"/>
    <circle cx="306" cy="200" r="130" fill="url(#sunglow)"/><circle cx="306" cy="200" r="19" fill="#fff6d8"/>
    ${cloud(196, 112, 90, '#fff0dc', 0.7)}${cloud(330, 136, 80, '#fff0dc', 0.6)}
    <path d="${ridgePath(206, [[9, 0.02], [4, 0.05]], 3)}" fill="#b98a86"/><path d="${ridgePath(222, [[8, 0.024], [4, 0.06]], 8)}" fill="#7d8a72"/><path d="${ridgePath(238, [[5, 0.03]], 5)}" fill="#55764f"/>
  </g>
  <path d="M256 ${Y0} V${Y1} M${X0} 146 H${X1}" stroke="#f3e7cf" stroke-width="7"/>
  <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="none" stroke="#f3e7cf" stroke-width="12"/>
  <rect x="${X0 - 6}" y="${Y0 - 6}" width="${X1 - X0 + 12}" height="${Y1 - Y0 + 12}" fill="none" stroke="#b7936a" stroke-width="2"/>
  <rect x="${X0 - 20}" y="${Y1 + 4}" width="${X1 - X0 + 40}" height="13" rx="2" fill="#f3e7cf"/><rect x="${X0 - 20}" y="${Y1 + 13}" width="${X1 - X0 + 40}" height="4" fill="#b7936a" fill-opacity="0.6"/>
  <!-- curtains drawn to the sides, on a pole -->
  <rect x="86" y="40" width="340" height="6" rx="3" fill="#8a5f38"/><circle cx="84" cy="43" r="7" fill="#8a5f38"/><circle cx="428" cy="43" r="7" fill="#8a5f38"/>
  ${[[100, 1], [412, -1]].map(([x, d]) => `<path d="M${x} 46 H${x + d * 60} Q${x + d * 54} 150 ${x + d * 24} 206 Q${x + d * 34} 250 ${x + d * 40} 292 H${x - d * 4} Z" fill="url(#cloth)"/>
    ${[12, 25, 38].map((k) => `<path d="M${x + d * k} 46 Q${x + d * k * 0.95} 150 ${x + d * (8 + k * 0.28)} 206 Q${x + d * (k * 0.7 + 2)} 250 ${x + d * k * 0.8} 292" stroke="#9c5f3c" stroke-opacity="0.45" stroke-width="2" fill="none"/>`).join('')}
    <path d="M${x - d * 2} 200 Q${x + d * 14} 212 ${x + d * 28} 202" stroke="#e6c077" stroke-width="5" fill="none"/>`).join('')}
  <!-- light from the window on the floor and the bed -->
  <rect y="430" width="${S}" height="90" fill="url(#floor)"/>
  ${shadow(256, 470, 214, 16, 0.3)}
  ${bedFrame}
  <!-- the cover, turned back on itself -->
  <path d="M238 372 Q300 352 418 362 Q428 400 420 432 Q330 440 262 434 Q240 410 238 372 Z" fill="url(#cover)"/>
  <path d="M238 372 Q256 340 300 346 Q316 372 312 436 Q280 440 262 434 Q240 410 238 372 Z" fill="#fbf3e4"/><path d="M300 346 Q316 372 312 436" stroke="#cdb996" stroke-width="2.4" fill="none"/>
  <path d="M262 366 Q276 392 272 430 M284 356 Q296 388 292 434" stroke="#dccdb4" stroke-width="2" fill="none"/>
  <path d="M340 364 Q350 400 344 436 M380 362 Q390 396 384 435" stroke="#2f6d63" stroke-width="2.4" stroke-opacity="0.6" fill="none"/>
  <path d="M316 412 Q370 418 421 410" stroke="#e8c777" stroke-width="4" fill="none"/>
  <!-- slippers on the floor -->
  ${slippers(168, 484)}
  <path d="M190 270 H330 L430 512 H40 Z" fill="url(#beam)"/>
`, { sky: ['#e9cfa6', '#e4c493', '#caa06c'], lattice: false, defs: `
  ${glow('sunglow', 0.5, 0.5, 0.5, '#ffe3a0', 0.9)}
  ${grad('wall', [[0, '#e3c79c'], [0.8, '#efd9b4'], [1, '#d3b184']])}${grad('dawn', [[0, '#8fb9d6'], [0.45, '#f3cfa8'], [0.8, '#ffdf9e']])}
  ${grad('floor', [[0, '#a97c50'], [1, '#7f5631']])}${grad('cloth', [[0, '#d3895a'], [1, '#bd7146']])}${grad('wood', [[0, '#a06a3c'], [1, '#6f4526']])}
  ${grad('cover', [[0, '#4c9484'], [1, '#2f6d63']])}${grad('beam', [[0, '#fff3cf', 0.42], [1, '#fff3cf', 0.04]])}` });
