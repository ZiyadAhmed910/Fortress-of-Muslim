import { frame, glow, rng, ridgePath, S, C } from './common.mjs';
// 53 An-Najm: one bright star going down over the horizon at the end of the night.
const r = rng(530);
export default () => frame(`
  ${Array.from({ length: 110 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 330).toFixed(1)}" r="${(0.3 + r() * 0.8).toFixed(1)}" fill="#fff" fill-opacity="${(0.15 + r() * 0.45).toFixed(2)}"/>`).join('')}
  <path d="M${C + 60} 90 Q${C + 30} 220 ${C} 316" stroke="url(#trail)" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="${C}" cy="318" r="120" fill="url(#halo)"/>
  <g transform="translate(${C} 318)">
    <path d="M0 -46 L5 -6 L46 0 L5 6 L0 46 L-5 6 L-46 0 L-5 -6 Z" fill="#fff8e4"/>
    <path d="M0 -22 L3 -3 L22 0 L3 3 L0 22 L-3 3 L-22 0 L-3 -3 Z" fill="#fff" transform="rotate(45)"/>
    <circle r="7" fill="#ffffff"/>
  </g>
  <path d="M-20 350 H532 V360 H-20 Z" fill="#f4c890" fill-opacity="0.18"/>
  <path d="${ridgePath(352, [[6, 0.02], [3, 0.07]], 3)}" fill="#1a1a34"/>
  <path d="${ridgePath(410, [[12, 0.014], [5, 0.05]], 6)}" fill="#121228"/>
  <path d="${ridgePath(470, [[10, 0.012], [4, 0.04]], 9)}" fill="#0a0a1a"/>
  <rect x="-20" y="352" width="560" height="200" fill="url(#mist)"/>
`, { sky: ['#040820', '#14204a', '#4a3a6a'], lattice: false, defs: `
  ${glow('halo', 0.5, 0.5, 0.5, '#fff0c8', 0.55)}
  <linearGradient id="trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff4d8" stop-opacity="0.5"/></linearGradient>
  <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5a8a" stop-opacity="0.25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>` });
