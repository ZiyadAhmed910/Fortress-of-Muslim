import { frame, glow, rng, S, C } from './common.mjs';
// 2 Al-Baqarah: green pastures after rain under a morning sky, birds in flight (2:265).
const r = rng(22);
// A rolling ridge line across the picture, closed down to the bottom.
const ridge = (base, amps, seed) => {
  const pts = [];
  for (let x = -20; x <= S + 20; x += 8) {
    let y = base;
    amps.forEach(([a, f], i) => { y += a * Math.sin(x * f + seed * (i + 1)); });
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')} L${S + 20} ${S + 20} L-20 ${S + 20} Z`;
};
const bird = (x, y, s, o = 0.85) => `<path d="M${x - 9 * s} ${y - 2 * s} Q${x - 4 * s} ${y - 6 * s} ${x} ${y} Q${x + 4 * s} ${y - 6 * s} ${x + 9 * s} ${y - 3 * s}" fill="none" stroke="#1c2b2a" stroke-opacity="${o}" stroke-width="${1.8 * s}" stroke-linecap="round"/>`;
const grove = (x, y, s, fill) => `<g fill="${fill}">${[[-10, 0, 9], [0, -6, 11], [11, -1, 9], [4, 4, 8]].map(([dx, dy, rr]) => `<circle cx="${x + dx * s}" cy="${y + dy * s}" r="${rr * s}"/>`).join('')}</g>`;
const grass = Array.from({ length: 160 }, () => {
  const x = r() * S; const y = 430 + r() * 90; const h = 6 + r() * 12; const lean = (r() - 0.5) * 6;
  return `<path d="M${x} ${y} q${lean / 2} ${-h / 2} ${lean} ${-h}" />`;
}).join('');
const flowers = Array.from({ length: 40 }, () => {
  const x = r() * S; const y = 440 + r() * 70; const c = ['#f6e7a4', '#fff6dc', '#f2b8a0', '#e9d36a'][Math.floor(r() * 4)];
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 + r() * 1.6).toFixed(1)}" fill="${c}"/>`;
}).join('');
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sun)"/>
  <!-- clouds lit from below -->
  <g fill="#fff3d8" fill-opacity="0.55">
    <ellipse cx="110" cy="120" rx="90" ry="14"/><ellipse cx="150" cy="110" rx="50" ry="16"/>
    <ellipse cx="400" cy="90" rx="100" ry="13"/><ellipse cx="370" cy="80" rx="46" ry="15"/>
  </g>
  <!-- birds -->
  ${bird(300, 150, 1.4)}${bird(330, 170, 1.1)}${bird(272, 172, 1.2)}${bird(352, 140, 0.9)}${bird(245, 140, 0.8, 0.7)}${bird(380, 190, 0.8, 0.7)}${bird(210, 168, 0.6, 0.55)}
  <!-- far mountains in haze -->
  <path d="${ridge(268, [[22, 0.012], [10, 0.031]], 1)}" fill="#7fa9a0" fill-opacity="0.75"/>
  <path d="${ridge(296, [[14, 0.016], [6, 0.05]], 3)}" fill="#5d9387"/>
  <rect y="250" width="${S}" height="90" fill="url(#haze)"/>
  <!-- the rolling pasture -->
  <path d="${ridge(326, [[12, 0.011], [5, 0.04]], 5)}" fill="#3f8f5a"/>
  ${[[60, 330], [150, 322], [400, 318], [460, 330], [96, 326]].map(([x, y]) => grove(x, y, 0.9, '#2e6f45')).join('')}
  <path d="${ridge(362, [[14, 0.009], [6, 0.035]], 7)}" fill="url(#midGreen)"/>
  <!-- the river winding through, catching the sky -->
  <path d="M286 352 C250 372 330 386 270 404 C210 422 300 438 240 470 L330 470 C380 438 290 424 340 404 C390 384 300 372 304 352 Z" fill="url(#water)"/>
  <path d="${ridge(420, [[16, 0.008], [5, 0.03]], 9)}" fill="url(#nearGreen)"/>
  <!-- a lone tree on the near rise -->
  <g transform="translate(372 432)">
    <path d="M-6 0 Q-4 -40 -10 -70 L-2 -72 Q2 -50 6 -68 L12 -66 Q6 -34 8 0 Z" fill="#4a3320"/>
    <circle cx="-4" cy="-96" r="40" fill="#25603c"/><circle cx="-34" cy="-80" r="26" fill="#2c7046"/><circle cx="28" cy="-84" r="30" fill="#215636"/>
    <circle cx="2" cy="-124" r="26" fill="#31794c"/><circle cx="-18" cy="-112" r="18" fill="#3a8a57"/>
    <ellipse cx="0" cy="2" rx="46" ry="8" fill="#123d27" fill-opacity="0.5"/>
  </g>
  <g stroke="#7fcf8e" stroke-opacity="0.5" stroke-width="1.3" fill="none" stroke-linecap="round">${grass}</g>
  ${flowers}
`, { sky: ['#9cc9c4', '#d9e7c8', '#f6d79a'], lattice: false, defs: `
  ${glow('sun', 0.62, 0.52, 0.5, '#fff1c4', 0.9)}
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e4b8" stop-opacity="0"/><stop offset="1" stop-color="#f6e4b8" stop-opacity="0.35"/></linearGradient>
  <linearGradient id="midGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fa765"/><stop offset="1" stop-color="#2f7a48"/></linearGradient>
  <linearGradient id="nearGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c9353"/><stop offset="1" stop-color="#16502f"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e6bd"/><stop offset="1" stop-color="#8cc3cf"/></linearGradient>` });
