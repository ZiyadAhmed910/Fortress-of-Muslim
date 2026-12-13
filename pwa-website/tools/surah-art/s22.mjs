import { frame, glow, rng, cloud, archPath, S, C } from './common.mjs';
// 22 Al-Hajj: the Kaaba in its marble courtyard under a wide evening sky.
const r = rng(220);
const minaret = (x, base, h, w) => `
  <rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="#e6dccb"/>
  <rect x="${x - w / 2}" y="${base - h}" width="${w * 0.35}" height="${h}" fill="#000" fill-opacity="0.08"/>
  ${[0.35, 0.62, 0.86].map((k) => `<rect x="${x - w / 2 - 3}" y="${base - h * k}" width="${w + 6}" height="4" fill="#cfc2aa"/>`).join('')}
  <path d="M${x - w / 2} ${base - h} Q${x} ${base - h - w * 2.2} ${x + w / 2} ${base - h} Z" fill="#cfc2aa"/>
  <line x1="${x}" y1="${base - h - w * 2}" x2="${x}" y2="${base - h - w * 2.8}" stroke="#d6b25e" stroke-width="1.4"/>`;
export default () => frame(`
  <circle cx="${C}" cy="270" r="220" fill="url(#sunset)"/>
  ${cloud(90, 90, 200, '#f8c8a0', 0.5)}${cloud(400, 70, 180, '#f8b8a8', 0.45)}${cloud(260, 150, 160, '#fbd6a8', 0.4)}${cloud(470, 190, 120, '#fbd6a8', 0.35)}
  ${Array.from({ length: 9 }, (_, i) => { const x = 120 + r() * 300; const y = 110 + r() * 80; const s = 3 + r() * 3; return `<path d="M${(x - s).toFixed(1)} ${y.toFixed(1)} q${(s / 2).toFixed(1)} -${(s / 2).toFixed(1)} ${s} 0 q${(s / 2).toFixed(1)} -${(s / 2).toFixed(1)} ${s} 0" stroke="#4a3a4a" stroke-width="1.3" fill="none"/>`; }).join('')}
  <!-- the arcades of the mosque around the courtyard -->
  ${minaret(40, 300, 150, 14)}${minaret(472, 300, 150, 14)}${minaret(150, 290, 110, 10)}${minaret(362, 290, 110, 10)}
  <rect x="-20" y="250" width="552" height="60" fill="#e8dfcf"/>
  <rect x="-20" y="250" width="552" height="6" fill="#d4c6ac"/>
  ${Array.from({ length: 18 }, (_, i) => { const x = -14 + i * 31; return `<path d="${archPath(x, x + 22, 300, 274, 262)}" fill="#f6d68e" fill-opacity="0.85"/><path d="${archPath(x + 4, x + 18, 300, 276, 266)}" fill="#ffeec4"/>`; }).join('')}
  <rect x="-20" y="300" width="552" height="10" fill="#cfc2aa"/>
  <!-- the marble floor with rings -->
  <path d="M-20 310 H532 V532 H-20 Z" fill="url(#marble)"/>
  ${[0, 1, 2, 3, 4, 5].map((k) => `<ellipse cx="${C}" cy="420" rx="${120 + k * 50}" ry="${44 + k * 18}" fill="none" stroke="#c8bca8" stroke-opacity="${0.5 - k * 0.06}" stroke-width="1.4"/>`).join('')}
  <ellipse cx="${C}" cy="432" rx="140" ry="26" fill="#000" fill-opacity="0.16"/>
  <!-- the Kaaba, seen from a corner -->
  <g>
    <path d="M150 300 L256 322 L256 440 L150 414 Z" fill="url(#leftFace)"/>
    <path d="M256 322 L370 296 L370 412 L256 440 Z" fill="url(#rightFace)"/>
    <path d="M150 300 L262 280 L370 296 L256 322 Z" fill="#2a2a2a"/>
    <!-- the gold band -->
    <path d="M150 326 L256 349 L256 362 L150 339 Z" fill="#c9a24a"/>
    <path d="M256 349 L370 323 L370 336 L256 362 Z" fill="#b08a38"/>
    <g stroke="#f2d58a" stroke-opacity="0.7" stroke-width="0.8" fill="none">
      ${Array.from({ length: 9 }, (_, i) => { const x = 156 + i * 11; const y = 327 + (x - 150) * 0.217; return `<path d="M${x} ${(y + 4).toFixed(1)} q3 -3 6 0 t5 1"/>`; }).join('')}
      ${Array.from({ length: 9 }, (_, i) => { const x = 262 + i * 12; const y = 349 - (x - 256) * 0.228; return `<path d="M${x} ${(y + 4).toFixed(1)} q3 -3 6 0 t5 1"/>`; }).join('')}
    </g>
    <!-- the golden door on the right face -->
    <path d="M296 352 L326 345 L326 395 L296 402 Z" fill="url(#door)"/>
    <path d="M296 352 L326 345 L326 395 L296 402 Z" fill="none" stroke="#7a5a1e" stroke-width="1.2"/>
    <line x1="311" y1="349" x2="311" y2="398" stroke="#7a5a1e" stroke-width="1"/>
    <!-- the base, and the hem edge -->
    <path d="M144 414 L256 442 L376 412 L376 418 L256 448 L144 420 Z" fill="#d8cfbe"/>
    <path d="M256 322 L256 440" stroke="#000" stroke-opacity="0.4" stroke-width="1"/>
    <path d="M150 300 L262 280 L370 296" stroke="#5a5a5a" stroke-opacity="0.6" stroke-width="1.2" fill="none"/>
  </g>
  <!-- lamps on the courtyard -->
  ${[[60, 360], [452, 360], [20, 440], [492, 440]].map(([x, y]) => `<circle cx="${x}" cy="${y - 50}" r="22" fill="url(#lampGlow)"/><rect x="${x - 1.5}" y="${y - 44}" width="3" height="44" fill="#9a8a72"/><rect x="${x - 4}" y="${y - 56}" width="8" height="12" rx="2" fill="#ffe7b0"/>`).join('')}
`, { sky: ['#3a3a7a', '#c07a8a', '#f6c48a'], lattice: false, defs: `
  ${glow('sunset', 0.5, 0.5, 0.5, '#ffd8a0', 0.6)}
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#ffd98a', 0.5)}
  <linearGradient id="marble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2ece2"/><stop offset="1" stop-color="#d8cfc0"/></linearGradient>
  <linearGradient id="leftFace" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1a1c"/><stop offset="1" stop-color="#262628"/></linearGradient>
  <linearGradient id="rightFace" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#303034"/><stop offset="1" stop-color="#1e1e20"/></linearGradient>
  <linearGradient id="door" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d27a"/><stop offset="1" stop-color="#a87a2a"/></linearGradient>` });
