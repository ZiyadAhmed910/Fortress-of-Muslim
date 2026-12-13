import { frame, rng, S } from './common.mjs';
// 75 Al-Qiyamah: the sun and the moon brought together over the horizon (75:9), a still sea
// below holding their reflection.
const r = rng(750);
const H = 336;
export default () => frame(`
  <!-- wide glow behind both -->
  <circle cx="262" cy="260" r="220" fill="url(#halo)"/>
  <!-- thin high clouds lit from below -->
  ${[[100, 150, 150], [400, 120, 170], [250, 96, 120], [70, 236, 120], [450, 214, 130]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y} Q${x - w / 4} ${y - 8} ${x} ${y - 4} Q${x + w / 4} ${y - 10} ${x + w / 2} ${y} Q${x} ${y + 6} ${x - w / 2} ${y} Z" fill="#f0a070" opacity="0.45"/><path d="M${x - w / 2} ${y} Q${x} ${y + 6} ${x + w / 2} ${y}" stroke="#ffd0a0" stroke-width="1.4" fill="none" opacity="0.6"/>`).join('')}
  <!-- the sun, low over the horizon -->
  <circle cx="230" cy="276" r="70" fill="url(#corona)"/>
  <circle cx="230" cy="276" r="46" fill="url(#sun)"/>
  <!-- the moon brought to it, its edge crossing the sun's disc -->
  <circle cx="294" cy="250" r="40" fill="#fff" opacity="0.18" filter="url(#soft)"/>
  <circle cx="294" cy="250" r="34" fill="url(#moon)"/>
  <g fill="#aaa69c" opacity="0.45"><path d="M276 236 Q286 228 296 236 Q300 246 290 250 Q278 250 276 236 Z"/><path d="M296 256 Q306 250 314 258 Q312 268 302 268 Q294 264 296 256 Z"/><path d="M280 258 Q286 254 290 260 Q288 266 282 264 Z"/></g>
  <path d="M260 250 A34 34 0 0 0 294 284" stroke="#ffe6b0" stroke-width="2" fill="none" opacity="0.8"/>
  <!-- the sea and the far shore -->
  <path d="M-20 ${H} Q60 ${H - 10} 130 ${H - 4} Q170 ${H - 14} 210 ${H} Z" fill="#3a2230"/>
  <path d="M330 ${H} Q380 ${H - 16} 440 ${H - 8} Q490 ${H - 14} 532 ${H} Z" fill="#3a2230"/>
  <rect x="-20" y="${H}" width="552" height="${S - H + 20}" fill="url(#sea)"/>
  <!-- the two reflections laid on the water -->
  ${Array.from({ length: 30 }, (_, i) => { const y = H + 5 + i * 6, spread = 14 + i * 2.6; return Array.from({ length: 2 }, () => { const w = 8 + r() * 22; const x = 230 + (r() - 0.5) * spread * 2; return `<rect x="${(x - w / 2).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="2" rx="1" fill="#ffd890" opacity="${(0.85 - i * 0.022).toFixed(2)}"/>`; }).join('') + (i % 2 ? '' : (() => { const w = 6 + r() * 14; const x = 294 + (r() - 0.5) * spread * 1.4; return `<rect x="${(x - w / 2).toFixed(1)}" y="${y + 3}" width="${w.toFixed(1)}" height="1.6" rx="0.8" fill="#eef0f4" opacity="${(0.6 - i * 0.015).toFixed(2)}"/>`; })()); }).join('')}
  <path d="M206 ${H} L254 ${H} L300 ${S} L160 ${S} Z" fill="#ffd890" opacity="0.08"/>
  <g stroke="#8a5a6a" stroke-width="1" opacity="0.5">${Array.from({ length: 26 }, () => { const x = r() * S, y = H + 10 + r() * 170; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x + 10 + r() * 20).toFixed(0)}" y2="${y.toFixed(0)}"/>`; }).join('')}</g>
  <!-- dark rocks on the near shore -->
  <path d="M-20 ${S} V470 Q20 452 60 460 Q96 450 120 472 Q150 480 170 ${S} Z" fill="#1e1018"/>
  <path d="M532 ${S} V480 Q500 462 462 472 Q430 466 412 486 Q392 498 386 ${S} Z" fill="#1e1018"/>
  <path d="M60 460 Q96 450 120 472" stroke="#8a4a4a" stroke-width="1.4" fill="none" opacity="0.6"/>
  <path d="M462 472 Q430 466 412 486" stroke="#8a4a4a" stroke-width="1.4" fill="none" opacity="0.6"/>
`, { sky: ['#2a1838', '#9a4a5a', '#f0a070'], lattice: false, defs: `
  <radialGradient id="halo"><stop offset="0" stop-color="#ffd8a0" stop-opacity="0.55"/><stop offset="0.5" stop-color="#f0906a" stop-opacity="0.2"/><stop offset="1" stop-color="#f0906a" stop-opacity="0"/></radialGradient>
  <radialGradient id="corona"><stop offset="0.6" stop-color="#ffe0a0" stop-opacity="0.8"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient>
  <radialGradient id="sun" cx="0.45" cy="0.42"><stop offset="0" stop-color="#fffbe8"/><stop offset="0.7" stop-color="#ffe49a"/><stop offset="1" stop-color="#ffc060"/></radialGradient>
  <radialGradient id="moon" cx="0.4" cy="0.4"><stop offset="0" stop-color="#f4f2ec"/><stop offset="1" stop-color="#c8c4ba"/></radialGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b86a6a"/><stop offset="0.5" stop-color="#5a2e44"/><stop offset="1" stop-color="#2a1628"/></linearGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>` });
