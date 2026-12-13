import { frame, rng, ridgePath, S } from './common.mjs';
// 85 Al-Buruj: the sky with its great constellations (85:1), turning slowly round the pole
// through the night, shown as star trails over dark hills.
const r = rng(850);
const PX = 300, PY = 150;
const pt = (rad, a) => [PX + Math.cos(a) * rad, PY + Math.sin(a) * rad];
export default () => frame(`
  <!-- star trails wheeling round the pole -->
  ${Array.from({ length: 150 }, () => { const rad = 12 + Math.pow(r(), 0.7) * 420, a0 = r() * Math.PI * 2, sweep = 0.45 + r() * 0.15; const [x0, y0] = pt(rad, a0), [x1, y1] = pt(rad, a0 + sweep); const c = ['#dfe8ff', '#fff0d0', '#cfe0ff', '#ffe0c8', '#e8f0ff'][Math.floor(r() * 5)]; return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${c}" stroke-width="${(0.6 + r() * 1.1).toFixed(2)}" fill="none" opacity="${(0.25 + r() * 0.5).toFixed(2)}" stroke-linecap="round"/>`; }).join('')}
  <circle cx="${PX}" cy="${PY}" r="5" fill="#ffffff" opacity="0.3" filter="url(#soft)"/><circle cx="${PX}" cy="${PY}" r="2" fill="#ffffff"/>
  <!-- constellations picked out among the trails -->
  ${[[[70, 90], [104, 70], [140, 78], [172, 64], [196, 96], [236, 92], [232, 60]], [[400, 250], [430, 230], [460, 244], [452, 280], [420, 286], [400, 250]], [[110, 220], [130, 240], [150, 262], [190, 248], [214, 276]]].map((pts) => `<path d="M${pts.map(([x, y]) => `${x} ${y}`).join(' L')}" stroke="#a8c0ff" stroke-width="0.9" fill="none" opacity="0.45"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffffff" opacity="0.2" filter="url(#soft)"/><circle cx="${x}" cy="${y}" r="1.9" fill="#ffffff"/>`).join('')}`).join('')}
  <!-- dark hills and an old stone tower -->
  <path d="${ridgePath(360, [[18, 0.012], [8, 0.035], [3, 0.09]], 5.3)}" fill="#141a30"/>
  <path d="M-20 420 Q140 394 300 410 Q420 422 532 400 V532 H-20 Z" fill="#0e1224"/>
  <path d="M-20 420 Q140 394 300 410 Q420 422 532 400" stroke="#4a5a8a" stroke-width="1.2" fill="none" opacity="0.5"/>
  <g transform="translate(150 412)">
    <path d="M-22 0 L-18 -96 H18 L22 0 Z" fill="#1a1f36"/>
    <path d="M-22 -96 H22 V-104 H-22 Z" fill="#1e2440"/>
    ${[-18, -6, 6].map((x) => `<rect x="${x}" y="-114" width="9" height="10" fill="#1e2440"/>`).join('')}
    <rect x="-4" y="-70" width="8" height="14" rx="4" fill="#0a0c18"/>
    <path d="M-21 -40 H21 M-20 -72 H20" stroke="#2a3250" stroke-width="1"/>
    <path d="M18 -96 L22 0" stroke="#3a4a74" stroke-width="1.2" opacity="0.6"/>
  </g>
`, { sky: ['#04061a', '#0e1436', '#1e2a54'], lattice: false, defs: `
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5"/></filter>` });
