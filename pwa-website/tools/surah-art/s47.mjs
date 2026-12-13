import { frame, glow, rng, archPath, featherPalm, S, C } from './common.mjs';
// 47 Muhammad: the green dome of the Prophet's Mosque in Madinah at dawn.
const r = rng(470);
const minaret = (x, base, h) => `<g>
  <rect x="${x - 9}" y="${base - h}" width="18" height="${h}" fill="#efe6d6"/>
  <rect x="${x - 9}" y="${base - h}" width="6" height="${h}" fill="#d8ccb8"/>
  ${[0.35, 0.62, 0.84].map((t) => `<rect x="${x - 14}" y="${(base - h * t).toFixed(0)}" width="28" height="6" fill="#d8ccb8"/><rect x="${x - 13}" y="${(base - h * t - 10).toFixed(0)}" width="26" height="10" fill="#e8dcc8"/>${[-8, -2, 4].map((dx) => `<rect x="${x + dx}" y="${(base - h * t - 8).toFixed(0)}" width="3" height="7" fill="#8a7a64"/>`).join('')}`).join('')}
  <rect x="${x - 6}" y="${base - h - 26}" width="12" height="26" fill="#efe6d6"/>
  <path d="M${x - 7} ${base - h - 26} Q${x} ${base - h - 52} ${x + 7} ${base - h - 26} Z" fill="#2e8a5a"/>
  <line x1="${x}" y1="${base - h - 50}" x2="${x}" y2="${base - h - 62}" stroke="#d8b860" stroke-width="2"/>
  <path d="M${x - 2} ${base - h - 70} A5 5 0 1 0 ${x + 4} ${base - h - 60} A4 4 0 1 1 ${x - 2} ${base - h - 70} Z" fill="#d8b860"/></g>`;
export default () => frame(`
  <circle cx="${C}" cy="330" r="240" fill="url(#dawn)"/>
  ${[[90, 110, 180], [400, 80, 160], [300, 160, 140]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="7" fill="#ffd0b8" fill-opacity="0.4"/>`).join('')}
  ${minaret(70, 400, 230)}${minaret(442, 400, 240)}
  <!-- the drum and the green dome -->
  <rect x="176" y="260" width="160" height="140" fill="#e8dcc8"/>
  <rect x="176" y="250" width="160" height="12" fill="#d0c2aa"/>
  <rect x="196" y="214" width="120" height="38" fill="#2e8a5a"/>
  <rect x="196" y="214" width="120" height="6" fill="#3ea06a"/>
  ${Array.from({ length: 7 }, (_, i) => `<path d="${archPath(204 + i * 16, 214 + i * 16, 250, 232, 226)}" fill="#1e6a44"/>`).join('')}
  <path d="M202 214 Q196 156 224 134 Q242 120 ${C} 110 Q270 120 288 134 Q316 156 310 214 Z" fill="url(#dome)"/>
  <g stroke="#1e6a44" stroke-opacity="0.45" stroke-width="2" fill="none">${[-40, -24, -10, 10, 24, 40].map((dx) => `<path d="M${C + dx * 1.25} 214 Q${C + dx * 1.3} 140 ${C} 112"/>`).join('')}</g>
  <path d="M216 172 Q224 140 ${C - 12} 124" stroke="#9adcb4" stroke-opacity="0.6" stroke-width="5" fill="none" stroke-linecap="round"/>
  <line x1="${C}" y1="112" x2="${C}" y2="82" stroke="#d8b860" stroke-width="2.6"/>
  <circle cx="${C}" cy="98" r="4" fill="#d8b860"/><circle cx="${C}" cy="88" r="3" fill="#d8b860"/>
  <path d="M${C - 3} 62 A9 9 0 1 0 ${C + 6} 78 A7 7 0 1 1 ${C - 3} 62 Z" fill="#d8b860"/>
  <!-- the mosque's long arcade -->
  <rect x="-20" y="330" width="552" height="140" fill="#efe6d6"/>
  <rect x="-20" y="322" width="552" height="10" fill="#d8ccb8"/>
  ${Array.from({ length: 20 }, (_, i) => `<rect x="${-14 + i * 28}" y="314" width="12" height="8" fill="#d8ccb8"/>`).join('')}
  ${Array.from({ length: 13 }, (_, i) => { const x = 0 + i * 42; return `<path d="${archPath(x + 6, x + 36, 460, 380, 356)}" fill="#6a5a48"/><path d="${archPath(x + 10, x + 32, 460, 384, 364)}" fill="#ffd890" fill-opacity="0.35"/>`; }).join('')}
  <!-- courtyard and two palms -->
  <path d="M-20 460 H532 V532 H-20 Z" fill="#f2ead8"/>
  <g stroke="#c8baa0" stroke-opacity="0.6">${Array.from({ length: 4 }, (_, i) => `<line x1="-20" y1="${470 + i * i * 6}" x2="532" y2="${470 + i * i * 6}"/>`).join('')}</g>
  ${[[60, 504], [452, 504]].map(([x, y]) => featherPalm(r, { base: [x, y - 24], top: [x, y - 150], bend: 0, scale: 0.72, fronds: [[195, 60, 22], [225, 66, 12], [255, 58, 2], [285, 58, 2], [315, 66, 12], [345, 60, 22], [172, 46, 30], [8, 46, 30]], dates: 6 }) + `<path d="M${x - 22} ${y - 30} H${x + 22} L${x + 16} ${y} H${x - 16} Z" fill="#d8ccb8"/><rect x="${x - 24}" y="${y - 34}" width="48" height="6" fill="#efe6d6"/>`).join('')}
`, { sky: ['#3a4a7a', '#c88a9a', '#f8d4a8'], lattice: false, defs: `
  ${glow('dawn', 0.5, 0.5, 0.5, '#ffe4c0', 0.55)}
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>
  <radialGradient id="dome" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stop-color="#5ac088"/><stop offset="0.6" stop-color="#2e8a5a"/><stop offset="1" stop-color="#1a5a3a"/></radialGradient>` });
