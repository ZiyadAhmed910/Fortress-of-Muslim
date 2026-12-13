import { frame, glow, rng, cloud, bush, featherPalm, meadow, S, C } from './common.mjs';
// 55 Ar-Rahman: two gardens side by side, each with fruit trees, palms and a flowing spring (55:46-52).
const r = rng(550);
const fr = [[195, 64, 22], [225, 70, 12], [258, 60, 2], [290, 60, 2], [322, 70, 12], [352, 64, 22], [174, 50, 30], [8, 50, 30]];
const spring = (x, top) => `<path d="M${x - 10} ${top} Q${x - 18} ${top + 60} ${x - 34} ${top + 120} Q${x - 48} ${top + 170} ${x - 60} 540 H${x + 60} Q${x + 48} ${top + 170} ${x + 34} ${top + 120} Q${x + 18} ${top + 60} ${x + 10} ${top} Z" fill="url(#water)"/>
  <g stroke="#f2fbff" stroke-opacity="0.6" stroke-width="1.3" fill="none">${Array.from({ length: 8 }, (_, i) => { const y = top + 20 + i * 24; const w = 6 + i * 5; return `<path d="M${x - w / 2 + (i % 2) * 6} ${y} q${w / 4} -3 ${w / 2} 0"/>`; }).join('')}</g>
  <ellipse cx="${x}" cy="${top}" rx="20" ry="7" fill="#9ad0ea"/><path d="M${x - 6} ${top} Q${x} ${top - 22} ${x + 6} ${top}" stroke="#e8f8ff" stroke-width="2.4" fill="none"/>
  <path d="M${x - 2} ${top - 4} Q${x - 10} ${top - 16} ${x - 14} ${top - 4} M${x + 2} ${top - 4} Q${x + 10} ${top - 16} ${x + 14} ${top - 4}" stroke="#e8f8ff" stroke-opacity="0.8" stroke-width="1.4" fill="none"/>`;
export default () => frame(`
  ${cloud(120, 70, 180, '#ffffff', 0.6)}${cloud(400, 60, 160, '#ffffff', 0.55)}
  <path d="M-20 260 Q120 236 256 250 Q400 236 532 256 V532 H-20 Z" fill="#8ac868"/>
  <!-- a pale stone path between the two gardens -->
  <path d="M${C - 8} 250 L${C - 34} 540 H${C + 34} L${C + 8} 250 Z" fill="#efe2c4"/>
  <g stroke="#c8b48a" stroke-opacity="0.7">${Array.from({ length: 10 }, (_, i) => { const t = i / 9; const y = 256 + t * t * 270; const w = 8 + t * 26; return `<line x1="${C - w}" y1="${y.toFixed(0)}" x2="${C + w}" y2="${y.toFixed(0)}"/>`; }).join('')}</g>
  ${Array.from({ length: 8 }, (_, i) => { const t = (i + 1) / 9; const y = 256 + t * t * 270; const s = 3 + t * 7; return [-1, 1].map((sd) => `<circle cx="${(C + sd * (12 + t * 32)).toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="#3a7a3e"/><circle cx="${(C + sd * (12 + t * 32) - s * 0.3).toFixed(0)}" cy="${(y - s * 0.3).toFixed(0)}" r="${(s * 0.5).toFixed(1)}" fill="#f2a0b8"/>`).join(''); }).join('')}
  <!-- left garden -->
  ${spring(128, 290)}
  ${[[40, 300, 0.6, '#e8503a'], [200, 296, 0.55, '#f0b840'], [30, 380, 0.85, '#e8503a'], [210, 390, 0.8, '#9a4ab8']].map(([x, y, s, f]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: f })).join('')}
  ${featherPalm(r, { base: [86, 470], top: [76, 230], bend: 8, scale: 0.85, fronds: fr, dates: 10 })}
  <!-- right garden -->
  ${spring(384, 290)}
  ${[[310, 296, 0.55, '#f08a30'], [470, 300, 0.6, '#e8503a'], [300, 390, 0.8, '#f4d040'], [480, 380, 0.85, '#e8503a']].map(([x, y, s, f]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: f })).join('')}
  ${featherPalm(r, { base: [430, 470], top: [440, 230], bend: -8, scale: 0.85, fronds: fr, dates: 10 })}
  ${meadow(r, { y0: 440, y1: 530, n: 60, flowers: 30, x1: 60 })}${meadow(r, { y0: 440, y1: 530, n: 60, flowers: 30, x0: 176, x1: 220 })}${meadow(r, { y0: 440, y1: 530, n: 60, flowers: 30, x0: 292, x1: 336 })}${meadow(r, { y0: 440, y1: 530, n: 60, flowers: 30, x0: 450 })}
`, { sky: ['#7ab8e0', '#b8dcec', '#eef2dc'], lattice: false, defs: `
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8acae8"/><stop offset="1" stop-color="#3a8ab4"/></linearGradient>` });
