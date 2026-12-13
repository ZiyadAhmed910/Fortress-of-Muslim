import { frame, glow, rng, cloud, meadow, S, C } from './common.mjs';
// 45 Al-Jathiyah: night turning into day over a wide plain, with rain falling from a cloud and wind sweeping the grass (45:5).
const r = rng(450);
export default () => frame(`
  ${Array.from({ length: 50 }, () => { const x = r() * 220; return `<circle cx="${x.toFixed(1)}" cy="${(r() * 280).toFixed(1)}" r="${(0.4 + r() * 0.9).toFixed(1)}" fill="#fff" fill-opacity="${((1 - x / 220) * 0.8).toFixed(2)}"/>`; }).join('')}
  <path d="M74 70 A26 26 0 1 0 104 104 A20 20 0 1 1 74 70 Z" fill="#fff3d6"/>
  <circle cx="440" cy="250" r="130" fill="url(#sun)"/><circle cx="440" cy="250" r="30" fill="#fff2c4"/>
  <!-- the rain cloud in the middle -->
  ${cloud(250, 140, 280, '#5a6070', 0.9)}${cloud(210, 116, 200, '#6a7080', 0.85)}${cloud(300, 124, 190, '#4e5464', 0.85)}
  <g stroke="#dfe8f0" stroke-opacity="0.55" stroke-linecap="round">${Array.from({ length: 80 }, () => { const x = 160 + r() * 190, y = 150 + r() * 170; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 8).toFixed(0)}" y2="${(y + 18).toFixed(0)}" stroke-width="1"/>`; }).join('')}</g>
  <!-- wind -->
  <g stroke="#ffffff" stroke-linecap="round" fill="none">${Array.from({ length: 6 }, (_, i) => { const x = 20 + r() * 400, y = 290 + i * 10 + r() * 10, l = 50 + r() * 60; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(l / 2).toFixed(0)} -10 ${l.toFixed(0)} -2 q14 2 10 -10" stroke-opacity="${(0.25 + r() * 0.25).toFixed(2)}" stroke-width="1.6"/>`; }).join('')}</g>
  <!-- the plain -->
  <path d="M-20 340 Q130 324 256 334 Q400 324 532 340 V532 H-20 Z" fill="url(#plain)"/>
  <path d="M-20 340 Q130 324 256 334 Q400 324 532 340 V360 H-20 Z" fill="#c8d8a0" fill-opacity="0.15"/>
  <g stroke-linecap="round" fill="none">${Array.from({ length: 220 }, () => { const y = 344 + Math.pow(r(), 0.8) * 188; const k = (y - 340) / 192; const x = r() * 540 - 20; const h = 4 + k * 18; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(h * 0.5).toFixed(1)} ${(-h * 0.5).toFixed(1)} ${(h * 1.1).toFixed(1)} ${(-h * 0.6).toFixed(1)}" stroke="${['#5d9a4e', '#3f7d3c', '#7ab05e', '#8ab86a'][Math.floor(r() * 4)]}" stroke-width="${(0.7 + k * 1.6).toFixed(1)}"/>`; }).join('')}</g>
  ${Array.from({ length: 6 }, () => { const x = 170 + r() * 170, y = 360 + r() * 140; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(10 + r() * 16).toFixed(0)}" ry="3" fill="#a8c8d8" fill-opacity="0.45"/>`; }).join('')}
`, { sky: ['#0a1430', '#3a5a8a', '#f0c890'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#fff0c0', 0.7)}
  <linearGradient id="plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a8a48"/><stop offset="1" stop-color="#2c5a2e"/></linearGradient>` });
