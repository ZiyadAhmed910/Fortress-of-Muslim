import { frame, glow, rng, S, C } from './common.mjs';
// 9 At-Tawbah: the mouth of a mountain cave at night under a single bright star (9:40).
const r = rng(9);
const stars = Array.from({ length: 50 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 220).toFixed(1)}" r="${(0.5 + r()).toFixed(1)}" fill="#e9f1ff" fill-opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`).join('');
export default () => frame(`
  ${stars}
  <!-- the single bright star -->
  <circle cx="${C}" cy="86" r="50" fill="url(#starGlow)"/>
  <path d="M${C} 62 L${C + 5} 81 L${C + 24} 86 L${C + 5} 91 L${C} 110 L${C - 5} 91 L${C - 24} 86 L${C - 5} 81 Z" fill="#fff8e0"/>
  <!-- the mountain -->
  <path d="M-20 ${S} L-20 300 L60 240 L120 260 L190 180 L${C} 168 L330 190 L390 250 L460 236 L532 290 V${S} Z" fill="url(#rock)"/>
  <path d="M190 180 L230 240 L250 168 Z M330 190 L300 250 L256 168 Z M60 240 L90 300 L120 260 Z M460 236 L430 300 L390 250 Z" fill="#1a1f2e" fill-opacity="0.35"/><path d="M190 180 L120 260 L60 240 L-20 300 V400 L110 330 Z" fill="#4a5272" fill-opacity="0.35"/>
  <path d="M120 260 L150 330 L130 380 M390 250 L360 340" stroke="#4a5068" stroke-opacity="0.5" stroke-width="2" fill="none"/>
  <!-- the cave mouth, faintly lit from within, its threshold open to the path -->
  <path d="M170 432 L180 392 L172 360 L194 330 L210 316 L236 306 L262 310 L284 300 L306 318 L322 342 L318 372 L334 400 L340 432 Z" fill="#05070d"/>
  <path d="M196 432 L204 396 L200 368 L218 342 L244 328 L270 332 L294 340 L306 362 L304 390 L316 432 Z" fill="url(#inner)"/>
  <path d="M170 432 L180 392 L172 360 L194 330 L210 316 L236 306 L262 310 L284 300 L306 318 L322 342 L318 372 L334 400 L340 432" fill="none" stroke="#5a6078" stroke-width="4" stroke-linejoin="round"/>
  <path d="M150 300 L190 280 L230 290 M300 286 L350 300 M140 380 L168 372 M344 380 L380 390" stroke="#565d7a" stroke-opacity="0.6" stroke-width="2" fill="none"/>
  <!-- the slope below, a path of light leading up to it -->
  <path d="M-20 430 Q${C} 410 532 430 V${S} H-20 Z" fill="#1e2333"/>
  <ellipse cx="${C}" cy="436" rx="80" ry="14" fill="#f6e2a8" fill-opacity="0.16"/>
  ${[[60, 450], [120, 480], [400, 460], [460, 490], [200, 470], [320, 482]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="${14 + (x % 7)}" ry="7" fill="#2c3246"/>`).join('')}
  <!-- a small thorn bush at the mouth -->
  <g stroke="#3d4a3a" stroke-width="2" fill="none">${[[-16, -18], [-8, -24], [0, -28], [10, -22], [18, -14]].map(([dx, dy]) => `<path d="M336 432 q${dx / 2} ${dy / 2 - 4} ${dx} ${dy}"/>`).join('')}</g>
`, { sky: ['#070b1c', '#131c3a', '#2a2f52'], lattice: false, defs: `
  ${glow('starGlow', 0.5, 0.5, 0.5, '#fff4d0', 0.75)}
  <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d4460"/><stop offset="1" stop-color="#232838"/></linearGradient>
  <radialGradient id="inner" cx="0.5" cy="0.95" r="0.8"><stop offset="0" stop-color="#f6d48a" stop-opacity="0.55"/><stop offset="0.5" stop-color="#7a5a2a" stop-opacity="0.25"/><stop offset="1" stop-color="#05070d" stop-opacity="0"/></radialGradient>` });
