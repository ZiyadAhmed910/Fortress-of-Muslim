import { frame, glow, archPath, S, C } from './common.mjs';
// 15 Al-Hijr: houses carved into red sandstone cliffs at sunset (15:80-82).
// A carved facade: a doorway under a stepped crown and a frame, as cut into the rock.
const facade = (x, y, w, h) => `<g>
  <rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="#b5654a"/>
  <rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="url(#cut)"/>
  ${[0, 1, 2, 3].map((i) => `<rect x="${x - w / 2 + i * (w / 8)}" y="${y - h - 10 - i * 6}" width="${w - i * (w / 4)}" height="6" fill="#c97a58"/>`).join('')}
  <rect x="${x - w / 2 + 6}" y="${y - h + 10}" width="${w - 12}" height="4" fill="#8e4636"/>
  <rect x="${x - w * 0.18}" y="${y - h * 0.62}" width="${w * 0.36}" height="${h * 0.62}" fill="#3a1a16"/>
  <rect x="${x - w * 0.24}" y="${y - h * 0.68}" width="${w * 0.48}" height="5" fill="#d48a66"/>
  <line x1="${x - w / 2 + 6}" y1="${y - h + 18}" x2="${x - w / 2 + 6}" y2="${y}" stroke="#d48a66" stroke-width="3"/>
  <line x1="${x + w / 2 - 6}" y1="${y - h + 18}" x2="${x + w / 2 - 6}" y2="${y}" stroke="#d48a66" stroke-width="3"/>
</g>`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sun)"/>
  <circle cx="420" cy="150" r="30" fill="#ffe0a8"/>
  <!-- the cliffs -->
  <path d="M-20 ${S} V170 Q30 150 70 160 Q120 120 180 140 Q230 104 290 128 Q340 112 380 150 L380 ${S} Z" fill="url(#rock)"/>
  <path d="M60 170 Q50 260 70 340 M150 150 Q140 230 160 300 M260 136 Q270 220 250 290 M340 140 Q350 220 340 300" stroke="#7a3a2c" stroke-opacity="0.45" stroke-width="3" fill="none"/>
  <path d="M380 ${S} V220 Q430 200 470 230 Q500 210 532 226 V${S} Z" fill="#8a4a38"/>
  ${facade(124, 380, 96, 140)}${facade(268, 360, 78, 112)}${facade(430, 410, 60, 80)}
  <!-- the sand in front, long shadows -->
  <path d="M-20 400 Q${C} 384 532 404 V${S} H-20 Z" fill="url(#sand)"/>
  <path d="M-20 420 L380 404 L532 430 V440 L-20 440 Z" fill="#7a3a2c" fill-opacity="0.25"/>
  ${[[60, 470], [200, 486], [340, 466], [460, 490]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="5" fill="#a76a48"/>`).join('')}
`, { sky: ['#4a5a8a', '#e3a07a', '#f6c98a'], lattice: false, defs: `
  ${glow('sun', 0.82, 0.3, 0.6, '#fff0c4', 0.8)}
  <linearGradient id="rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9845e"/><stop offset="1" stop-color="#9c4e3a"/></linearGradient>
  <linearGradient id="cut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.2"/></linearGradient>
  <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a774"/><stop offset="1" stop-color="#b07448"/></linearGradient>` });
