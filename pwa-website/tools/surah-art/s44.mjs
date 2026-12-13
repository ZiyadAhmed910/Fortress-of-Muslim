import { frame, glow, rng, palm, S, C } from './common.mjs';
// 44 Ad-Dukhan: a sky heavy with haze and smoke drifting over a still, silent city.
const r = rng(440);
export default () => frame(`
  <circle cx="330" cy="150" r="120" fill="url(#sunHaze)"/>
  <circle cx="330" cy="150" r="26" fill="#f4d8a8" fill-opacity="0.75"/>
  ${Array.from({ length: 14 }, (_, i) => { const y = 40 + i * 26 + r() * 10; const x = r() * 300 - 150; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q60 -24 130 -6 t140 -4 t150 8 t160 -6 v40 q-80 14 -160 4 t-150 -8 t-140 6 t-130 -2 z" fill="${i % 2 ? '#7a6a60' : '#9a887a'}" fill-opacity="${(0.18 + r() * 0.15).toFixed(2)}"/>`; }).join('')}
  <!-- far city -->
  <g fill="#8a7a6e" fill-opacity="0.8">${Array.from({ length: 16 }, (_, i) => { const x = -10 + i * 34 + r() * 8, h = 20 + r() * 30, w = 24 + r() * 14; return `<rect x="${x.toFixed(0)}" y="${(330 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 10).toFixed(0)}"/>`; }).join('')}
    <path d="M140 330 V280 Q140 250 170 246 Q200 250 200 280 V330 Z"/><rect x="214" y="230" width="12" height="100"/><path d="M214 230 Q220 214 226 230 Z"/></g>
  <path d="M-20 340 H532 V380 H-20 Z" fill="#a8988a" fill-opacity="0.35"/>
  <rect x="-20" y="400" width="552" height="132" fill="#4a3e38"/>
  <!-- near city, still, no lights -->
  <g fill="#4a3e38">${Array.from({ length: 11 }, (_, i) => { const x = -20 + i * 52 + r() * 6, h = 50 + r() * 60, w = 58 + r() * 16; return `<rect x="${x.toFixed(0)}" y="${(430 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 120).toFixed(0)}"/><rect x="${(x - 2).toFixed(0)}" y="${(430 - h - 4).toFixed(0)}" width="${(w + 4).toFixed(0)}" height="5" fill="#5a4c44"/>${Array.from({ length: 2 }, (_, k) => `<rect x="${(x + 8 + k * (w - 24)).toFixed(0)}" y="${(430 - h + 16).toFixed(0)}" width="8" height="12" fill="#2a221e"/>`).join('')}`; }).join('')}
    <path d="M300 430 V350 Q300 300 350 292 Q400 300 400 350 V430 Z" fill="#54463e"/><rect x="420" y="250" width="20" height="200" fill="#4e4038"/><path d="M420 250 Q430 226 440 250 Z" fill="#54463e"/><rect x="416" y="300" width="28" height="6" fill="#5a4c44"/></g>
  ${palm(120, 440, 120, -4, '#3a3430', '#443c36', false)}
  <path d="M-20 430 H532 V532 H-20 Z" fill="#2e2622"/>
  <!-- smoke drifting low across the streets -->
  <path d="M-20 400 q120 -20 260 -6 t292 -4 V532 H-20 Z" fill="#b8a898" fill-opacity="0.16"/>
  <path d="M-20 360 q140 -14 280 0 t272 -8 v40 q-140 12 -272 0 t-280 4 z" fill="#c8b8a8" fill-opacity="0.18"/>
`, { sky: ['#5a4e4a', '#8a7a6e', '#b8a690'], lattice: false, defs: `
  ${glow('sunHaze', 0.5, 0.5, 0.5, '#f0c890', 0.5)}` });
