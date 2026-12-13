import { frame, glow, rng, S, C } from './common.mjs';
// 37 As-Saffat: rows upon rows of lights ranked in order across the night sky, above quiet dunes.
const r = rng(370);
export default () => frame(`
  ${Array.from({ length: 70 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 330).toFixed(1)}" r="${(0.3 + r() * 0.8).toFixed(1)}" fill="#fff" fill-opacity="${(0.2 + r() * 0.4).toFixed(2)}"/>`).join('')}
  <path d="M-20 120 Q200 200 532 60 L532 130 Q200 270 -20 200 Z" fill="#8a7ab8" fill-opacity="0.12"/>
  <ellipse cx="${C}" cy="330" rx="320" ry="90" fill="url(#horizon)"/>
  <!-- ranks of light: curved rows, nearer rows higher, wider and brighter -->
  ${Array.from({ length: 9 }, (_, k) => { const t = k / 8; const y = 300 - t * 250; const w = 120 + t * 330; const sag = 10 + t * 40; const n = 9 + k * 2; const s0 = 1.2 + t * 3.2; return Array.from({ length: n }, (_, i) => { const u = i / (n - 1) - 0.5; const x = C + u * w * 2; const yy = y + sag * (1 - 4 * u * u) * -1 + sag; const s = s0 * (0.7 + r() * 0.6); return `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${(s * 3.4).toFixed(1)}" fill="url(#lg)"/><circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${s.toFixed(1)}" fill="#fff8e4"/>`; }).join(''); }).join('')}
  <!-- dunes -->
  <path d="M-20 360 Q80 330 170 352 Q260 374 340 344 Q430 314 532 346 V532 H-20 Z" fill="#3a2c40"/>
  <path d="M-20 410 Q120 370 230 396 Q330 420 420 388 Q480 370 532 384 V532 H-20 Z" fill="#2c2034"/>
  <path d="M-20 410 Q120 370 230 396" stroke="#7a6080" stroke-opacity="0.5" stroke-width="2" fill="none"/>
  <path d="M-20 470 Q160 430 300 460 Q420 486 532 452 V532 H-20 Z" fill="#1e1626"/>
  <path d="M300 460 Q420 486 532 452" stroke="#6a5070" stroke-opacity="0.5" stroke-width="2" fill="none"/>
  <g stroke="#5a4460" stroke-opacity="0.4" fill="none">${Array.from({ length: 12 }, (_, i) => `<path d="M${20 + i * 40} ${490 + (i % 3) * 8} q12 -4 24 0"/>`).join('')}</g>
`, { sky: ['#040818', '#0e1438', '#2e2a54'], lattice: false, defs: `
  ${glow('lg', 0.5, 0.5, 0.5, '#ffe6a8', 0.55)}
  ${glow('horizon', 0.5, 0.5, 0.5, '#6a5a9a', 0.35)}` });
