import { frame, glow, rng, archPath, S, C } from './common.mjs';
// 42 Ash-Shura: a circle of cushions around a low brass lamp on a carpet in a courtyard at dusk, a place to sit and consult.
const r = rng(420);
const CX = C, CY = 400, RX = 170, RY = 64;
const cushions = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + 0.3; return [CX + Math.cos(a) * RX, CY + Math.sin(a) * RY, Math.sin(a)]; }).sort((a, b) => a[1] - b[1]);
const cushion = ([x, y, d], i) => { const s = 0.8 + (d + 1) * 0.22; const w = 66 * s, h = 30 * s; const col = ['#8a2a34', '#1e5a4a', '#c9a24a', '#2a3e78'][i % 4]; return `<ellipse cx="${x.toFixed(1)}" cy="${(y + h * 0.5).toFixed(1)}" rx="${(w * 0.55).toFixed(1)}" ry="${(h * 0.35).toFixed(1)}" fill="#000" fill-opacity="0.25"/><rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h * 0.45).toFixed(1)}" fill="${col}"/><rect x="${(x - w / 2 + 3).toFixed(1)}" y="${(y - h / 2 + 2).toFixed(1)}" width="${(w - 6).toFixed(1)}" height="${(h * 0.35).toFixed(1)}" rx="${(h * 0.2).toFixed(1)}" fill="#fff" fill-opacity="0.18"/><line x1="${(x - w / 2 + 4).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + w / 2 - 4).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#e8c070" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="2 3"/>`; };
export default () => frame(`
  ${Array.from({ length: 30 }, () => `<circle cx="${(r() * S).toFixed(0)}" cy="${(r() * 120).toFixed(0)}" r="${(0.4 + r() * 0.8).toFixed(1)}" fill="#fff" fill-opacity="0.6"/>`).join('')}
  <!-- arcade around the courtyard -->
  <rect x="-20" y="130" width="552" height="200" fill="#c8a880"/>
  ${[30, 118, 206, 294, 382, 470].map((x) => `<path d="${archPath(x - 34, x + 34, 300, 200, 160)}" fill="#3a2a30"/><path d="${archPath(x - 34, x + 34, 300, 200, 160)}" fill="none" stroke="#e8d0a0" stroke-width="3"/><circle cx="${x}" cy="240" r="30" fill="url(#arch)"/>`).join('')}
  <rect x="-20" y="124" width="552" height="10" fill="#e0c8a0"/>
  ${Array.from({ length: 12 }, (_, i) => `<rect x="${-10 + i * 46}" y="134" width="14" height="10" fill="#a88a64"/>`).join('')}
  <!-- tiled floor -->
  <path d="M-20 300 H532 V532 H-20 Z" fill="url(#floor)"/>
  <g stroke="#8a7050" stroke-opacity="0.35">${Array.from({ length: 7 }, (_, i) => `<line x1="-20" y1="${310 + i * i * 5}" x2="532" y2="${310 + i * i * 5}"/>`).join('')}${Array.from({ length: 15 }, (_, i) => `<line x1="${C + (i - 7) * 20}" y1="300" x2="${C + (i - 7) * 90}" y2="532"/>`).join('')}</g>
  <!-- the carpet -->
  <ellipse cx="${CX}" cy="${CY}" rx="${RX + 40}" ry="${RY + 20}" fill="#7a1e2a"/>
  <ellipse cx="${CX}" cy="${CY}" rx="${RX + 30}" ry="${RY + 14}" fill="none" stroke="#e8c070" stroke-width="2"/>
  <ellipse cx="${CX}" cy="${CY}" rx="${RX - 30}" ry="${RY - 14}" fill="#5a1420"/>
  <ellipse cx="${CX}" cy="${CY}" rx="${RX - 40}" ry="${RY - 20}" fill="none" stroke="#e8c070" stroke-opacity="0.6" stroke-width="1.4" stroke-dasharray="4 4"/>
  <ellipse cx="${CX}" cy="${CY}" rx="200" ry="90" fill="url(#lampGlow)"/>
  ${cushions.filter(([, , d]) => d < 0).map(cushion).join('')}
  <!-- the lamp on a low brass tray -->
  <ellipse cx="${CX}" cy="${CY + 6}" rx="30" ry="9" fill="#a88038"/><ellipse cx="${CX}" cy="${CY + 3}" rx="30" ry="9" fill="#d8b058"/>
  <path d="M${CX - 9} ${CY} Q${CX - 12} ${CY - 26} ${CX} ${CY - 34} Q${CX + 12} ${CY - 26} ${CX + 9} ${CY} Z" fill="#c9a24a"/>
  <g fill="#ffe6a8">${[-4, 0, 4].map((dx) => `<circle cx="${CX + dx}" cy="${CY - 16}" r="1.4"/>`).join('')}</g>
  <path d="M${CX} ${CY - 34} L${CX} ${CY - 44}" stroke="#c9a24a" stroke-width="2"/>
  <circle cx="${CX}" cy="${CY - 18}" r="50" fill="url(#flame)"/>
  ${cushions.filter(([, , d]) => d >= 0).map((c, i) => cushion(c, i + 1)).join('')}
  <!-- potted plants at the edges -->
  ${[[30, 470], [482, 470]].map(([x, y]) => `<path d="M${x - 18} ${y} L${x + 18} ${y} L${x + 12} ${y + 34} L${x - 12} ${y + 34} Z" fill="#b86a3a"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${x} ${y} Q${x + (i - 4) * 9} ${y - 30} ${x + (i - 4) * 14} ${y - 50 + Math.abs(i - 4) * 6}" stroke="#3a7a40" stroke-width="3" fill="none"/>`).join('')}`).join('')}
`, { sky: ['#1a1a40', '#4a3a6a', '#d88a6a'], lattice: false, defs: `
  ${glow('arch', 0.5, 0.5, 0.5, '#ffc870', 0.25)}
  ${glow('lampGlow', 0.5, 0.5, 0.5, '#ffd890', 0.35)}
  ${glow('flame', 0.5, 0.5, 0.5, '#fff0c0', 0.75)}
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b89a74"/><stop offset="1" stop-color="#8a6e4e"/></linearGradient>` });
