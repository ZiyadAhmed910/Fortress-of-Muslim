import { frame, glow, rng, S, C } from './common.mjs';
// 12 Yusuf: a well in the desert under a night sky with eleven stars, the sun and the moon (12:4).
const r = rng(12);
const dust = Array.from({ length: 40 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 230).toFixed(1)}" r="${(0.4 + r() * 0.7).toFixed(1)}" fill="#e9f1ff" fill-opacity="${(0.2 + r() * 0.35).toFixed(2)}"/>`).join('');
const star = (x, y, s) => `<circle cx="${x}" cy="${y}" r="${14 * s}" fill="url(#twinkle)"/><path d="M${x} ${y - 9 * s} L${x + 2 * s} ${y - 2 * s} L${x + 9 * s} ${y} L${x + 2 * s} ${y + 2 * s} L${x} ${y + 9 * s} L${x - 2 * s} ${y + 2 * s} L${x - 9 * s} ${y} L${x - 2 * s} ${y - 2 * s} Z" fill="#fff8e0"/>`;
// Eleven stars in an arc that bows toward the well, the sun and moon at its head.
const eleven = Array.from({ length: 11 }, (_, i) => {
  const a = Math.PI * (0.12 + (0.76 * i) / 10);
  return star(C + Math.cos(a) * 200, 290 - Math.sin(a) * 150, i % 2 ? 0.8 : 1);
}).join('');
export default () => frame(`
  ${dust}
  <!-- the sun and the moon side by side above -->
  <circle cx="${C - 40}" cy="76" r="46" fill="url(#sunGlow)"/><circle cx="${C - 40}" cy="76" r="18" fill="#ffd98a"/>
  <circle cx="${C + 40}" cy="76" r="20" fill="#f4f1e4"/><circle cx="${C + 50}" cy="70" r="17" fill="#141c3f"/>
  ${eleven}
  <!-- the dunes -->
  <path d="M-20 380 Q100 330 220 362 Q330 392 532 340 V532 H-20 Z" fill="#3a3550"/>
  <path d="M-20 420 Q160 380 300 410 Q420 432 532 404 V532 H-20 Z" fill="#2a2740"/>
  <!-- the well: a round stone wall, a wooden frame, rope and bucket -->
  <g transform="translate(${C} 420)">
    <ellipse cx="0" cy="34" rx="78" ry="14" fill="#16141f" fill-opacity="0.6"/>
    <path d="M-62 -10 V28 Q0 46 62 28 V-10 Z" fill="url(#stone)"/>
    <g stroke="#3a3446" stroke-width="1.4" fill="none">
      <path d="M-62 6 Q0 22 62 6"/><path d="M-62 18 Q0 34 62 18"/>
      ${[-46, -18, 10, 38].map((x, i) => `<line x1="${x}" y1="${-6 + (i % 2) * 2}" x2="${x}" y2="${10 + (i % 2) * 4}"/><line x1="${x + 14}" y1="${10}" x2="${x + 14}" y2="${24}"/>`).join('')}
    </g>
    <ellipse cx="0" cy="-10" rx="62" ry="12" fill="#8a8296"/><ellipse cx="0" cy="-10" rx="52" ry="8" fill="#0a0910"/>
    <path d="M-54 -8 V-92 M54 -8 V-92" stroke="#6b4a2c" stroke-width="7" stroke-linecap="round"/>
    <path d="M-62 -92 H62" stroke="#5a3a20" stroke-width="7" stroke-linecap="round"/>
    <circle cx="0" cy="-92" r="8" fill="#4a3020"/>
    <path d="M0 -84 V-44" stroke="#b39b6a" stroke-width="1.6"/>
    <path d="M-9 -44 H9 L7 -30 H-7 Z" fill="#7a5530"/>
  </g>
`, { sky: ['#070a1c', '#141c3f', '#2a2d55'], lattice: false, defs: `
  ${glow('twinkle', 0.5, 0.5, 0.5, '#fff4d0', 0.55)}
  ${glow('sunGlow', 0.5, 0.5, 0.5, '#ffd98a', 0.7)}
  <linearGradient id="stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d6680"/><stop offset="0.5" stop-color="#8a8296"/><stop offset="1" stop-color="#57506a"/></linearGradient>` });
