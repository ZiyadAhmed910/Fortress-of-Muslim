import { frame, glow, rng, S, C } from './common.mjs';
// 57 Al-Hadid: a bar of iron glowing on an anvil before a stone forge, sparks rising (57:25).
const r = rng(570);
export default () => frame(`
  <!-- back wall of rough stone -->
  ${Array.from({ length: 9 }, (_, row) => Array.from({ length: 7 }, (_, c) => { const x = c * 80 - (row % 2) * 40 - 10, y = row * 44 - 10; return `<rect x="${x + 2}" y="${y + 2}" width="76" height="40" rx="6" fill="${['#2a2026', '#30242a', '#261c22'][Math.floor(r() * 3)]}"/>`; }).join('')).join('')}
  <!-- forge hearth with arched mouth and fire -->
  <rect x="136" y="120" width="240" height="210" rx="10" fill="#3a2c2c"/>
  <path d="M136 120 h240 v18 h-240 Z" fill="#4a3834"/>
  <path d="M176 300 V214 Q176 162 256 162 Q336 162 336 214 V300 Z" fill="#120a0a"/>
  <circle cx="256" cy="262" r="120" fill="url(#fire)"/>
  <path d="M196 300 Q206 250 226 270 Q230 222 250 254 Q262 206 276 252 Q292 230 296 268 Q312 246 316 300 Z" fill="#ff8a2a"/>
  <path d="M214 300 Q224 264 238 280 Q246 246 258 274 Q270 248 280 280 Q292 266 298 300 Z" fill="#ffc84a"/>
  <path d="M232 300 Q242 280 252 290 Q258 272 266 292 Q274 284 280 300 Z" fill="#fff0a8"/>
  ${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${190 + i * 16}" cy="${300 + (i % 2) * 3}" rx="10" ry="6" fill="${i % 3 ? '#e2502a' : '#ff9a3a'}"/>`).join('')}
  <!-- chimney hood -->
  <path d="M150 120 L196 20 H316 L362 120 Z" fill="#2e2226"/>
  <path d="M196 20 H316 L320 30 H192 Z" fill="#3e3034"/>
  <!-- floor -->
  <rect x="0" y="330" width="${S}" height="190" fill="#1e1618"/>
  <ellipse cx="256" cy="360" rx="260" ry="60" fill="url(#floorglow)"/>
  <!-- anvil -->
  <g>
    <path d="M196 500 L212 452 H300 L316 500 Z" fill="#2a2a30"/>
    <rect x="226" y="420" width="60" height="34" fill="#34343c"/>
    <path d="M150 384 H362 Q376 384 380 396 L382 404 Q340 404 324 420 H190 Q172 404 150 400 Q118 396 92 386 Q120 380 150 384 Z" fill="#40404a"/>
    <path d="M150 384 H362 Q376 384 380 396 H154 Q120 392 96 386 Z" fill="#5a5a66"/>
    <path d="M154 384 H362" stroke="#ff9a4a" stroke-opacity="0.6" stroke-width="2"/>
  </g>
  <!-- glowing iron bar -->
  <rect x="168" y="372" width="168" height="12" rx="3" fill="url(#iron)"/>
  <rect x="168" y="372" width="168" height="4" rx="2" fill="#fff4c0" fill-opacity="0.7"/>
  <circle cx="256" cy="378" r="110" fill="url(#hot)"/>
  <!-- tongs holding the cool end -->
  <path d="M336 374 L420 352 M336 382 L424 364" stroke="#2a2a2e" stroke-width="5" stroke-linecap="round"/>
  <!-- hammer resting on the floor -->
  <g transform="rotate(-18 420 470)"><rect x="400" y="430" width="10" height="80" rx="3" fill="#6a4a2c"/><rect x="384" y="418" width="44" height="22" rx="3" fill="#3a3a42"/></g>
  <!-- sparks -->
  <g stroke-linecap="round">${Array.from({ length: 40 }, () => { const a = -Math.PI / 2 + (r() - 0.5) * 2.4, d = 30 + r() * 140, x0 = 220 + r() * 80, y0 = 372; const x1 = x0 + Math.cos(a) * d, y1 = y0 + Math.sin(a) * d; const x2 = x1 + Math.cos(a) * 6, y2 = y1 + Math.sin(a) * 6; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${r() < 0.5 ? '#ffd060' : '#ff8a30'}" stroke-width="${(1 + r() * 1.4).toFixed(1)}" stroke-opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`; }).join('')}</g>
`, { sky: ['#1a1216', '#1a1216', '#1a1216'], lattice: false, defs: `
  ${glow('fire', 0.5, 0.5, 0.5, '#ff9a3a', 0.55)}${glow('hot', 0.5, 0.5, 0.5, '#ffb040', 0.75)}
  <radialGradient id="floorglow" cx="0.5" cy="0.4" r="0.5"><stop offset="0" stop-color="#ff8a30" stop-opacity="0.3"/><stop offset="1" stop-color="#ff8a30" stop-opacity="0"/></radialGradient>
  <linearGradient id="iron" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a3a1e"/><stop offset="0.25" stop-color="#ff7a20"/><stop offset="0.6" stop-color="#ffd860"/><stop offset="0.85" stop-color="#ff8a2a"/><stop offset="1" stop-color="#5a3a30"/></linearGradient>` });
