import { frame, glow, rng, S, C } from './common.mjs';
// 67 Al-Mulk: seven skies in layers, one above another, over the curve of the earth;
// the nearest sky adorned with lamps of stars (67:3-5).
const r = rng(670);
const CY = 900;          // centre of the arcs, far below the picture
const R0 = 560;          // earth's surface radius
const bands = [80, 132, 180, 226, 270, 312, 352];   // outer edge of each sky above the earth
const tones = ['#2c4a8a', '#26407c', '#22386e', '#1e3062', '#1a2856', '#16204a', '#121a3e'];
export default () => frame(`
  ${bands.slice().reverse().map((b, i) => { const k = 6 - i; return `<circle cx="${C}" cy="${CY}" r="${R0 + b}" fill="${tones[k]}"/>`; }).join('')}
  ${bands.map((b, k) => `<circle cx="${C}" cy="${CY}" r="${R0 + b}" fill="none" stroke="#a8c4f0" stroke-opacity="${(0.5 - k * 0.05).toFixed(2)}" stroke-width="1.6"/>`).join('')}
  <!-- lamps of stars in the nearest sky -->
  ${Array.from({ length: 70 }, () => { const a = -Math.PI / 2 + (r() - 0.5) * 1.6; const rr = R0 + 10 + r() * 64; const x = C + Math.cos(a) * rr, y = CY + Math.sin(a) * rr; const s = 0.6 + r() * 1.6; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="#fff6dc" fill-opacity="${(0.6 + r() * 0.4).toFixed(2)}"/>${s > 1.8 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s * 4).toFixed(1)}" fill="url(#lamp)"/>` : ''}`; }).join('')}
  <!-- fainter stars in the higher skies -->
  ${Array.from({ length: 50 }, () => { const a = -Math.PI / 2 + (r() - 0.5) * 2; const rr = R0 + 90 + r() * 300; const x = C + Math.cos(a) * rr, y = CY + Math.sin(a) * rr; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 0.6).toFixed(1)}" fill="#dfe8ff" fill-opacity="${(0.2 + r() * 0.3).toFixed(2)}"/>`; }).join('')}
  <!-- the earth -->
  <circle cx="${C}" cy="${CY}" r="${R0 + 6}" fill="url(#atmo)"/>
  <circle cx="${C}" cy="${CY}" r="${R0}" fill="url(#earth)"/>
  <clipPath id="globe"><circle cx="${C}" cy="${CY}" r="${R0}"/></clipPath>
  <g clip-path="url(#globe)">
    <path d="M20 380 Q70 352 130 362 Q170 344 200 370 Q190 400 150 410 Q130 440 90 432 Q50 450 20 420 Z" fill="#5a8a5a"/>
    <path d="M260 352 Q320 338 360 350 Q420 346 460 366 Q480 392 440 404 Q420 430 380 424 Q350 450 300 440 Q270 420 286 396 Q250 380 260 352 Z" fill="#6a9a5c"/>
    <path d="M300 372 Q340 364 370 378 Q360 396 330 398 Q306 392 300 372 Z" fill="#c8a868"/>
    <path d="M160 470 Q220 456 260 470 Q280 500 240 520 H150 Q130 494 160 470 Z" fill="#5a8a5a"/>
    ${[[120, 356, 60], [380, 344, 70], [220, 420, 80], [460, 440, 50]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="7" fill="#fff" fill-opacity="0.35"/>`).join('')}
    <circle cx="${C}" cy="${CY}" r="${R0}" fill="url(#shade)"/>
  </g>
`, { sky: ['#0e1434', '#0e1434', '#0e1434'], lattice: false, defs: `
  ${glow('lamp', 0.5, 0.5, 0.5, '#ffe8b0', 0.5)}
  <radialGradient id="atmo" cx="0.5" cy="0.5" r="0.5"><stop offset="0.97" stop-color="#9ad0ff" stop-opacity="0.8"/><stop offset="1" stop-color="#9ad0ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="shade" cx="0.5" cy="0.5" r="0.5"><stop offset="0.9" stop-color="#0a1a30" stop-opacity="0"/><stop offset="1" stop-color="#0a1a30" stop-opacity="0.4"/></radialGradient><radialGradient id="earth" cx="0.5" cy="0" r="0.6"><stop offset="0" stop-color="#3a7aa8"/><stop offset="1" stop-color="#1a3a5a"/></radialGradient>` });
