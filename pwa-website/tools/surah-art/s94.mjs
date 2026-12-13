import { frame, rng, S } from './common.mjs';
// 94 Ash-Sharh: with hardship comes ease (94:5-6): standing deep in a shadowed canyon whose
// mouth opens ahead onto a wide plain in full sunlight.
const r = rng(940);
const VX = 262, VY = 300; // vanishing point at the horizon
// jagged mouth edges, from the canyon floor up past the top of the frame
const jag = (x0, dir, seed) => { const q = rng(seed); const out = []; for (let y = 352; y >= -30; y -= 14) { const t = (352 - y) / 382; out.push([x0 - dir * (t * 40 + q() * 10 + (y % 42 === 0 ? 8 : 0)), y]); } return out; };
const LM = jag(204, 1, 1), RM = jag(322, -1, 2);
const pts = (a) => a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
const leftWall = `M-20 532 L36 532 L204 352 L${pts(LM)} L-20 -30 Z`;
const rightWall = `M532 532 L488 532 L322 352 L${pts(RM)} L532 -30 Z`;
// strata: lines on each wall converging to the vanishing point
function strata(side) {
  let s = '';
  for (let i = 0; i < 34; i++) {
    const y = -260 + i * 30 + r() * 12; // where the line meets the frame edge
    const ex = side < 0 ? -20 : 532;
    const t = 0.32 + r() * 0.08; // stop near the mouth edge
    const mx = ex + (VX - ex) * (1 - t), my = y + (VY - y) * (1 - t);
    const w = 1 + r() * 3.5;
    s += `<path d="M${ex} ${y.toFixed(1)} L${mx.toFixed(1)} ${my.toFixed(1)}" stroke="${r() < 0.35 ? '#e8a070' : '#4a2018'}" stroke-width="${w.toFixed(1)}" opacity="${(0.25 + r() * 0.35).toFixed(2)}"/>`;
  }
  // vertical cracks
  for (let i = 0; i < 12; i++) {
    const x = side < 0 ? 10 + r() * 170 : 340 + r() * 170, y0 = -20 + r() * 200, len = 60 + r() * 160;
    let d = `M${x.toFixed(1)} ${y0.toFixed(1)}`, cx = x, cy = y0;
    for (let k = 0; k < 5; k++) { cy += len / 5; cx += (r() - 0.5) * 8; d += ` L${cx.toFixed(1)} ${cy.toFixed(1)}`; }
    s += `<path d="${d}" stroke="#2e120c" stroke-width="${(1.5 + r() * 2).toFixed(1)}" fill="none" opacity="0.45"/>`;
  }
  return s;
}
export default () => frame(`
  <!-- the bright world beyond the mouth: open sky, a sun, the plain to the horizon -->
  <rect width="${S}" height="${VY + 2}" fill="url(#sky2)"/>
  <circle cx="300" cy="170" r="170" fill="url(#sun)"/>
  <circle cx="300" cy="166" r="24" fill="#fffbea"/>
  ${[[230, 110, 60], [330, 60, 70]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="5" fill="#fff" opacity="0.7"/>`).join('')}
  <path d="M150 300 L170 290 L178 282 L196 282 L204 290 L226 292 L236 300 Z" fill="#c8a07a" opacity="0.8"/>
  <path d="M300 300 L318 294 L330 286 L346 288 L360 300 Z" fill="#c8a07a" opacity="0.7"/>
  <rect y="${VY}" width="${S}" height="70" fill="url(#plain)"/>
  ${Array.from({ length: 40 }, () => { const t = r(), y = VY + 4 + t * 50, x = 190 + r() * 150; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1.5 + t * 4).toFixed(1)}" ry="${(1 + t * 2).toFixed(1)}" fill="${r() < 0.5 ? '#6a9a50' : '#88b060'}"/>`; }).join('')}
  <!-- the canyon floor: sunlight spilling in at the mouth, shade toward us -->
  <path d="M204 352 L322 352 L488 532 L36 532 Z" fill="url(#floor)"/>
  <path d="M220 352 L306 352 L340 420 L250 470 L180 532 L120 532 L200 430 Z" fill="#f4d4a0" opacity="0.3"/>
  ${Array.from({ length: 60 }, () => { const t = r(), y = 356 + t * 176, half = 59 + t * 170, x = VX + (r() - 0.5) * 2 * half * 0.9; return `<path d="M${(x - 2 - t * 6).toFixed(1)} ${y.toFixed(1)} q${(2 + t * 6).toFixed(1)} -${(1 + t * 3).toFixed(1)} ${(4 + t * 12).toFixed(1)} 0" fill="#5a3426" opacity="0.45"/>`; }).join('')}
  ${[[140, 506, 24], [392, 496, 20], [226, 392, 8], [300, 384, 7], [100, 470, 12], [360, 448, 12]].map(([x, y, s]) => `<path d="M${x - s} ${y} Q${x - s * 0.9} ${y - s * 0.9} ${x} ${y - s} Q${x + s * 0.9} ${y - s * 0.7} ${x + s} ${y} Z" fill="#4e2a20"/><path d="M${x - s * 0.6} ${y - s * 0.65} Q${x} ${y - s * 1.05} ${x + s * 0.5} ${y - s * 0.75}" stroke="#a8684a" stroke-width="1.6" fill="none"/>`).join('')}
  <!-- the canyon walls, towering on both sides -->
  <path d="${leftWall}" fill="url(#wl)"/>
  <g clip-path="url(#cl)">${strata(-1)}</g>
  <path d="${rightWall}" fill="url(#wr)"/>
  <g clip-path="url(#cr)">${strata(1)}</g>
  <!-- sunlit rims along the mouth -->
  <path d="M204 352 L${pts(LM)}" stroke="#ffbf80" stroke-width="5" fill="none" opacity="0.55"/>
  <path d="M322 352 L${pts(RM)}" stroke="#ffbf80" stroke-width="3" fill="none" opacity="0.45"/>
  <rect width="${S}" height="${S}" fill="url(#shade)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <clipPath id="cl"><path d="${leftWall}"/></clipPath><clipPath id="cr"><path d="${rightWall}"/></clipPath>
  <linearGradient id="wl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3e1a12"/><stop offset="0.6" stop-color="#6e3020"/><stop offset="1" stop-color="#b85e38"/></linearGradient>
  <linearGradient id="wr" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#341610"/><stop offset="0.6" stop-color="#5e2a1c"/><stop offset="1" stop-color="#a04e30"/></linearGradient>
  <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa0d8"/><stop offset="0.7" stop-color="#bfe2f4"/><stop offset="1" stop-color="#f4f0d8"/></linearGradient>
  <radialGradient id="sun" cx="300" cy="170" r="170" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffbea" stop-opacity="0.95"/><stop offset="0.4" stop-color="#fff2c8" stop-opacity="0.4"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
  <linearGradient id="plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8cc8a"/><stop offset="1" stop-color="#e8d49a"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c08a"/><stop offset="0.35" stop-color="#a86e48"/><stop offset="1" stop-color="#5a3022"/></linearGradient>
  <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140604" stop-opacity="0.4"/><stop offset="0.3" stop-color="#140604" stop-opacity="0"/><stop offset="0.8" stop-color="#140604" stop-opacity="0"/><stop offset="1" stop-color="#140604" stop-opacity="0.4"/></linearGradient>` });
