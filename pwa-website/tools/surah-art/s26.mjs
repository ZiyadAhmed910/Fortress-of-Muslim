import { frame, glow, ridgePath, rng, cloud, S, C } from './common.mjs';
// 26 Ash-Shu'ara: a dry valley at golden hour; on a flat rock, an unrolled parchment, a reed pen and an inkwell (the poets, 26:224-225).
const r = rng(260);
const lines = (x0, y0, w, n, gap) => Array.from({ length: n }, (_, i) => {
  const y = y0 + i * gap; let x = x0 + (i % 3 === 0 ? 10 : 0); const segs = [];
  while (x < x0 + w - 12) { const l = 8 + r() * 26; const e = Math.min(x + l, x0 + w); segs.push(`<path d="M${e.toFixed(1)} ${y} q-${((e - x) / 2).toFixed(1)} ${(-1.5 - r() * 2).toFixed(1)} -${(e - x).toFixed(1)} 0" />`); if (r() > 0.6) segs.push(`<circle cx="${(x + (e - x) / 2).toFixed(1)}" cy="${(y - 5).toFixed(1)}" r="0.9"/>`); x = e + 4 + r() * 4; }
  return segs.join('');
}).join('');
export default () => frame(`
  <circle cx="400" cy="200" r="190" fill="url(#sun)"/>
  <circle cx="400" cy="206" r="24" fill="#fff2cc"/>
  ${cloud(110, 90, 190, '#fde0b8', 0.5)}${cloud(340, 70, 140, '#fde0b8', 0.4)}
  <!-- the valley: layered dry hills with a wadi winding through -->
  <path d="${ridgePath(220, [[26, 0.012], [10, 0.04]], 1)}" fill="#d4a878"/>
  <path d="${ridgePath(254, [[20, 0.016], [8, 0.05]], 4)}" fill="#c08c5c"/>
  <path d="M-20 290 Q60 262 140 278 L200 300 Q260 280 330 286 Q420 270 532 290 V532 H-20 Z" fill="url(#valley)"/>
  <path d="M260 290 Q230 320 270 346 Q320 372 270 400 Q220 428 260 470 Q290 500 250 532 L300 532 Q330 496 300 466 Q270 430 316 402 Q366 372 314 342 Q278 318 296 290 Z" fill="#e8cf9c" fill-opacity="0.65"/>
  ${Array.from({ length: 26 }, () => { const x = r() * S; const y = 300 + r() * 200; const s = 3 + r() * 7 * ((y - 280) / 200); return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${s.toFixed(1)}" ry="${(s * 0.55).toFixed(1)}" fill="#8a5a3a" fill-opacity="0.55"/>`; }).join('')}
  ${[[60, 316], [440, 300], [180, 340], [480, 360]].map(([x, y]) => `<path d="M${x} ${y} q-6 -10 -12 -14 M${x} ${y} q2 -12 0 -18 M${x} ${y} q6 -10 12 -12" stroke="#7a6040" stroke-width="1.4" fill="none"/>`).join('')}
  <!-- the flat rock -->
  <path d="M40 532 L54 440 Q80 410 200 404 Q360 398 440 412 Q480 422 486 460 L496 532 Z" fill="url(#rock)"/>
  <path d="M54 440 Q80 410 200 404 Q360 398 440 412 Q480 422 486 460 Q380 444 260 446 Q130 448 54 440 Z" fill="#c9a07a"/>
  <path d="M100 470 L130 490 M380 470 L420 500 M240 480 L250 510" stroke="#6a4a34" stroke-opacity="0.5" stroke-width="2" fill="none"/>
  <!-- the parchment, unrolled with curls at each end -->
  <path d="M120 410 L370 402 L382 446 L132 456 Z" fill="#000" fill-opacity="0.2"/>
  <path d="M110 386 L360 378 L372 430 L122 440 Z" fill="url(#parch)"/>
  <path d="M104 384 Q96 410 116 442 Q126 446 128 438 Q110 412 118 386 Z" fill="#d8b884"/>
  <path d="M358 376 Q376 380 372 400 Q368 420 378 432 Q370 438 364 430 Q354 412 362 394 Q364 384 354 380 Z" fill="#d8b884"/>
  <g stroke="#3a2418" stroke-width="1.2" fill="#3a2418" stroke-linecap="round">${lines(134, 396, 210, 6, 7)}</g>
  <!-- inkwell and reed pen -->
  <ellipse cx="410" cy="420" rx="18" ry="6" fill="#2a1e1a"/>
  <path d="M392 420 Q390 398 402 392 L418 392 Q430 398 428 420 Z" fill="url(#ink)"/>
  <ellipse cx="410" cy="392" rx="8" ry="2.6" fill="#0e0a08"/>
  <path d="M404 392 L392 398" stroke="#c9a24a" stroke-width="2"/>
  <path d="M414 390 L470 300" stroke="#b08a50" stroke-width="5" stroke-linecap="round"/>
  <path d="M414 390 L470 300" stroke="#e0c28a" stroke-width="1.6" stroke-linecap="round" transform="translate(-1 -1)"/>
  <path d="M232 430 L310 386" stroke="#b08a50" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M310 386 L318 381 L313 389 Z" fill="#2a1e1a"/>
  ${[[300, 400, 2.4], [288, 406, 1.6]].map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#2a1e1a"/>`).join('')}
`, { sky: ['#6aa0c8', '#f0c894', '#f6a868'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff0c0', 0.75)}
  <linearGradient id="valley" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8845a"/><stop offset="1" stop-color="#8a5c3c"/></linearGradient>
  <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a87a58"/><stop offset="1" stop-color="#6a4a34"/></linearGradient>
  <linearGradient id="parch" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeccc"/><stop offset="1" stop-color="#e6cc9a"/></linearGradient>
  <linearGradient id="ink" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a3a4a"/><stop offset="0.5" stop-color="#4a6a7a"/><stop offset="1" stop-color="#1a2a36"/></linearGradient>` });
