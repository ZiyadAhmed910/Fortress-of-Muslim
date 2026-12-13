import { frame, rng, S, ridgePath, bush } from './common.mjs';
// 106 Quraysh: "their journeys of winter and summer" (106:2) — one caravan road winding from
// warm golden desert on the left into cool green winter hills on the right, with milestones,
// a wayside well and rest shelter. No people or animals.
const r = rng(1060);
// road centreline from bottom-centre to the horizon at the middle
const road = (t) => { const y = 520 - t * 230, w = 70 * (1 - t) + 3; const x = 256 + Math.sin(t * 5.2) * 90 * (1 - t) ** 1.2; return [x, y, w]; };
const N = 40, L = [], R = [];
for (let i = 0; i <= N; i++) { const [x, y, w] = road(i / N); L.push([x - w / 2, y]); R.push([x + w / 2, y]); }
const roadPath = `M${L.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} L${R.reverse().map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`;
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#skL106)"/>
  <rect width="${S}" height="${S}" fill="url(#skR106)" mask="url(#half106)"/>
  <circle cx="110" cy="130" r="120" fill="url(#sun106)"/><circle cx="110" cy="130" r="22" fill="#fff6d8"/>
  <!-- winter clouds and light rain on the right -->
  ${Array.from({ length: 10 }, () => { const x = 300 + r() * 260, y = 60 + r() * 80, rx = 40 + r() * 50; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx * 0.35).toFixed(1)}" fill="${r() < 0.5 ? '#8a98a8' : '#a8b4c0'}" opacity="0.7" filter="url(#bl106)"/>`; }).join('')}
  ${Array.from({ length: 50 }, () => { const x = 330 + r() * 200, y = 110 + r() * 150; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l-3 12" stroke="#d8e4ee" stroke-width="0.9" opacity="0.45"/>`; }).join('')}
  <!-- far ranges: tan on the left, blue-green on the right -->
  <path d="${ridgePath(250, [[16, 0.012], [6, 0.05]], 3, 6)} V540 H-20 Z" fill="url(#far106)"/>
  <path d="${ridgePath(272, [[12, 0.016], [5, 0.06]], 9, 6)} V540 H-20 Z" fill="url(#mid106)"/>
  <!-- ground: dunes blending into green fields -->
  <path d="M-20 286 Q256 276 532 290 V540 H-20 Z" fill="url(#gnd106)"/>
  <g mask="url(#left106)">
  ${[[300, 60, 0.0], [326, 80, 0.3], [360, 100, 0.55], [404, 120, 0.75], [458, 140, 1]].map(([y, a, k], i) => { const cx = [30, 120, 10, 90, 40][i]; return `<path d="M-40 ${y + 30} Q${cx - 60} ${y + 4} ${cx} ${y - 24 - 14 * k} Q${cx + 90} ${y + 6} ${cx + 320} ${y + 50} L${cx + 320} 540 L-40 540 Z" fill="${['#e8bc7c', '#e4b474', '#deac6c', '#d8a464', '#d29c5c'][i]}"/><path d="M${cx} ${y - 24 - 14 * k} Q${cx + 90} ${y + 6} ${cx + 320} ${y + 50} L${cx + 320} ${y + 80} Q${cx + 30} ${y + 40} ${cx} ${y - 24 - 14 * k} Z" fill="#a87440" opacity="0.4"/><path d="M${cx - 60} ${y + 4} Q${cx - 20} ${y - 8 - 6 * k} ${cx} ${y - 24 - 14 * k}" stroke="#fae4b0" stroke-width="${1.2 + k}" fill="none" opacity="0.7"/>`; }).join('')}
  ${Array.from({ length: 24 }, (_, i) => { const y = 310 + i * 9 + (i * i) * 0.12; return `<path d="M${(r() * 120 - 20).toFixed(1)} ${y.toFixed(1)} q20 -3 40 0 t40 0" stroke="#b88450" stroke-width="0.8" fill="none" opacity="0.35"/>`; }).join('')}
  </g>
  <!-- green field strips and hedges on the right -->
  <g mask="url(#half106)">${Array.from({ length: 7 }, (_, i) => { const y = 296 + i * 30 + i * i * 3.2; return `<path d="M200 ${y} Q380 ${y - 6} 540 ${y + 4}" stroke="${i % 2 ? '#4a7a3a' : '#6a9448'}" stroke-width="${3 + i * 1.6}" fill="none" opacity="0.6"/>`; }).join('')}</g>
  ${(() => { const t = []; for (let i = 0; i < 30; i++) { const y = 292 + Math.pow(r(), 1.3) * 200, k = 0.25 + (y - 292) / 200 * 0.9; const x = 330 + r() * 200; t.push([x, y, k]); } t.sort((a, b) => a[1] - b[1]); return t.map(([x, y, k]) => bush(x, y, k * 0.6, { leaf: ['#2e5a32', '#3e6e3c', '#5a8a48'] })).join(''); })()}
  <!-- a few desert shrubs and stones on the left -->
  ${Array.from({ length: 14 }, () => { const y = 300 + Math.pow(r(), 1.2) * 190, k = 0.3 + (y - 300) / 190, x = r() * 200; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(9 * k).toFixed(1)}" ry="${(2.2 * k).toFixed(1)}" fill="#8a5a2c" opacity="0.35"/>` + Array.from({ length: 9 }, (_, j) => { const a = -1.2 + j * 0.3; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(Math.sin(a) * 4 * k).toFixed(1)} ${(-6 * k).toFixed(1)} ${(Math.sin(a) * 10 * k).toFixed(1)} ${(-Math.cos(a) * 10 * k).toFixed(1)}" stroke="${j % 2 ? '#9a8a48' : '#b8a458'}" stroke-width="${(1.1 * k).toFixed(1)}" fill="none"/>`; }).join(''); }).join('')}
  <!-- the road -->
  <path d="${roadPath}" fill="url(#road106)"/>
  ${Array.from({ length: 16 }, (_, i) => { const t = i / 16 + 0.01; const [x, y, w] = road(t); return `<path d="M${(x - w * 0.3).toFixed(1)} ${y.toFixed(1)} h${(w * 0.12).toFixed(1)} M${(x + w * 0.15).toFixed(1)} ${(y + 1).toFixed(1)} h${(w * 0.1).toFixed(1)}" stroke="#8a6440" stroke-width="${(1 + (1 - t) * 2).toFixed(1)}" opacity="0.5"/>`; }).join('')}
  <!-- milestones along the road -->
  ${[0.12, 0.3, 0.48, 0.66, 0.8].map((t) => { const [x, y, w] = road(t), k = 1 - t; const sx = x + w / 2 + 6 * k; return `<path d="M${sx.toFixed(1)} ${y.toFixed(1)} v${(-16 * k).toFixed(1)} q${(4 * k).toFixed(1)} ${(-4 * k).toFixed(1)} ${(8 * k).toFixed(1)} 0 v${(16 * k).toFixed(1)} Z" fill="#d8ccb4"/><path d="M${(sx + 8 * k).toFixed(1)} ${y.toFixed(1)} v${(-16 * k).toFixed(1)}" stroke="#8a7a64" stroke-width="${(1.4 * k).toFixed(1)}"/>`; }).join('')}
  <!-- a wayside well and shade shelter where desert meets green -->
  <g>
    <ellipse cx="160" cy="412" rx="60" ry="9" fill="#5a3e22" opacity="0.35"/>
    <path d="M120 408 V372 M200 408 V372" stroke="#6a4a2c" stroke-width="4"/>
    <path d="M110 374 L210 374 L200 362 L120 362 Z" fill="#c8a070"/><path d="M110 374 L210 374" stroke="#8a6440" stroke-width="2"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${122 + i * 9} 362 L${116 + i * 10} 374" stroke="#a07a4c" stroke-width="1"/>`).join('')}
    <ellipse cx="164" cy="402" rx="20" ry="6" fill="#8a7a66"/><path d="M144 402 V390 A20 6 0 0 1 184 390 V402 A20 6 0 0 1 144 402 Z" fill="#b8a88e"/><ellipse cx="164" cy="390" rx="20" ry="6" fill="#d0c2a8"/><ellipse cx="164" cy="390" rx="15" ry="4" fill="#3a4a54"/>
    ${[148, 156, 168, 178].map((x, i) => `<path d="M${x} ${402 - (i % 2) * 2} v-10" stroke="#9a8a72" stroke-width="0.8"/>`).join('')}
    <path d="M140 390 V380 M188 390 V380 M136 380 H192" stroke="#6a4a2c" stroke-width="2.4"/><path d="M164 380 V392" stroke="#8a6a44" stroke-width="1"/>
  </g>
  <rect width="${S}" height="${S}" fill="url(#vig106)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="skL106" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7aa0c8"/><stop offset="0.6" stop-color="#f4d8a8"/><stop offset="1" stop-color="#f8e0b0"/></linearGradient>
  <linearGradient id="skR106" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7a8e"/><stop offset="0.6" stop-color="#b8c4cc"/><stop offset="1" stop-color="#d0d8dc"/></linearGradient>
  <linearGradient id="hg106" x1="0" y1="0" x2="1" y2="0"><stop offset="0.38" stop-color="#000"/><stop offset="0.72" stop-color="#fff"/></linearGradient>
  <linearGradient id="hgL106" x1="0" y1="0" x2="1" y2="0"><stop offset="0.42" stop-color="#fff"/><stop offset="0.62" stop-color="#000"/></linearGradient>
  <mask id="left106"><rect width="${S}" height="${S}" fill="url(#hgL106)"/></mask>
  <mask id="half106"><rect width="${S}" height="${S}" fill="url(#hg106)"/></mask>
  <radialGradient id="sun106" cx="110" cy="130" r="120" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2c8" stop-opacity="0.9"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
  <linearGradient id="far106" x1="0" y1="0" x2="1" y2="0"><stop offset="0.3" stop-color="#c8a48a"/><stop offset="0.75" stop-color="#7a90a0"/></linearGradient>
  <linearGradient id="mid106" x1="0" y1="0" x2="1" y2="0"><stop offset="0.3" stop-color="#b8885a"/><stop offset="0.75" stop-color="#5a7a5a"/></linearGradient>
  <linearGradient id="gnd106" x1="0" y1="0" x2="1" y2="0"><stop offset="0.3" stop-color="#e0b070"/><stop offset="0.62" stop-color="#a8a060"/><stop offset="0.8" stop-color="#6a9a4a"/></linearGradient>
  <linearGradient id="road106" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8c4a0"/><stop offset="1" stop-color="#b8986c"/></linearGradient>
  <filter id="bl106" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
  <radialGradient id="vig106" cx="0.5" cy="0.5" r="0.7"><stop offset="0.65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></radialGradient>` });
