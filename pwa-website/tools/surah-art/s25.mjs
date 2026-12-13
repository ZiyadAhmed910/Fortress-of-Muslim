import { frame, ridgePath, rng, cloud, meadow, S, C } from './common.mjs';
// 25 Al-Furqan: two seas side by side, one sweet and fresh, one salt and bitter, with a barrier between them
// that neither crosses (25:53). Seen from a clifftop.
const r = rng(251);
// The meeting line, from the horizon down to the near water.
const seam = [[300, 200], [292, 236], [304, 272], [286, 310], [298, 352], [278, 396], [290, 440], [268, 480], [280, 532]];
const seamPath = (dx = 0) => `M${seam.map(([x, y]) => `${x + dx} ${y}`).join(' L')}`;
const smooth = (dx = 0) => { const p = seam.map(([x, y]) => [x + dx, y]); let d = `M${p[0][0]} ${p[0][1]}`; for (let i = 1; i < p.length; i += 1) { const [x0, y0] = p[i - 1]; const [x1, y1] = p[i]; d += ` Q${x0} ${(y0 + y1) / 2} ${(x0 + x1) / 2} ${(y0 + y1) / 2} T${x1} ${y1}`; } return d; };
const foam = seam.slice(0, -1).flatMap(([x, y], i) => {
  const [x1, y1] = seam[i + 1];
  return Array.from({ length: 6 }, () => { const t = r(); const k = (y - 200) / 332; return `<ellipse cx="${(x + (x1 - x) * t + (r() - 0.5) * (6 + k * 16)).toFixed(1)}" cy="${(y + (y1 - y) * t).toFixed(1)}" rx="${(1 + k * 5 + r() * 2).toFixed(1)}" ry="${(0.5 + k * 1.6).toFixed(1)}" fill="#ffffff" fill-opacity="${(0.4 + r() * 0.4).toFixed(2)}"/>`; });
}).join('');
const ripple = (x0, x1, col) => Array.from({ length: 26 }, () => { const y = 214 + r() * 300; const k = (y - 200) / 332; const x = x0 + r() * (x1 - x0); const w = 6 + k * 30; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(w / 4).toFixed(1)} -${(1 + k * 3).toFixed(1)} ${(w / 2).toFixed(1)} 0 t${(w / 2).toFixed(1)} 0" stroke="${col}" stroke-opacity="${(0.25 + k * 0.3).toFixed(2)}" stroke-width="${(0.8 + k).toFixed(1)}" fill="none"/>`; }).join('');
export default () => frame(`
  <circle cx="420" cy="90" r="22" fill="#fffaea"/>
  ${cloud(110, 70, 200, '#ffffff', 0.6)}${cloud(380, 120, 150, '#ffffff', 0.45)}${cloud(250, 40, 120, '#ffffff', 0.4)}
  ${[[200, 120, 6], [226, 112, 5], [176, 140, 4], [250, 150, 4]].map(([x, y, s]) => `<path d="M${x - s} ${y} q${s / 2} -${s / 2} ${s} 0 q${s / 2} -${s / 2} ${s} 0" stroke="#4a5a6a" stroke-width="1.4" fill="none"/>`).join('')}
  <!-- far coast at the horizon -->
  <path d="${ridgePath(196, [[5, 0.02], [3, 0.07]], 2)}" fill="#9ab0a6"/>
  <!-- sweet water on the left, salt water on the right -->
  <path d="M-20 202 H300 ${smooth().replace(/^M300 200/, '')} L280 532 H-20 Z" fill="url(#sweet)"/>
  <path d="M300 202 ${smooth().replace(/^M300 200/, '')} L532 532 V202 Z" fill="url(#salt)"/>
  ${ripple(-10, 270, '#f0fff6')}${ripple(310, 520, '#d8e8ff')}
  <!-- the barrier: a soft band where the two meet, flecked with foam -->
  <path d="${smooth(-4)}" stroke="#cfeee6" stroke-opacity="0.5" stroke-width="6" fill="none"/>
  <path d="${smooth(4)}" stroke="#2e5e90" stroke-opacity="0.5" stroke-width="6" fill="none"/>
  <path d="${smooth()}" stroke="#ffffff" stroke-opacity="0.5" stroke-width="1.6" fill="none"/>
  ${foam}
  <!-- the clifftop we stand on, grass and flowers, and a rocky headland on the right -->
  <path d="M-20 420 Q40 400 100 420 Q150 440 170 480 Q180 510 176 532 H-20 Z" fill="url(#cliff)"/>
  <path d="M-20 420 Q40 400 100 420 Q150 440 170 480 Q160 466 120 452 Q60 436 -20 446 Z" fill="#5e9a4a"/>
  <path d="M-20 446 Q60 436 120 452 Q160 466 170 480" stroke="#4a7a3a" stroke-width="2" fill="none"/>
  ${meadow(r, { y0: 422, y1: 446, n: 50, blade: ['#4f8a3e', '#6aa452'], flowers: 12, petals: ['#fff6dc', '#f6d36a'], x0: -10, x1: 140 })}
  <path d="M532 300 Q490 300 470 322 Q452 346 466 380 Q480 400 532 410 Z" fill="url(#rocks)"/>
  <path d="M470 322 L486 350 L478 378 M500 306 L508 340" stroke="#4a4038" stroke-opacity="0.5" stroke-width="2" fill="none"/>
  <path d="M532 300 Q490 300 470 322 Q480 310 532 312 Z" fill="#6aa452"/>
  <path d="M466 380 Q480 400 532 410" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2.4" fill="none"/>
`, { sky: ['#78b4da', '#cfe6ee', '#eef0e4'], lattice: false, defs: `
  <linearGradient id="sweet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6dcc6"/><stop offset="1" stop-color="#3f9c84"/></linearGradient>
  <linearGradient id="salt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f8cbc"/><stop offset="1" stop-color="#173f70"/></linearGradient>
  <linearGradient id="cliff" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8a080"/><stop offset="1" stop-color="#6e5a48"/></linearGradient>
  <linearGradient id="rocks" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8a080"/><stop offset="1" stop-color="#7a6450"/></linearGradient>` });
