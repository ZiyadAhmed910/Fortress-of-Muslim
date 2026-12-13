import { frame, rng, S, ridgePath, bush, meadow } from './common.mjs';
// 108 Al-Kawthar: abundance — a broad river winding through a lush garden toward the viewer and
// flowing into a marble pool with a tiered fountain, flowering trees along both banks.
const r = rng(1080);
const H = 230;
const riv = (t) => { const y = H + t * 260, w = 6 + t * t * 300; const x = 236 + Math.sin(t * 7 + 0.4) * 95 * Math.pow(t, 0.8); return [x, y, w]; };
const N = 40, Lp = [], Rp = [];
for (let i = 0; i <= N; i++) { const [x, y, w] = riv(i / N); Lp.push([x - w / 2, y]); Rp.push([x + w / 2, y]); }
const rivPath = `M${Lp.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} L${Rp.reverse().map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`;
function tree(x, y, k, bloom) {
  let g = `<ellipse cx="${(x + 8 * k).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(26 * k).toFixed(1)}" ry="${(4 * k).toFixed(1)}" fill="#1e3a22" opacity="0.3"/>`;
  g += bush(x, y, k, { leaf: ['#2e6a3a', '#3e7e44', '#58944e'] });
  if (bloom) g += Array.from({ length: 12 }, () => { const a = r() * Math.PI * 2, d = r(); return `<circle cx="${(x + Math.cos(a) * d * 30 * k).toFixed(1)}" cy="${(y - 46 * k + Math.sin(a) * d * 22 * k).toFixed(1)}" r="${(2.6 * k + 0.6).toFixed(1)}" fill="${bloom}"/>`; }).join('');
  return g;
}
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk108)"/>
  <circle cx="256" cy="150" r="190" fill="url(#sun108)"/>
  ${[[110, 70, 120], [380, 100, 140], [250, 46, 90]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.18}" fill="#fff" opacity="0.4" filter="url(#bl108)"/>`).join('')}
  <path d="${ridgePath(212, [[14, 0.012], [5, 0.05]], 4, 6)} V540 H-20 Z" fill="#9ab8b0"/>
  <path d="${ridgePath(226, [[10, 0.016], [4, 0.06]], 8, 6)} V540 H-20 Z" fill="#6a9a78"/>
  <path d="M-20 ${H} Q256 ${H - 6} 532 ${H} V540 H-20 Z" fill="url(#gr108)"/>
  ${meadow(r, { y0: H + 4, y1: 470, n: 600, blade: ['#4a8a44', '#5e9e50', '#3a7438'], flowers: 160, petals: ['#fff6dc', '#f8d0e0', '#f3e6a0', '#e0b8f0'] })}
  <!-- the river -->
  <path d="${rivPath}" fill="url(#rv108)"/>
  ${Array.from({ length: 30 }, () => { const t = 0.05 + r() * 0.9; const [x, y, w] = riv(t); return `<path d="M${(x + (r() - 0.5) * w * 0.6).toFixed(1)} ${y.toFixed(1)} h${(4 + t * 22).toFixed(1)}" stroke="#ffffff" stroke-width="${(0.6 + t * 1.6).toFixed(1)}" opacity="0.6" stroke-linecap="round"/>`; }).join('')}
  ${[0, 1].map((side) => Array.from({ length: 20 }, (_, i) => { const t = i / 20 + 0.03; const [x, y, w] = riv(t); const xx = x + (side ? 1 : -1) * (w / 2 + 2); return `<path d="M${xx.toFixed(1)} ${y.toFixed(1)} q${((side ? 1 : -1) * 2).toFixed(1)} ${(-4 - t * 8).toFixed(1)} 0 ${(-6 - t * 12).toFixed(1)}" stroke="#2e6a3a" stroke-width="${(1 + t * 2).toFixed(1)}" fill="none"/>`; }).join('')).join('')}
  <!-- trees along both banks, far to near -->
  <!-- a far line of trees along the horizon -->
  ${Array.from({ length: 60 }, (_, i) => { const x = -10 + i * 9 + r() * 4, y = H + 2 + r() * 3; return `<ellipse cx="${x.toFixed(1)}" cy="${(y - 4).toFixed(1)}" rx="${(5 + r() * 3).toFixed(1)}" ry="${(5 + r() * 3).toFixed(1)}" fill="${r() < 0.5 ? '#3e7a4a' : '#4e8a52'}"/>`; }).join('')}
  <!-- groves on both banks, far to near, kept off the water -->
  ${(() => { const ts = []; let tries = 0; while (ts.length < 46 && tries < 900) { tries++; const t = 0.03 + Math.pow(r(), 1.15) * 0.62; const [cx, y, w] = riv(t); const x = -20 + r() * 552; if (Math.abs(x - cx) < w / 2 + 14 + 30 * t) continue; ts.push([x, y, 0.16 + t * 0.95, r() < 0.45 ? (r() < 0.5 ? '#f8c8dc' : '#fff4f6') : (r() < 0.3 ? '#f8e08a' : null)]); } ts.sort((a, b) => a[1] - b[1]); return ts.map(([x, y, k, b]) => tree(x, y, k, b)).join(''); })()}
  <!-- marble pool edge in the foreground, the river pouring in -->
  <path d="M-20 446 Q256 424 532 446 V540 H-20 Z" fill="url(#pool108)"/>
  <path d="M-20 446 Q256 424 532 446" stroke="#f4eee4" stroke-width="10" fill="none"/>
  <path d="M-20 452 Q256 430 532 452" stroke="#c8bfb0" stroke-width="2" fill="none"/>
  ${Array.from({ length: 14 }, () => { const x = 40 + r() * 440, y = 470 + r() * 50; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(12 + r() * 20).toFixed(1)}" ry="2" fill="#fff" opacity="0.35"/>`; }).join('')}
  <!-- tiered fountain -->
  <g transform="translate(380 0)">
    <ellipse cx="0" cy="500" rx="54" ry="10" fill="#d8d0c4"/><path d="M-54 500 V488 A54 10 0 0 1 54 488 V500 A54 10 0 0 1 -54 500 Z" fill="#e8e2d8"/><ellipse cx="0" cy="488" rx="54" ry="10" fill="#f4f0e8"/><ellipse cx="0" cy="488" rx="46" ry="8" fill="#6aa4c0"/>
    <path d="M-7 488 L-5 440 L5 440 L7 488 Z" fill="#e8e2d8"/>
    <ellipse cx="0" cy="440" rx="30" ry="6" fill="#d8d0c4"/><path d="M-30 440 Q0 456 30 440" fill="#e8e2d8"/><ellipse cx="0" cy="438" rx="30" ry="6" fill="#f4f0e8"/><ellipse cx="0" cy="438" rx="24" ry="4.4" fill="#7ab4cc"/>
    <path d="M-4 438 L-3 408 L3 408 L4 438 Z" fill="#e8e2d8"/>
    <ellipse cx="0" cy="408" rx="15" ry="3.4" fill="#f4f0e8"/><ellipse cx="0" cy="407.6" rx="11" ry="2.4" fill="#8ac0d8"/>
    <path d="M0 407 V384" stroke="#f0faff" stroke-width="3" stroke-linecap="round"/>
    ${[-1, 1].map((d) => `<path d="M0 386 Q${d * 10} 382 ${d * 14} 406" stroke="#f0faff" stroke-width="1.6" fill="none" opacity="0.85"/><path d="M${d * 15} 409 Q${d * 26} 418 ${d * 28} 436" stroke="#f0faff" stroke-width="1.4" fill="none" opacity="0.75"/><path d="M${d * 30} 440 Q${d * 44} 456 ${d * 48} 486" stroke="#f0faff" stroke-width="1.4" fill="none" opacity="0.7"/>`).join('')}
    ${Array.from({ length: 10 }, () => `<circle cx="${((r() - 0.5) * 70).toFixed(1)}" cy="${(486 + r() * 6).toFixed(1)}" r="1.2" fill="#fff" opacity="0.8"/>`).join('')}
  </g>
  <rect width="${S}" height="${S}" fill="url(#vig108)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk108" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6aa8d8"/><stop offset="0.7" stop-color="#d8ecf0"/><stop offset="1" stop-color="#f4f0d8"/></linearGradient>
  <radialGradient id="sun108" cx="256" cy="150" r="190" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffbe8" stop-opacity="0.8"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>
  <linearGradient id="gr108" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7aae5a"/><stop offset="1" stop-color="#4a8a40"/></linearGradient>
  <linearGradient id="rv108" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f6ff"/><stop offset="0.4" stop-color="#8ac8e0"/><stop offset="1" stop-color="#4a98c0"/></linearGradient>
  <linearGradient id="pool108" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ab0cc"/><stop offset="1" stop-color="#3a80a8"/></linearGradient>
  <filter id="bl108" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <radialGradient id="vig108" cx="0.5" cy="0.5" r="0.72"><stop offset="0.65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/></radialGradient>` });
