import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 24 An-Nur: a niche in a tiled wall holding a glass lamp that shines like a brilliant star,
// lit from the oil of a blessed olive tree, light upon light (24:35).
const r = rng(240);
const star8 = (x, y, s, fill, op = 1) => { const p = []; for (let i = 0; i < 16; i += 1) { const a = Math.PI / 8 * i; const rr = i % 2 ? s * 0.62 : s; p.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`); } return `<polygon points="${p.join(' ')}" fill="${fill}" fill-opacity="${op}"/>`; };
const tiles = () => { const out = []; for (let j = 0; j < 9; j += 1) for (let i = 0; i < 9; i += 1) { const x = i * 64 + (j % 2 ? 32 : 0); const y = j * 64; out.push(star8(x, y, 20, '#2f6a6a', 0.5), star8(x, y, 9, '#c9a24a', 0.55)); } return out.join(''); };
const leaf = (x, y, a, l = 18) => `<ellipse cx="${x}" cy="${y}" rx="${l / 2}" ry="${l * 0.17}" transform="rotate(${a} ${x} ${y})" fill="${r() > 0.5 ? '#5f7a4a' : '#7a9460'}"/>`;
// The niche
const N = archPath(146, 366, 470, 170, 66);
const NI = archPath(166, 346, 470, 180, 90);
export default () => frame(`
  <rect width="${S}" height="${S}" fill="#123a3e"/>
  <g>${tiles()}</g>
  <rect width="${S}" height="${S}" fill="url(#wallLight)"/>
  <!-- frame of the niche -->
  <path d="${archPath(126, 386, 532, 160, 40)}" fill="#c9a24a"/>
  <path d="${archPath(132, 380, 532, 162, 48)}" fill="#0e2e32"/>
  <path d="${N}" fill="#e8d6a8"/>
  <path d="${NI}" fill="url(#nicheInside)"/>
  <!-- the lamp: a glass globe hanging by chains -->
  <g stroke="#a88838" stroke-width="1.4" fill="none"><path d="M${C} 92 V170"/><path d="M${C} 170 L230 214 M${C} 170 L282 214 M${C} 170 L${C} 214"/></g>
  <circle cx="${C}" cy="250" r="170" fill="url(#lampGlow)"/>
  <circle cx="${C}" cy="250" r="90" fill="url(#lampCore)"/>
  <path d="M222 214 H290 L296 222 Q300 268 ${C} 300 Q212 268 216 222 Z" fill="url(#glass)"/>
  <path d="M222 214 H290 L296 222 Q300 268 ${C} 300 Q212 268 216 222 Z" fill="none" stroke="#f6e4b0" stroke-opacity="0.8" stroke-width="2"/>
  <rect x="218" y="208" width="76" height="8" rx="2" fill="#c9a24a"/>
  <path d="M232 230 Q230 262 244 282" stroke="#ffffff" stroke-opacity="0.55" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M${C} 300 L${C} 316" stroke="#c9a24a" stroke-width="3"/><circle cx="${C}" cy="320" r="4" fill="#c9a24a"/>
  <!-- the flame and its star -->
  ${star8(C, 252, 26, '#fff8e0', 0.9)}
  <ellipse cx="${C}" cy="256" rx="5" ry="11" fill="#ffffff"/>
  <!-- the rays, light upon light -->
  <g stroke="#fff4d0" stroke-opacity="0.22" stroke-width="2">${Array.from({ length: 16 }, (_, i) => { const a = Math.PI / 8 * i; return `<line x1="${(C + Math.cos(a) * 40).toFixed(1)}" y1="${(252 + Math.sin(a) * 40).toFixed(1)}" x2="${(C + Math.cos(a) * 92).toFixed(1)}" y2="${(252 + Math.sin(a) * 92).toFixed(1)}"/>`; }).join('')}</g>
  <!-- a small jug of olive oil on the niche's floor and an olive branch with fruit -->
  <path d="M290 468 Q284 440 296 430 L298 420 H310 L312 430 Q324 440 318 468 Z" fill="#7a9a3a"/>
  <path d="M296 430 Q304 436 312 430" stroke="#c9e08a" stroke-opacity="0.6" stroke-width="2" fill="none"/>
  <path d="M188 470 Q200 430 236 412 Q262 400 284 404" stroke="#6a5a3a" stroke-width="3" fill="none"/>
  ${[[204, 446, -60], [216, 430, -40], [232, 418, -20], [252, 410, -10], [270, 406, 5], [210, 452, 30], [226, 436, 20], [246, 422, 30], [266, 414, 40]].map(([x, y, a]) => leaf(x, y, a)).join('')}
  ${[[222, 424], [242, 414], [236, 430], [260, 418]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="5.2" fill="#3a3a24"/><ellipse cx="${x - 1}" cy="${y - 2}" rx="1.2" ry="1.6" fill="#9a9a70"/>`).join('')}
  <rect x="146" y="468" width="220" height="10" fill="#b89a58"/>
  <rect x="100" y="478" width="312" height="54" fill="#0e2e32"/>
  <rect x="100" y="478" width="312" height="4" fill="#c9a24a"/>
`, { sky: ['#123a3e', '#123a3e', '#123a3e'], lattice: false, defs: `
  <radialGradient id="wallLight" cx="0.5" cy="0.48" r="0.6"><stop offset="0" stop-color="#ffd98a" stop-opacity="0.35"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></radialGradient>
  <radialGradient id="nicheInside" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#fff0c8"/><stop offset="0.6" stop-color="#e4c28a"/><stop offset="1" stop-color="#a88a5a"/></radialGradient>
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#fff0c0', 0.7)}
  ${glow('lampCore', 0.5, 0.5, 0.5, '#ffffff', 0.8)}
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0" stop-opacity="0.75"/><stop offset="1" stop-color="#f6d890" stop-opacity="0.55"/></linearGradient>` });
