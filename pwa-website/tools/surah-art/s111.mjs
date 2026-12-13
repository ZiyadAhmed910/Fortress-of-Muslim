import { frame, rng, S } from './common.mjs';
// 111 Al-Masad: "around her neck a rope of twisted palm fibre" (111:5), and the firewood she
// carried (111:4) — a heavy coil of palm-fibre rope beside a thorny bundle of firewood tied with
// the same rope, on sandy ground at the foot of a palm. No people.
const r = rng(1110);
// a flat coil: spiral in perspective
function coil(cx, cy, R0, R1, turns, w) {
  const pts = []; const n = Math.round(turns * 90);
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * Math.PI * 2 + 0.6; const R = R0 + (R1 - R0) * t; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.38 - t * 10]); }
  return pts;
}
function rope(pts, w, base = '#a87a44') {
  const d = `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`;
  let g = `<path d="${d}" stroke="#3a2412" stroke-width="${w + 3}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${base}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="#d8aa6a" stroke-width="${w * 0.3}" fill="none" opacity="0.45" transform="translate(0 ${(-w * 0.22).toFixed(1)})"/>`;
  // twist: short slanted marks across the rope
  let acc = 0;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const L = Math.hypot(x1 - x0, y1 - y0); acc += L; if (acc < w * 0.42) continue; acc = 0; const ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux; const h = w * 0.44; g += `<path d="M${(x1 - nx * h - ux * h * 0.6).toFixed(1)} ${(y1 - ny * h - uy * h * 0.6).toFixed(1)} Q${(x1 + ux * 1).toFixed(1)} ${(y1 + uy * 1).toFixed(1)} ${(x1 + nx * h + ux * h * 0.6).toFixed(1)} ${(y1 + ny * h + uy * h * 0.6).toFixed(1)}" stroke="#6a4622" stroke-width="${(w * 0.1).toFixed(1)}" fill="none" opacity="0.6"/>`; }
  // a few loose fibres
  for (let i = 0; i < pts.length; i += 9) { const [x, y] = pts[i]; g += `<path d="M${x.toFixed(1)} ${(y - w * 0.4).toFixed(1)} q${((r() - 0.5) * 8).toFixed(1)} ${(-3 - r() * 4).toFixed(1)} ${((r() - 0.5) * 12).toFixed(1)} ${(-4 - r() * 5).toFixed(1)}" stroke="#c8965a" stroke-width="0.7" fill="none" opacity="0.7"/>`; }
  return g;
}
function stick(x0, y0, x1, y1, w) {
  const mx = (x0 + x1) / 2 + (r() - 0.5) * 10, my = (y0 + y1) / 2 + (r() - 0.5) * 6;
  let g = `<path d="M${x0} ${y0} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1} ${y1}" stroke="#3a2414" stroke-width="${w + 2}" fill="none" stroke-linecap="round"/><path d="M${x0} ${y0} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1} ${y1}" stroke="${r() < 0.5 ? '#8a6040' : '#7a5236'}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="M${x0} ${y0 - w * 0.25} Q${mx.toFixed(1)} ${(my - w * 0.25).toFixed(1)} ${x1} ${y1 - w * 0.25}" stroke="#b08458" stroke-width="${w * 0.3}" fill="none" opacity="0.5"/>`;
  // thorns and twigs
  for (let i = 0; i < 6; i++) { const t = 0.1 + r() * 0.8; const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + (my - (y0 + y1) / 2) * 2 * t * (1 - t) * 2; const s = r() < 0.5 ? -1 : 1; g += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(s * (3 + r() * 3)).toFixed(1)} ${(-4 - r() * 4).toFixed(1)}" stroke="#5a3a22" stroke-width="1.2" stroke-linecap="round"/>`; }
  return g;
}
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk111)"/>
  <circle cx="420" cy="120" r="150" fill="url(#sun111)"/>
  <!-- a mud-brick wall behind -->
  <path d="M-20 160 H532 V340 H-20 Z" fill="url(#wall111)"/>
  ${Array.from({ length: 8 }, (_, row) => Array.from({ length: 14 }, (_, i) => `<rect x="${-30 + i * 42 + (row % 2) * 21}" y="${166 + row * 22}" width="38" height="18" rx="2" fill="#c49a6c" opacity="${(0.25 + r() * 0.3).toFixed(2)}"/>`).join('')).join('')}
  <path d="M-20 160 H532 V170 H-20 Z" fill="#9a7450"/>
  <path d="M300 172 l6 18 l-4 14 l8 20 M430 250 l-6 12 l4 16 M200 280 l10 8 l2 16" stroke="#8a6040" stroke-width="1.4" fill="none" opacity="0.6"/>
  <!-- palm trunk on the left, rising out of frame -->
  <path d="M44 340 C40 250 50 140 70 -10 L112 -10 C96 140 92 250 96 340 Z" fill="url(#trunk111)"/>
  ${Array.from({ length: 22 }, (_, i) => { const y = 330 - i * 16; const x0 = 44 + (i / 22) * 30, x1 = 96 + (i / 22) * 14; return `<path d="M${x0.toFixed(1)} ${y} Q${((x0 + x1) / 2).toFixed(1)} ${y + 8} ${x1.toFixed(1)} ${y}" stroke="#4a3220" stroke-width="2" fill="none" opacity="0.7"/>`; }).join('')}
  <!-- palm fronds overhead, and their soft shadow on the wall -->
  <g filter="url(#bl111)" opacity="0.16">${Array.from({ length: 6 }, (_, i) => `<path d="M${140 + i * 30} 170 q${50 + i * 14} ${20 + i * 12} ${120 + i * 24} ${40 + i * 26}" stroke="#3a2010" stroke-width="12" fill="none"/>`).join('')}</g>
  ${[[-0.2, 150], [0.35, 170], [0.9, 140], [1.5, 120], [2.3, 130], [2.8, 150]].map(([a, L]) => { const x0 = 92, y0 = -6; const ex = x0 + Math.cos(a) * L, ey = y0 + Math.sin(a) * L * 0.7 + 30; const mx = x0 + Math.cos(a) * L * 0.5, my = y0 + Math.sin(a) * L * 0.35 - 6; let g = `<path d="M${x0} ${y0} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#4a6a2a" stroke-width="3" fill="none"/>`; for (let k = 1; k < 16; k++) { const t = k / 16; const px = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * ex, py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * ey; const l = 26 * (1 - t * 0.6); g += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} l${(-l * 0.3).toFixed(1)} ${l.toFixed(1)} M${px.toFixed(1)} ${py.toFixed(1)} l${(l * 0.5).toFixed(1)} ${(l * 0.85).toFixed(1)}" stroke="${k % 2 ? '#4e7a34' : '#5e8a3c'}" stroke-width="2.2" stroke-linecap="round"/>`; } return g; }).join('')}
  <!-- sandy ground -->
  <path d="M-20 330 Q256 320 532 334 V540 H-20 Z" fill="url(#gr111)"/>
  ${Array.from({ length: 60 }, () => { const x = r() * 512, y = 340 + r() * 170; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1 + r() * 3).toFixed(1)}" ry="${(0.6 + r()).toFixed(1)}" fill="#a07850" opacity="0.6"/>`; }).join('')}
  <!-- shadows -->
  <ellipse cx="190" cy="436" rx="130" ry="34" fill="#4a2e1a" opacity="0.3"/>
  <ellipse cx="380" cy="420" rx="120" ry="26" fill="#4a2e1a" opacity="0.3"/>
  <!-- the bundle of thorny firewood, tied with rope -->
  ${Array.from({ length: 15 }, (_, i) => { const y = 380 + (i % 5) * 8 - Math.floor(i / 5) * 10, x0 = 276 + r() * 16, x1 = 486 + r() * 20; return stick(x0, y + (r() - 0.5) * 6, x1, y - 14 + (r() - 0.5) * 8, 5 + r() * 3); }).join('')}
  ${[344, 424].map((x) => rope([[x - 2, 352 - (x - 340) * 0.08], [x, 366], [x + 1, 380], [x + 3, 394 - (x - 340) * 0.08]], 7) + `<circle cx="${x + 3}" cy="${396 - (x - 340) * 0.08}" r="5" fill="#a87a44" stroke="#3a2412" stroke-width="1.5"/>`).join('')}
  <!-- the coil of palm-fibre rope: loops piled one on another -->
  ${(() => { const loops = 5, out = []; const half = (i, a0, a1) => Array.from({ length: 46 }, (_, k) => { const a = a0 + (a1 - a0) * k / 45; const R = 92 - i * 4 + (r() - 0.5) * 1.5; return [190 + Math.cos(a) * R + i * 2, 432 - i * 11 + Math.sin(a) * R * 0.36]; }); for (let i = 0; i < loops; i++) out.push(rope(half(i, Math.PI, 2 * Math.PI), 17)); for (let i = 0; i < loops; i++) out.push(rope(half(i, 0, Math.PI), 17)); return out.join(''); })()}
  <!-- its loose end trailing out across the sand -->
  ${rope([[282, 438], [312, 446], [338, 452], [368, 458], [392, 470], [410, 488], [420, 506]], 14)}
  <path d="M420 506 l-4 10 M420 506 l2 12 M420 506 l7 9 M420 506 l-8 6" stroke="#c8965a" stroke-width="1.4" stroke-linecap="round"/>
  <rect width="${S}" height="${S}" fill="url(#vig111)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk111" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ab0d0"/><stop offset="1" stop-color="#f0d8b0"/></linearGradient>
  <radialGradient id="sun111" cx="420" cy="120" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff4d0" stop-opacity="0.8"/><stop offset="1" stop-color="#fff4d0" stop-opacity="0"/></radialGradient>
  <linearGradient id="wall111" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b084"/><stop offset="1" stop-color="#b88a5e"/></linearGradient>
  <linearGradient id="trunk111" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3e26"/><stop offset="0.6" stop-color="#8a6a44"/><stop offset="1" stop-color="#6a4a2e"/></linearGradient>
  <linearGradient id="gr111" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0bc88"/><stop offset="1" stop-color="#c49a68"/></linearGradient>
  <filter id="bl111" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
  <radialGradient id="vig111" cx="0.5" cy="0.5" r="0.72"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></radialGradient>` });
