import { frame, glow, rng, ridgePath, S, C } from './common.mjs';
// 41 Fussilat: the sky in seven layers, the nearest set with lamps, arching over an earth fixed with mountains (41:10-12).
const r = rng(410);
const cols = ['#081030', '#0e1a44', '#14265a', '#1c3470', '#284886', '#3a5e9c', '#5a7cb2'];
export default () => frame(`
  ${cols.map((c, i) => { const R = 560 - i * 52; return `<circle cx="${C}" cy="470" r="${R}" fill="${c}"/><circle cx="${C}" cy="470" r="${R}" fill="none" stroke="#c8d8ff" stroke-opacity="0.18" stroke-width="1.2"/>`; }).join('')}
  ${Array.from({ length: 120 }, () => { const a = Math.PI * (1 + r()); const R = 250 + r() * 300; const x = C + Math.cos(a) * R, y = 470 + Math.sin(a) * R; return y < 380 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 0.9).toFixed(1)}" fill="#fff" fill-opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>` : ''; }).join('')}
  <!-- the nearest sky adorned with lamps -->
  ${Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.08 + i * 0.084); const R = 262; const x = C + Math.cos(a) * R, y = 470 + Math.sin(a) * R; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="url(#lamp)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#fff6d8"/>`; }).join('')}
  <circle cx="${C}" cy="470" r="210" fill="url(#dawn)"/>
  <!-- mountains and the earth -->
  <path d="M-20 380 L40 330 L80 350 L140 280 L190 330 L230 300 L270 340 L320 270 L380 330 L420 310 L470 350 L532 320 V532 H-20 Z" fill="#4a5a6a"/>
  <path d="M140 280 L160 300 L150 302 L140 292 L130 300 Z M320 270 L340 290 L330 292 L320 282 L308 292 Z" fill="#e8eef4" fill-opacity="0.7"/>
  <path d="M-20 400 L60 360 L120 380 L200 340 L260 380 L330 350 L400 390 L460 360 L532 380 V532 H-20 Z" fill="#3a4a4a"/>
  <path d="${ridgePath(430, [[10, 0.02], [4, 0.07]], 5)}" fill="#3a5a3a"/>
  <path d="${ridgePath(470, [[8, 0.015], [3, 0.06]], 9)}" fill="#2c4a2e"/>
  ${Array.from({ length: 30 }, () => { const x = r() * 540, y = 440 + r() * 70; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + r() * 4).toFixed(1)}" fill="#244026"/>`; }).join('')}
`, { sky: ['#081030', '#081030', '#081030'], lattice: false, defs: `
  ${glow('lamp', 0.5, 0.5, 0.5, '#ffe6a8', 0.75)}
  ${glow('dawn', 0.5, 0.5, 0.5, '#ffd8a0', 0.35)}` });
