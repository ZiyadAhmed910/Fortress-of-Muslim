import { frame, glow, ridgePath, rng, cloud, meadow, S, C } from './common.mjs';
// 21 Al-Anbiya: a long row of lamps along a road at dusk, each passing its light on to the next (the prophets, one after another).
const r = rng(210);
// Road centre from far (top) to near (bottom).
const pts = [[262, 300], [250, 312], [236, 326], [226, 344], [232, 366], [252, 392], [276, 422], [290, 458], [292, 500], [286, 540]];
const roadPath = () => {
  const L = []; const R = [];
  pts.forEach(([x, y], i) => { const w = 2 + i * i * 1.4; L.push(`${(x - w).toFixed(1)} ${y}`); R.unshift(`${(x + w).toFixed(1)} ${y}`); });
  return `M${L.join(' L')} L${R.join(' L')} Z`;
};
const lantern = (x, y, s) => `
  <circle cx="${x}" cy="${y - 62 * s}" r="${34 * s}" fill="url(#lampGlow)"/>
  <rect x="${x - 2.2 * s}" y="${y - 50 * s}" width="${4.4 * s}" height="${50 * s}" fill="#2a2030"/>
  <rect x="${x - 5 * s}" y="${y - 4 * s}" width="${10 * s}" height="${4 * s}" fill="#2a2030"/>
  <path d="M${x} ${y - 50 * s} Q${x + 8 * s} ${y - 52 * s} ${x + 10 * s} ${y - 58 * s}" stroke="#2a2030" stroke-width="${1.6 * s}" fill="none"/>
  <path d="M${x - 7 * s} ${y - 54 * s} L${x + 7 * s} ${y - 54 * s} L${x + 5 * s} ${y - 72 * s} L${x - 5 * s} ${y - 72 * s} Z" fill="#ffe2a0"/>
  <path d="M${x - 7 * s} ${y - 54 * s} L${x + 7 * s} ${y - 54 * s} L${x + 5 * s} ${y - 72 * s} L${x - 5 * s} ${y - 72 * s} Z" fill="none" stroke="#3a2a30" stroke-width="${1.4 * s}"/>
  <line x1="${x}" y1="${y - 54 * s}" x2="${x}" y2="${y - 72 * s}" stroke="#3a2a30" stroke-width="${0.9 * s}"/>
  <path d="M${x - 8 * s} ${y - 72 * s} L${x} ${y - 80 * s} L${x + 8 * s} ${y - 72 * s} Z" fill="#3a2a30"/>
  <circle cx="${x}" cy="${y - 81 * s}" r="${1.6 * s}" fill="#3a2a30"/>
  <ellipse cx="${x}" cy="${y + 1 * s}" rx="${26 * s}" ry="${5 * s}" fill="#ffd98a" fill-opacity="0.22"/>`;
// Lamps alternate sides of the road, getting nearer and bigger.
const lamps = [[272, 300, 0.16], [238, 316, 0.2], [256, 334, 0.26], [206, 352, 0.33], [258, 378, 0.42], [196, 404, 0.54], [322, 436, 0.68], [196, 480, 0.86], [378, 510, 1.05]];
export default () => frame(`
  ${Array.from({ length: 40 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 130).toFixed(1)}" r="${(0.4 + r() * 0.8).toFixed(2)}" fill="#fff" fill-opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`).join('')}
  ${cloud(110, 170, 200, '#f6b08a', 0.35)}${cloud(400, 140, 160, '#f2a0a0', 0.3)}
  <path d="${ridgePath(270, [[22, 0.012], [8, 0.04]], 2)}" fill="#6a5a7a"/>
  <path d="${ridgePath(296, [[14, 0.016], [6, 0.05]], 5)}" fill="#4e4660"/>
  <path d="M-20 310 Q${C} 296 532 312 V532 H-20 Z" fill="url(#land)"/>
  ${Array.from({ length: 12 }, () => { const x = r() * S; const y = 312 + r() * 30; const h = 8 + r() * 10; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l-${(h * 0.3).toFixed(1)} 0 l${(h * 0.3).toFixed(1)} -${h.toFixed(1)} l${(h * 0.3).toFixed(1)} ${h.toFixed(1)} Z" fill="#2e2a3e"/>`; }).join('')}
  <path d="${roadPath()}" fill="url(#road)"/>
  <path d="${roadPath()}" fill="none" stroke="#e8c48a" stroke-opacity="0.25" stroke-width="1.5"/>
  ${pts.slice(1).flatMap(([x, y], i) => { const w = 2 + (i + 1) * (i + 1) * 1.4; const s = 0.6 + i * 0.5; return [`<ellipse cx="${(x - w).toFixed(1)}" cy="${y}" rx="${(s * 2.4).toFixed(1)}" ry="${(s * 1.1).toFixed(1)}" fill="#5a4a50"/>`, `<ellipse cx="${(x + w).toFixed(1)}" cy="${y}" rx="${(s * 2.4).toFixed(1)}" ry="${(s * 1.1).toFixed(1)}" fill="#5a4a50"/>`]; }).join('')}
  ${Array.from({ length: 30 }, () => { const t = r(); const i = Math.min(8, Math.floor(t * 9)); const [x, y] = pts[i]; const w = 2 + i * i * 1.4; return `<ellipse cx="${(x + (r() - 0.5) * w * 1.6).toFixed(1)}" cy="${(y + r() * 20).toFixed(1)}" rx="${(0.6 + i * 0.5).toFixed(1)}" ry="${(0.3 + i * 0.25).toFixed(1)}" fill="#8a6a5a" fill-opacity="0.5"/>`; }).join('')}
  ${meadow(r, { y0: 360, y1: 520, n: 70, blade: ['#2e2a44', '#36324e'], flowers: 0 })}
  ${lamps.map(([x, y, s]) => lantern(x, y, s * 1.25)).join('')}
`, { sky: ['#1e2450', '#8a5a7a', '#f2a46a'], lattice: false, defs: `
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#ffd98a', 0.75)}
  <linearGradient id="land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3450"/><stop offset="1" stop-color="#1c1a2c"/></linearGradient>
  <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c09a7a"/><stop offset="1" stop-color="#6a5050"/></linearGradient>` });
