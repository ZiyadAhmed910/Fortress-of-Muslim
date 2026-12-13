import { frame, rng, S } from './common.mjs';
// 97 Al-Qadr: a night of peace until the break of dawn (97:4-5): a calm night sky with soft
// light coming down from above in gentle streams, still water below, and the first hint of
// dawn along the horizon.
const r = rng(970);
const H = 344; // horizon
export default () => frame(`
  <rect width="${S}" height="${H}" fill="url(#nq)"/>
  ${Array.from({ length: 240 }, () => { const x = r() * 512, y = Math.pow(r(), 1.2) * (H - 30); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(2)}" fill="#f2f0ff" opacity="${(0.25 + r() * 0.7).toFixed(2)}"/>`; }).join('')}
  <!-- light coming down from above: a soft glow at the top spreading into broad faint rays -->
  <ellipse cx="256" cy="-30" rx="260" ry="140" fill="url(#src)"/>
  ${Array.from({ length: 13 }, (_, i) => { const a = (-60 + i * 10 + (r() - 0.5) * 4) * Math.PI / 180, l = 380, w = 0.035 + r() * 0.03; const x1 = 256 + Math.sin(a - w) * l, y1 = -30 + Math.cos(a - w) * l, x2 = 256 + Math.sin(a + w) * l, y2 = -30 + Math.cos(a + w) * l; return `<path d="M256 -30 L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="url(#strand)" opacity="${(0.35 + r() * 0.4).toFixed(2)}"/>`; }).join('')}
  <!-- small lights drifting gently down, some twinkling -->
  ${Array.from({ length: 70 }, () => { const x = 40 + r() * 432, y = 30 + r() * 290, rr = 0.8 + r() * 1.4; const tw = r() < 0.25 ? `<path d="M${x.toFixed(1)} ${(y - rr * 4).toFixed(1)} V${(y + rr * 4).toFixed(1)} M${(x - rr * 4).toFixed(1)} ${y.toFixed(1)} H${(x + rr * 4).toFixed(1)}" stroke="#fff6d8" stroke-width="0.7" opacity="0.6"/>` : ''; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rr * 3).toFixed(1)}" fill="#fff6d8" opacity="0.1"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="#fff6d8" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>${tw}`; }).join('')}
  <!-- the first hint of dawn on the horizon -->
  <rect y="${H - 70}" width="${S}" height="70" fill="url(#dawn)"/>
  <path d="M-20 ${H} L40 ${H - 10} L80 ${H - 6} L140 ${H - 16} L200 ${H - 8} L250 ${H - 12} L320 ${H - 4} L380 ${H - 14} L430 ${H - 8} L532 ${H - 12} V${H} Z" fill="#1a1c38"/>
  <!-- still water reflecting the sky and the light -->
  <rect y="${H}" width="${S}" height="${S - H}" fill="url(#wq)"/>
  <rect y="${H}" width="${S}" height="30" fill="url(#dawnR)"/>
  ${Array.from({ length: 70 }, () => { const x = r() * 512, y = H + 4 + Math.pow(r(), 1.4) * 170, w = 3 + (y - H) * 0.12 * r(); return `<path d="M${(x - w).toFixed(1)} ${y.toFixed(1)} H${(x + w).toFixed(1)}" stroke="#d8dcff" stroke-width="1" opacity="${(0.15 + r() * 0.35).toFixed(2)}"/>`; }).join('')}
  <ellipse cx="256" cy="${H + 70}" rx="150" ry="90" fill="url(#refl)"/>
  <!-- a low dark shore in front -->
  <path d="M-20 532 L-20 470 Q40 462 90 476 Q130 486 160 532 Z" fill="#0c0e22"/>
  <path d="M532 532 L532 482 Q470 474 420 488 Q390 498 370 532 Z" fill="#0c0e22"/>
  ${[[30, 470], [56, 468], [80, 474], [470, 482], [496, 478], [440, 486]].map(([x, y]) => `<path d="M${x} ${y} q-2 -12 1 -24 M${x + 3} ${y} q3 -10 6 -18" stroke="#0c0e22" stroke-width="2" fill="none"/>`).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="nq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060a22"/><stop offset="0.55" stop-color="#162050"/><stop offset="1" stop-color="#2a2e62"/></linearGradient>
  <linearGradient id="strand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8e0" stop-opacity="0.35"/><stop offset="0.6" stop-color="#fff8e0" stop-opacity="0.1"/><stop offset="1" stop-color="#fff8e0" stop-opacity="0"/></linearGradient>
  <radialGradient id="src" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff8e0" stop-opacity="0.6"/><stop offset="1" stop-color="#fff8e0" stop-opacity="0"/></radialGradient><radialGradient id="refl"><stop offset="0" stop-color="#fff0c8" stop-opacity="0.18"/><stop offset="1" stop-color="#fff0c8" stop-opacity="0"/></radialGradient><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a890" stop-opacity="0"/><stop offset="1" stop-color="#f0b898" stop-opacity="0.55"/></linearGradient>
  <linearGradient id="dawnR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b898" stop-opacity="0.4"/><stop offset="1" stop-color="#f0b898" stop-opacity="0"/></linearGradient>
  <linearGradient id="wq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2e62"/><stop offset="0.5" stop-color="#161c48"/><stop offset="1" stop-color="#0a0e28"/></linearGradient>` });
