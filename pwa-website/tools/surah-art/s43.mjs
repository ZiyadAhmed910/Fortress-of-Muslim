import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 43 Az-Zukhruf: silver doors and golden ornaments fading into the dark, beside a simple clay lamp that stays lit (43:33-35).
const r = rng(430);
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/>
  <!-- the fading splendour: tall silver doors with gold studs, chains and ornaments -->
  <g opacity="0.42" filter="url(#soft)">
    <path d="${archPath(30, 290, 470, 150, 70)}" fill="#b8bcc4"/>
    <path d="${archPath(44, 276, 470, 160, 86)}" fill="#8a8e98"/>
    <line x1="160" y1="86" x2="160" y2="470" stroke="#5a5e68" stroke-width="3"/>
    ${[0, 1].map((k) => { const x0 = 56 + k * 112; return [0, 1, 2].map((j) => `<rect x="${x0}" y="${180 + j * 96}" width="92" height="80" rx="4" fill="none" stroke="#d8dce4" stroke-width="2"/><circle cx="${x0 + 46}" cy="${220 + j * 96}" r="14" fill="none" stroke="#e8c070" stroke-width="2.4"/>`).join(''); }).join('')}
    ${Array.from({ length: 24 }, (_, i) => `<circle cx="${50 + (i % 12) * 20}" cy="${i < 12 ? 168 : 464}" r="3.4" fill="#e8c070"/>`).join('')}
    ${[[140, 330], [180, 330]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#e8c070" stroke-width="3"/>`).join('')}
    ${[70, 250].map((x) => `<path d="M${x} 40 ${Array.from({ length: 6 }, (_, i) => `L${x + (i % 2 ? 6 : -6)} ${50 + i * 14}`).join(' ')}" stroke="#e8c070" stroke-width="3" fill="none"/><path d="M${x - 12} 130 L${x} 112 L${x + 12} 130 L${x} 150 Z" fill="#e8c070"/>`).join('')}
  </g>
  <rect x="0" y="0" width="330" height="${S}" fill="url(#fade)"/>
  <!-- stone ledge -->
  <rect x="-20" y="410" width="552" height="22" fill="#5a4a3e"/>
  <rect x="-20" y="404" width="552" height="8" fill="#7a6656"/>
  <rect x="-20" y="432" width="552" height="100" fill="#2e241e"/>
  <!-- the simple clay lamp, lit -->
  <circle cx="390" cy="330" r="200" fill="url(#lampGlow)"/>
  <ellipse cx="390" cy="406" rx="56" ry="8" fill="#000" fill-opacity="0.35"/>
  <path d="M342 392 Q350 368 392 366 Q440 368 446 386 L470 378 Q480 384 466 392 Q450 404 392 406 Q350 406 342 392 Z" fill="#b86a3a"/>
  <path d="M352 384 Q390 374 430 382" stroke="#8a4a26" stroke-width="2" fill="none"/>
  <ellipse cx="392" cy="372" rx="14" ry="4" fill="#5a2e18"/>
  <path d="M330 392 Q318 384 324 372 Q332 380 342 384" fill="#9a5630"/>
  <path d="M462 382 Q456 362 470 330 Q484 362 478 382 Q470 388 462 382 Z" fill="url(#flame)"/>
  <path d="M466 380 Q463 366 470 350 Q477 366 474 380 Q470 384 466 380 Z" fill="#fff8e0"/>
  <circle cx="470" cy="354" r="34" fill="url(#flameGlow)"/>
`, { sky: ['#1a1410', '#1a1410', '#1a1410'], lattice: false, defs: `
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#ffc870', 0.35)}
  ${glow('flameGlow', 0.5, 0.5, 0.5, '#fff0c0', 0.7)}
  <filter id="soft"><feGaussianBlur stdDeviation="0.8"/></filter>
  <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f08a30"/><stop offset="1" stop-color="#ffd870"/></linearGradient>
  <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#14100c" stop-opacity="0.65"/><stop offset="1" stop-color="#14100c" stop-opacity="0"/></linearGradient>
  <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#14100c"/><stop offset="1" stop-color="#3a2a1e"/></linearGradient>` });
