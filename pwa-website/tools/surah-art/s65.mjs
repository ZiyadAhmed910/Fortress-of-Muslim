import { frame, glow, rng, featherPalm, S, C } from './common.mjs';
// 65 At-Talaq: a small home at dusk with a lamp still lit by the door, and a path from it
// out to an open road that runs toward a bright horizon (65:2-3, a way out).
const r = rng(650);
const fr = [[195, 60, 22], [225, 66, 12], [258, 56, 2], [290, 56, 2], [322, 66, 12], [352, 60, 22], [174, 46, 30], [8, 46, 30]];
export default () => frame(`
  <circle cx="380" cy="250" r="220" fill="url(#dawn)"/>
  <!-- distant hills -->
  <path d="M-20 262 Q90 244 190 256 Q300 240 400 254 Q470 246 532 256 V300 H-20 Z" fill="#6a5a7a"/>
  <path d="M-20 262 Q90 244 190 256 Q300 240 400 254 Q470 246 532 256" stroke="#f4c890" stroke-opacity="0.4" stroke-width="1.4" fill="none"/>
  <!-- the land -->
  <path d="M-20 270 Q200 262 532 268 V532 H-20 Z" fill="#8a7a5e"/>
  <path d="M-20 330 Q200 316 532 326 V532 H-20 Z" fill="#7e6e52"/>
  <!-- the open road, running straight out to the horizon -->
  <path d="M376 268 L388 268 L532 400 V532 H440 Z" fill="#c8b48e"/>
  <path d="M380 270 L462 532 M384 270 L506 532" stroke="#a8946e" stroke-width="2" fill="none"/>
  <!-- the footpath from the door down to the road -->
  <path d="M170 372 Q190 400 250 410 Q330 422 380 400 Q420 386 452 392 L466 404 Q420 404 384 420 Q320 446 236 430 Q170 418 152 374 Z" fill="#b8a47c"/>
  ${Array.from({ length: 12 }, (_, i) => { const t = i / 11; const x = 172 + t * 270, y = 384 + Math.sin(t * Math.PI) * 34; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(5 + t * 2).toFixed(1)}" ry="2.5" fill="#9a8662" fill-opacity="0.7"/>`; }).join('')}
  <!-- the home: flat-roofed, whitewashed, door and window glowing -->
  <circle cx="150" cy="330" r="110" fill="url(#homeglow)"/>
  <rect x="60" y="250" width="190" height="124" fill="#d8ccb4"/>
  <rect x="60" y="250" width="190" height="124" fill="url(#wallshade)"/>
  <rect x="52" y="240" width="206" height="14" rx="2" fill="#c4b698"/>
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${70 + i * 34}" y="246" width="8" height="6" fill="#8a7a5c"/>`).join('')}
  <path d="M140 374 V316 Q140 296 160 296 Q180 296 180 316 V374 Z" fill="#ffcf78"/>
  <path d="M140 374 V316 Q140 296 160 296 V374 Z" fill="#8a5a30" transform="translate(-14 0)"/>
  <path d="M200 330 V290 Q200 278 214 278 Q228 278 228 290 V330 Z" fill="#ffd88a"/>
  <path d="M214 278 V330 M200 304 H228" stroke="#6a4a2a" stroke-width="2"/>
  <rect x="128" y="372" width="64" height="6" fill="#b8aa8a"/>
  <path d="M84 330 V296 Q84 286 96 286 Q108 286 108 296 V330 Z" fill="#4a4050"/>
  <!-- the lamp hanging by the door -->
  <path d="M190 296 V306" stroke="#3a2a1a" stroke-width="1.4"/>
  <circle cx="190" cy="316" r="30" fill="url(#lampglow)"/>
  <path d="M184 306 h12 l-2 18 h-8 Z" fill="#c89a4a"/><path d="M187 310 h6 v10 h-6 Z" fill="#fff2b8"/>
  ${featherPalm(r, { base: [36, 380], top: [36, 220], bend: 0, scale: 0.6, fronds: fr, dates: 6, dark: '#2a4a34', light: '#3a5e40' })}
  <!-- low bushes along the path -->
  ${[[110, 410], [300, 450], [470, 440], [60, 470]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="10" fill="#4a5a3a"/><ellipse cx="${x - 6}" cy="${y - 4}" rx="12" ry="6" fill="#5e6e46"/>`).join('')}
  ${Array.from({ length: 30 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 140).toFixed(1)}" r="${(0.4 + r() * 0.8).toFixed(1)}" fill="#fff" fill-opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`).join('')}
`, { sky: ['#2a2a58', '#8a5a78', '#f2b47a'], lattice: false, defs: `
  ${glow('dawn', 0.5, 0.5, 0.5, '#ffd89a', 0.6)}${glow('homeglow', 0.5, 0.5, 0.5, '#ffc870', 0.25)}${glow('lampglow', 0.5, 0.5, 0.5, '#ffd88a', 0.6)}
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a3420"/><stop offset="1" stop-color="#6a4c30"/></linearGradient>
  <linearGradient id="wallshade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2a40" stop-opacity="0.35"/><stop offset="1" stop-color="#ffd8a0" stop-opacity="0.1"/></linearGradient>` });
