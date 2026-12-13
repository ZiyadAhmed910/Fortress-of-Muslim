import { frame, glow, rng, ridgePath, S, C } from './common.mjs';
// 54 Al-Qamar: the full moon with a thin line of light running through it (54:1), over quiet hills.
const r = rng(540);
const MX = C, MY = 200, MR = 92;
const SPLIT = [[-8, -MR - 6], [4, -60], [-6, -30], [8, -4], [-4, 24], [6, 52], [-2, 76], [12, MR + 6]];
const JAG = SPLIT.map(([x, y]) => `L${MX + x} ${MY + y}`).join(' ');
const splitPts = SPLIT.map(([x, y]) => `${MX + x} ${MY + y}`).join(' L');
const craters = [[-30, -20, 22], [20, 30, 16], [36, -36, 12], [-40, 40, 14], [-24, -60, 9], [50, 10, 8], [-56, 6, 10], [30, 62, 9]];
// one half of the moon: clipped to its side of the split, shifted by (dx,dy) and turned by rot degrees
const HALF = (side, dx, dy, rot) => {
  const far = side === 'L' ? MX - MR - 20 : MX + MR + 20;
  const clip = `M${splitPts} L${far} ${MY + MR + 20} L${far} ${MY - MR - 20} Z`;
  return `<defs><clipPath id="h${side}"><path d="${clip}"/></clipPath></defs>
  <g transform="translate(${dx} ${dy}) rotate(${rot} ${MX} ${MY})"><g clip-path="url(#h${side})">
    <circle cx="${MX}" cy="${MY}" r="${MR}" fill="url(#moon)"/>
    ${craters.map(([cx, cy, s]) => `<circle cx="${MX + cx}" cy="${MY + cy}" r="${s}" fill="#c8bca0" fill-opacity="0.45"/><circle cx="${MX + cx + s * 0.2}" cy="${MY + cy + s * 0.2}" r="${s * 0.8}" fill="#b8ac90" fill-opacity="0.25"/>`).join('')}
    <path d="M${splitPts}" stroke="#b8a888" stroke-width="3" fill="none" stroke-linejoin="round"/>
  </g></g>`;
};
export default () => frame(`
  ${Array.from({ length: 90 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 360).toFixed(1)}" r="${(0.3 + r() * 0.8).toFixed(1)}" fill="#fff" fill-opacity="${(0.2 + r() * 0.5).toFixed(2)}"/>`).join('')}
  <circle cx="${MX}" cy="${MY}" r="210" fill="url(#halo)"/>
  <!-- the moon broken in two along a jagged split, the halves drawn apart with light between them -->
  ${HALF('L', -30, -8, -6)}
  ${HALF('R', 30, 8, 6)}
  ${[[-2, -44, 4.5], [8, -8, 3.5], [-6, 28, 4], [4, 60, 3], [-1, -74, 2.5], [10, 82, 2]].map(([dx, dy, s]) => `<path d="M${MX + dx - s} ${MY + dy} l${s} ${-s * 0.8} l${s * 1.1} ${s * 0.9} l${-s * 0.6} ${s} Z" fill="#e8dcbc"/>`).join('')}
  <path d="M-20 380 Q120 350 256 368 Q400 346 532 372 V532 H-20 Z" fill="#1e2a44"/>
  <path d="${ridgePath(420, [[14, 0.012], [6, 0.05]], 4)}" fill="#141e34"/>
  <path d="M-20 470 Q140 450 280 464 Q420 476 532 456 V532 H-20 Z" fill="#0c1424"/>
  <path d="M-20 380 Q120 350 256 368 Q400 346 532 372" stroke="#c8d4ec" stroke-opacity="0.25" stroke-width="1.6" fill="none"/>
`, { sky: ['#060c22', '#122040', '#24365e'], lattice: false, defs: `
  ${glow('halo', 0.5, 0.5, 0.5, '#e8eeff', 0.3)}
  <radialGradient id="gap" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff6d6" stop-opacity="0.75"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-1" y="-0.2" width="3" height="1.4"><feGaussianBlur stdDeviation="5"/></filter>
  <clipPath id="moonClip"><circle cx="${MX}" cy="${MY}" r="${MR}"/></clipPath>
  <radialGradient id="moon" cx="0.4" cy="0.38" r="0.75"><stop offset="0" stop-color="#fffbec"/><stop offset="1" stop-color="#e2d8bc"/></radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.3" stop-color="#fff4c0" stop-opacity="0.9"/><stop offset="0.7" stop-color="#fff4c0" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` });
