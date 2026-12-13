import { frame, glow, ridgePath, rng, S, C } from './common.mjs';
// 20 Taha: a fire burning on a ledge of a mountain at night, seen across a dark valley (20:10).
const r = rng(201);
const stars = Array.from({ length: 120 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 250).toFixed(1)}" r="${(0.35 + r() * 1).toFixed(2)}" fill="#eef3ff" fill-opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`).join('');
const FX = 346; const FY = 250; // where the fire stands
// The mountain: a peak, a right shoulder that flattens into a broad ledge, then a cliff down to the valley.
const MOUNT = 'M-20 430 L20 380 L60 330 L100 280 L140 220 L180 160 L210 120 L236 108 L262 124 L282 160 L292 200 L300 236 L392 240 L420 252 L446 300 L476 350 L532 380 V532 H-20 Z';
const acacia = (x, y, s) => `<path d="M${x} ${y} L${x + 1 * s} ${y - 22 * s} L${x - 8 * s} ${y - 30 * s} M${x + 1 * s} ${y - 22 * s} L${x + 9 * s} ${y - 32 * s}" stroke="#0a0b16" stroke-width="${2.4 * s}" fill="none"/><path d="M${x - 26 * s} ${y - 30 * s} Q${x} ${y - 44 * s} ${x + 26 * s} ${y - 32 * s} Q${x} ${y - 26 * s} ${x - 26 * s} ${y - 30 * s} Z" fill="#0a0b16"/>`;
// A boulder lit on the side facing the fire, with its shadow thrown away from it.
const boulder = (x, y, s) => {
  const side = x < FX ? 1 : -1;
  return `<path d="M${x - s * 1.4 * side} ${y} L${x - s * 3.4 * side} ${y + s * 0.5} L${x - s * 3 * side} ${y + s * 0.9} L${x} ${y + s * 0.6} Z" fill="#000" fill-opacity="0.35"/>
  <path d="M${x - s} ${y} Q${x - s * 1.1} ${y - s * 0.9} ${x - s * 0.2} ${y - s * 1.1} Q${x + s * 0.9} ${y - s} ${x + s} ${y} Z" fill="#3a2e3a"/>
  <path d="M${x + s * 0.2 * side} ${y - s * 1.08} Q${x + s * 0.9 * side} ${y - s} ${x + s * side} ${y} L${x + s * 0.35 * side} ${y} Z" fill="#e0884a" fill-opacity="0.75"/>`;
};
const sparks = Array.from({ length: 12 }, () => { const x = FX + (r() - 0.5) * 30; const y = FY - 34 - r() * 50; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.7 + r() * 1.1).toFixed(1)}" fill="${r() > 0.5 ? '#ffd27a' : '#ff9a3a'}" fill-opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`; }).join('');
export default () => frame(`
  ${stars}
  <path d="M96 66 A18 18 0 1 0 114 92 A14 14 0 1 1 96 66 Z" fill="#e8e2cc" fill-opacity="0.85"/>
  <path d="${ridgePath(262, [[20, 0.012], [8, 0.04]], 3)}" fill="#1c1e3c"/>
  <circle cx="${FX}" cy="${FY - 20}" r="120" fill="url(#skyGlow)"/>
  <clipPath id="mt"><path d="${MOUNT}"/></clipPath>
  <path d="${MOUNT}" fill="url(#mount)"/>
  <g clip-path="url(#mt)">
    <!-- rock facets -->
    <path d="M236 108 L226 170 L200 230 L214 300 L170 370 L100 420 L150 320 L176 240 L210 120 Z" fill="#000" fill-opacity="0.22"/>
    <path d="M420 252 L410 300 L440 360 L532 400 V380 L476 350 L446 300 Z" fill="#000" fill-opacity="0.2"/>
    <g stroke="#000" stroke-opacity="0.25" stroke-width="2" fill="none" stroke-linecap="round"><path d="M110 300 L150 282 L186 292"/><path d="M60 360 L110 344"/><path d="M190 200 L220 192"/><path d="M380 300 L420 316"/><path d="M300 330 L350 340 L380 330"/></g>
    <!-- the ledge's flat top, lit by the fire -->
    <path d="M292 236 Q340 226 392 238 L420 252 Q360 262 300 252 Z" fill="#6a4a46"/>
    <!-- the firelight on the rock: strong near the fire, fading down the cliff and over the shoulder -->
    <ellipse cx="${FX}" cy="${FY}" rx="150" ry="110" fill="url(#rockLight)"/>
    <ellipse cx="${FX}" cy="${FY + 2}" rx="70" ry="16" fill="url(#ledgeLight)"/>
    <!-- the cliff face under the ledge catching a little light -->
    <path d="M300 252 Q360 262 420 252 L446 300 Q380 320 310 300 Z" fill="#ff9a4a" fill-opacity="0.07"/>
  </g>
  <path d="M292 236 Q340 226 392 238 L420 252" stroke="#ffb27a" stroke-opacity="0.35" stroke-width="1.6" fill="none"/>
  <!-- a path zigzagging up from the valley to the ledge -->
  <path d="M250 440 Q300 420 290 396 Q280 372 316 352 Q344 336 320 310 Q304 290 322 268 Q328 258 334 254" stroke="#c49070" stroke-opacity="0.2" stroke-width="2.2" stroke-dasharray="5 4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- boulders on the ledge -->
  ${boulder(306, 246, 9)}${boulder(300, 252, 8)}${boulder(380, 254, 6)}${boulder(318, 254, 5)}
  <!-- a thorn tree beside the fire, lit on one side -->
  <g transform="translate(404 250) scale(0.85)"><path d="M0 0 L2 -26 L-8 -36 M2 -26 L12 -38" stroke="#20141a" stroke-width="2.6" fill="none"/><path d="M-30 -36 Q0 -52 30 -38 Q0 -30 -30 -36 Z" fill="#2a1c22"/><path d="M-30 -36 Q-18 -44 -4 -48 L-4 -38 Q-18 -36 -30 -36 Z" fill="#c8703e" fill-opacity="0.6"/></g>
  <!-- the fire: a ring of stones, logs and flames -->
  <ellipse cx="${FX}" cy="${FY}" rx="18" ry="4.5" fill="#1a0e0c"/>
  ${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i / 8); const x = FX - Math.cos(a) * 18; const y = FY + Math.sin(a) * 4.5; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.4" ry="2.4" fill="#6a5250"/><ellipse cx="${(x - 0.6).toFixed(1)}" cy="${(y - 0.9).toFixed(1)}" rx="1.8" ry="1" fill="#f0a060" fill-opacity="0.8"/>`; }).join('')}
  <g transform="translate(${FX} ${FY - 1}) scale(1.05)">
    <path d="M-15 2 L13 -4 M-12 -4 L15 2" stroke="#2a1608" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M-15 1 Q-21 -15 -8 -28 Q-6 -17 -1 -38 Q8 -23 5 -13 Q15 -21 13 -32 Q25 -13 15 1 Z" fill="#e0541e"/>
    <path d="M-10 1 Q-13 -11 -4 -20 Q-2 -11 2 -26 Q8 -15 5 -7 Q11 -13 11 -19 Q17 -7 10 1 Z" fill="#f6a03a"/>
    <path d="M-4 1 Q-6 -7 -1 -13 Q3 -8 4 -12 Q8 -4 4 1 Z" fill="#ffe7a0"/>
  </g>
  ${sparks}
  <path d="M${FX + 4} ${FY - 44} Q${FX - 6} ${FY - 70} ${FX + 8} ${FY - 96} Q${FX + 18} ${FY - 116} ${FX + 8} ${FY - 140}" stroke="#a89aa8" stroke-opacity="0.12" stroke-width="8" fill="none" stroke-linecap="round"/>
  <!-- the dark valley, a stream catching the firelight -->
  <path d="${ridgePath(430, [[10, 0.014], [5, 0.05]], 3)}" fill="#121426"/>
  <path d="M-20 470 Q80 456 170 466 Q260 478 300 462 Q360 444 532 456 L532 462 Q370 454 306 472 Q260 488 170 474 Q80 464 -20 476 Z" fill="url(#stream)"/>
  <path d="${ridgePath(494, [[8, 0.018], [4, 0.06]], 7)}" fill="#0a0b18"/>
  ${acacia(80, 470, 1.4)}${acacia(452, 474, 1.1)}${acacia(160, 502, 0.9)}
  ${[[260, 502], [380, 508], [30, 512]].map(([x, y]) => `<path d="M${x - 12} ${y} q2 -12 7 -5 q3 -14 8 -2 q5 -8 7 7 Z" fill="#06070f"/>`).join('')}
`, { sky: ['#04071a', '#0e1432', '#22203e'], lattice: false, defs: `
  ${glow('skyGlow', 0.5, 0.5, 0.5, '#ff9a3a', 0.28)}
  <radialGradient id="rockLight" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ff9a4a" stop-opacity="0.55"/><stop offset="0.35" stop-color="#e07040" stop-opacity="0.22"/><stop offset="1" stop-color="#e07040" stop-opacity="0"/></radialGradient>
  <radialGradient id="ledgeLight" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffc080" stop-opacity="0.7"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
  <linearGradient id="stream" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a8eb8" stop-opacity="0.3"/><stop offset="0.62" stop-color="#d0906a" stop-opacity="0.5"/><stop offset="1" stop-color="#8a8eb8" stop-opacity="0.3"/></linearGradient>
  <linearGradient id="mount" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c3452"/><stop offset="1" stop-color="#1a182a"/></linearGradient>` });
