import { frame, rng, ridgePath, S } from './common.mjs';
// 72 Al-Jinn: a night sky full of stars, with shooting stars streaking across it (72:8-9),
// over a quiet desert and far hills.
const r = rng(720);
// a shooting star: bright head, long fading tail, soft glow
const meteor = (x, y, len, ang, w) => {
  const a = (ang * Math.PI) / 180, tx = x - Math.cos(a) * len, ty = y - Math.sin(a) * len;
  return `<line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${x}" y2="${y}" stroke="url(#tail${ang})" stroke-width="${w * 3}" stroke-linecap="round" opacity="0.35" filter="url(#soft)"/>
  <line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${x}" y2="${y}" stroke="url(#tail${ang})" stroke-width="${w}" stroke-linecap="round"/>
  <circle cx="${x}" cy="${y}" r="${w * 2.4}" fill="#fff6dc" opacity="0.35" filter="url(#soft)"/>
  <circle cx="${x}" cy="${y}" r="${w * 0.9}" fill="#ffffff"/>`;
};
const tail = (ang) => {
  const a = (ang * Math.PI) / 180;
  return `<linearGradient id="tail${ang}" gradientUnits="objectBoundingBox" x1="${(0.5 - Math.cos(a) / 2).toFixed(2)}" y1="${(0.5 - Math.sin(a) / 2).toFixed(2)}" x2="${(0.5 + Math.cos(a) / 2).toFixed(2)}" y2="${(0.5 + Math.sin(a) / 2).toFixed(2)}"><stop offset="0" stop-color="#9fc8ff" stop-opacity="0"/><stop offset="0.7" stop-color="#d8ecff" stop-opacity="0.7"/><stop offset="1" stop-color="#ffffff"/></linearGradient>`;
};
const M = [[330, 120, 190, 32, 2.6], [200, 200, 150, 28, 2], [440, 238, 120, 36, 1.7], [150, 92, 90, 30, 1.4]];
export default () => frame(`
  <!-- milky way band -->
  <path d="M-40 360 Q200 180 560 40 L560 150 Q260 250 -40 440 Z" fill="url(#band)" filter="url(#haze)"/>
  <!-- stars, denser along the band -->
  ${Array.from({ length: 260 }, () => { const x = r() * S, y = r() * 330, d = Math.abs(y - (400 - x * 0.62)); const show = d < 90 || r() < 0.45; if (!show) return ''; const s = r(); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s < 0.85 ? 0.5 + s * 0.8 : 1.4 + s * 0.6).toFixed(2)}" fill="${s > 0.9 ? '#fff2cc' : '#e8f0ff'}" opacity="${(0.45 + r() * 0.55).toFixed(2)}"/>`; }).join('')}
  ${[[96, 60], [402, 64], [260, 40], [470, 160], [60, 190], [300, 250]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffffff" opacity="0.25" filter="url(#soft)"/><path d="M${x} ${y - 6} L${x + 1} ${y - 1} L${x + 6} ${y} L${x + 1} ${y + 1} L${x} ${y + 6} L${x - 1} ${y + 1} L${x - 6} ${y} L${x - 1} ${y - 1} Z" fill="#ffffff"/>`).join('')}
  <!-- shooting stars -->
  ${M.map(([x, y, l, a, w]) => meteor(x, y, l, a, w)).join('')}
  <!-- far hills and desert -->
  <path d="${ridgePath(342, [[14, 0.012], [7, 0.031], [3, 0.08]], 7.2)}" fill="#1c2540"/>
  <path d="M-20 380 Q120 350 240 372 Q380 396 532 360 V532 H-20 Z" fill="#232c46"/>
  <path d="M-20 430 Q160 396 300 420 Q420 440 532 410 V532 H-20 Z" fill="#2c3550"/>
  <path d="M-20 430 Q160 396 300 420 Q420 440 532 410" stroke="#5a6a94" stroke-opacity="0.5" stroke-width="1.5" fill="none"/>
  <path d="M-20 488 Q200 456 380 480 Q460 490 532 474 V532 H-20 Z" fill="#343e5c"/>
  <path d="M-20 488 Q200 456 380 480 Q460 490 532 474" stroke="#6a7aa4" stroke-opacity="0.5" stroke-width="1.5" fill="none"/>
  <!-- dune shading and sparse desert shrubs -->
  ${[[70, 478, 1], [196, 470, 0.7], [452, 480, 0.9], [300, 424, 0.6], [470, 414, 0.5]].map(([x, y, k]) => Array.from({ length: 9 }, (_, i) => { const a = (-160 + i * 17.5) * Math.PI / 180, l = (10 + (i % 3) * 4) * k; return `<path d="M${x} ${y} q${(Math.cos(a) * l * 0.4).toFixed(1)} ${(Math.sin(a) * l * 0.6).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}" stroke="#141a30" stroke-width="${1.6 * k}" fill="none" stroke-linecap="round"/>`; }).join('')).join('')}
  <path d="M232 500 Q236 484 252 482 Q266 482 270 500 Z" fill="#1a2036"/><path d="M262 502 Q268 490 282 490 Q294 492 296 502 Z" fill="#161c30"/><path d="M240 488 Q250 482 262 486" stroke="#6a7aa4" stroke-opacity="0.5" stroke-width="1.2" fill="none"/>
`, { sky: ['#060a1c', '#101a3a', '#28345c'], lattice: false, defs: `
  <linearGradient id="band" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8a9ad0" stop-opacity="0"/><stop offset="0.5" stop-color="#b8c4ec" stop-opacity="0.22"/><stop offset="1" stop-color="#8a9ad0" stop-opacity="0.05"/></linearGradient>
  <filter id="haze" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5"/></filter>
  ${[...new Set(M.map((m) => m[3]))].map(tail).join('')}` });
