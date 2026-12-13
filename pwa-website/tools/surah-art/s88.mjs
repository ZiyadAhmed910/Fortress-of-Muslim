import { frame, rng, bush, S } from './common.mjs';
// 88 Al-Ghashiyah: a high garden with a flowing spring, raised couches, cups set in place,
// cushions lined up in rows and carpets spread out (88:10-16).
const r = rng(880);
// a raised couch: carved legs, a deep seat, a row of cushions against its back
const couch = (x0, x1, y, cols) => `<g>
  <rect x="${x0 + 6}" y="${y + 24}" width="10" height="30" fill="#8a5a2a"/><rect x="${x1 - 16}" y="${y + 24}" width="10" height="30" fill="#8a5a2a"/><rect x="${(x0 + x1) / 2 - 5}" y="${y + 24}" width="10" height="30" fill="#8a5a2a"/>
  ${[x0 + 11, x1 - 11, (x0 + x1) / 2].map((x) => `<circle cx="${x}" cy="${y + 40}" r="4" fill="#c8963c"/>`).join('')}
  <rect x="${x0}" y="${y + 14}" width="${x1 - x0}" height="12" rx="3" fill="#a8702e"/><path d="M${x0} ${y + 18} H${x1}" stroke="#d8a64a" stroke-width="2"/>
  <rect x="${x0 - 2}" y="${y - 30}" width="${x1 - x0 + 4}" height="34" rx="6" fill="#7a2a36"/>
  <rect x="${x0 - 4}" y="${y}" width="${x1 - x0 + 8}" height="16" rx="6" fill="#9a3440"/><path d="M${x0} ${y + 4} H${x1}" stroke="#d8a64a" stroke-width="1.4"/>
  ${cols.map((c, i) => { const w = (x1 - x0 - 8) / cols.length, cx = x0 + 4 + w * (i + 0.5); return `<path d="M${cx - w / 2 + 3} ${y + 2} Q${cx - w / 2} ${y - 18} ${cx - w / 2 + 6} ${y - 26} Q${cx} ${y - 30} ${cx + w / 2 - 6} ${y - 26} Q${cx + w / 2} ${y - 18} ${cx + w / 2 - 3} ${y + 2} Z" fill="${c}"/><path d="M${cx - w / 2 + 8} ${y - 12} H${cx + w / 2 - 8}" stroke="#ffffff" stroke-width="1" opacity="0.35"/><circle cx="${cx}" cy="${y - 12}" r="2.4" fill="#d8a64a"/>`; }).join('')}
</g>`;
const cup = (x, y) => `<path d="M${x - 7} ${y} Q${x - 7} ${y + 9} ${x - 2} ${y + 11} V${y + 15} H${x - 5} V${y + 17} H${x + 5} V${y + 15} H${x + 2} V${y + 11} Q${x + 7} ${y + 9} ${x + 7} ${y} Z" fill="url(#gold)"/><ellipse cx="${x}" cy="${y}" rx="7" ry="2" fill="#f4d88a"/>`;
export default () => frame(`
  <!-- the high garden behind -->
  <path d="M-20 250 Q120 226 256 238 Q400 222 532 244 V532 H-20 Z" fill="#6a9a58"/>
  ${[[40, 252, 1.1, '#e8503a'], [130, 240, 0.9, '#f0b840'], [400, 238, 0.95, '#e8503a'], [486, 252, 1.1, '#9a4ab8']].map(([x, y, s, f]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: f })).join('')}
  <!-- the flowing spring: water falling over rocks into a pool -->
  <path d="M206 244 Q210 214 236 206 Q262 198 286 208 Q306 218 306 244 Z" fill="#8a8274"/>
  <path d="M226 212 Q250 200 280 210 Q262 214 240 216 Z" fill="#a8a092"/>
  <path d="M244 216 H268 Q272 236 276 264 H236 Q240 236 244 216 Z" fill="#cdeefc"/>
  ${[-8, 0, 8].map((d) => `<path d="M${256 + d} 218 Q${256 + d * 1.2} 240 ${256 + d * 1.5} 262" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.8"/>`).join('')}
  <ellipse cx="256" cy="272" rx="78" ry="14" fill="#8a8274"/><ellipse cx="256" cy="270" rx="70" ry="10" fill="url(#water)"/>
  ${[-30, -14, 14, 30].map((d) => `<circle cx="${256 + d}" cy="${266 - Math.abs(d) / 10}" r="${4 - Math.abs(d) / 12}" fill="#ffffff" opacity="0.8"/>`).join('')}
  <!-- terrace floor -->
  <path d="M-20 300 H532 V532 H-20 Z" fill="url(#terrace)"/>
  <g stroke="#b8a48a" stroke-width="1" opacity="0.6">${[320, 344, 374, 410, 456].map((y) => `<line x1="-20" y1="${y}" x2="532" y2="${y}"/>`).join('')}</g>
  <g stroke="#b8a48a" stroke-width="1" opacity="0.5">${[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => `<line x1="${256 + k * 52}" y1="300" x2="${256 + k * 130}" y2="532"/>`).join('')}</g>
  <!-- the raised couches with cushions in rows -->
  ${couch(24, 214, 318, ['#2a6a5a', '#d8a64a', '#2a5a8a', '#d8a64a'])}
  ${couch(298, 488, 318, ['#d8a64a', '#2a5a8a', '#d8a64a', '#2a6a5a'])}
  <!-- carpets spread on the terrace -->
  <path d="M90 420 H422 L452 532 H60 Z" fill="#8a2430"/>
  <path d="M104 430 H408 L432 532 H80 Z" fill="none" stroke="#d8a64a" stroke-width="2.4"/>
  <path d="M118 440 H394 L414 532 H98 Z" fill="#a02e3a"/>
  ${[0.16, 0.84].map((t) => { const x = 100 + t * 312; return `<path d="M${x} 456 L${x + 16} 480 L${x} 504 L${x - 16} 480 Z" fill="#d8a64a" opacity="0.8"/><path d="M${x} 466 L${x + 8} 480 L${x} 494 L${x - 8} 480 Z" fill="#2a5a8a"/>`; }).join('')}
  <!-- a round tray with cups set out on it -->
  <ellipse cx="256" cy="490" rx="78" ry="16" fill="#4a1a20" opacity="0.6"/>
  <ellipse cx="256" cy="482" rx="74" ry="15" fill="url(#gold)"/><ellipse cx="256" cy="480" rx="64" ry="11" fill="#e8c46a"/>
  <g transform="translate(256 462) scale(1.5) translate(-256 -462)">${cup(226, 458)}${cup(246, 454)}${cup(266, 454)}${cup(286, 458)}</g>
  <path d="M248 370 Q256 352 264 370 Q268 380 256 384 Q244 380 248 370 Z" fill="url(#gold)" opacity="0"/>
  <!-- branches of the garden reaching over, fruit hanging within reach -->
  <path d="M-20 -10 H150 Q120 40 60 60 Q20 76 -20 70 Z" fill="#2c5a34"/>
  <path d="M532 -10 H360 Q392 44 452 62 Q492 76 532 68 Z" fill="#2c5a34"/>
  ${Array.from({ length: 40 }, () => { const left = r() < 0.5, x = left ? r() * 150 - 10 : 360 + r() * 160, y = r() * 70; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(8 + r() * 10).toFixed(0)}" ry="${(5 + r() * 5).toFixed(0)}" fill="${['#2c5a34', '#356a3c', '#3e7a44'][Math.floor(r() * 3)]}" transform="rotate(${(r() * 60 - 30).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }).join('')}
  ${[[40, 72], [96, 60], [420, 64], [478, 76]].map(([x, y]) => `<path d="M${x} ${y - 12} V${y - 6}" stroke="#4a3420" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="7" fill="#e8b040"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#f8e090"/>`).join('')}
`, { sky: ['#8ac0e8', '#c4e0f0', '#f4f0dc'], lattice: false, defs: `
  <linearGradient id="terrace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8dcc4"/><stop offset="1" stop-color="#c8b494"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad6f0"/><stop offset="1" stop-color="#4a9ac0"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a87a28"/><stop offset="0.4" stop-color="#f4d88a"/><stop offset="1" stop-color="#9a6e22"/></linearGradient>` });
