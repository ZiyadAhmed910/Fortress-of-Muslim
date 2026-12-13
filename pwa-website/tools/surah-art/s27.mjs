import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 27 An-Naml: a palace hall whose floor is smooth glass laid over clear water, so that it looks like a pool (27:44).
const r = rng(270);
const VY = 250; // vanishing line
const col = (x, w, top, bot) => `
  <rect x="${x - w / 2}" y="${top}" width="${w}" height="${bot - top}" fill="url(#column)"/>
  <rect x="${x - w / 2 - 4}" y="${top - 8}" width="${w + 8}" height="10" fill="#e2d4b0"/>
  <rect x="${x - w / 2 - 4}" y="${bot - 6}" width="${w + 8}" height="8" fill="#e2d4b0"/>
  <!-- its reflection -->
  <rect x="${x - w / 2}" y="${bot + 2}" width="${w}" height="${(bot - top) * 0.6}" fill="url(#colRefl)"/>`;
export default () => frame(`
  <!-- back wall with a great arch opening on the garden and sky -->
  <rect x="0" y="0" width="${S}" height="${VY + 20}" fill="url(#wall)"/>
  <path d="${archPath(176, 336, VY, 110, 40)}" fill="url(#skyArch)"/>
  <path d="M176 ${VY} L176 226 Q200 216 220 224 Q240 210 262 222 Q290 212 312 222 Q326 218 336 226 V${VY} Z" fill="#6a9a58"/>${[196, 236, 286, 322].map((x) => `<path d="M${x} 226 L${x - 6} 200 L${x} 190 L${x + 6} 200 Z" fill="#4a7a44"/>`).join('')}<rect x="166" y="${VY - 14}" width="180" height="14" fill="#d8c49e"/>
  <path d="${archPath(166, 346, VY, 110, 28)}" fill="none" stroke="#c9a24a" stroke-width="5"/>
  ${[100, 412].map((x) => `<path d="${archPath(x - 26, x + 26, VY - 20, 150, 110)}" fill="#c4aa80"/><path d="${archPath(x - 20, x + 20, VY - 20, 156, 122)}" fill="#a08a64"/>`).join('')}
  <g fill="none" stroke="#c9a24a" stroke-opacity="0.5" stroke-width="1.4">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 64} 12 l16 10 l16 -10 l16 10 l16 -10"/>`).join('')}</g>
  <!-- a throne at the far end -->
  <g transform="translate(${C} ${VY + 14})">
    <path d="M-60 0 H60 L52 -8 H-52 Z" fill="#cdb48a"/><path d="M-50 -8 H50 L44 -15 H-44 Z" fill="#dcc49a"/>
    <rect x="-20" y="-58" width="40" height="44" rx="3" fill="#c9a24a"/><path d="M-20 -58 Q0 -86 20 -58 Z" fill="#d8b860"/>
    <rect x="-14" y="-36" width="28" height="12" fill="#8a2a3a"/><rect x="-26" y="-34" width="6" height="20" fill="#b08a38"/><rect x="20" y="-34" width="6" height="20" fill="#b08a38"/>
    <circle cx="0" cy="-66" r="3" fill="#f2d58a"/>
  </g>
  <rect x="${C - 60}" y="${VY + 14}" width="120" height="24" fill="#d8c49e" fill-opacity="0.3"/>
  <!-- the glass floor over water -->
  <path d="M-20 ${VY} H532 V532 H-20 Z" fill="url(#water)"/>
  <g stroke="#e6fbff" stroke-opacity="0.35" stroke-width="1">
    ${Array.from({ length: 9 }, (_, i) => { const y = VY + 8 + i * i * 3.4; return `<line x1="-20" y1="${y.toFixed(1)}" x2="532" y2="${y.toFixed(1)}"/>`; }).join('')}
    ${Array.from({ length: 17 }, (_, i) => `<line x1="${C + (i - 8) * 14}" y1="${VY}" x2="${C + (i - 8) * 80}" y2="532"/>`).join('')}
  </g>
  <!-- light on the water below the glass, and pebbles on the bottom -->
  ${Array.from({ length: 40 }, () => { const y = VY + 20 + r() * 260; const k = (y - VY) / 282; const x = C + (r() - 0.5) * (200 + 600 * k); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(2 + k * 10).toFixed(1)}" ry="${(0.6 + k * 2).toFixed(1)}" fill="#ffffff" fill-opacity="${(0.15 + r() * 0.25).toFixed(2)}"/>`; }).join('')}
  ${Array.from({ length: 30 }, () => { const y = VY + 30 + r() * 250; const k = (y - VY) / 282; const x = C + (r() - 0.5) * (200 + 600 * k); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1.5 + k * 5).toFixed(1)}" ry="${(0.8 + k * 2.4).toFixed(1)}" fill="#3a7a7a" fill-opacity="0.4"/>`; }).join('')}
  <!-- columns marching back, standing on the glass, reflected in it -->
  ${[[60, 26, 40, VY + 60], [452, 26, 40, VY + 60], [126, 18, 90, VY + 24], [386, 18, 90, VY + 24], [-14, 40, 0, VY + 140], [526, 40, 0, VY + 140]].map(([x, w, t, b]) => col(x, w, t, b)).join('')}
  ${[[150, 60], [362, 60]].map(([x, y]) => `<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#a88838" stroke-width="1.2"/><circle cx="${x}" cy="${y + 10}" r="24" fill="url(#lampG)"/><path d="M${x - 7} ${y} H${x + 7} L${x + 4} ${y + 18} H${x - 4} Z" fill="#ffe2a0"/>`).join('')}
  <!-- a shine along the glass -->
  <path d="M60 532 L230 ${VY} L250 ${VY} L140 532 Z" fill="#ffffff" fill-opacity="0.08"/>
  <path d="M300 532 L268 ${VY} L276 ${VY} L340 532 Z" fill="#ffffff" fill-opacity="0.06"/>
`, { sky: ['#e8d8b8', '#e8d8b8', '#e8d8b8'], lattice: false, defs: `
  ${glow('lampG', 0.5, 0.5, 0.5, '#ffd98a', 0.5)}
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b89c74"/><stop offset="1" stop-color="#e0ccaa"/></linearGradient>
  <linearGradient id="skyArch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ab4d6"/><stop offset="1" stop-color="#e6f0e6"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad8d6"/><stop offset="0.5" stop-color="#4aa6b0"/><stop offset="1" stop-color="#1e6a80"/></linearGradient>
  <linearGradient id="column" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8c8a2"/><stop offset="0.4" stop-color="#fbf2dc"/><stop offset="1" stop-color="#b8a682"/></linearGradient>
  <linearGradient id="colRefl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf2dc" stop-opacity="0.45"/><stop offset="1" stop-color="#fbf2dc" stop-opacity="0"/></linearGradient>` });
