import { frame, rng, S } from './common.mjs';
// 77 Al-Mursalat: winds sent one after another, driving clouds across a wide sky over a
// grassy plain (77:1-3).
const r = rng(770);
// a cumulus cloud built from overlapping lobes, flat-bottomed, with a shaded underside
const cumulus = (x, y, w, lit = '#ffffff', shade = '#c8d4e4') => {
  const lobes = [[-0.38, 0, 0.2], [-0.18, -0.16, 0.26], [0.06, -0.24, 0.3], [0.3, -0.1, 0.22], [0.44, 0.02, 0.16]];
  const body = lobes.map(([dx, dy, rr]) => `<circle cx="${(x + dx * w).toFixed(1)}" cy="${(y + dy * w).toFixed(1)}" r="${(rr * w).toFixed(1)}"/>`).join('');
  const wisp = [0.1, 0.0, -0.08].map((dy, i) => `<path d="M${(x - 0.5 * w).toFixed(1)} ${(y + dy * w).toFixed(1)} q${(-0.3 * w).toFixed(1)} ${(-0.03 * w).toFixed(1)} ${(-0.55 * w - i * 0.15 * w).toFixed(1)} ${(0.03 * w).toFixed(1)}" stroke="${lit}" stroke-width="${(0.07 * w - i * 0.015 * w).toFixed(1)}" fill="none" stroke-linecap="round" opacity="${0.55 - i * 0.12}"/>`).join('');
  return `<g>${wisp}<g fill="${shade}" transform="translate(0 ${(0.03 * w).toFixed(1)})">${body}</g><g fill="url(#cl)">${body}</g>
    <rect x="${(x - 0.62 * w).toFixed(1)}" y="${(y + 0.06 * w).toFixed(1)}" width="${(1.24 * w).toFixed(1)}" height="${(0.3 * w).toFixed(1)}" fill="url(#skycut)"/></g>`;
};
// a streak of wind: a long tapering curve
const gust = (x, y, len, bend, op) => `<path d="M${x} ${y} q${len * 0.5} ${-bend} ${len} 0" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="${op}"/><path d="M${x + len} ${y} q${len * 0.12} ${bend * 0.2} ${len * 0.1} ${bend * 0.6} q-8 6 -14 -2" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round" opacity="${op}"/>`;
export default () => frame(`
  <!-- clouds in procession, far to near -->
  ${[[440, 196, 90, 0.75], [120, 210, 100, 0.8], [300, 150, 150, 0.9], [90, 96, 170, 1], [400, 70, 190, 1]].map(([x, y, w, o]) => `<g opacity="${o}">${cumulus(x, y, w)}</g>`).join('')}
  <!-- the winds -->
  ${gust(20, 140, 160, 22, 0.55)}${gust(210, 250, 180, 18, 0.5)}${gust(300, 118, 120, 16, 0.4)}${gust(60, 290, 110, 12, 0.4)}
  <!-- far hills and the plain -->
  <path d="M-20 320 Q90 296 200 308 Q330 290 532 312 V532 H-20 Z" fill="#7a9a6a"/>
  <path d="M-20 352 Q160 330 300 346 Q420 356 532 340 V532 H-20 Z" fill="url(#plain)"/>
  <!-- shadows of the clouds running over the plain -->
  <g filter="url(#blur)"><path d="M80 378 Q140 368 220 376 Q250 384 200 390 Q120 394 80 378 Z" fill="#3e5e32" opacity="0.35"/><path d="M300 420 Q380 404 500 418 Q520 430 440 434 Q340 438 300 420 Z" fill="#3e5e32" opacity="0.3"/></g>
  <!-- a lone tree, its crown streaming with the wind -->
  <path d="M382 356 Q378 326 384 300 Q388 288 396 280" stroke="#5a3e26" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M384 316 Q370 304 360 300 M388 296 Q402 290 414 292" stroke="#5a3e26" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  ${[[372, 296, 22, '#2e5a32'], [396, 282, 26, '#2e5a32'], [420, 292, 20, '#2e5a32'], [360, 284, 16, '#2e5a32'], [384, 270, 18, '#2e5a32'],
     [370, 290, 18, '#3e7040'], [394, 276, 22, '#3e7040'], [416, 286, 16, '#3e7040'], [386, 264, 14, '#4e8248'], [404, 270, 14, '#4e8248'], [430, 290, 10, '#3e7040']].map(([x, y, rr, c]) => `<ellipse cx="${x}" cy="${y}" rx="${rr * 1.25}" ry="${rr * 0.85}" fill="${c}"/>`).join('')}
  ${[[440, 280], [452, 296], [446, 266]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2" fill="#4e8248" transform="rotate(20 ${x} ${y})"/>`).join('')}
  <!-- tall grass all bending one way -->
  ${Array.from({ length: 420 }, () => { const x = r() * 560 - 30, y = 360 + Math.pow(r(), 0.7) * 170, h = 8 + (y - 360) * 0.18 + r() * 10, lean = h * (0.5 + r() * 0.4); const c = ['#6a9a4e', '#5a8a44', '#8ab060', '#a8c070'][Math.floor(r() * 4)]; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(lean * 0.3).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-h * 0.8).toFixed(1)}" stroke="${c}" stroke-width="${(1 + (y - 360) / 120).toFixed(2)}" fill="none" stroke-linecap="round"/>`; }).join('')}
  ${Array.from({ length: 14 }, () => { const x = r() * S, y = 400 + r() * 110; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 + r()).toFixed(1)}" fill="${['#fff6dc', '#f3e6a0'][Math.floor(r() * 2)]}"/>`; }).join('')}
`, { sky: ['#4a86c8', '#86b4e0', '#cfe2f0'], lattice: false, defs: `
  <linearGradient id="plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ab468"/><stop offset="1" stop-color="#4e7a3c"/></linearGradient>
  <linearGradient id="cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#f4f8fc"/><stop offset="1" stop-color="#d4e0ee"/></linearGradient>
  <filter id="blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
  <linearGradient id="skycut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe2f0" stop-opacity="0"/><stop offset="0.01" stop-color="#cfe2f0" stop-opacity="0"/></linearGradient>` });
