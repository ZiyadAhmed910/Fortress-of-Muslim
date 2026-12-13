import { frame, glow, ridgePath, rng, cloud, meadow, S, C } from './common.mjs';
// 18 Al-Kahf: a cave high in a mountainside, the rising sun's light slanting past its mouth (18:17).
const r = rng(180);
const pine = (x, y, h, c1 = '#2f5a3a', c2 = '#3d6e48') => {
  const w = h * 0.36;
  return `<rect x="${x - 1.5}" y="${y - h * 0.15}" width="3" height="${h * 0.15}" fill="#4a3424"/>${[0, 1, 2].map((k) => { const top = y - h + k * h * 0.26; const bw = w * (0.6 + k * 0.22); return `<path d="M${x} ${top} L${x + bw} ${top + h * 0.42} L${x - bw} ${top + h * 0.42} Z" fill="${k % 2 ? c2 : c1}"/>`; }).join('')}<path d="M${x} ${y - h} L${x + w * 0.4} ${y - h * 0.6} L${x} ${y - h * 0.66} Z" fill="#fff" fill-opacity="0.12"/>`;
};
const rays = [[-10, 0.16], [-2, 0.12], [6, 0.1], [14, 0.08]].map(([d, o]) => {
  const a = (200 + d) * Math.PI / 180; const ex = 440 + Math.cos(a) * 600; const ey = 90 - Math.sin(a) * 600;
  return `<path d="M440 90 L${ex.toFixed(0)} ${ey.toFixed(0)} L${(ex + 40).toFixed(0)} ${(ey + 60).toFixed(0)} Z" fill="#fff6d6" fill-opacity="${o}"/>`;
}).join('');
export default () => frame(`
  <circle cx="440" cy="90" r="160" fill="url(#sunGlow)"/>
  <circle cx="440" cy="90" r="26" fill="#fffaea"/>
  ${cloud(120, 64, 180, '#ffffff', 0.55)}${cloud(320, 120, 120, '#ffffff', 0.4)}
  <!-- distant ranges in morning haze -->
  <path d="${ridgePath(220, [[30, 0.012], [12, 0.04]], 3)}" fill="#b3cdd0"/>
  <path d="${ridgePath(262, [[22, 0.016], [9, 0.05]], 6)}" fill="#93b6ae"/>
  ${Array.from({ length: 14 }, () => pine(330 + r() * 190, 280 + r() * 26, 14 + r() * 8, '#6f9a86', '#7ea893')).join('')}
  <!-- the mountain -->
  <path d="M-20 532 V160 L40 120 L90 110 L140 80 L180 70 L220 96 L262 120 L300 170 L330 220 L360 280 L390 360 L410 440 L430 532 Z" fill="url(#mtn)"/>
  <path d="M180 70 L220 96 L262 120 L300 170 L330 220 L360 280 L390 360 L410 440 L430 532 L300 532 L320 420 L300 330 L270 250 L240 170 Z" fill="#fff4d8" fill-opacity="0.13"/>
  <path d="M-20 160 L40 120 L90 110 L60 200 L20 260 L-20 300 Z" fill="#000" fill-opacity="0.12"/>
  <g stroke="#5a5444" stroke-opacity="0.4" stroke-width="2" fill="none" stroke-linecap="round">
    <path d="M60 150 Q110 136 150 150"/><path d="M200 120 Q240 130 270 160"/><path d="M30 210 Q70 196 110 206"/><path d="M290 220 Q316 250 330 290"/><path d="M110 120 L130 100"/><path d="M300 320 Q330 340 350 380"/><path d="M40 330 Q90 316 130 326"/>
  </g>
  ${Array.from({ length: 40 }, () => { const x = 10 + r() * 330; const y = 120 + r() * 220; return x > 110 && x < 280 && y > 210 ? '' : `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(4 + r() * 10).toFixed(0)}" ry="${(2 + r() * 3).toFixed(0)}" fill="${r() > 0.5 ? '#c4b896' : '#5e5644'}" fill-opacity="0.35"/>`; }).join('')}
  <path d="M126 236 Q150 210 196 206 Q240 206 266 236 Q240 220 196 218 Q150 222 126 236 Z" fill="#5e5644" fill-opacity="0.5"/>
  <!-- trees on the slopes -->
  ${[[40, 186, 26], [64, 200, 22], [290, 214, 24], [312, 238, 20], [20, 240, 28], [130, 160, 20], [250, 160, 18]].map(([x, y, h]) => pine(x, y, h)).join('')}
  <!-- terrace in front of the cave -->
  <path d="M110 322 Q180 300 280 318 Q300 340 250 350 Q170 356 110 340 Z" fill="#9a8e70"/>
  <!-- the cave mouth -->
  <path d="M126 318 L130 296 L138 290 L142 266 L156 252 L160 238 L178 232 L190 222 L206 228 L224 226 L236 240 L250 248 L254 268 L262 280 L260 300 L266 318 Q196 330 126 318 Z" fill="#6a614c"/>
  <path d="M140 316 L144 296 L150 288 L154 270 L166 258 L172 248 L190 242 L206 246 L222 244 L232 256 L242 264 L246 282 L250 296 L252 316 Q196 326 140 316 Z" fill="url(#inner)"/>
  <path d="M166 316 L170 294 L182 280 L196 276 L212 280 L224 296 L228 316 Q196 322 164 316 Z" fill="#05090a" fill-opacity="0.7"/>
  <path d="M126 318 L130 296 L138 290 L142 266 L156 252 L160 238 L178 232 L190 222 L206 228 L224 226 L236 240 L250 248 L254 268 L262 280 L260 300 L266 318" stroke="#c4b896" stroke-width="2.6" fill="none" stroke-linejoin="round"/>
  ${[[128, 320, 12], [262, 318, 10], [150, 330, 7], [240, 332, 8], [204, 336, 5]].map(([x, y, s]) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 0.62}" fill="#8a8068"/><ellipse cx="${x - s * 0.3}" cy="${y - s * 0.25}" rx="${s * 0.5}" ry="${s * 0.25}" fill="#b4a888"/>`).join('')}
  <!-- the sun's light slants past the mouth -->
  ${rays}
  <!-- the green lower slopes and a path up to the cave -->
  <path d="M-20 360 Q60 330 130 352 Q200 372 260 380 Q340 396 420 450 L440 532 H-20 Z" fill="#5d8a4c"/>
  <path d="M-20 420 Q90 392 200 420 Q300 446 380 532 H-20 Z" fill="url(#grass)"/>
  <path d="M200 350 Q190 380 214 404 Q240 430 220 470 Q206 500 230 532" stroke="#c8b88e" stroke-width="7" fill="none" stroke-linecap="round" stroke-opacity="0.8"/>
  ${[[70, 396, 30], [340, 430, 34], [30, 450, 38], [400, 500, 26]].map(([x, y, h]) => pine(x, y, h)).join('')}
  <!-- the valley and river on the right -->
  <path d="M410 532 Q430 400 480 370 Q510 356 532 360 V532 Z" fill="#7aa864"/>
  <path d="M532 380 Q490 400 470 430 Q452 466 470 500 Q480 520 470 532 L490 532 Q500 512 492 494 Q478 462 494 432 Q510 408 532 396 Z" fill="#a8d6e4"/>
  ${meadow(r, { y0: 440, y1: 520, n: 120, flowers: 40, x1: 400 })}
`, { sky: ['#7fb8d6', '#cfe4e0', '#f6dfae'], lattice: false, defs: `
  ${glow('sunGlow', 0.5, 0.5, 0.5, '#fff1c4', 0.75)}
  <linearGradient id="mtn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#aa9e80"/><stop offset="1" stop-color="#76694e"/></linearGradient>
  <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f8044"/><stop offset="1" stop-color="#2c5a30"/></linearGradient>
  <radialGradient id="inner" cx="0.5" cy="0.2" r="0.9"><stop offset="0" stop-color="#2a3a32"/><stop offset="1" stop-color="#0a100c"/></radialGradient>` });
