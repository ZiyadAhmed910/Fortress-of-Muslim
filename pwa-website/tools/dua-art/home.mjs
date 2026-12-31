import { archPath, frame, glow, grad, lantern, potted, rng, shadow, stars, S } from './parts.mjs';
// Leaving the home and coming back to it: a lit front door at dusk, up two steps.
const r = rng(10);
const brick = (x0, y0, x1, y1) => { let g = ''; for (let y = y0, row = 0; y < y1; y += 22, row += 1) for (let x = x0 - (row % 2) * 24; x < x1; x += 48) if (r() < 0.3) g += `<rect x="${x + 2}" y="${y + 2}" width="${24 + r() * 18}" height="16" rx="2" fill="${r() < 0.5 ? '#c79a70' : '#a97a55'}" fill-opacity="0.35"/>`; return g; };
const windowAt = (x) => `<path d="${archPath(x - 34, x + 34, 300, 222, 184)}" fill="#ffdf9a"/><path d="${archPath(x - 34, x + 34, 300, 222, 184)}" fill="url(#pane)"/>
  <path d="M${x} 190 V300 M${x - 34} 236 H${x + 34} M${x - 34} 268 H${x + 34}" stroke="#7a4d2b" stroke-width="4"/><path d="${archPath(x - 34, x + 34, 300, 222, 184)}" fill="none" stroke="#f0ddb8" stroke-width="9"/>
  <rect x="${x - 46}" y="300" width="92" height="11" rx="2" fill="#f0ddb8"/><rect x="${x - 46}" y="308" width="92" height="3" fill="#a98a62"/>`;
export default () => frame(`
  ${stars(r, 26, { y1: 60 })}
  <!-- the house front -->
  <rect y="64" width="${S}" height="370" fill="url(#wall)"/>${brick(0, 86, 512, 420)}
  <rect y="52" width="${S}" height="16" fill="#e2c499"/><rect y="64" width="${S}" height="5" fill="#8a6343" fill-opacity="0.5"/>
  ${Array.from({ length: 11 }, (_, i) => `<path d="M${-6 + i * 49} 52 V36 L${8 + i * 49} 24 L${22 + i * 49} 36 V52 Z" fill="#d6b588"/>`).join('')}
  ${windowAt(82)}${windowAt(430)}
  <!-- the doorway -->
  <circle cx="256" cy="300" r="190" fill="url(#doorlight)"/>
  <path d="${archPath(166, 346, 418, 236, 112)}" fill="#e9d2a8"/><path d="${archPath(166, 346, 418, 236, 112)}" fill="none" stroke="#b88f5f" stroke-width="3"/>
  <path d="${archPath(184, 328, 418, 244, 138)}" fill="#6a3f22"/><clipPath id="d"><path d="${archPath(184, 328, 418, 244, 138)}"/></clipPath>
  <g clip-path="url(#d)">
    <!-- the fanlight above, then two leaves -->
    <rect x="184" y="130" width="144" height="112" fill="#ffe3a4"/>${[-60, -36, -12, 12, 36, 60].map((a) => `<path d="M256 242 L${256 + Math.sin(a * Math.PI / 180) * 130} ${242 - Math.cos(a * Math.PI / 180) * 130}" stroke="#6a3f22" stroke-width="4"/>`).join('')}<path d="M216 242 A40 40 0 0 1 296 242" fill="none" stroke="#6a3f22" stroke-width="4"/>
    <rect x="184" y="240" width="144" height="9" fill="#5a341b"/><rect x="184" y="249" width="144" height="170" fill="url(#leaf)"/>
    ${[190, 260].map((x) => `<rect x="${x + 4}" y="262" width="54" height="62" rx="2" fill="#7f4d2a"/><rect x="${x + 9}" y="267" width="44" height="52" fill="none" stroke="#c08a50" stroke-width="2"/><path d="M${x + 31} 273 L${x + 47} 293 L${x + 31} 313 L${x + 15} 293 Z" fill="#a4683a" stroke="#c08a50" stroke-width="1.500"/><rect x="${x + 4}" y="336" width="54" height="70" rx="2" fill="#7f4d2a"/><rect x="${x + 9}" y="341" width="44" height="60" fill="none" stroke="#c08a50" stroke-width="2"/>`).join('')}
    <path d="M256 249 V418" stroke="#4a2a14" stroke-width="3"/>
  </g>
  ${[246, 266].map((x) => `<circle cx="${x}" cy="330" r="4" fill="#e6bd62"/><circle cx="${x}" cy="338" r="7" fill="none" stroke="#e6bd62" stroke-width="2.4"/>`).join('')}
  <path d="${archPath(184, 328, 418, 244, 138)}" fill="none" stroke="#8a5c36" stroke-width="5"/>
  <!-- lanterns on brackets, steps, plants, a mat -->
  ${[148, 364].map((x) => lantern(x, 214, 222, 0.8)).join('')}${[[148, 1], [364, -1]].map(([x]) => `<path d="M${x - 12} 214 H${x + 12}" stroke="#8a6a34" stroke-width="4" stroke-linecap="round"/>`).join('')}
  <rect y="434" width="${S}" height="90" fill="url(#ground)"/>
  <path d="M150 418 H362 V432 H150 Z" fill="#ecd9b6"/><path d="M150 428 H362 V436 H150 Z" fill="#a98a62"/><path d="M130 436 H382 V452 H130 Z" fill="#e2cba2"/><path d="M130 448 H382 V457 H130 Z" fill="#94754f"/>
  <path d="M190 457 H322 L366 520 H146 Z" fill="url(#spill)"/>
  <path d="M212 420 H300 L306 431 H206 Z" fill="#9c3f3c"/><path d="M216 423 H296 M211 428 H301" stroke="#e0b45c" stroke-width="1.4"/>
  ${shadow(118, 458, 34, 6)}${potted(r, 118, 458, 1.15)}${shadow(394, 458, 34, 6)}${potted(r, 394, 458, 1.15)}
`, { sky: ['#3a3a78', '#6a5590', '#c98a86'], lattice: false, defs: `
  ${glow('lampglow', 0.5, 0.5, 0.5, '#ffd98a', 0.75)}${glow('doorlight', 0.5, 0.5, 0.5, '#ffd48a', 0.45)}
  ${grad('wall', [[0, '#a88062'], [1, '#c39a74']])}${grad('leaf', [[0, '#96602f'], [0.5, '#a86e3c'], [1, '#8a5528']], [1, 0])}${grad('ground', [[0, '#8f7158'], [1, '#5d4638']])}
  ${grad('spill', [[0, '#ffe0a0', 0.5], [1, '#ffe0a0', 0]])}${grad('pane', [[0, '#fff2cc', 0.8], [1, '#f2ab58', 0.5]])}` });
