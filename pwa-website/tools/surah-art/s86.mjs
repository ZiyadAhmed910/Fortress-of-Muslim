import { frame, rng, ridgePath, S } from './common.mjs';
// 86 At-Tariq: the night-comer, the star of piercing brightness (86:1-3), over a dark,
// quiet desert.
const r = rng(860);
const SX = 256, SY = 150;
const ray = (ang, len, w, op) => { const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), px = -s * w, py = c * w; return `<path d="M${(SX + c * len).toFixed(1)} ${(SY + s * len).toFixed(1)} L${(SX + px).toFixed(1)} ${(SY + py).toFixed(1)} L${(SX - c * len).toFixed(1)} ${(SY - s * len).toFixed(1)} L${(SX - px).toFixed(1)} ${(SY - py).toFixed(1)} Z" fill="#f4f8ff" opacity="${op}"/>`; };
export default () => frame(`
  <!-- faint ordinary stars -->
  ${Array.from({ length: 140 }, () => { const x = r() * S, y = r() * 330; if (Math.hypot(x - SX, y - SY) < 40) return ''; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 0.8).toFixed(2)}" fill="#e0e8ff" opacity="${(0.25 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
  <!-- the piercing star: wide halo, long rays, a hard white core -->
  <circle cx="${SX}" cy="${SY}" r="150" fill="url(#halo)"/>
  ${ray(90, 150, 3.4, 0.9)}${ray(0, 130, 3, 0.85)}${ray(45, 60, 1.8, 0.5)}${ray(135, 60, 1.8, 0.5)}
  ${ray(90, 210, 1, 0.35)}${ray(0, 190, 0.9, 0.3)}
  <circle cx="${SX}" cy="${SY}" r="18" fill="#dfe8ff" opacity="0.6" filter="url(#soft)"/>
  <circle cx="${SX}" cy="${SY}" r="7" fill="#ffffff"/>
  <!-- the desert, faintly lit from above -->
  <path d="${ridgePath(350, [[12, 0.012], [6, 0.03], [2, 0.09]], 2.6)}" fill="#151b36"/>
  <path d="M-20 400 Q130 370 260 386 Q400 404 532 380 V532 H-20 Z" fill="#1a2140"/>
  <path d="M-20 400 Q130 370 260 386 Q400 404 532 380" stroke="#8a9ad0" stroke-width="1.6" fill="none" opacity="0.5"/>
  <path d="M-20 466 Q180 434 340 454 Q450 466 532 450 V532 H-20 Z" fill="#202848"/>
  <path d="M-20 466 Q180 434 340 454 Q450 466 532 450" stroke="#9aa8dc" stroke-width="1.6" fill="none" opacity="0.5"/>
  <!-- a lone thorn tree in silhouette -->
  <g transform="translate(390 400)">
    <path d="M0 0 Q-2 -24 4 -44" stroke="#0c1024" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M3 -34 Q-14 -46 -30 -50 M4 -40 Q20 -52 34 -54 M4 -44 Q6 -56 2 -62" stroke="#0c1024" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-48 -52 Q-10 -70 4 -66 Q24 -72 52 -56 Q20 -50 2 -54 Q-20 -48 -48 -52 Z" fill="#0c1024"/>
  </g>
`, { sky: ['#03051a', '#0c1236', '#1c2650'], lattice: false, defs: `
  <radialGradient id="halo"><stop offset="0" stop-color="#cfdcff" stop-opacity="0.55"/><stop offset="0.25" stop-color="#9ab0ff" stop-opacity="0.18"/><stop offset="1" stop-color="#9ab0ff" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>` });
