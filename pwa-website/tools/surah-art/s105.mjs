import { frame, rng, S } from './common.mjs';
// 105 Al-Fil: Makkah in the Year of the Elephant — the old Kaaba standing alone in its rocky
// valley among a few low houses, while small baked-clay stones rain down out of a dark sky onto
// the plain beyond, raising dust. No elephant and no birds are shown.
const r = rng(1050);
function crestOf(pts, j) { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; for (let k = 0; k < 5; k++) { const t = k / 5; o.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (k ? (r() - 0.5) * j : 0)]); } } o.push(pts[pts.length - 1]); return o; }
const mt = (pts, j, fill, base = 540) => { const o = crestOf(pts, j); return `<path d="M${o.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} L${o[o.length - 1][0]} ${base} L${o[0][0]} ${base} Z" fill="${fill}"/>`; };
function house(x, y, w, h, d, c) {
  return `<path d="M${x} ${y} h${w} v${-h} h${-w} Z" fill="${c[0]}"/><path d="M${x + w} ${y} l${d} ${-d * 0.5} v${-h} l${-d} ${d * 0.5} Z" fill="${c[1]}"/><path d="M${x} ${y - h} l${d} ${-d * 0.5} h${w} l${-d} ${d * 0.5} Z" fill="${c[2]}"/>` +
    (w > 18 ? `<rect x="${x + w * 0.35}" y="${y - h * 0.55}" width="${w * 0.22}" height="${h * 0.55}" fill="#3a2418"/>` : '') + `<path d="M${x - 1} ${y - h} h${w + 2}" stroke="${c[2]}" stroke-width="2"/>`;
}
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk105)"/>
  <!-- heavy cloud bank -->
  ${Array.from({ length: 16 }, () => { const x = r() * 560 - 20, y = 40 + r() * 120, rx = 60 + r() * 80; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx * 0.32).toFixed(1)}" fill="${r() < 0.5 ? '#3a2a3a' : '#4a3646'}" opacity="0.55" filter="url(#bl105)"/>`; }).join('')}
  <ellipse cx="380" cy="230" rx="220" ry="70" fill="#f4a070" opacity="0.28" filter="url(#bl105b)"/>
  <!-- far mountains -->
  ${mt([[-20, 270], [60, 220], [120, 250], [190, 210], [250, 246], [320, 226], [400, 252], [470, 218], [532, 246]], 14, '#6a4a4e')}
  <!-- dust rising from the plain beyond, where the stones strike -->
  ${Array.from({ length: 18 }, () => { const x = 300 + r() * 220, y = 252 + r() * 30, rr = 16 + r() * 30; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="#c89a7a" opacity="${(0.25 + r() * 0.25).toFixed(2)}" filter="url(#bl105)"/>`; }).join('')}
  <path d="M-20 290 Q200 270 532 282 V540 H-20 Z" fill="#8a6650"/>
  <!-- nearer rocky ridges framing the valley -->
  ${mt([[-20, 230], [30, 200], [80, 236], [130, 268], [180, 300], [220, 340]], 18, '#5a3a34')}
  ${mt([[300, 330], [350, 300], [400, 280], [440, 250], [490, 270], [532, 240]], 18, '#5e3e36')}
  ${Array.from({ length: 14 }, () => { const left = r() < 0.5; const x = left ? 10 + r() * 150 : 340 + r() * 170, y = (left ? 250 : 290) + r() * 70; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(4 + r() * 6).toFixed(1)} ${(18 + r() * 14).toFixed(1)} ${(left ? 10 : -10) + (r() - 0.5) * 8} ${(36 + r() * 20).toFixed(1)}" stroke="#3e2622" stroke-width="${(1.5 + r() * 2).toFixed(1)}" fill="none" opacity="0.45" stroke-linecap="round"/>`; }).join('')}
  <!-- valley floor -->
  <path d="M-20 400 Q160 370 256 372 Q380 374 532 392 V540 H-20 Z" fill="url(#vf105)"/>
  <!-- a few old houses of the town around the Kaaba -->
  ${[[70, 410, 30, 20, 10], [108, 402, 22, 16, 8], [330, 404, 26, 18, 9], [366, 412, 34, 22, 11], [410, 400, 20, 14, 7], [36, 430, 40, 26, 12], [420, 436, 44, 28, 13], [140, 420, 24, 15, 8]].sort((a, b) => a[1] - b[1]).map(([x, y, w, h, d]) => house(x, y, w, h, d, ['#b88a64', '#8a6448', '#d4aa80'])).join('')}
  <!-- the Kaaba: a plain cube in its black cloth with a band and door, alone in the valley -->
  <ellipse cx="244" cy="414" rx="70" ry="12" fill="#3a2418" opacity="0.4"/>
  <path d="M196 412 L248 420 L248 352 L196 346 Z" fill="#1a1414"/>
  <path d="M248 420 L292 408 L292 342 L248 352 Z" fill="#0c0a0a"/>
  <path d="M196 346 L248 352 L292 342 L240 336 Z" fill="#2a2424"/>
  <path d="M196 362 L248 369 L248 375 L196 368 Z" fill="#c8a040"/><path d="M248 369 L292 358 L292 364 L248 375 Z" fill="#9a7a2c"/>
  <path d="M212 400 L230 402.5 L230 378 L212 375.5 Z" fill="#c8a040"/><path d="M214 398.5 L228 400.5 L228 380 L214 378 Z" fill="#9a7a2c"/><path d="M221 377 V400" stroke="#c8a040" stroke-width="0.8"/>
  <path d="M196 346 L248 352 L292 342" stroke="#5a4a4a" stroke-width="1" fill="none"/>
  <!-- the stones: small dark pellets with fiery streaks, falling at a slant onto the plain beyond -->
  ${Array.from({ length: 46 }, () => { const x = 250 + r() * 300, y = 20 + r() * 250, L = 16 + r() * 26, s = 0.8 + r() * 1.4; const dx = -L * 0.35, dy = L; return `<path d="M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}" stroke="url(#tr105)" stroke-width="${(s * 1.6).toFixed(1)}" stroke-linecap="round" opacity="0.85"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s * 2.2).toFixed(1)}" fill="#ffb060" opacity="0.35"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="#3a1a10"/>`; }).join('')}
  <!-- little impact flashes along the far plain -->
  ${Array.from({ length: 9 }, () => { const x = 320 + r() * 200, y = 270 + r() * 16; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#ffd090" opacity="0.5" filter="url(#bl105s)"/>`; }).join('')}
  <!-- foreground rocks -->
  ${mt([[-20, 470], [40, 452], [90, 476], [140, 490], [190, 510], [240, 540]], 8, '#4a2e26')}
  ${mt([[340, 540], [400, 500], [450, 480], [500, 460], [532, 470]], 8, '#4e3028')}
  <rect width="${S}" height="${S}" fill="url(#vig105)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk105" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1e2e"/><stop offset="0.45" stop-color="#6a3e44"/><stop offset="0.75" stop-color="#c87a5e"/><stop offset="1" stop-color="#e8a070"/></linearGradient>
  <linearGradient id="vf105" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a87a58"/><stop offset="1" stop-color="#6e4a36"/></linearGradient>
  <linearGradient id="tr105" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9050" stop-opacity="0"/><stop offset="1" stop-color="#ffd890"/></linearGradient>
  <filter id="bl105" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="bl105b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="24"/></filter>
  <filter id="bl105s" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
  <radialGradient id="vig105" cx="0.5" cy="0.5" r="0.7"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/></radialGradient>` });
