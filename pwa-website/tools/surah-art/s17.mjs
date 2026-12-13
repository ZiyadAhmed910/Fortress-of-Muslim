import { frame, glow, rng, archPath, featherPalm, S, C } from './common.mjs';
// 17 Al-Isra: a night journey: a lamp-lit desert road from a distant mosque to a great domed mosque (17:1).
const r = rng(170);
const stars = Array.from({ length: 140 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 300).toFixed(1)}" r="${(0.35 + r() * 1.0).toFixed(2)}" fill="#eef3ff" fill-opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('');
const twinkle = (x, y, s) => `<path d="M${x} ${y - s} L${x + s * 0.18} ${y - s * 0.18} L${x + s} ${y} L${x + s * 0.18} ${y + s * 0.18} L${x} ${y + s} L${x - s * 0.18} ${y + s * 0.18} L${x - s} ${y} L${x - s * 0.18} ${y - s * 0.18} Z" fill="#fffbe8"/>`;
const minaret = (x, base, h, w) => `
  <rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="url(#wall)"/>
  <rect x="${x - w / 2 - 3}" y="${base - h * 0.62}" width="${w + 6}" height="5" fill="#2e2850"/>
  <rect x="${x - w / 2 - 3}" y="${base - h * 0.9}" width="${w + 6}" height="4" fill="#2e2850"/>
  <rect x="${x - 2}" y="${base - h * 0.55}" width="4" height="8" fill="#ffd98a"/>
  <path d="M${x - w / 2} ${base - h} Q${x - w / 2} ${base - h - w * 1.1} ${x} ${base - h - w * 1.7} Q${x + w / 2} ${base - h - w * 1.1} ${x + w / 2} ${base - h} Z" fill="url(#dome)"/>
  <line x1="${x}" y1="${base - h - w * 1.7}" x2="${x}" y2="${base - h - w * 2.3}" stroke="#e8c070" stroke-width="1.4"/>`;
const lamp = (x, y, s) => `<circle cx="${x}" cy="${y - 14 * s}" r="${16 * s}" fill="url(#lampGlow)"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 12 * s}" stroke="#1a1730" stroke-width="${1.6 * s}"/><rect x="${x - 2.4 * s}" y="${y - 17 * s}" width="${4.8 * s}" height="${6 * s}" rx="1" fill="#ffe2a0"/>`;
// Points along the road, far to near, for the lamps.
const line = [[100, 308], [150, 318], [196, 334], [222, 350], [264, 362], [310, 376], [344, 394], [372, 408]];
const roadPath = () => {
  const L = []; const R = [];
  line.forEach(([x, y], i) => { const w = 2 + i * 2.6; L.push(`${x} ${(y - w * 0.5).toFixed(1)}`); R.unshift(`${x} ${(y + w * 0.5).toFixed(1)}`); });
  return `M${L.join(' L')} L${R.join(' L')} Z`;
};
export default () => frame(`
  ${stars}${twinkle(70, 60, 6)}${twinkle(300, 40, 4.5)}${twinkle(180, 130, 3.6)}${twinkle(470, 180, 4)}
  <ellipse cx="${C}" cy="150" rx="340" ry="46" transform="rotate(-18 ${C} 150)" fill="url(#milky)"/>
  <circle cx="420" cy="80" r="60" fill="url(#moonGlow)"/>
  <path d="M410 58 A26.4 26.4 0 1 0 436.4 96.4 A20.4 20.4 0 1 1 410 58 Z" fill="#fff3d6"/>
  <!-- far dunes, rimmed by moonlight -->
  <path d="M-20 300 Q60 286 130 300 Q210 312 290 292 Q380 276 532 296 V532 H-20 Z" fill="#3a3460"/>
  <path d="M-20 300 Q60 286 130 300 Q210 312 290 292 Q380 276 532 296" stroke="#8a84c0" stroke-opacity="0.5" stroke-width="1.5" fill="none"/>
  <!-- the distant mosque -->
  <g transform="translate(92 304)">
    <circle cx="0" cy="-12" r="36" fill="url(#lampGlow)"/>
    <rect x="-26" y="-14" width="52" height="14" fill="#4a4478"/>
    <path d="M-12 -14 Q-12 -32 0 -34 Q12 -32 12 -14 Z" fill="#5a548a"/>
    <rect x="30" y="-34" width="5" height="34" fill="#4a4478"/><path d="M30 -34 Q32.5 -42 35 -34 Z" fill="#4a4478"/>
    <rect x="-34" y="-28" width="5" height="28" fill="#4a4478"/><path d="M-34 -28 Q-31.5 -36 -29 -28 Z" fill="#4a4478"/>
    ${[-18, -10, 6, 14].map((x) => `<rect x="${x}" y="-10" width="4" height="6" fill="#ffd98a"/>`).join('')}
  </g>
  <!-- middle dunes -->
  <path d="M-20 350 Q100 322 210 344 Q330 368 532 330 V532 H-20 Z" fill="#2c2850"/>
  <path d="M-20 350 Q100 322 210 344 Q330 368 532 330" stroke="#7a74b0" stroke-opacity="0.4" stroke-width="1.5" fill="none"/>
  <!-- the road -->
  <path d="${roadPath()}" fill="url(#road)" stroke="#e8d49a" stroke-opacity="0.35" stroke-width="2" stroke-linejoin="round"/>
  ${line.slice(1, -1).map(([x, y], i) => lamp(x, y - 4 - i * 1.4, 0.4 + i * 0.1)).join('')}
  <!-- the great domed mosque -->
  <g transform="translate(372 410) scale(0.92)">
    <ellipse cx="0" cy="6" rx="130" ry="14" fill="#100e22" fill-opacity="0.7"/>
    ${minaret(-108, 0, 150, 15)}${minaret(108, 0, 150, 15)}
    <rect x="-96" y="-66" width="192" height="66" fill="url(#wall)"/>
    <g fill="#2e2850">${Array.from({ length: 16 }, (_, i) => `<rect x="${-96 + i * 12.4}" y="-72" width="7" height="6"/>`).join('')}</g>
    <rect x="-96" y="-66" width="192" height="4" fill="#4e4880"/>
    <!-- drum and dome -->
    <rect x="-52" y="-96" width="104" height="30" fill="url(#wall)"/>
    ${[-40, -24, -8, 8, 24].map((x) => `<path d="${archPath(x + 2, x + 14, -72, -82, -90)}" fill="#ffd98a" fill-opacity="0.85"/>`).join('')}
    <path d="M-58 -96 C-60 -150 -30 -176 0 -184 C30 -176 60 -150 58 -96 Z" fill="url(#dome)"/>
    <g stroke="#a0742c" stroke-opacity="0.55" stroke-width="1.4" fill="none">
      <path d="M-30 -96 C-32 -140 -16 -170 0 -184"/><path d="M30 -96 C32 -140 16 -170 0 -184"/><path d="M0 -96 V-184"/>
    </g>
    <path d="M-40 -110 C-40 -140 -24 -162 -8 -172" stroke="#fff6d0" stroke-opacity="0.55" stroke-width="4" fill="none" stroke-linecap="round"/>
    <rect x="-62" y="-100" width="124" height="5" fill="#3e3868"/>
    <line x1="0" y1="-184" x2="0" y2="-204" stroke="#e8c070" stroke-width="2.4"/>
    <path d="M-5 -205 A6 6 0 1 0 5 -207" stroke="#e8c070" stroke-width="2" fill="none"/>
    <!-- arcade of lit arches and the great door -->
    ${[-80, -58, -36, 36, 58].map((x) => `<path d="${archPath(x, x + 18, -6, -30, -46)}" fill="#ffd98a" fill-opacity="0.92"/><path d="${archPath(x + 4, x + 14, -6, -28, -40)}" fill="#ffefc4"/>`).join('')}
    <path d="${archPath(-16, 16, 0, -40, -64)}" fill="#ffe7b0"/>
    <path d="${archPath(-22, 22, 0, -42, -70)}" fill="none" stroke="#e8c070" stroke-width="2.4"/>
    <circle cx="0" cy="-30" r="90" fill="url(#doorGlow)"/>
  </g>
  ${featherPalm(r, { base: [236, 372], top: [232, 296], bend: -6, width: 5, scale: 0.42, fronds: [[200, 110, 40], [230, 100, 30], [260, 90, 20], [300, 100, 25], [330, 110, 40], [-10, 110, 50], [160, 110, 60], [20, 100, 60]], dark: '#141830', light: '#1e2442', trunkFill: '#141830' })}
  ${featherPalm(r, { base: [206, 364], top: [212, 306], bend: 4, width: 4, scale: 0.32, fronds: [[200, 110, 40], [240, 100, 30], [290, 100, 25], [330, 110, 40], [-10, 110, 50], [160, 110, 60], [20, 100, 60]], dark: '#141830', light: '#1e2442', trunkFill: '#141830' })}
  <!-- near dunes with moonlit crests and ripples -->
  <path d="M-20 456 Q120 430 250 452 Q380 474 532 444 V532 H-20 Z" fill="#26224a"/>
  <path d="M-20 456 Q120 430 250 452 Q380 474 532 444" stroke="#9a94d0" stroke-opacity="0.45" stroke-width="1.6" fill="none"/>
  <path d="M-20 492 Q150 470 300 490 Q420 504 532 486 V532 H-20 Z" fill="#1c1a38"/>
  <path d="M-20 492 Q150 470 300 490 Q420 504 532 486" stroke="#8a84c0" stroke-opacity="0.35" stroke-width="1.4" fill="none"/>
  <g stroke="#7a74b0" stroke-opacity="0.22" stroke-width="1" fill="none">
    ${Array.from({ length: 7 }, (_, i) => `<path d="M${-10 + (i % 3) * 30} ${462 + i * 4} Q${130 + i * 10} ${448 + i * 4} ${260 + i * 12} ${466 + i * 4}"/>`).join('')}
    ${Array.from({ length: 5 }, (_, i) => `<path d="M${300 + i * 8} ${498 + i * 6} Q${410} ${490 + i * 6} ${530} ${494 + i * 6}"/>`).join('')}
  </g>
  ${[[60, 446], [140, 440], [460, 452], [100, 486]].map(([x, y]) => `<path d="M${x - 9} ${y} q2 -10 6 -4 q2 -12 6 -2 q4 -8 6 6 Z" fill="#141230"/>`).join('')}
`, { sky: ['#050918', '#111a40', '#2a2a5c'], lattice: false, defs: `
  ${glow('doorGlow', 0.5, 0.5, 0.5, '#ffd98a', 0.3)}
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#ffd98a', 0.55)}
  ${glow('moonGlow', 0.5, 0.5, 0.5, '#fff3d6', 0.35)}
  <radialGradient id="milky" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#c9d4ff" stop-opacity="0.16"/><stop offset="1" stop-color="#c9d4ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a3466"/><stop offset="1" stop-color="#4c4680"/></linearGradient>
  <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9c690" stop-opacity="0.35"/><stop offset="1" stop-color="#e8d49a" stop-opacity="0.6"/></linearGradient>
  <linearGradient id="dome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f8dc8a"/><stop offset="0.5" stop-color="#e2aa42"/><stop offset="1" stop-color="#8a6228"/></linearGradient>` });
