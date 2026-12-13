import { frame, glow, rng, featherPalm, S, C } from './common.mjs';
// 59 Al-Hashr: an empty mud-brick fortress, its gate open, with a cut palm grove in front (59:2, 59:5).
const r = rng(590);
const fr = [[195, 60, 22], [225, 66, 12], [258, 56, 2], [290, 56, 2], [322, 66, 12], [352, 60, 22], [174, 46, 30], [8, 46, 30]];
const tower = (x, y, w, h) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="#c89a68"/>
  <rect x="${x - w / 2}" y="${y - h}" width="${w * 0.35}" height="${h}" fill="#b2845a"/>
  ${Array.from({ length: 4 }, (_, i) => `<rect x="${x - w / 2 + i * w / 4 + 1}" y="${y - h - 9}" width="${w / 4 - 4}" height="10" fill="#c89a68"/>`).join('')}
  <rect x="${x - 3}" y="${y - h * 0.7}" width="6" height="14" rx="3" fill="#3a2818"/>`;
// a palm cut down to a stump: ringed trunk with a pale cut face
const stump = (x, y, h, w) => `<rect x="${x - w}" y="${y - h}" width="${w * 2}" height="${h}" fill="url(#trunk)"/>
  ${Array.from({ length: Math.floor(h / 6) }, (_, i) => `<path d="M${x - w} ${y - 4 - i * 6} Q${x} ${y - i * 6} ${x + w} ${y - 4 - i * 6}" stroke="#3a2414" stroke-opacity="0.7" stroke-width="1.4" fill="none"/>`).join('')}
  <ellipse cx="${x}" cy="${y - h}" rx="${w}" ry="${w * 0.4}" fill="#e2c49a"/>
  <ellipse cx="${x}" cy="${y - h}" rx="${w * 0.55}" ry="${w * 0.22}" fill="none" stroke="#b89468" stroke-width="1"/>`;
export default () => frame(`
  <path d="M-20 300 Q120 290 256 296 Q400 288 532 298 V532 H-20 Z" fill="#d8b47e"/>
  <!-- the fortress on a low rise, gate standing open and empty -->
  <path d="M90 300 Q256 270 422 300 Z" fill="#c8a472"/>
  <rect x="120" y="196" width="272" height="100" fill="#c89a68"/>
  ${Array.from({ length: 17 }, (_, i) => [4, 5, 12].includes(i) ? '' : `<rect x="${122 + i * 16}" y="187" width="11" height="10" fill="#c89a68"/>`).join('')}
  <g stroke="#a8784e" stroke-opacity="0.5">${Array.from({ length: 6 }, (_, i) => `<line x1="120" y1="${210 + i * 15}" x2="392" y2="${210 + i * 15}"/>`).join('')}</g>
  <path d="M226 296 V246 Q226 222 256 222 Q286 222 286 246 V296 Z" fill="#2a1c14"/>
  <path d="M230 296 V246 Q230 230 240 226 V292 Z" fill="#6a4a2e"/><path d="M234 250 H238 M234 270 H238" stroke="#3a2818" stroke-width="2"/>
  <path d="M286 296 V246 Q286 230 280 226 L276 228 V294 Z" fill="#5a3e26"/>
  <path d="M150 210 l6 14 l-4 10 M340 230 l-5 12 l3 14 M198 260 l4 10" stroke="#8a6440" stroke-width="1.4" fill="none"/>
  ${tower(120, 296, 48, 140)}${tower(392, 296, 48, 140)}${tower(256, 196, 40, 40)}
  <!-- standing palms beside the fortress -->
  ${featherPalm(r, { base: [60, 300], top: [60, 190], bend: 0, scale: 0.55, fronds: fr, dates: 6 })}
  ${featherPalm(r, { base: [452, 300], top: [452, 196], bend: 0, scale: 0.55, fronds: fr, dates: 6 })}
  <!-- the cut grove in front -->
  ${[[120, 360, 22, 7], [200, 352, 16, 6], [330, 356, 20, 6], [410, 364, 24, 7], [70, 420, 30, 10], [256, 410, 26, 9], [440, 430, 32, 10], [100, 494, 40, 13], [420, 500, 42, 13]].map(([x, y, h, w]) => stump(x, y, h, w)).join('')}
  <!-- a felled trunk lying on the ground with its dry fronds -->
  <g transform="rotate(-4 250 470)">
    <rect x="170" y="462" width="160" height="16" rx="4" fill="url(#trunk)"/>
    ${Array.from({ length: 13 }, (_, i) => `<path d="M${176 + i * 12} 462 Q${180 + i * 12} 470 ${176 + i * 12} 478" stroke="#3a2414" stroke-opacity="0.6" stroke-width="1.4" fill="none"/>`).join('')}
    <ellipse cx="170" cy="470" rx="5" ry="8" fill="#e2c49a"/>
    ${[-22, -6, 10].map((a) => `<path d="M330 470 q34 ${a * 0.3} 70 ${a}" stroke="#a08a4e" stroke-width="2.4" fill="none"/>${Array.from({ length: 9 }, (_, j) => { const x = 338 + j * 7, y = 470 + a * (j + 1) / 11; return `<path d="M${x} ${y} l7 -6 M${x} ${y} l7 6" stroke="#b49a5a" stroke-width="1.4"/>`; }).join('')}`).join('')}
  </g>
  ${Array.from({ length: 50 }, () => `<circle cx="${(r() * S).toFixed(0)}" cy="${(320 + r() * 200).toFixed(0)}" r="${(0.8 + r() * 1.4).toFixed(1)}" fill="#b8925e" fill-opacity="0.6"/>`).join('')}
`, { sky: ['#a8c8dc', '#dcd8c0', '#f2dcae'], lattice: false, defs: `
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>` });
