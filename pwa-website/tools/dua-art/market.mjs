import { archPath, frame, glow, grad, lantern, receding, rng, shadow, S } from './parts.mjs';
// Entering a market: one shop front open in a vaulted lane, its goods set out in baskets.
const r = rng(98);
const heap = (x, y, w, h, colours, size, seed) => { const q = rng(seed); let g = ''; for (let row = 4; row >= 0; row -= 1) { const k = 1 - row / 5.500; const yy = y - row * h / 4.600; const c = Math.max(2, Math.round((w * 2 * k) / (size * 1.550))); for (let i = 0; i < c; i += 1) { const xx = x + ((i + 0.5) / c - 0.5) * 2 * w * k; g += `<circle cx="${(xx + q() * 2).toFixed(1)}" cy="${(yy + q() * 2).toFixed(1)}" r="${size}" fill="${colours[Math.floor(q() * colours.length)]}"/><circle cx="${(xx - size * 0.3).toFixed(1)}" cy="${(yy - size * 0.35).toFixed(1)}" r="${(size * 0.25).toFixed(1)}" fill="#fff" fill-opacity="0.45"/>`; } } return g; };
const basket = (x, y, w, h) => `${shadow(x, y + h, w * 0.95, 6, 0.26)}<path d="M${x - w} ${y} H${x + w} L${x + w * 0.76} ${y + h} H${x - w * 0.76} Z" fill="#b57f43"/>${Array.from({ length: 4 }, (_, j) => Array.from({ length: 9 }, (_, i) => { const k = 1 - (j + 0.5) / 4 * 0.24; const ww = (2 * w * k) / 9; const xx = x - w * k + i * ww; return (i + j) % 2 ? `<rect x="${xx.toFixed(1)}" y="${(y + 4 + j * (h - 6) / 4).toFixed(1)}" width="${ww.toFixed(1)}" height="${((h - 6) / 4).toFixed(1)}" fill="#8f5d2c"/>` : ''; }).join('')).join('')}<rect x="${x - w - 3}" y="${y - 4}" width="${2 * w + 6}" height="9" rx="4" fill="#d3a05c"/>`;
const cone = (x, y, w, h, c, d) => `<path d="M${x - w} ${y} Q${x - w * 0.3} ${y - h * 0.7} ${x} ${y - h} Q${x + w * 0.3} ${y - h * 0.7} ${x + w} ${y} Z" fill="${c}"/><path d="M${x} ${y - h} Q${x + w * 0.3} ${y - h * 0.7} ${x + w} ${y} H${x + w * 0.2} Z" fill="${d}"/>`;
const jar = (x, y, c) => `<path d="M${x - 11} ${y - 26} Q${x - 15} ${y - 22} ${x - 15} ${y - 16} V${y - 3} Q${x - 15} ${y} ${x - 12} ${y} H${x + 12} Q${x + 15} ${y} ${x + 15} ${y - 3} V${y - 16} Q${x + 15} ${y - 22} ${x + 11} ${y - 26} Z" fill="${c}"/><rect x="${x - 11}" y="${y - 32}" width="22" height="7" rx="2" fill="#d9b36a"/><path d="M${x - 10} ${y - 18} V${y - 5}" stroke="#fff" stroke-opacity="0.45" stroke-width="2.500" stroke-linecap="round"/>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  ${Array.from({ length: 60 }, () => { const x = Math.floor(r() * 11) * 48; const row = Math.floor(r() * 18); return `<rect x="${x - (row % 2) * 24 + 2}" y="${row * 22 + 2}" width="44" height="18" rx="2" fill="${r() < 0.5 ? '#d9aa78' : '#a9774c'}" fill-opacity="0.35"/>`; }).join('')}
  <!-- the shop's arch, with shelves inside -->
  <path d="${archPath(62, 450, 400, 208, 36)}" fill="#ecd2a4"/><path d="${archPath(62, 450, 400, 208, 36)}" fill="none" stroke="#a5743f" stroke-width="3"/><path d="${archPath(82, 430, 400, 214, 58)}" fill="url(#inside)"/>
  <clipPath id="i"><path d="${archPath(82, 430, 400, 214, 58)}"/></clipPath>
  <g clip-path="url(#i)"><circle cx="256" cy="230" r="190" fill="url(#lampglow)"/>
    ${[262, 316].map((y) => `<rect x="82" y="${y}" width="348" height="8" fill="#a0683a"/><rect x="82" y="${y + 8}" width="348" height="6" fill="#000" fill-opacity="0.22"/>`).join('')}
    ${[104, 142, 180, 218, 294, 332, 370, 408].map((x, i) => jar(x, 262, ['#c8643c', '#4f8f86', '#d9a441', '#7a9a52'][i % 4])).join('')}
    ${[[122, '#3d7f86'], [186, '#b4483f'], [326, '#4a6f9c'], [390, '#5f8f55']].map(([x, c]) => [0, 1, 2].map((k) => `<rect x="${x - 27 + k}" y="${304 - k * 11}" width="${54 - k * 2}" height="10.500" rx="4" fill="${k === 1 ? '#efdcb4' : c}"/>`).join('')).join('')}
    ${jar(240, 316, '#d9a441')}${jar(274, 316, '#c8643c')}
  </g>
  <!-- the awning -->
  <path d="M74 150 H438 L470 212 H42 Z" fill="#f5ead0"/>${Array.from({ length: 6 }, (_, i) => { const a = 74 + i * 60.670; const b = 42 + i * 71.330; return `<path d="M${a} 150 h30.300 L${b + 35.700} 212 H${b} Z" fill="#b8453c"/>`; }).join('')}
  ${Array.from({ length: 12 }, (_, i) => `<path d="M${42 + i * 35.670} 212 h35.670 v10 a17.800 14 0 0 1 -35.670 0 Z" fill="${i % 2 ? '#e6d7b4' : '#9c372f'}"/>`).join('')}<rect x="70" y="144" width="372" height="8" rx="3" fill="#8a5a30"/>
  ${lantern(256, 222, 238, 0.95)}
  <!-- the counter and the lane -->
  <rect y="400" width="${S}" height="140" fill="url(#lane)"/>${receding(400, '#7d5c40', { rows: [416, 440, 474], step: 50 })}
  <rect x="78" y="352" width="356" height="52" fill="url(#wood)"/><rect x="70" y="344" width="372" height="11" rx="2" fill="#c78a50"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${86 + i * 49.500}" y="362" width="43" height="36" fill="none" stroke="#6a3f22" stroke-width="2"/>`).join('')}
  <!-- spices in brass bowls on the counter -->
  ${[[116, '#d9632f', '#b54a20'], [186, '#e8b13a', '#c78e22'], [326, '#8d3f2e', '#6c2c20'], [396, '#7f9a4a', '#617a34']].map(([x, c, d]) => `${cone(x, 330, 25, 30, c, d)}<path d="M${x - 31} 328 H${x + 31} Q${x + 27} 345 ${x + 14} 346 H${x - 14} Q${x - 27} 345 ${x - 31} 328 Z" fill="#cfa04c"/><path d="M${x - 28} 332 H${x + 28}" stroke="#f3d890" stroke-width="2"/>`).join('')}
  <!-- baskets of fruit in front -->
  ${heap(98, 432, 46, 32, ['#f0932f', '#e8822a', '#f5a645'], 10, 3)}${basket(98, 434, 56, 52)}
  ${heap(256, 440, 48, 32, ['#c23b32', '#d4503a', '#a92f2c'], 9.500, 5)}${basket(256, 442, 58, 54)}
  ${heap(414, 432, 46, 32, ['#8fb04a', '#a5c25a', '#7a9c3c'], 10, 9)}${basket(414, 434, 56, 52)}
`, { sky: ['#b9875a', '#b9875a', '#b9875a'], lattice: false, defs: `
  ${glow('lampglow', 0.5, 0.5, 0.5, '#ffd98a', 0.7)}${grad('wall', [[0, '#a97950'], [1, '#c99a6a']])}${grad('inside', [[0, '#4a2f2a'], [1, '#6f4630']])}${grad('lane', [[0, '#b08a62'], [1, '#7f5c40']])}${grad('wood', [[0, '#a5683a'], [1, '#7a4826']])}` });
