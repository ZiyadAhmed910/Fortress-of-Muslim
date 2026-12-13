import { frame, rng, featherPalm, S } from './common.mjs';
// 84 Al-Inshiqaq: the sky split open (84:1), the red glow of evening, the night drawing in, and
// the moon grown full (84:16-18).
const r = rng(840);
const fr = [[195, 60, 22], [225, 66, 12], [258, 56, 2], [290, 56, 2], [322, 66, 12], [352, 60, 22], [174, 46, 30], [8, 46, 30]];
// a cloud bank whose lower or upper edge is torn along the split
const bank = (top, edgeY, dir, c, seed) => { const rr = rng(seed); let d = `M-120 ${top}`; d += ` L640 ${top}`; for (let x = 640; x >= -120; x -= 12) { const y = edgeY + Math.sin(x * 0.03 + seed) * 6 + (rr() - 0.5) * 8 * dir; d += ` L${x} ${y.toFixed(1)}`; } return `<path d="${d} Z" fill="${c}"/>`; };
export default () => frame(`
  <!-- the two cloud banks drawn apart, the sky opened between them -->
  <path d="M-20 150 L532 88 L532 160 L-20 222 Z" fill="url(#rift)"/>
  ${bank(-10, 0, 1, '#2a2044', 1)}
  <g transform="rotate(-6.5 256 130)">
    ${bank(-200, 110, 1, '#3a2a4e', 2)}
    <path d="M-120 108 Q120 116 256 112 Q400 108 640 116" stroke="#ff9a7a" stroke-width="2" fill="none" opacity="0.6"/>
    <path d="M-120 200 L640 200 L640 154 ${Array.from({ length: 64 }, (_, i) => { const x = 640 - i * 12; return `L${x} ${(156 + Math.sin(x * 0.04 + 3) * 6 + (r() - 0.5) * 6).toFixed(1)}`; }).join(' ')} Z" fill="#6a3a54"/>
    <path d="M-120 158 Q130 150 256 156 Q400 162 640 154" stroke="#ffc090" stroke-width="2" fill="none" opacity="0.7"/>
  </g>
  <!-- the evening glow low in the sky -->
  <rect x="0" y="200" width="${S}" height="160" fill="url(#shafaq)"/>
  <!-- the full moon rising -->
  <circle cx="330" cy="270" r="54" fill="url(#mglow)"/>
  <circle cx="330" cy="270" r="30" fill="url(#moon)"/>
  <g fill="#c8b8a0" opacity="0.5"><path d="M316 258 Q326 252 334 260 Q332 270 322 268 Z"/><path d="M336 274 Q346 268 352 278 Q346 286 338 282 Z"/><circle cx="322" cy="282" r="4"/></g>
  <!-- desert and palms in silhouette -->
  <path d="M-20 330 Q100 312 220 322 Q360 334 532 316 V532 H-20 Z" fill="#2a1a2a"/>
  <path d="M-20 380 Q160 356 320 372 Q430 382 532 366 V532 H-20 Z" fill="#20141f"/>
  <path d="M-20 330 Q100 312 220 322 Q360 334 532 316" stroke="#d07a6a" stroke-width="1.4" fill="none" opacity="0.5"/>
  ${featherPalm(r, { base: [110, 384], top: [110, 230], bend: 0, scale: 0.7, fronds: fr, dark: '#150c14', light: '#1e121c', trunkFill: '#150c14' })}
  ${featherPalm(r, { base: [176, 380], top: [176, 270], bend: 0, scale: 0.55, fronds: fr, dark: '#150c14', light: '#1e121c', trunkFill: '#150c14' })}
  ${featherPalm(r, { base: [450, 374], top: [450, 250], bend: 0, scale: 0.6, fronds: fr, dark: '#150c14', light: '#1e121c', trunkFill: '#150c14' })}
  <path d="M-20 440 Q120 414 260 430 Q400 446 532 424 V532 H-20 Z" fill="#180f17"/>
  <path d="M-20 440 Q120 414 260 430 Q400 446 532 424" stroke="#a85a5a" stroke-width="1.4" fill="none" opacity="0.45"/>
  <path d="M-20 380 Q160 356 320 372 Q430 382 532 366" stroke="#b86a62" stroke-width="1.4" fill="none" opacity="0.45"/>
  ${Array.from({ length: 20 }, () => { const x = r() * S, y = 460 + r() * 60; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q10 -3 22 0" stroke="#3a2232" stroke-width="1.2" fill="none" opacity="0.8"/>`; }).join('')}
  <!-- first stars of the night -->
  ${Array.from({ length: 30 }, () => { const x = r() * S, y = 30 + r() * 70; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + r() * 0.8).toFixed(2)}" fill="#f0e8ff" opacity="${(0.4 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
`, { sky: ['#1c1834', '#5a3a5e', '#e88a6a'], lattice: false, defs: `
  <linearGradient id="rift" gradientUnits="userSpaceOnUse" x1="256" y1="110" x2="264" y2="186"><stop offset="0" stop-color="#ffd8b0" stop-opacity="0"/><stop offset="0.45" stop-color="#ffd8b0"/><stop offset="0.7" stop-color="#ffb08a"/><stop offset="1" stop-color="#ff9a7a" stop-opacity="0"/></linearGradient>
  <linearGradient id="shafaq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8705a" stop-opacity="0"/><stop offset="0.7" stop-color="#e8705a" stop-opacity="0.55"/><stop offset="1" stop-color="#ffb070" stop-opacity="0.8"/></linearGradient>
  <radialGradient id="mglow"><stop offset="0" stop-color="#fff4e0" stop-opacity="0.6"/><stop offset="1" stop-color="#fff4e0" stop-opacity="0"/></radialGradient>
  <radialGradient id="moon" cx="0.4" cy="0.4"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#eadcc4"/></radialGradient>
  <filter id="soft" x="-20%" y="-80%" width="140%" height="260%" filterUnits="objectBoundingBox"><feGaussianBlur stdDeviation="6"/></filter>` });
