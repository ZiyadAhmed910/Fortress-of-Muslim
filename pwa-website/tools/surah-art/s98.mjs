import { frame, rng, S, archPath } from './common.mjs';
// 98 Al-Bayyinah: a messenger reciting purified scriptures (98:2): clean scrolls unrolled on
// a carved wooden lectern, in soft light before an arched niche.
const r = rng(980);
const lines = (x0, x1, y0, n, gap, c) => Array.from({ length: n }, (_, i) => { const y = y0 + i * gap; let d = `M${x1.toFixed(1)} ${y.toFixed(1)}`, x = x1; while (x > x0 + 4) { const w = 4 + r() * 12; d += ` q-${(w / 2).toFixed(1)} -${(1 + r() * 2.5).toFixed(1)} -${w.toFixed(1)} 0`; x -= w + 2 + r() * 3; d += ` m-${(2 + r() * 3).toFixed(1)} 0`; } return `<path d="${d}" stroke="${c}" stroke-width="1.3" fill="none" opacity="0.75"/>`; }).join('');
export default () => frame(`
  <!-- the wall with an arched niche lined in tile, and light from the left -->
  <rect width="${S}" height="${S}" fill="url(#wall9)"/>
  <path d="${archPath(126, 386, 400, 150, 54)}" fill="#3e6a62"/>
  <path d="${archPath(142, 370, 400, 160, 76)}" fill="url(#niche)"/>
  <path d="${archPath(126, 386, 400, 150, 54)}" fill="none" stroke="#d8b878" stroke-width="4"/>
  <path d="${archPath(134, 378, 400, 155, 65)}" fill="none" stroke="#e8d098" stroke-width="1.5" stroke-dasharray="2 6" opacity="0.8"/>
  <path d="M0 0 L240 0 L380 512 L0 512 Z" fill="url(#lightL)"/>
  <!-- the floor -->
  <rect y="430" width="${S}" height="82" fill="url(#fl9)"/>
  <rect y="428" width="${S}" height="4" fill="#8a5a34"/>
  <!-- the lectern: a carved stand with a sloping top -->
  <g transform="translate(256 0)">
    <path d="M-30 300 L-40 470 H40 L30 300 Z" fill="#6a4020"/>
    <path d="M-30 300 L-36 400 H-20 L-16 300 Z" fill="#8a5a30" opacity="0.6"/>
    ${[-16, -6, 4, 14].map((x) => `<path d="M${x} 312 L${x * 1.25} 456" stroke="#3e2410" stroke-width="2" opacity="0.6"/>`).join('')}
    <rect x="-34" y="308" width="68" height="6" fill="#5a3418"/><rect x="-38" y="452" width="76" height="8" fill="#5a3418"/>
    <rect x="-56" y="466" width="112" height="12" rx="3" fill="#5a3418"/>
    <!-- sloping desk top seen from the front and a little above -->
    <path d="M-150 292 L150 292 L128 236 L-128 236 Z" fill="#7a4a24"/>
    <path d="M-150 292 L150 292 V304 L-150 304 Z" fill="#5a3418"/>
    <path d="M-150 292 H150" stroke="#b07a44" stroke-width="2"/>
    <!-- the unrolled scroll, its two rolled ends resting at the sides -->
    <path d="M-104 244 L104 244 L118 286 L-118 286 Z" fill="url(#parch)"/>
    ${lines(-100, 100, 252, 6, 5.6, '#4a3a2a')}
    <path d="M-104 244 L-118 286" stroke="#c8a870" stroke-width="1.5"/><path d="M104 244 L118 286" stroke="#c8a870" stroke-width="1.5"/>
    ${[-1, 1].map((sd) => `<g transform="translate(${sd * 124} 264) rotate(${sd * -18})"><rect x="-10" y="-28" width="20" height="56" rx="10" fill="#efe0bc"/><rect x="-10" y="-28" width="7" height="56" rx="3.5" fill="#d8c498"/><ellipse cx="0" cy="-28" rx="10" ry="4" fill="#fff4dc"/><ellipse cx="0" cy="-28" rx="4" ry="1.8" fill="#c8a870"/><rect x="-3" y="-40" width="6" height="12" rx="2" fill="#8a5a30"/><rect x="-3" y="28" width="6" height="12" rx="2" fill="#8a5a30"/></g>`).join('')}
  </g>
  <!-- a second scroll, rolled and tied, standing in a holder beside the lectern -->
  <g transform="translate(418 430)">
    <path d="M-22 0 L-18 -40 H18 L22 0 Z" fill="#b8703e"/><path d="M-20 -40 H20" stroke="#e0a066" stroke-width="2"/>
    ${[[-8, -96, -6], [8, -88, 8]].map(([x, top, rot]) => `<g transform="rotate(${rot} ${x} -40)"><rect x="${x - 7}" y="${top}" width="14" height="${-40 - top}" rx="7" fill="#efe0bc"/><rect x="${x - 7}" y="${top + 20}" width="14" height="4" fill="#9a3a2a"/><ellipse cx="${x}" cy="${top}" rx="7" ry="3" fill="#fff4dc"/></g>`).join('')}
  </g>
  <!-- light settling on the scroll -->
  <ellipse cx="256" cy="262" rx="150" ry="60" fill="url(#halo9)"/>
  ${Array.from({ length: 30 }, () => { const x = 40 + r() * 240, y = 40 + r() * 360; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + r()).toFixed(1)}" fill="#fff6dc" opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="wall9" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e4cfa6"/><stop offset="1" stop-color="#b89a70"/></linearGradient>
  <linearGradient id="niche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e4a44"/><stop offset="1" stop-color="#2e5e56"/></linearGradient>
  <linearGradient id="lightL" x1="0" y1="0" x2="1" y2="0.25"><stop offset="0" stop-color="#fff6dc" stop-opacity="0.3"/><stop offset="0.5" stop-color="#fff6dc" stop-opacity="0.12"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>
  <linearGradient id="fl9" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a87648"/><stop offset="1" stop-color="#7a5030"/></linearGradient>
  <linearGradient id="parch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3dc"/><stop offset="1" stop-color="#ead8b0"/></linearGradient>
  <radialGradient id="halo9"><stop offset="0" stop-color="#fff6dc" stop-opacity="0.35"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>` });
