import { frame, glow, ridgePath, rng, S, C } from './common.mjs';
// 33 Al-Ahzab: a long trench cut right across a bare plain, the dug earth heaped along its far lip, under a cold windy winter sky.
const r = rng(331);
// the trench runs across the picture, nearer (wider, lower) on the left, further (narrower, higher) on the right
const nearLip = (x) => 420 - (x + 20) * 0.12 + 4 * Math.sin(x * 0.02);
const open = (x) => 66 - (x + 20) * 0.075;
const pts = (f) => { const a = []; for (let x = -20; x <= 540; x += 10) a.push([x, f(x)]); return a; };
const P = (a) => a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
const far = pts((x) => nearLip(x) - open(x));
const near = pts(nearLip);
const floor = pts((x) => nearLip(x) - open(x) * 0.32);
const heapTop = pts((x) => nearLip(x) - open(x) - 10 - (1 - (x + 20) / 560) * 14 - 5 * Math.abs(Math.sin(x * 0.05)) - 3 * Math.sin(x * 0.17));
export default () => frame(`
  ${Array.from({ length: 4 }, (_, i) => `<path d="M-20 ${50 + i * 50} Q${120 + i * 30} ${30 + i * 50} 260 ${60 + i * 50} T540 ${40 + i * 50} V${100 + i * 50} Q380 ${80 + i * 50} 260 ${110 + i * 50} T-20 ${90 + i * 50} Z" fill="#4a5a70" fill-opacity="${0.35 - i * 0.06}"/>`).join('')}
  <circle cx="400" cy="150" r="70" fill="url(#pale)"/>
  <circle cx="400" cy="150" r="15" fill="#f0f0e6" fill-opacity="0.7"/>
  <g stroke="#e8eef4" stroke-linecap="round" fill="none">${Array.from({ length: 24 }, () => { const x = r() * 540 - 40, y = 30 + r() * 300, l = 30 + r() * 70; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(l / 2).toFixed(0)} -6 ${l.toFixed(0)} -2" stroke-opacity="${(0.15 + r() * 0.25).toFixed(2)}" stroke-width="${(0.8 + r() * 1.2).toFixed(1)}"/>`; }).join('')}</g>
  <!-- the mountain and low town on the horizon -->
  <path d="M60 262 Q100 206 150 210 Q196 214 230 262 Z" fill="#5a5e66"/>
  <path d="${ridgePath(262, [[3, 0.03], [2, 0.09]], 2)}" fill="#8a7e68"/>
  ${Array.from({ length: 12 }, (_, i) => { const x = 270 + i * 19 + r() * 6, h = 6 + r() * 7, w = 10 + r() * 8; return `<rect x="${x.toFixed(0)}" y="${(262 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 2).toFixed(0)}" fill="#6e6352"/><rect x="${(x + w * 0.3).toFixed(0)}" y="${(262 - h + 2).toFixed(0)}" width="2" height="3" fill="#3a3228"/>`; }).join('')}
  ${Array.from({ length: 5 }, () => { const x = 270 + r() * 220; return `<path d="M${x.toFixed(0)} 258 v-10 m0 0 q-6 -4 -10 -2 m10 2 q6 -4 10 -2 m-10 2 q-2 -6 0 -9 q3 3 0 9" stroke="#4a5a3a" stroke-width="1.4" fill="none"/>`; }).join('')}
  <path d="M-20 264 H532 V532 H-20 Z" fill="url(#plain)"/>
  ${grass(264, 360, 70, 0.5)}
  <!-- heap of dug earth along the far lip -->
  <path d="M${P(heapTop)} L${P(far.slice().reverse())} Z" fill="url(#heap)"/>
  ${Array.from({ length: 40 }, () => { const x = r() * 560 - 20; const y = nearLip(x) - open(x) - 2 - r() * 12; const s = 1 + 3 * (1 - (x + 20) / 560); return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${s.toFixed(1)}" ry="${(s * 0.6).toFixed(1)}" fill="${r() < 0.5 ? '#8a6e4c' : '#d0b484'}"/>`; }).join('')}
  <!-- far wall of the trench (lit), floor in shadow, near wall unseen -->
  <path d="M${P(far)} L${P(floor.slice().reverse())} Z" fill="url(#wall)"/>
  <g stroke="#7a5c3a" stroke-opacity="0.6" fill="none">${Array.from({ length: 36 }, (_, i) => { const x = -10 + i * 16 + r() * 6; const y = nearLip(x) - open(x); const h = open(x) * 0.7; return `<path d="M${x.toFixed(0)} ${(y + 3).toFixed(0)} l${(-2 + r() * 4).toFixed(1)} ${(h * (0.5 + r() * 0.4)).toFixed(1)}" stroke-width="${(0.8 + open(x) / 40).toFixed(1)}"/>`; }).join('')}</g>
  <path d="M${P(floor)} L${P(near.slice().reverse())} Z" fill="#2e2218"/>
  <path d="M${P(near)}" stroke="#c6ae80" stroke-width="2.4" fill="none"/>
  <!-- the near plain, a small heap and a spade -->
  <path d="M${P(near)} L540 540 L-20 540 Z" fill="url(#plainNear)"/>
  ${grass(nearLip(256) + 10, 530, 140, 1)}
  <path d="M296 508 Q326 466 376 460 Q426 458 462 508 Z" fill="url(#heap)"/>
  ${Array.from({ length: 14 }, () => `<ellipse cx="${(320 + r() * 120).toFixed(0)}" cy="${(476 + r() * 28).toFixed(0)}" rx="${(2 + r() * 3).toFixed(1)}" ry="${(1.4 + r() * 2).toFixed(1)}" fill="${r() < 0.5 ? '#8a6e4c' : '#d0b484'}"/>`).join('')}
  <g transform="translate(388 478) rotate(16)"><rect x="-3" y="-120" width="6" height="120" rx="2" fill="#7a5532"/><rect x="-12" y="-126" width="24" height="7" rx="3.5" fill="#6a4628"/><path d="M-14 -2 H14 L11 20 Q0 26 -11 20 Z" fill="#8a8e94"/><path d="M-14 -2 H14 L13 5 H-13 Z" fill="#5e6268"/></g>
`, { sky: ['#5a6a82', '#8a98aa', '#c4c8c6'], lattice: false, defs: `
  ${glow('pale', 0.5, 0.5, 0.5, '#f4f2e4', 0.35)}
  <linearGradient id="plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a89870"/><stop offset="1" stop-color="#8a7a56"/></linearGradient>
  <linearGradient id="plainNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a8a62"/><stop offset="1" stop-color="#6e5e40"/></linearGradient>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b48e5e"/><stop offset="1" stop-color="#6a4e32"/></linearGradient>
  <linearGradient id="heap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8aa78"/><stop offset="1" stop-color="#94764c"/></linearGradient>` });
function grass(y0, y1, n, scale) {
  return `<g stroke-linecap="round" fill="none">${Array.from({ length: n }, () => { const y = y0 + r() * (y1 - y0); const k = (y - 264) / 268; const x = r() * 540 - 20; const h = (3 + k * 16) * scale + 2; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(h * 0.4).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(h * 0.9).toFixed(1)} ${(-h * 0.8).toFixed(1)}" stroke="${['#b8a478', '#9c8a60', '#cdb88a'][Math.floor(r() * 3)]}" stroke-width="${(0.6 + k * 1.6).toFixed(1)}"/>`; }).join('')}</g>`;
}
