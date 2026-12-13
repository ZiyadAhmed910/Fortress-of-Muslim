import { frame, glow, rng, S, C } from './common.mjs';
// 46 Al-Ahqaf: long curving sand dunes, crest after crest, under a reddish sky.
const r = rng(460);
// each dune: a crest curve; lit face left of the crest, shadow face right
const dune = (y0, amp, ph, lit, shade, k) => {
  const crest = []; for (let x = -20; x <= 540; x += 10) crest.push([x, y0 - amp * Math.sin(x * 0.009 + ph) - amp * 0.4 * Math.sin(x * 0.023 + ph * 2)]);
  const pts = crest.map(([x, y]) => `${x} ${y.toFixed(1)}`).join(' L');
  // the knife-edge crest line drawn as a lighter offset ridge running diagonally across each dune
  const ridge = crest.map(([x, y]) => `${(x + 30 * Math.sin(x * 0.012 + ph)).toFixed(1)} ${(y + 18 + 10 * Math.cos(x * 0.016 + ph)).toFixed(1)}`).join(' L');
  const ripples = Array.from({ length: 10 }, () => { const x = r() * 520, y = y0 + 10 + r() * 50; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(10 + k * 6).toFixed(0)} -3 ${(20 + k * 12).toFixed(0)} 0 t${(20 + k * 12).toFixed(0)} 0" stroke="${shade}" stroke-opacity="0.4" stroke-width="${(0.8 + k * 0.4).toFixed(1)}" fill="none"/>`; }).join('');
  return `<path d="M${pts} L540 540 L-20 540 Z" fill="${lit}"/><path d="M${ridge} L540 540 L-20 540 Z" fill="${shade}" fill-opacity="0.55"/><path d="M${pts}" stroke="#ffe0b8" stroke-opacity="0.45" stroke-width="1.6" fill="none"/>${ripples}`;
};
export default () => frame(`
  <circle cx="380" cy="210" r="180" fill="url(#sunGlow)"/>
  <circle cx="380" cy="210" r="34" fill="#ffe4b8"/>
  ${[[120, 100, 160], [330, 80, 130], [440, 140, 120]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="6" fill="#ffc8a0" fill-opacity="0.35"/>`).join('')}
  ${dune(270, 14, 1, '#d48a5a', '#9a4e34', 0)}
  ${dune(320, 24, 2.4, '#dc955e', '#a2543a', 1)}
  ${dune(380, 34, 4.1, '#e4a066', '#a85838', 2)}
  ${dune(450, 40, 5.7, '#eaaa6c', '#ae5c38', 3)}
`, { sky: ['#6a2a3a', '#c8584a', '#f4a870'], lattice: false, defs: `
  ${glow('sunGlow', 0.5, 0.5, 0.5, '#ffd8a0', 0.65)}` });
