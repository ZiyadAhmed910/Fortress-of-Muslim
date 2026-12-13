import { frame, glow, rng, S, C } from './common.mjs';
// 40 Ghafir: a heavy rain washing a dusty road clean, puddles shining, light breaking at the far end.
const r = rng(400);
const VX = 270, VY = 290;
export default () => frame(`
  <ellipse cx="${VX}" cy="250" rx="140" ry="70" fill="url(#breakLight)"/>
  ${Array.from({ length: 6 }, (_, i) => `<ellipse cx="${(r() * S).toFixed(0)}" cy="${(40 + i * 30).toFixed(0)}" rx="${(140 + r() * 100).toFixed(0)}" ry="${(20 + r() * 14).toFixed(0)}" fill="#3a4250" fill-opacity="${(0.35 + r() * 0.2).toFixed(2)}"/>`).join('')}
  <!-- low hills and roadside walls -->
  <path d="M-20 296 Q100 270 200 288 L${VX} ${VY} L360 286 Q440 270 532 292 V330 H-20 Z" fill="#5a6058"/>
  <path d="M-20 300 H532 V532 H-20 Z" fill="url(#ground)"/>
  <!-- the road: wet and shining -->
  <path d="M${VX - 6} ${VY} L${VX + 6} ${VY} L420 532 L90 532 Z" fill="url(#road)"/>
  <path d="M${VX - 1} ${VY + 4} L${VX + 1} ${VY + 4} L262 532 L248 532 Z" fill="#c8d0d4" fill-opacity="0.35"/>
  <path d="M${VX - 3} ${VY} L${VX + 3} ${VY} L310 532 L200 532 Z" fill="url(#reflect)"/>
  <!-- puddles with rings -->
  ${[[200, 470, 50], [330, 500, 46], [250, 400, 26], [300, 360, 16], [180, 520, 30]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${(w * 0.22).toFixed(1)}" fill="#b8c6d0" fill-opacity="0.55"/>${Array.from({ length: 3 }, () => { const cx = x + (r() - 0.5) * w; const s = 2 + r() * w * 0.2; return `<ellipse cx="${cx.toFixed(1)}" cy="${y}" rx="${s.toFixed(1)}" ry="${(s * 0.3).toFixed(1)}" fill="none" stroke="#eef4f8" stroke-opacity="0.7" stroke-width="0.9"/>`; }).join('')}`).join('')}
  <!-- low stone walls each side -->
  <path d="M-20 400 L${VX - 40} ${VY + 4} L${VX - 40} ${VY - 2} L-20 380 Z" fill="#8a8070"/>
  <path d="M532 400 L${VX + 40} ${VY + 4} L${VX + 40} ${VY - 2} L532 380 Z" fill="#7a7062"/>
  <g stroke="#5e5648" stroke-opacity="0.5">${Array.from({ length: 10 }, (_, i) => { const t = i / 10; return `<line x1="${(-20 + t * (VX - 20)).toFixed(0)}" y1="${(400 - t * 106).toFixed(0)}" x2="${(-20 + t * (VX - 20)).toFixed(0)}" y2="${(380 - t * 88).toFixed(0)}"/><line x1="${(532 - t * (532 - VX - 40)).toFixed(0)}" y1="${(400 - t * 106).toFixed(0)}" x2="${(532 - t * (532 - VX - 40)).toFixed(0)}" y2="${(380 - t * 88).toFixed(0)}"/>`; }).join('')}</g>
  <!-- trees dark with rain -->
  ${[[40, 380, 60], [470, 376, 64], [170, 320, 30], [372, 318, 28]].map(([x, y, s]) => `<rect x="${x - s * 0.06}" y="${y - s * 0.8}" width="${s * 0.12}" height="${s * 0.8}" fill="#3a3028"/><circle cx="${x}" cy="${y - s}" r="${s * 0.55}" fill="#2e4a34"/><circle cx="${x - s * 0.35}" cy="${y - s * 0.8}" r="${s * 0.4}" fill="#365a3c"/><circle cx="${x + s * 0.35}" cy="${y - s * 0.8}" r="${s * 0.4}" fill="#28422e"/>`).join('')}
  <!-- rain -->
  <g stroke="#e4ecf2" stroke-linecap="round">${Array.from({ length: 220 }, () => { const x = r() * 560 - 20, y = r() * 520 - 10, l = 10 + r() * 22; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - l * 0.2).toFixed(0)}" y2="${(y + l).toFixed(0)}" stroke-opacity="${(0.25 + r() * 0.35).toFixed(2)}" stroke-width="${(0.6 + r() * 0.8).toFixed(1)}"/>`; }).join('')}</g>
  ${Array.from({ length: 30 }, () => { const x = 100 + r() * 310, y = 420 + r() * 100; return `<path d="M${(x - 3).toFixed(0)} ${y.toFixed(0)} q3 -5 6 0" stroke="#f0f6fa" stroke-opacity="0.7" stroke-width="0.9" fill="none"/>`; }).join('')}
`, { sky: ['#4a5260', '#7a8490', '#c8ccc4'], lattice: false, defs: `
  ${glow('breakLight', 0.5, 0.5, 0.5, '#fff2c8', 0.7)}
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7058"/><stop offset="1" stop-color="#3e4434"/></linearGradient>
  <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a8c88"/><stop offset="1" stop-color="#4a4e52"/></linearGradient>
  <linearGradient id="reflect" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c8" stop-opacity="0.7"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0.05"/></linearGradient>` });
