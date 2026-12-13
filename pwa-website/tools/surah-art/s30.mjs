import { frame, glow, ridgePath, rng, cloud, meadow, S, C } from './common.mjs';
// 30 Ar-Rum: broken columns of an old city under rain clouds, the sun breaking through, and green shoots
// coming up from the earth after rain (30:2-4, 30:48-50).
const r = rng(300);
const column = (x, base, h, w, broken) => {
  const flutes = Array.from({ length: 4 }, (_, i) => `<line x1="${x - w / 2 + (i + 1) * w / 5}" y1="${base - h + 6}" x2="${x - w / 2 + (i + 1) * w / 5}" y2="${base - 10}" stroke="#8a8070" stroke-opacity="0.35" stroke-width="1.2"/>`).join('');
  const top = broken ? `<path d="M${x - w / 2} ${base - h} L${x - w / 4} ${base - h - 8} L${x} ${base - h + 2} L${x + w / 5} ${base - h - 12} L${x + w / 2} ${base - h - 2} Z" fill="url(#stone)"/>`
    : `<rect x="${x - w / 2 - 6}" y="${base - h - 12}" width="${w + 12}" height="12" fill="#d8ccb4"/><path d="M${x - w / 2 - 6} ${base - h - 4} q-8 0 -8 6 q0 6 8 6 M${x + w / 2 + 6} ${base - h - 4} q8 0 8 6 q0 6 -8 6" stroke="#b8ac94" stroke-width="2" fill="none"/>`;
  return `<rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="url(#stone)"/>${flutes}${top}<rect x="${x - w / 2 - 5}" y="${base - 10}" width="${w + 10}" height="10" fill="#cfc2a8"/>`;
};
const shoot = (x, y, s) => `<path d="M${x} ${y} q-1 ${-8 * s} ${1 * s} ${-14 * s}" stroke="#4f9a3e" stroke-width="${1.6 * s}" fill="none"/><ellipse cx="${x - 4 * s}" cy="${y - 10 * s}" rx="${4 * s}" ry="${2 * s}" transform="rotate(-30 ${x - 4 * s} ${y - 10 * s})" fill="#6abc4a"/><ellipse cx="${x + 5 * s}" cy="${y - 13 * s}" rx="${4.4 * s}" ry="${2 * s}" transform="rotate(25 ${x + 5 * s} ${y - 13 * s})" fill="#7acc56"/>`;
export default () => frame(`
  <!-- heavy clouds on the left, the sun breaking through on the right -->
  <circle cx="420" cy="110" r="160" fill="url(#sun)"/>
  <path d="M-20 0 H360 Q340 60 300 70 Q260 110 200 100 Q150 130 90 116 Q40 130 -20 120 Z" fill="#6e7486"/>
  <path d="M-20 60 Q40 40 90 60 Q140 36 200 56 Q250 40 290 66 Q260 100 200 96 Q150 120 90 108 Q40 122 -20 112 Z" fill="#8a90a0"/>
  ${cloud(380, 60, 160, '#ffffff', 0.4)}
  <!-- rain falling from the cloud -->
  <g stroke="#c8d4e6" stroke-opacity="0.45" stroke-width="1.2">${Array.from({ length: 60 }, () => { const x = r() * 330; const y = 110 + r() * 200; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 5).toFixed(0)}" y2="${(y + 16).toFixed(0)}"/>`; }).join('')}</g>
  <!-- a rainbow where the light meets the rain -->
  <g fill="none" stroke-width="5" stroke-opacity="0.32">${['#e86a6a', '#f2b05a', '#f2e26a', '#7ac86a', '#6aa6e8', '#8a6ad6'].map((c, i) => `<path d="M100 330 A${170 - i * 5} ${170 - i * 5} 0 0 1 ${440 - i * 10} 330" stroke="${c}"/>`).join('')}</g>
  <path d="${ridgePath(300, [[14, 0.013], [6, 0.04]], 2)}" fill="#9ab08a"/>
  <!-- the ruins on a low rise -->
  <path d="M-20 360 Q${C} 336 532 362 V532 H-20 Z" fill="url(#earth)"/>
  <rect x="70" y="210" width="330" height="18" fill="#d8ccb4"/>
  <path d="M70 210 L210 196 L224 210 Z" fill="#cfc2a8"/>
  <path d="M400 210 L380 210 L360 200 L330 204 L310 196 L300 210" fill="#cfc2a8"/>
  ${column(90, 370, 142, 28, false)}${column(170, 366, 138, 28, false)}${column(250, 364, 136, 28, false)}${column(330, 364, 96, 28, true)}${column(410, 366, 62, 28, true)}
  <!-- fallen drums of a column -->
  <path d="M436 404 L512 410 L512 416 L436 412 Z" fill="#000" fill-opacity="0.18"/>
  ${[[448, 386], [478, 389]].map(([x, y]) => `<rect x="${x}" y="${y}" width="28" height="22" fill="url(#stoneH)"/><line x1="${x}" y1="${y + 7}" x2="${x + 28}" y2="${y + 7}" stroke="#8a8070" stroke-opacity="0.35"/><line x1="${x}" y1="${y + 14}" x2="${x + 28}" y2="${y + 14}" stroke="#8a8070" stroke-opacity="0.35"/>`).join('')}
  <ellipse cx="448" cy="397" rx="5" ry="11" fill="#e2d6be"/><ellipse cx="448" cy="397" rx="3" ry="8" fill="#cfc2a8"/>
  <!-- puddles reflecting the sky -->
  ${[[150, 430, 46], [340, 456, 60], [60, 480, 40]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.14}" fill="#b8cce0" fill-opacity="0.7"/><ellipse cx="${x - w * 0.3}" cy="${y - 1}" rx="${w * 0.3}" ry="${w * 0.04}" fill="#ffffff" fill-opacity="0.6"/>`).join('')}
  <!-- green shoots and grass coming back -->
  ${meadow(r, { y0: 370, y1: 520, n: 120, blade: ['#5a9a44', '#6aac4e', '#4a8a3c'], flowers: 30, petals: ['#fff6dc', '#f6d36a', '#f2a7b8'] })}
  ${Array.from({ length: 18 }, () => { const x = r() * S; const y = 380 + r() * 140; return shoot(x.toFixed(0) * 1, y.toFixed(0) * 1, 0.6 + (y - 380) / 140); }).join('')}
`, { sky: ['#7a8aa6', '#b8c8d8', '#f2e2c0'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff4d0', 0.8)}
  <linearGradient id="stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8bca2"/><stop offset="0.45" stop-color="#f0e8d6"/><stop offset="1" stop-color="#a89c84"/></linearGradient>
  <linearGradient id="stoneH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0e8d6"/><stop offset="1" stop-color="#a89c84"/></linearGradient>
  <linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7a58"/><stop offset="1" stop-color="#5a4a36"/></linearGradient>` });
