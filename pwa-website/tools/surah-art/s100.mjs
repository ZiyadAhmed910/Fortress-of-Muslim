import { frame, rng, S } from './common.mjs';
// 100 Al-'Adiyat: those that strike sparks and raise dust at dawn (100:2-4), shown without
// the horses: a great cloud of dust rolling across a stony plain at dawn, with sparks flying
// low at its base.
const r = rng(1000);
const H = 300;
function billow(cx, cy, w, h, seed) {
  // a rolling dust cloud: overlapping round lobes, lit on top by the dawn, darker below
  const q = rng(seed); let out = '';
  for (let pass = 0; pass < 3; pass++) {
    const n = 22 - pass * 4;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = cx - w / 2 + t * w + (q() - 0.5) * 20, top = cy - h * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.9))) * (1 - 0.55 * t) * (1 - pass * 0.15);
      const rr = 26 + q() * 30 - pass * 4;
      const fill = ['url(#dustB)', 'url(#dustM)', 'url(#dustT)'][pass];
      out += `<circle cx="${x.toFixed(1)}" cy="${(top + pass * 10 + rr * 0.5).toFixed(1)}" r="${rr.toFixed(1)}" fill="${fill}"/>`;
    }
  }
  return out;
}
export default () => frame(`
  <rect width="${S}" height="${H + 2}" fill="url(#sk100)"/>
  <circle cx="420" cy="${H - 20}" r="190" fill="url(#sun100)"/>
  <circle cx="420" cy="${H - 20}" r="26" fill="#fff0c8"/>
  ${[[100, 90, 120], [260, 60, 100], [450, 130, 90]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y} Q${x - w / 4} ${y - 6} ${x} ${y - 3} Q${x + w / 4} ${y - 8} ${x + w / 2} ${y} Z" fill="#f8c8a0" opacity="0.55"/>`).join('')}
  <path d="M-20 ${H} L30 ${H - 10} L90 ${H - 4} L150 ${H - 16} L220 ${H - 8} L300 ${H - 14} L360 ${H - 4} L420 ${H - 10} L532 ${H - 6} V${H + 2} H-20 Z" fill="#7a4a46"/>
  <!-- the stony plain -->
  <rect y="${H}" width="${S}" height="${S - H}" fill="url(#pl100)"/>
  ${Array.from({ length: 160 }, () => { const t = Math.pow(r(), 1.6), y = H + 6 + t * 220, x = r() * 512, s = 1 + t * 9; return `<path d="M${(x - s).toFixed(1)} ${y.toFixed(1)} Q${(x - s * 0.8).toFixed(1)} ${(y - s * 0.8).toFixed(1)} ${x.toFixed(1)} ${(y - s * 0.9).toFixed(1)} Q${(x + s * 0.8).toFixed(1)} ${(y - s * 0.7).toFixed(1)} ${(x + s).toFixed(1)} ${y.toFixed(1)} Z" fill="${r() < 0.5 ? '#6a4632' : '#8a5e40'}"/>${s > 4 ? `<path d="M${(x - s * 0.6).toFixed(1)} ${(y - s * 0.6).toFixed(1)} Q${x.toFixed(1)} ${(y - s).toFixed(1)} ${(x + s * 0.4).toFixed(1)} ${(y - s * 0.7).toFixed(1)}" stroke="#f0b888" stroke-width="1.2" fill="none" opacity="0.7"/>` : ''}`; }).join('')}
  <!-- long dawn shadows of the stones and a track of churned ground -->
  <path d="M-20 420 Q120 396 260 404 Q400 412 532 380 L532 404 Q400 436 260 428 Q120 420 -20 446 Z" fill="#5a3426" opacity="0.35"/>
  <!-- the dust cloud rolling across the plain -->
  <g filter="url(#soft100b)" opacity="0.7">${billow(200, 430, 520, 200, 1003)}</g>
  <g filter="url(#soft100)">${billow(190, 420, 460, 200, 1001)}</g>
  <g filter="url(#soft100)" opacity="0.9">${billow(110, 440, 260, 110, 1002)}</g>
  <rect y="360" width="${S}" height="80" fill="url(#dustfog)"/>
  <!-- sparks struck low at the base of the dust: bright points with short arcing trails -->
  ${Array.from({ length: 28 }, () => { const x = 20 + r() * 360, y = 446 + r() * 30, dir = r() < 0.5 ? -1 : 1, l = 8 + r() * 14; const ex = x + dir * l, ey = y - l * (0.6 + r() * 0.6); return `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="6" fill="#ffd890" opacity="0.22"/><path d="M${x.toFixed(1)} ${y.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#ffe0a0" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="1.8" fill="#fff8d8"/>${r() < 0.4 ? `<path d="M${(ex - 4).toFixed(1)} ${ey.toFixed(1)} H${(ex + 4).toFixed(1)} M${ex.toFixed(1)} ${(ey - 4).toFixed(1)} V${(ey + 4).toFixed(1)}" stroke="#fff8d8" stroke-width="0.8" opacity="0.8"/>` : ''}`; }).join('')}
  <!-- grit flying out ahead of the cloud -->
  ${Array.from({ length: 80 }, () => { const x = r() * 512, y = 330 + r() * 150; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + r() * 1.2).toFixed(1)}" fill="#c89870" opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk100" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2a50"/><stop offset="0.45" stop-color="#8a5a70"/><stop offset="0.8" stop-color="#e89a78"/><stop offset="1" stop-color="#f8c890"/></linearGradient>
  <radialGradient id="sun100" cx="420" cy="${H - 20}" r="190" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff0c8" stop-opacity="0.9"/><stop offset="0.4" stop-color="#ffc890" stop-opacity="0.35"/><stop offset="1" stop-color="#ffc890" stop-opacity="0"/></radialGradient>
  <linearGradient id="pl100" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c88a64"/><stop offset="0.4" stop-color="#a06a48"/><stop offset="1" stop-color="#6a4030"/></linearGradient>
  <radialGradient id="dustT" cx="0.4" cy="0.3" r="0.7"><stop offset="0" stop-color="#f4cca4"/><stop offset="1" stop-color="#d0a080"/></radialGradient>
  <radialGradient id="dustM" cx="0.4" cy="0.3" r="0.7"><stop offset="0" stop-color="#d4a682"/><stop offset="1" stop-color="#b08262"/></radialGradient>
  <radialGradient id="dustB" cx="0.4" cy="0.3" r="0.7"><stop offset="0" stop-color="#b88a6a"/><stop offset="1" stop-color="#8a5e48"/></radialGradient>
  <filter id="soft100" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="soft100b" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="12"/></filter><linearGradient id="dustfog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c89878" stop-opacity="0"/><stop offset="0.6" stop-color="#b88a6a" stop-opacity="0.5"/><stop offset="1" stop-color="#b88a6a" stop-opacity="0"/></linearGradient>` });
