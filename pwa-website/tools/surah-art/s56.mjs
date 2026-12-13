import { frame, glow, rng, cloud, meadow, S, C } from './common.mjs';
// 56 Al-Waqi'ah: shaded gardens of lote trees beside flowing water (56:28-31).
const r = rng(560);
// a lote (sidr) tree: short gnarled trunk that forks, a broad flat-topped crown of many small leaf clumps, small round fruit
const lote = (x, y, s, seed) => {
  const q = rng(seed);
  const trunk = `<path d="M${x - 9 * s} ${y} Q${x - 6 * s} ${y - 30 * s} ${x - 4 * s} ${y - 52 * s} L${x - 30 * s} ${y - 92 * s} L${x - 24 * s} ${y - 96 * s} L${x - 1 * s} ${y - 64 * s} L${x + 2 * s} ${y - 100 * s} L${x + 8 * s} ${y - 100 * s} L${x + 6 * s} ${y - 66 * s} L${x + 32 * s} ${y - 90 * s} L${x + 36 * s} ${y - 85 * s} L${x + 6 * s} ${y - 50 * s} Q${x + 7 * s} ${y - 26 * s} ${x + 11 * s} ${y} Z" fill="#5a3e28"/>
    <path d="M${x - 4 * s} ${y - 6 * s} Q${x - 2 * s} ${y - 30 * s} ${x} ${y - 50 * s}" stroke="#3a2818" stroke-width="${1.4 * s}" fill="none"/>`;
  const clumps = [];
  for (let i = 0; i < 46; i += 1) {
    const a = q() * Math.PI; const rr = Math.sqrt(q());
    const cx = x + Math.cos(a) * 92 * s * rr * (q() < 0.5 ? -1 : 1); const cy = y - 112 * s - Math.sin(a) * 30 * s * rr + q() * 10 * s;
    clumps.push([cx, cy, (12 + q() * 10) * s]);
  }
  clumps.sort((p, o) => o[1] - p[1]);
  const shade = clumps.map(([cx, cy, k]) => `<circle cx="${cx.toFixed(1)}" cy="${(cy + k * 0.3).toFixed(1)}" r="${k.toFixed(1)}" fill="#24502c"/>`).join('');
  const mid = clumps.map(([cx, cy, k]) => `<circle cx="${(cx - k * 0.15).toFixed(1)}" cy="${(cy - k * 0.1).toFixed(1)}" r="${(k * 0.78).toFixed(1)}" fill="#3a7240"/>`).join('');
  const lit = clumps.filter(([, cy]) => cy < y - 118 * s).map(([cx, cy, k]) => `<circle cx="${(cx - k * 0.3).toFixed(1)}" cy="${(cy - k * 0.35).toFixed(1)}" r="${(k * 0.45).toFixed(1)}" fill="#5c9450"/>`).join('');
  const leaves = Array.from({ length: 70 }, () => { const [cx, cy, k] = clumps[Math.floor(q() * clumps.length)]; return `<circle cx="${(cx + (q() - 0.5) * k * 1.6).toFixed(1)}" cy="${(cy + (q() - 0.5) * k * 1.2).toFixed(1)}" r="${(1.6 * s).toFixed(1)}" fill="${q() < 0.5 ? '#76a85c' : '#2e5e34'}"/>`; }).join('');
  const fruit = Array.from({ length: 16 }, () => { const [cx, cy, k] = clumps[Math.floor(q() * clumps.length)]; return `<circle cx="${(cx + (q() - 0.5) * k).toFixed(1)}" cy="${(cy + q() * k * 0.5).toFixed(1)}" r="${(2.6 * s).toFixed(1)}" fill="${q() < 0.5 ? '#e0a234' : '#c87a2a'}"/>`; }).join('');
  return `<ellipse cx="${x}" cy="${y + 4 * s}" rx="${110 * s}" ry="${14 * s}" fill="#2e5a2a" fill-opacity="0.45"/>${trunk}${shade}${mid}${lit}${leaves}${fruit}`;
};
export default () => frame(`
  ${cloud(130, 80, 170, '#ffffff', 0.55)}${cloud(410, 64, 150, '#ffffff', 0.5)}
  <path d="M-20 250 Q100 232 220 244 Q360 230 532 248 V532 H-20 Z" fill="#7ab860"/>
  <path d="M-20 300 Q140 284 256 294 Q380 282 532 300 V532 H-20 Z" fill="#6aa852"/>
  <!-- the stream winds from the far trees down to the front -->
  <path d="M248 250 Q236 280 262 300 Q300 328 270 360 Q232 400 250 440 Q268 480 236 540 H332 Q356 480 326 436 Q300 396 330 360 Q362 322 290 298 Q262 280 266 250 Z" fill="url(#water)"/>
  <g stroke="#f2fbff" stroke-opacity="0.6" stroke-width="1.3" fill="none">
    <path d="M262 312 q8 -2 14 0"/><path d="M272 352 q10 -3 18 0"/><path d="M262 398 q12 -3 22 0"/><path d="M274 444 q14 -3 26 0"/><path d="M268 494 q16 -4 30 0"/>
  </g>
  <path d="M248 250 Q236 280 262 300 Q300 328 270 360 Q232 400 250 440 Q268 480 236 540" stroke="#4e8a46" stroke-width="3" fill="none"/>
  <path d="M266 250 Q262 280 290 298 Q362 322 330 360 Q300 396 326 436 Q356 480 332 540" stroke="#4e8a46" stroke-width="3" fill="none"/>
  ${lote(70, 262, 0.42, 11)}${lote(430, 258, 0.45, 12)}${lote(190, 268, 0.38, 13)}${lote(350, 266, 0.36, 14)}
  ${lote(118, 420, 0.95, 21)}
  ${lote(420, 440, 0.9, 22)}
  ${meadow(r, { y0: 430, y1: 530, n: 120, flowers: 30, x1: 220 })}${meadow(r, { y0: 430, y1: 530, n: 120, flowers: 30, x0: 340 })}
`, { sky: ['#78b6e0', '#b4daec', '#eef2dc'], lattice: false, defs: `
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad2ea"/><stop offset="1" stop-color="#3a8ab4"/></linearGradient>` });
