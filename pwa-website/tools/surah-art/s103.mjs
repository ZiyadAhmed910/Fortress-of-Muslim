import { frame, rng, S, ridgePath, bush } from './common.mjs';
// 103 Al-'Asr: "By time" — late afternoon: the sun low over layered hills, and an old stone
// sundial on a terrace casting a long shadow toward the viewer.
const r = rng(1030);
const H = 300;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk103)"/>
  <circle cx="392" cy="176" r="200" fill="url(#sun103)"/>
  <circle cx="392" cy="176" r="26" fill="#fff4d8"/>
  ${[[0.18, '#c89a88', 226, [[14, 0.012], [6, 0.05]], 3], [0.32, '#b08070', 248, [[18, 0.009], [7, 0.04]], 7], [0.5, '#8e6458', 272, [[16, 0.011], [6, 0.06]], 11], [0.75, '#6a4a44', 292, [[12, 0.014], [5, 0.07]], 13]].map(([op, c, b, w, sd]) => `<path d="${ridgePath(b, w, sd, 6)} V532 H-20 Z" fill="${c}" opacity="${0.55 + op * 0.6}"/>`).join('')}
  <!-- valley floor -->
  <path d="M-20 300 Q150 292 260 304 Q380 314 532 298 V440 H-20 Z" fill="#8a6a48" opacity="0.6"/>
  <!-- green fields along a winding river -->
  <path d="M352 300 C330 318 270 322 262 342 C250 368 316 372 300 392 C286 410 190 410 170 440 L360 440 C372 414 420 404 418 382 C416 360 346 354 360 336 C372 322 404 314 410 300 Z" fill="#6e7a3e" opacity="0.85"/>
  <path d="M384 300 C372 316 318 322 306 340 C294 360 348 368 332 388 C316 406 240 408 226 440 L292 440 C304 416 370 406 384 386 C400 364 346 354 358 338 C370 324 398 316 398 300 Z" fill="url(#riv103)"/>
  ${Array.from({ length: 16 }, () => { const t = r(); const y = 304 + t * 130; return `<path d="M${(334 - t * 60 + (r() - 0.5) * 30).toFixed(1)} ${y.toFixed(1)} h${(6 + t * 14).toFixed(1)}" stroke="#fffae8" stroke-width="${(0.8 + t).toFixed(1)}" opacity="0.7"/>`; }).join('')}
  ${(() => { const ts = []; for (let i = 0; i < 44; i++) { const t = r(); const y = 304 + Math.pow(t, 1.1) * 128; const side = r() < 0.5 ? -1 : 1; const cxr = 352 - t * 110 + Math.sin(t * 7) * 30; const x = cxr + side * (20 + t * 40 + r() * 30); ts.push([x, y, 0.25 + t * 0.75]); } ts.sort((a, b) => a[1] - b[1]); return ts.map(([x, y, k]) => `<ellipse cx="${(x - 18 * k).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(20 * k).toFixed(1)}" ry="${(2.5 * k).toFixed(1)}" fill="#3a2420" opacity="0.35"/>` + bush(x, y, k * 0.5, { leaf: ['#4a5a32', '#62703e', '#8a8a4c'] })).join(''); })()}
  <!-- terrace floor -->
  <path d="M-20 438 L532 426 V532 H-20 Z" fill="url(#fl103)"/>
  ${Array.from({ length: 6 }, (_, i) => `<path d="M-20 ${452 + i * 14 + i * i * 2} L532 ${440 + i * 15 + i * i * 2}" stroke="#8a6448" stroke-width="1" opacity="0.5"/>`).join('')}
  ${Array.from({ length: 13 }, (_, i) => { const x = -20 + i * 46; return `<path d="M${x} 436 L${(x - 256) * 1.9 + 256} 532" stroke="#8a6448" stroke-width="1" opacity="0.4"/>`; }).join('')}
  <!-- balustrade: rails with turned balusters -->
  <path d="M-20 436 L532 424 L532 430 L-20 442 Z" fill="#b8946c"/>
  ${Array.from({ length: 30 }, (_, i) => { const x = -14 + i * 19, yb = 436 - (x + 20) * 12 / 552; return `<path transform="translate(0 ${(yb - 436).toFixed(1)})" d="M${x - 3} 436 h6 l-1 -4 q3 -4 0 -8 q-2 -3 -1 -6 q3 -4 0 -8 l1 -4 h-6 l1 4 q-3 4 0 8 q1 3 -1 6 q-3 4 0 8 Z" fill="url(#bal103)"/>`; }).join('')}
  <path d="M-20 400 L532 388 L532 398 L-20 410 Z" fill="#ecd2aa"/><path d="M-20 410 L532 398 L532 401 L-20 413 Z" fill="#a8845e"/>
  <!-- the sundial, near the viewer, its shadow thrown long toward the left -->
  <path d="M296 508 L40 540 L150 548 L322 510 Z" fill="#4a2e24" opacity="0.42"/>
  <ellipse cx="310" cy="508" rx="44" ry="10" fill="#8a6448"/>
  <path d="M282 506 L290 420 L330 420 L338 506 Z" fill="url(#ped103)"/>
  ${[436, 454, 474, 492].map((y) => `<path d="M${286 + (y - 420) * 0.09} ${y} H${334 - (y - 420) * 0.09}" stroke="#a8825e" stroke-width="1.3"/>`).join('')}
  <rect x="278" y="412" width="64" height="10" fill="#d8b890"/>
  <ellipse cx="310" cy="410" rx="50" ry="14" fill="#a8845e"/>
  <ellipse cx="310" cy="406" rx="50" ry="14" fill="url(#dial103)"/>
  <ellipse cx="310" cy="406" rx="44" ry="12" fill="none" stroke="#8a6a4a" stroke-width="0.9"/>
  ${Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); const x1 = 310 - Math.cos(a) * 42, y1 = 406 + Math.sin(a) * 11.4; const x2 = 310 - Math.cos(a) * 34, y2 = 406 + Math.sin(a) * 9.2; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#6a4a34" stroke-width="1.3"/>`; }).join('')}
  <path d="M310 406 L268 413" stroke="#4a2e24" stroke-width="3" opacity="0.55" stroke-linecap="round"/>
  <path d="M308 407 L324 374 L324 407 Z" fill="#7a5638"/><path d="M324 374 L327 375 L327 407 L324 407 Z" fill="#d8b070"/>
  <!-- warm light and low haze -->
  <rect width="${S}" height="${S}" fill="url(#haze103)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk103" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a8ab0"/><stop offset="0.35" stop-color="#d8b0a0"/><stop offset="0.58" stop-color="#f8d4a0"/><stop offset="1" stop-color="#f0b880"/></linearGradient>
  <radialGradient id="sun103" cx="392" cy="176" r="200" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff0c0" stop-opacity="0.95"/><stop offset="0.3" stop-color="#ffd890" stop-opacity="0.45"/><stop offset="1" stop-color="#ffc880" stop-opacity="0"/></radialGradient>
  <linearGradient id="riv103" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2cc"/><stop offset="0.5" stop-color="#d8c8b0"/><stop offset="1" stop-color="#8aa0b0"/></linearGradient>
  <linearGradient id="fl103" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c89c74"/><stop offset="1" stop-color="#9a7254"/></linearGradient>
  <linearGradient id="bal103" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8845e"/><stop offset="0.6" stop-color="#e0c094"/><stop offset="1" stop-color="#f0d4a8"/></linearGradient>
  <linearGradient id="ped103" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a7456"/><stop offset="0.55" stop-color="#d8b48a"/><stop offset="1" stop-color="#f0d0a0"/></linearGradient>
  <linearGradient id="dial103" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8a47c"/><stop offset="1" stop-color="#f0d8a8"/></linearGradient>
  <linearGradient id="haze103" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd8a0" stop-opacity="0.15"/><stop offset="1" stop-color="#3a1e20" stop-opacity="0.18"/></linearGradient>` });
