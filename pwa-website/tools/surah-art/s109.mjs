import { frame, rng, S, ridgePath, bush, meadow } from './common.mjs';
// 109 Al-Kafirun: "For you your way, and for me mine" (109:6) — one path at the viewer's feet
// splitting at a fork into two that lead away separately across open country.
const r = rng(1090);
const H = 262;
// a path from the fork (t=0) out to the horizon (t=1), heading toward vanishing x vx
const path = (fx, fy, vx, bend) => (t) => { const y = fy - (fy - H) * (1 - Math.pow(1 - t, 1.6)); const k = (y - H) / (fy - H); const x = vx + (fx - vx) * k + Math.sin(t * Math.PI) * bend; return [x, y, 3 + 92 * Math.pow(k, 1.2)]; };
const strip = (f, n = 40) => { const L = [], R = []; for (let i = 0; i <= n; i++) { const [x, y, w] = f(i / n); L.push([x - w / 2, y]); R.push([x + w / 2, y]); } return `M${L.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} L${R.reverse().map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`; };
const FY = 400, FX = 256;
const pL = path(FX - 50, FY, 60, -46), pR = path(FX + 50, FY, 404, 22);
const pebbles = (f) => Array.from({ length: 34 }, () => { const t = r() * 0.9; const [x, y, w] = f(t); const k = w / 95; return `<ellipse cx="${(x + (r() - 0.5) * w * 0.8).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(2.5 * k + 0.4).toFixed(1)}" ry="${(1.2 * k + 0.2).toFixed(1)}" fill="#a88a68" opacity="0.7"/>`; }).join('');
const edge = (f, side) => Array.from({ length: 26 }, (_, i) => { const t = i / 26; const [x, y, w] = f(t); const k = w / 95; return `<ellipse cx="${(x + side * w / 2).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(4 * k + 0.6).toFixed(1)}" ry="${(2.2 * k + 0.4).toFixed(1)}" fill="${r() < 0.5 ? '#b4a48c' : '#9c8c74'}"/>`; }).join('');
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk109)"/>
  <circle cx="256" cy="200" r="210" fill="url(#sun109)"/>
  ${[[90, 90, 110], [420, 70, 130], [260, 130, 80]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.16}" fill="#fff4e8" opacity="0.5" filter="url(#bl109)"/>`).join('')}
  <path d="${ridgePath(238, [[18, 0.011], [6, 0.05]], 21, 6)} V540 H-20 Z" fill="#a8a4b8"/>
  <path d="${ridgePath(252, [[12, 0.014], [5, 0.07]], 27, 6)} V540 H-20 Z" fill="#7e9488"/>
  <path d="M-20 ${H} Q256 ${H - 4} 532 ${H} V540 H-20 Z" fill="url(#gr109)"/>
  <path d="M-20 290 Q120 272 256 286 Q400 300 532 280 V300 Q400 316 256 304 Q120 292 -20 308 Z" fill="#8aa058" opacity="0.35"/>
  ${meadow(r, { y0: H + 2, y1: 540, n: 520, blade: ['#7a9a50', '#8aa858', '#6a8a46', '#a8b068'], flowers: 60, petals: ['#f8e8a0', '#fff6dc', '#e8c0d0'] })}
  <!-- the two paths and the one they come from -->
  <g mask="url(#fade109)"><path d="${strip(pL)}" fill="url(#pa109)"/>
  <path d="${strip(pR)}" fill="url(#pa109)"/>
  <path d="M${FX - 96} ${FY} L${FX + 96} ${FY} L${FX + 170} 540 L${FX - 170} 540 Z" fill="#d4bc98"/>
  <path d="M${FX - 8} ${FY + 2} Q${FX} ${FY - 40} ${FX + 8} ${FY + 2} Z" fill="#8aa058"/>
  
  ${pebbles(pL)}${pebbles(pR)}
  ${Array.from({ length: 30 }, () => { const y = FY + r() * 140, half = 96 + (y - FY) / 140 * 74; return `<ellipse cx="${(FX + (r() - 0.5) * half * 1.6).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(2 + r() * 3).toFixed(1)}" ry="${(1 + r()).toFixed(1)}" fill="#a88a68" opacity="0.7"/>`; }).join('')}
  ${edge(pL, -1)}${edge(pL, 1)}${edge(pR, -1)}${edge(pR, 1)}</g>
  <!-- a single tree in the grass between the two ways -->
  <ellipse cx="270" cy="352" rx="40" ry="5" fill="#3a4a2a" opacity="0.35"/>
  ${bush(258, 352, 0.95, { leaf: ['#3e6a38', '#4e7e40', '#6a964c'], trunk: '#5a3e26' })}
  <!-- low stone markers where the ways part -->
  ${[[FX - 112, FY + 8], [FX + 112, FY + 8]].map(([x, y]) => `<path d="M${x - 6} ${y} L${x - 5} ${y - 22} Q${x} ${y - 27} ${x + 5} ${y - 22} L${x + 6} ${y} Z" fill="#d8ccb4"/><path d="M${x + 6} ${y} L${x + 5} ${y - 22}" stroke="#8a7a64" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="10" ry="2.4" fill="#5a4a34" opacity="0.4"/>`).join('')}
  <rect width="${S}" height="${S}" fill="url(#vig109)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk109" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8ab8"/><stop offset="0.55" stop-color="#f0d4b8"/><stop offset="1" stop-color="#f8e0b8"/></linearGradient>
  <radialGradient id="sun109" cx="256" cy="200" r="210" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff4d8" stop-opacity="0.9"/><stop offset="1" stop-color="#fff4d8" stop-opacity="0"/></radialGradient>
  <linearGradient id="gr109" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8b070"/><stop offset="1" stop-color="#6a8a44"/></linearGradient>
  <linearGradient id="pa109" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecdcc0"/><stop offset="1" stop-color="#d4bc98"/></linearGradient>
  <filter id="bl109" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
  <linearGradient id="fg109" x1="0" y1="0" x2="0" y2="1"><stop offset="${(H/S).toFixed(3)}" stop-color="#000"/><stop offset="${((H+40)/S).toFixed(3)}" stop-color="#fff"/></linearGradient>
  <mask id="fade109"><rect width="${S}" height="${S}" fill="url(#fg109)"/></mask>
  <radialGradient id="vig109" cx="0.5" cy="0.5" r="0.72"><stop offset="0.62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></radialGradient>` });
