import { frame, rng, S } from './common.mjs';
// 82 Al-Infitar: the sky cleft open and the stars scattered (82:1-2), over a heaving sea (82:3).
const r = rng(820);
// the cleft: a long torn opening across the sky, widest in the middle, with ragged edges
const rr = rng(821);
const CL = Array.from({ length: 41 }, (_, i) => { const t = i / 40, x = -20 + t * 552, y = 160 - t * 40 + Math.sin(t * 7) * 10; const w = 46 * Math.pow(Math.sin(Math.PI * t), 0.8); return [x, y, w * (0.75 + rr() * 0.5), w * (0.75 + rr() * 0.5)]; });
const cleft = (k) => `M${CL.map(([x, y, a]) => `${x.toFixed(1)} ${(y - a * k / 2).toFixed(1)}`).join(' L')} L${[...CL].reverse().map(([x, y, , b]) => `${x.toFixed(1)} ${(y + b * k / 2).toFixed(1)}`).join(' L')} Z`;
const yAt = (x) => { const t = (x + 20) / 552; return 160 - t * 40 + Math.sin(t * 7) * 10; };
export default () => frame(`
  <!-- light pouring through the cleft -->
  <path d="${cleft(2.6)}" fill="#9ab0ff" opacity="0.3" filter="url(#wide)"/>
  <path d="${cleft(1.25)}" fill="#c8d6ff" opacity="0.7" filter="url(#soft)"/>
  <path d="${cleft(1)}" fill="url(#gap)"/>
  <path d="${cleft(0.45)}" fill="#ffffff" opacity="0.9"/>
  <!-- stars scattered away from the cleft -->
  ${Array.from({ length: 110 }, () => { const x = r() * S, yc = yAt(x), side = r() < 0.5 ? -1 : 1, d = 24 + Math.pow(r(), 1.3) * 200, y = yc + side * d; if (y < 0 || y > 326) return ''; const w = 0.5 + r() * 1.1; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${w.toFixed(2)}" fill="#f4f8ff" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
  ${[[80, 70], [200, 230], [330, 60], [440, 250], [120, 280], [470, 80]].map(([x, y]) => `<path d="M${x} ${y - 6} L${x + 1} ${y - 1} L${x + 6} ${y} L${x + 1} ${y + 1} L${x} ${y + 6} L${x - 1} ${y + 1} L${x - 6} ${y} L${x - 1} ${y - 1} Z" fill="#ffffff"/>`).join('')}
  <!-- the sea below, heaving, catching the light -->
  <rect x="-20" y="330" width="552" height="210" fill="url(#sea)"/>
  ${Array.from({ length: 9 }, (_, i) => { const y = 344 + i * 22, a = 4 + i * 2.6, f = 0.03 - i * 0.002, ph = r() * 6; let d = `M-20 ${y}`; for (let x = -20; x <= 532; x += 8) d += ` L${x} ${(y + Math.sin(x * f + ph) * a).toFixed(1)}`; return `<path d="${d} L532 540 L-20 540 Z" fill="${['#1c2850', '#1a2448', '#18203f', '#161c38'][i % 4]}"/><path d="${d}" stroke="#a8bcf0" stroke-width="${(1 + i * 0.15).toFixed(2)}" fill="none" opacity="${(0.5 - i * 0.03).toFixed(2)}"/>`; }).join('')}
  ${Array.from({ length: 30 }, () => { const x = r() * S, y = 350 + r() * 170; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q4 -3 8 0" stroke="#e8eeff" stroke-width="1.2" fill="none" opacity="0.5"/>`; }).join('')}
  ${Array.from({ length: 24 }, (_, i) => { const y = 340 + i * 8, w = 120 + i * 10; return `<rect x="${(256 - w / 2 + (r() - 0.5) * 40).toFixed(1)}" y="${y}" width="${(w * (0.4 + r() * 0.5)).toFixed(1)}" height="1.6" rx="0.8" fill="#dfe8ff" opacity="${(0.45 - i * 0.015).toFixed(2)}"/>`; }).join('')}
`, { sky: ['#060818', '#121a40', '#24305e'], lattice: false, defs: `
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3866"/><stop offset="1" stop-color="#0e1230"/></linearGradient>
  <linearGradient id="gap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dde6ff"/><stop offset="0.5" stop-color="#ffffff"/><stop offset="1" stop-color="#dde6ff"/></linearGradient>
  <filter id="soft" x="-10%" y="-100%" width="120%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="wide" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="16"/></filter>` });
