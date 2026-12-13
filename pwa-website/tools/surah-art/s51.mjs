import { frame, glow, rng, S, C } from './common.mjs';
// 51 Adh-Dhariyat: one great dune with a sweeping sharp crest, sand blowing off it in the wind,
// lower dunes behind. Sun on the left: windward slope lit, slip face on the right in shade.
const r = rng(5152);
// a dune with peak (px,py); left foot at lx on horizon y0, right foot at rx; crest runs from the peak down to (cx2, 540)
const dune = (px, py, lx, rx, y0, cx2, lit, sh, rim, k, ry = y0 + 6) => {
  const litP = `M${lx} ${y0} Q${(lx + px) / 2} ${py + (y0 - py) * 0.35} ${px} ${py} C${px + 10 * k} ${py + 60 * k} ${cx2 - 30 * k} ${py + 160 * k} ${cx2} 540 L${lx - 200} 540 Z`;
  const shP = `M${px} ${py} Q${px + (rx - px) * 0.4} ${py + (y0 - py) * 0.2} ${rx} ${ry} L${rx + 200} 540 L${cx2} 540 C${cx2 - 30 * k} ${py + 160 * k} ${px + 10 * k} ${py + 60 * k} ${px} ${py} Z`;
  const ripples = Array.from({ length: 9 + k * 6 }, (_, i) => {
    const t = (i + 1) / (10 + k * 6), y = py + (540 - py) * t, x = lx + (px - lx) * 0.25 + (cx2 - lx) * t * 0.55 - 60 * k;
    const w = 22 + 14 * k; return `<path d="M${(x - 30 * k).toFixed(0)} ${(y + 4).toFixed(0)} q${(w / 2).toFixed(0)} -${(4 + k * 2).toFixed(0)} ${w.toFixed(0)} -${(3 + k).toFixed(0)} t${w.toFixed(0)} -${(5 + k).toFixed(0)} t${w.toFixed(0)} -${(3 + k).toFixed(0)}" stroke="${sh}" stroke-opacity="0.28" stroke-width="${(0.8 + k * 0.5).toFixed(1)}" fill="none"/>`;
  }).join('');
  return `<path d="${shP}" fill="${sh}"/><path d="${litP}" fill="${lit}"/>${ripples}
    <path d="M${px} ${py} C${px + 10 * k} ${py + 60 * k} ${cx2 - 30 * k} ${py + 160 * k} ${cx2} 540" stroke="${rim}" stroke-width="${1 + k}" fill="none" stroke-opacity="0.85"/>
    <path d="M${lx} ${y0} Q${(lx + px) / 2} ${py + (y0 - py) * 0.35} ${px} ${py}" stroke="${rim}" stroke-width="${1 + k * 0.6}" fill="none" stroke-opacity="0.6"/>`;
};
// sand blown off a crest from point (x,y), streaming right and slightly up
const blow = (x, y, s) => Array.from({ length: 6 }, (_, j) => `<path d="M${x} ${y + j * 1.6 * s} q${(40 + j * 22) * s} ${(-14 - j * 2) * s} ${(100 + j * 44) * s} ${(-10 + j * 4) * s}" stroke="#fdebc8" stroke-opacity="${(0.7 - j * 0.1).toFixed(2)}" stroke-width="${(Math.max(0.7, 3.2 - j * 0.5) * s).toFixed(1)}" fill="none" stroke-linecap="round"/>`).join('');
export default () => frame(`
  <circle cx="110" cy="110" r="180" fill="url(#sun)"/>
  <circle cx="110" cy="110" r="30" fill="#fff4dc" fill-opacity="0.92"/>
  <path d="M-10 292 Q60 276 130 284 T280 278 T420 286 T530 280 L530 340 L-10 340 Z" fill="#c99470"/>
  <path d="M-10 300 Q80 290 170 298 T340 294 T530 300 L530 360 L-10 360 Z" fill="#d6a47a"/>
  ${dune(400, 250, 230, 600, 300, 520, '#e4ae76', '#b0703e', '#f8dcaa', 0.6)}
  ${blow(400, 250, 0.6)}
  ${dune(170, 238, -140, 400, 290, 330, '#f0be80', '#9c5632', '#fde8bc', 1.6, 420)}
  ${blow(170, 238, 1)}${blow(194, 276, 0.8)}${blow(222, 318, 0.6)}
  ${dune(470, 380, 300, 700, 470, 560, '#f6ca8a', '#a45c34', '#fde8bc', 1, 520)}
  ${blow(470, 380, 0.7)}
  <g fill="#fbe6c0">${Array.from({ length: 160 }, () => `<circle cx="${(r() * S).toFixed(0)}" cy="${(180 + r() * 320).toFixed(0)}" r="${(0.5 + r()).toFixed(1)}" fill-opacity="${(0.25 + r() * 0.45).toFixed(2)}"/>`).join('')}</g>
  <g stroke="#fff2d6" stroke-linecap="round" fill="none">${Array.from({ length: 9 }, () => { const x = r() * 560 - 40, y = 160 + r() * 320, l = 50 + r() * 90; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(l / 2).toFixed(0)} -5 ${l.toFixed(0)} -1" stroke-opacity="${(0.2 + r() * 0.25).toFixed(2)}" stroke-width="1"/>`; }).join('')}</g>
`, { sky: ['#8e6a58', '#c89a74', '#ecc896'], lattice: false, defs: `${glow('sun', 0.5, 0.5, 0.5, '#fff0c8', 0.6)}` });
