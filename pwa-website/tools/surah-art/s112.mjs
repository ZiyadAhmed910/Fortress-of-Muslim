import { frame, rng, S, ridgePath } from './common.mjs';
// 112 Al-Ikhlas: oneness — a single brilliant point of light alone in a clear twilight sky,
// mirrored in a perfectly still lake below; nothing else competes with it.
const r = rng(1120);
const X = 256, Y = 150, H = 330;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk112)"/>
  <circle cx="${X}" cy="${Y}" r="150" fill="url(#halo112)"/>
  <circle cx="${X}" cy="${Y}" r="40" fill="url(#core112)"/>
  <path d="M${X - 70} ${Y} H${X + 70}" stroke="url(#spkH112)" stroke-width="1.4" opacity="0.7"/><path d="M${X} ${Y - 70} V${Y + 70}" stroke="url(#spkV112)" stroke-width="1.4" opacity="0.7"/>
  <path d="M${X - 26} ${Y - 26} L${X + 26} ${Y + 26} M${X + 26} ${Y - 26} L${X - 26} ${Y + 26}" stroke="#fffaf0" stroke-width="0.8" opacity="0.35"/>
  <circle cx="${X}" cy="${Y}" r="4.5" fill="#ffffff"/>
  <!-- far low hills and a flat shore -->
  <path d="${ridgePath(H - 18, [[10, 0.01], [4, 0.04]], 31, 6)} V${H + 1} H-20 Z" fill="#2a2a4a"/>
  <path d="M-20 ${H - 4} Q256 ${H - 8} 532 ${H - 4} V${H + 1} H-20 Z" fill="#1e1e38"/>
  <!-- the still lake: mirrored sky and the light's reflection -->
  <rect x="0" y="${H}" width="${S}" height="${S - H}" fill="url(#lake112)"/>
  <g clip-path="url(#below112)"><g transform="translate(0 ${2 * H}) scale(1 -1)" opacity="0.75"><path d="${ridgePath(H - 18, [[10, 0.01], [4, 0.04]], 31, 6)}" fill="#22223e"/></g></g>
  <circle cx="${X}" cy="${2 * H - Y}" r="110" fill="url(#halo112)" opacity="0.55"/>
  <circle cx="${X}" cy="${2 * H - Y}" r="3.5" fill="#fffaf0" opacity="0.9"/>
  <path d="M${X} ${H + 4} V${S}" stroke="url(#col112)" stroke-width="3" opacity="0.5"/>
  ${Array.from({ length: 14 }, (_, i) => { const y = H + 8 + i * 12 + i * i * 0.4, w = 4 + i * 2.2; return `<path d="M${X - w} ${y.toFixed(1)} H${X + w}" stroke="#fff2d0" stroke-width="${(0.6 + i * 0.08).toFixed(1)}" opacity="${(0.5 - i * 0.025).toFixed(2)}"/>`; }).join('')}
  ${Array.from({ length: 24 }, () => { const y = H + 6 + r() * 170, w = 10 + r() * 30; return `<path d="M${(r() * 512).toFixed(1)} ${y.toFixed(1)} h${w.toFixed(1)}" stroke="#8a90c0" stroke-width="0.6" opacity="0.25"/>`; }).join('')}
  <rect width="${S}" height="${S}" fill="url(#vig112)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <clipPath id="below112"><rect x="0" y="${H}" width="${S}" height="${S - H}"/></clipPath>
  <linearGradient id="sk112" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1030"/><stop offset="0.35" stop-color="#1e2a5e"/><stop offset="0.55" stop-color="#4a4a80"/><stop offset="0.64" stop-color="#c88a8a"/><stop offset="0.66" stop-color="#e8b090"/></linearGradient>
  <linearGradient id="lake112" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c88a8a"/><stop offset="0.18" stop-color="#5a5888"/><stop offset="0.6" stop-color="#22285a"/><stop offset="1" stop-color="#0c1230"/></linearGradient>
  <radialGradient id="halo112" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff4d8" stop-opacity="0.55"/><stop offset="0.3" stop-color="#d8d8ff" stop-opacity="0.18"/><stop offset="1" stop-color="#d8d8ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="core112" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffffff"/><stop offset="0.2" stop-color="#fff6e0" stop-opacity="0.9"/><stop offset="1" stop-color="#fff6e0" stop-opacity="0"/></radialGradient>
  <linearGradient id="spkH112" gradientUnits="userSpaceOnUse" x1="${X - 70}" y1="0" x2="${X + 70}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="spkV112" gradientUnits="userSpaceOnUse" x1="0" y1="${Y - 70}" x2="0" y2="${Y + 70}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="col112" gradientUnits="userSpaceOnUse" x1="0" y1="${H}" x2="0" y2="${S}"><stop offset="0" stop-color="#fff2d0"/><stop offset="1" stop-color="#fff2d0" stop-opacity="0"/></linearGradient>
  <radialGradient id="vig112" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/></radialGradient>` });
