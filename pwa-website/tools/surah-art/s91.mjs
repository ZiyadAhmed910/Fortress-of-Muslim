import { frame, rng, S, cloud } from './common.mjs';
// 91 Ash-Shams: the sun and its brightness in the morning (91:1): the sun high and full over
// a calm sea, its light spread across the water, with a green headland and a quiet shore.
const r = rng(910);
export default () => frame(`
  <rect width="${S}" height="300" fill="url(#day)"/>
  <circle cx="256" cy="138" r="230" fill="url(#bloom)"/>
  <!-- the sun: a bright disc with a soft corona and long faint rays -->
  ${Array.from({ length: 24 }, (_, i) => { const a = i * 15 * Math.PI / 180, l = i % 2 ? 120 : 170; return `<path d="M256 138 L${(256 + Math.cos(a - 0.03) * l).toFixed(1)} ${(138 + Math.sin(a - 0.03) * l).toFixed(1)} L${(256 + Math.cos(a + 0.03) * l).toFixed(1)} ${(138 + Math.sin(a + 0.03) * l).toFixed(1)} Z" fill="#fffbe8" opacity="0.1"/>`; }).join('')}
  <circle cx="256" cy="138" r="70" fill="#fff6d8" opacity="0.35"/>
  <circle cx="256" cy="138" r="52" fill="#fffae6" opacity="0.6"/>
  <circle cx="256" cy="138" r="40" fill="#fffef6"/>
  ${cloud(84, 92, 110, '#ffffff', 0.75)}${cloud(436, 70, 120, '#ffffff', 0.7)}${cloud(400, 216, 80, '#ffffff', 0.6)}${cloud(110, 228, 70, '#ffffff', 0.5)}
  <!-- the sea -->
  <rect y="296" width="${S}" height="236" fill="url(#sea)"/>
  <path d="M0 296 H512" stroke="#e6f6ff" stroke-width="1.5" opacity="0.8"/>
  <!-- the sun's path of light on the water -->
  <path d="M250 297 H262 L300 532 H212 Z" fill="#fffbe6" opacity="0.14"/><path d="M253 297 H259 L276 532 H236 Z" fill="#fffbe6" opacity="0.16"/>
  ${Array.from({ length: 150 }, () => { const t = Math.pow(r(), 1.3), y = 300 + t * 230, half = 14 + t * 90, x = 256 + (r() - 0.5) * 2 * half * (0.4 + r() * 0.7), w = 2 + t * 18 * r(); return `<path d="M${(x - w).toFixed(1)} ${y.toFixed(1)} H${(x + w).toFixed(1)}" stroke="#fffbe6" stroke-width="${(0.8 + t * 1.8).toFixed(1)}" opacity="${(0.5 + r() * 0.5).toFixed(2)}" stroke-linecap="round"/>`; }).join('')}
  ${Array.from({ length: 70 }, () => { const t = r(), y = 302 + t * 230, x = r() * 512, w = 4 + t * 20; return `<path d="M${(x - w).toFixed(1)} ${y.toFixed(1)} q${w.toFixed(1)} -${(1 + t * 2).toFixed(1)} ${(w * 2).toFixed(1)} 0" stroke="#d8f0fa" stroke-width="1" fill="none" opacity="0.35"/>`; }).join('')}
  <!-- a green headland rising out of the sea on the right, its pale cliffs standing in the water -->
  <path d="M352 298 Q380 278 404 262 Q440 246 480 242 Q510 240 532 236 V346 Q470 330 430 318 Q392 308 352 298 Z" fill="url(#cliff)"/>
  <path d="M352 298 Q380 278 404 262 Q440 246 480 242 Q510 240 532 236 V226 Q500 222 470 226 Q430 230 400 248 Q376 264 352 298 Z" fill="#4a8a4a"/>
  ${Array.from({ length: 16 }, (_, i) => { const x = 372 + i * 10, top = 280 - i * 2.4 - (i > 6 ? (i - 6) * 0.4 : 0), bot = 302 + i * 2.6; return `<path d="M${x} ${(top + 6).toFixed(1)} Q${x + 2} ${((top + bot) / 2).toFixed(1)} ${x - 1} ${bot.toFixed(1)}" stroke="${i % 2 ? '#a8966e' : '#c8b88e'}" stroke-width="${i % 3 ? 1.2 : 2.4}" fill="none" opacity="0.7"/>`; }).join('')}
  ${Array.from({ length: 12 }, (_, i) => { const x = 392 + i * 12, y = 252 - i * 1.6; return `<ellipse cx="${x}" cy="${y.toFixed(1)}" rx="${7 + (i % 3) * 2}" ry="${6 + (i % 2) * 2}" fill="${i % 2 ? '#3c7840' : '#5a9a50'}"/>`; }).join('')}
  <path d="M352 299 Q392 309 430 319 Q470 331 532 347" stroke="#ffffff" stroke-width="2.5" fill="none" opacity="0.7"/>
  <path d="M360 304 Q400 314 436 325 Q474 337 532 353" stroke="#ffffff" stroke-width="1.2" fill="none" opacity="0.35"/>
  <path d="M352 300 Q420 318 532 350 V372 Q440 344 352 300 Z" fill="#a8946e" opacity="0.25"/>
  <!-- the shore at the bottom left -->
  <path d="M-20 452 Q90 436 170 458 Q230 476 262 532 H-20 Z" fill="url(#sand)"/>
  <path d="M-20 452 Q90 436 170 458 Q230 476 262 532" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.7"/>
  <path d="M-20 446 Q92 428 176 450 Q240 468 276 532" stroke="#ffffff" stroke-width="1.5" fill="none" opacity="0.4"/>
  ${Array.from({ length: 40 }, () => { const x = r() * 190, y = 470 + r() * 60; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + r()).toFixed(1)}" fill="#b89a6a" opacity="0.6"/>`; }).join('')}
  ${[[40, 500, 14], [110, 516, 10], [16, 520, 9]].map(([x, y, s]) => `<path d="M${x - s} ${y} Q${x - s * 0.8} ${y - s * 0.8} ${x} ${y - s * 0.9} Q${x + s * 0.9} ${y - s * 0.7} ${x + s} ${y} Z" fill="#8a7a62"/><path d="M${x - s * 0.6} ${y - s * 0.55} Q${x} ${y - s * 1.05} ${x + s * 0.5} ${y - s * 0.7}" stroke="#c8b898" stroke-width="1.5" fill="none"/>`).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f80c8"/><stop offset="0.6" stop-color="#7cc0ec"/><stop offset="1" stop-color="#cfeaf8"/></linearGradient>
  <radialGradient id="bloom" cx="256" cy="138" r="230" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffbe6" stop-opacity="0.95"/><stop offset="0.3" stop-color="#fff2c8" stop-opacity="0.45"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa6d0"/><stop offset="0.4" stop-color="#2e7eb4"/><stop offset="1" stop-color="#16568a"/></linearGradient>
  <radialGradient id="path" cx="0.5" cy="0.1" r="0.9"><stop offset="0" stop-color="#fffbe6" stop-opacity="0.6"/><stop offset="0.5" stop-color="#fffbe6" stop-opacity="0.18"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></radialGradient>
  <linearGradient id="cliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8dcc0"/><stop offset="1" stop-color="#b8a684"/></linearGradient>
  <linearGradient id="sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4e2bc"/><stop offset="1" stop-color="#d8bc8a"/></linearGradient>` });
