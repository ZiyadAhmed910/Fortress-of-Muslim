import { frame, glow, rng, cloud, bush, meadow, S, C } from './common.mjs';
// 35 Fatir: rain falling on mountains striped in tracts of white, red of many shades, and deep black (35:27).
const r = rng(350);
const bands = ['#f2ece0', '#d8b8a0', '#b84a36', '#d86a4a', '#2a2426', '#9a3a2c', '#efe6d6', '#c25a40', '#3a3034', '#e4d4c0', '#a84030', '#1e1a1c'];
const strata = (y0, y1, tilt, seed) => {
  const rr = rng(seed); const ph = rr() * 6;
  const line = (y) => { const pts = []; for (let x = -20; x <= 540; x += 16) pts.push([x, y + tilt * x + 7 * Math.sin(x * 0.012 + ph) + 3 * Math.sin(x * 0.045 + ph * 2) + (y - y0) * 0.04 * Math.sin(x * 0.02)]); return pts; };
  const ys = []; let y = y0; while (y < y1 + 30) { ys.push(y); y += 6 + rr() * 15; }
  let out = ''; let i = seed % 5;
  for (let k = 0; k < ys.length - 1; k += 1) { const a = line(ys[k]), b = line(ys[k + 1]).reverse(); out += `<path d="M${a.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L')} L${b.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L')} Z" fill="${bands[i % bands.length]}"/>`; i += 1 + (rr() < 0.25 ? 1 : 0); }
  return out;
};
export default () => frame(`
  <!-- rain clouds and rain over the far peaks -->
  ${cloud(140, 60, 220, '#5a6070', 0.75)}${cloud(380, 80, 200, '#6a7080', 0.7)}${cloud(260, 50, 160, '#4a5060', 0.6)}
  <g stroke="#dfe8f0" stroke-opacity="0.45" stroke-width="1">${Array.from({ length: 70 }, () => { const x = 40 + r() * 440, y = 90 + r() * 80; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 4).toFixed(0)}" y2="${(y + 16).toFixed(0)}"/>`; }).join('')}</g>
  <!-- back range -->
  <path id="m1" d="M-20 300 L60 190 L120 230 L190 150 L250 220 L320 170 L400 230 L460 180 L532 240 V320 H-20 Z" fill="#8a7e80"/>
  <g clip-path="url(#c1)" opacity="0.4">${strata(150, 330, 0.04, 3)}</g>
  <!-- the great banded mountain -->
  <g clip-path="url(#c2)">${strata(130, 420, -0.06, 7)}
    <path d="M262 130 L300 170 L350 200 L420 290 L470 300 L532 380 V430 H330 Q300 300 262 130 Z" fill="#000" fill-opacity="0.24"/>
    <path d="M30 400 L120 260 L160 280 L230 150 L262 130 Q240 220 180 300 Q120 360 60 420 Z" fill="#fff" fill-opacity="0.08"/>
    <g fill="none" stroke="#1a1416" stroke-opacity="0.28" stroke-linecap="round">${[[230, 160, 200, 300, 4], [250, 150, 236, 290, 3], [160, 282, 140, 400, 3], [300, 180, 330, 320, 4], [350, 206, 380, 340, 3], [420, 292, 440, 400, 3], [120, 262, 96, 380, 2.5]].map(([x1, y1, x2, y2, w]) => `<path d="M${x1} ${y1} Q${(x1 + x2) / 2 + 8} ${(y1 + y2) / 2} ${x2} ${y2}" stroke-width="${w}"/><path d="M${x1 + 6} ${y1 + 20} Q${(x1 + x2) / 2 + 16} ${(y1 + y2) / 2 + 10} ${x2 + 12} ${y2 - 10}" stroke-width="${w * 0.5}"/>`).join('')}</g>
  </g>
  <path d="M30 400 L120 260 L160 280 L230 150 L262 130 L300 170 L350 200 L420 290 L470 300 L532 380 V420 H30 Z" fill="none" stroke="#2a2224" stroke-opacity="0.35" stroke-width="2"/>
  <path d="M230 150 L262 130 L300 170 L290 176 L268 150 L250 166 Z" fill="#ffffff" fill-opacity="0.6"/>
  <!-- a lower dark spur on the right, and a pale one on the left -->
  <path d="M340 430 L420 320 L470 340 L532 300 V440 Z" fill="#2a2426"/><g clip-path="url(#c3)">${strata(300, 440, 0.02, 11)}<rect x="330" y="290" width="210" height="160" fill="#000" fill-opacity="0.18"/></g>
  <!-- foreground: green after the rain, fruits of many colours -->
  <path d="M-20 420 Q120 400 256 414 Q400 404 532 420 V532 H-20 Z" fill="url(#ground)"/>
  ${[[40, 440, 0.7, '#e84a3a'], [110, 452, 0.6, '#f0b840'], [190, 446, 0.55, '#9a4ab8'], [330, 448, 0.55, '#f08a30'], [410, 452, 0.65, '#e84a3a'], [480, 440, 0.7, '#f4d040']].map(([x, y, s, f]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: f })).join('')}
  ${meadow(r, { y0: 450, y1: 530, n: 110, flowers: 50 })}
`, { sky: ['#6e7a8c', '#a8b4bc', '#e4dccc'], lattice: false, defs: `
  <clipPath id="c1"><path d="M-20 300 L60 190 L120 230 L190 150 L250 220 L320 170 L400 230 L460 180 L532 240 V320 H-20 Z"/></clipPath>
  <clipPath id="c2"><path d="M30 400 L120 260 L160 280 L230 150 L262 130 L300 170 L350 200 L420 290 L470 300 L532 380 V420 H30 Z"/></clipPath>
  <clipPath id="c3"><path d="M340 430 L420 320 L470 340 L532 300 V440 Z"/></clipPath>
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9a4c"/><stop offset="1" stop-color="#2c5e30"/></linearGradient>` });
