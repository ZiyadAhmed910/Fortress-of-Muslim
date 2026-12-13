import { frame, rng, S } from './common.mjs';
// 113 Al-Falaq: "the Lord of daybreak" — the first light of dawn splitting the night, bursting
// through the cleft between two dark cliffs, rays fanning into a sky still full of stars and
// the night clouds parting.
const r = rng(1130);
const GX = 262, GY = 318; // the light source in the cleft
function crestOf(pts, j) { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; for (let k = 0; k < 5; k++) { const t = k / 5; o.push([x0 + (x1 - x0) * t + (k ? (r() - 0.5) * j * 0.5 : 0), y0 + (y1 - y0) * t + (k ? (r() - 0.5) * j : 0)]); } } o.push(pts[pts.length - 1]); return o; }
const poly = (o) => o.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk113)"/>
  ${Array.from({ length: 110 }, () => { const x = r() * 512, y = r() * 260; const d = Math.hypot(x - GX, (y - GY) * 1.4); if (d < 190) return ''; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(1)}" fill="#fff" opacity="${Math.min(0.9, (d - 170) / 200 + 0.15).toFixed(2)}"/>`; }).join('')}
  <!-- rays of dawn fanning from the cleft -->
  <g opacity="0.55">${Array.from({ length: 15 }, (_, i) => { const a = -Math.PI + 0.25 + i * (Math.PI - 0.5) / 14 + (r() - 0.5) * 0.06, w = 0.03 + r() * 0.04, L = 520; return `<path d="M${GX} ${GY} L${(GX + Math.cos(a - w) * L).toFixed(1)} ${(GY + Math.sin(a - w) * L).toFixed(1)} L${(GX + Math.cos(a + w) * L).toFixed(1)} ${(GY + Math.sin(a + w) * L).toFixed(1)} Z" fill="url(#ray113)"/>`; }).join('')}</g>
  <circle cx="${GX}" cy="${GY}" r="230" fill="url(#burst113)"/>
  <!-- night clouds parting, their edges lit from below -->
  ${[[60, 120, 150, -1], [120, 70, 120, -1], [430, 110, 160, 1], [380, 60, 110, 1], [470, 180, 100, 1], [30, 200, 100, -1]].map(([x, y, w, s]) => `<g><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.2}" fill="#2a2a52" opacity="0.9" filter="url(#bl113)"/><ellipse cx="${x - s * w * 0.15}" cy="${y + w * 0.08}" rx="${w * 0.6}" ry="${w * 0.08}" fill="#e89a8a" opacity="0.35" filter="url(#bl113)"/></g>`).join('')}
  <!-- the two cliffs, jagged and dark, with the bright cleft between them -->
  <!-- the land beyond the gap, catching the first light -->
  <path d="M150 330 Q262 310 380 330 L380 540 L150 540 Z" fill="url(#land113)"/>
  <path d="M150 326 Q262 312 380 326" stroke="#ffd0a0" stroke-width="2" fill="none" opacity="0.8"/>
  <ellipse cx="${GX}" cy="330" rx="110" ry="16" fill="#ffd8a0" opacity="0.35" filter="url(#bl113)"/>
  ${(() => { const L = crestOf([[-20, 200], [40, 170], [90, 214], [140, 200], [180, 250], [214, 300], [232, 340], [248, 400], [258, 540]], 16); const R = crestOf([[266, 540], [276, 400], [296, 336], [320, 290], [356, 250], [400, 232], [440, 178], [490, 206], [532, 170]], 16);
    // a nearer pair of buttresses to give depth
    const L2 = crestOf([[-20, 300], [40, 286], [90, 330], [130, 380], [170, 440], [190, 540]], 12); const R2 = crestOf([[340, 540], [360, 440], [400, 380], [450, 330], [500, 300], [532, 310]], 12);
    let g = `<path d="M${poly(L)} L258 540 L-20 540 Z" fill="url(#cl113)"/><path d="M${poly(R)} L532 540 L266 540 Z" fill="url(#cr113)"/>`;
    g += `<path d="M${poly(L.slice(-22, -8))}" stroke="#ffd8a0" stroke-width="2" fill="none" opacity="0.55"/><path d="M${poly(R.slice(6, 22))}" stroke="#ffd8a0" stroke-width="2" fill="none" opacity="0.55"/>`;
    // lit inner faces
    g += Array.from({ length: 14 }, () => { const left = r() < 0.5; const x = left ? 20 + r() * 180 : 320 + r() * 180, y = 230 + r() * 260; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${((left ? 1 : -1) * (6 + r() * 14)).toFixed(1)} ${(20 + r() * 30).toFixed(1)} l${((r() - 0.5) * 10).toFixed(1)} ${(16 + r() * 20).toFixed(1)}" stroke="#05060e" stroke-width="${(1 + r() * 1.4).toFixed(1)}" fill="none" opacity="0.5"/>`; }).join('');
    g += `<path d="M${poly(L2)} L190 540 L-20 540 Z" fill="#05060c"/><path d="M${poly(R2)} L532 540 L340 540 Z" fill="#05060c"/>`;
    g += `<path d="M${poly(L2.slice(-14, -3))}" stroke="#e8a880" stroke-width="1.4" fill="none" opacity="0.45"/><path d="M${poly(R2.slice(3, 14))}" stroke="#e8a880" stroke-width="1.4" fill="none" opacity="0.45"/>`;
    return g; })()}
  <rect width="${S}" height="${S}" fill="url(#vig113)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk113" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03051a"/><stop offset="0.5" stop-color="#14183e"/><stop offset="1" stop-color="#2a2048"/></linearGradient>
  <radialGradient id="burst113" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fffbe8"/><stop offset="0.08" stop-color="#ffe8b0" stop-opacity="0.95"/><stop offset="0.3" stop-color="#ff9a6a" stop-opacity="0.45"/><stop offset="0.65" stop-color="#8a4a7a" stop-opacity="0.18"/><stop offset="1" stop-color="#3a2a5a" stop-opacity="0"/></radialGradient>
  <radialGradient id="ray113" gradientUnits="userSpaceOnUse" cx="${GX}" cy="${GY}" r="420"><stop offset="0" stop-color="#ffe8b8" stop-opacity="0.8"/><stop offset="1" stop-color="#ffb890" stop-opacity="0"/></radialGradient>
  <linearGradient id="cl113" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06070f"/><stop offset="0.85" stop-color="#16141e"/><stop offset="1" stop-color="#3a2a2a"/></linearGradient>
  <linearGradient id="cr113" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#06070f"/><stop offset="0.85" stop-color="#16141e"/><stop offset="1" stop-color="#3a2a2a"/></linearGradient>
  <linearGradient id="land113" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a50"/><stop offset="0.3" stop-color="#3a2636"/><stop offset="1" stop-color="#140e1a"/></linearGradient>
  <linearGradient id="pour113" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a5a" stop-opacity="0.9"/><stop offset="1" stop-color="#1a1220" stop-opacity="1"/></linearGradient>
  <linearGradient id="faceL113" gradientUnits="userSpaceOnUse" x1="240" y1="0" x2="160" y2="0"><stop offset="0" stop-color="#8a5040" stop-opacity="0.6"/><stop offset="1" stop-color="#8a5040" stop-opacity="0"/></linearGradient>
  <linearGradient id="faceR113" gradientUnits="userSpaceOnUse" x1="286" y1="0" x2="360" y2="0"><stop offset="0" stop-color="#8a5040" stop-opacity="0.6"/><stop offset="1" stop-color="#8a5040" stop-opacity="0"/></linearGradient>
  <filter id="bl113" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="bl113s" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
  <radialGradient id="vig113" cx="0.5" cy="0.55" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient>` });
