import { frame, glow, rng, S, C } from './common.mjs';
// 58 Al-Mujadilah: an open arched window at night, a small lamp on the sill, stars beyond,
// as if a quiet plea is heard (58:1).
const r = rng(580);
const X0 = 146, X1 = 366, YB = 410, YS = 210, YT = 120;
const arch = `M${X0} ${YB} V${YS} Q${X0} ${YT} ${C} ${YT - 10} Q${X1} ${YT} ${X1} ${YS} V${YB} Z`;
export default () => frame(`
  <!-- inner wall, warm plaster lit by the lamp -->
  <rect x="0" y="0" width="${S}" height="${S}" fill="#3a2a24"/>
  <rect x="0" y="0" width="${S}" height="${S}" fill="url(#lamplight)"/>
  <!-- the window opening: night sky with stars and a crescent -->
  <clipPath id="win"><path d="${arch}"/></clipPath>
  <g clip-path="url(#win)">
    <rect x="0" y="0" width="${S}" height="${S}" fill="url(#night)"/>
    ${Array.from({ length: 70 }, () => `<circle cx="${(X0 + r() * (X1 - X0)).toFixed(1)}" cy="${(YT - 10 + r() * 260).toFixed(1)}" r="${(0.4 + r() * 1).toFixed(1)}" fill="#fff" fill-opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('')}
    <circle cx="300" cy="180" r="60" fill="url(#halo)"/>
    <path d="M300 156 A24 24 0 1 0 312 200 A19 19 0 1 1 300 156 Z" fill="#fff6d0"/>
    <path d="M${X0} 360 Q200 340 250 352 Q310 336 ${X1} 350 V${YB} H${X0} Z" fill="#141a30"/>
  </g>
  <!-- thick wall reveal and frame -->
  <path d="${arch}" fill="none" stroke="#6a4e3e" stroke-width="16"/>
  <path d="${arch}" fill="none" stroke="#8a6a52" stroke-width="5"/>
  <!-- open wooden shutters, folded back against the wall -->
  ${[-1, 1].map((sd) => { const x = sd < 0 ? X0 - 8 : X1 + 8; const w = 70 * sd; return `<path d="M${x} ${YS - 30} Q${x + w * 0.5} ${YS - 50} ${x + w} ${YS - 34} V${YB + 2} H${x} Z" fill="#5a3a26"/>
    <path d="M${x + w * 0.12} ${YS - 22} V${YB - 8} M${x + w * 0.5} ${YS - 36} V${YB - 8} M${x + w * 0.88} ${YS - 26} V${YB - 8}" stroke="#3e2818" stroke-width="2"/>
    ${[YS + 30, YS + 110, YB - 40].map((y) => `<rect x="${Math.min(x + w * 0.08, x + w * 0.92)}" y="${y}" width="${Math.abs(w) * 0.84}" height="5" fill="#6e4a30"/>`).join('')}`; }).join('')}
  <!-- stone sill -->
  <path d="M${X0 - 40} ${YB} H${X1 + 40} L${X1 + 52} ${YB + 22} H${X0 - 52} Z" fill="#9a7a5e"/>
  <rect x="${X0 - 52}" y="${YB + 22}" width="${X1 - X0 + 104}" height="10" fill="#6e5440"/>
  <!-- small oil lamp on the sill -->
  <circle cx="200" cy="384" r="70" fill="url(#flameglow)"/>
  <path d="M176 406 Q178 390 200 388 Q224 388 230 396 L244 392 Q236 404 222 406 Z" fill="#b88a4a"/>
  <ellipse cx="200" cy="389" rx="14" ry="3" fill="#8a6230"/>
  <path d="M226 394 Q234 384 240 386" stroke="#8a6230" stroke-width="3" fill="none"/>
  <path d="M240 386 Q236 372 241 360 Q248 372 244 386 Z" fill="#ffd060"/>
  <path d="M241 385 Q239 376 241.5 368 Q245 376 243 385 Z" fill="#fff6c8"/>
  <!-- lower wall -->
  <rect x="0" y="${YB + 32}" width="${S}" height="${S}" fill="#2e211c"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  ${glow('halo', 0.5, 0.5, 0.5, '#fff2c8', 0.35)}${glow('flameglow', 0.5, 0.5, 0.5, '#ffc060', 0.45)}
  <radialGradient id="lamplight" cx="0.45" cy="0.75" r="0.7"><stop offset="0" stop-color="#8a5e3e" stop-opacity="0.9"/><stop offset="1" stop-color="#3a2a24" stop-opacity="0"/></radialGradient>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1230"/><stop offset="1" stop-color="#28406c"/></linearGradient>` });
