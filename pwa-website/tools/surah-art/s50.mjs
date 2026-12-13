import { frame, glow, rng, cloud, bush, featherPalm, meadow, S, C } from './common.mjs';
// 50 Qaf: tall date palms with clusters layered one over another, and blessed rain falling on the gardens (50:9-10).
const r = rng(500);
const fr = [[195, 80, 26], [222, 88, 16], [258, 74, 4], [292, 74, 4], [322, 88, 16], [350, 80, 26], [172, 64, 36], [8, 64, 36]];
export default () => frame(`
  ${cloud(120, 70, 260, '#6a7488', 0.85)}${cloud(380, 60, 240, '#5e6880', 0.85)}${cloud(260, 96, 220, '#7a8496', 0.8)}
  <g stroke="#e8f0f6" stroke-opacity="0.5" stroke-linecap="round">${Array.from({ length: 150 }, () => { const x = r() * 560 - 20, y = 90 + r() * 420; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 4).toFixed(0)}" y2="${(y + 14).toFixed(0)}" stroke-width="1"/>`; }).join('')}</g>
  <circle cx="420" cy="200" r="140" fill="url(#breakLight)"/>
  <path d="M-20 360 Q120 340 256 352 Q400 340 532 356 V532 H-20 Z" fill="#4a8a46"/>
  ${[[40, 380, 0.7], [140, 372, 0.6], [370, 372, 0.6], [470, 380, 0.7]].map(([x, y, s]) => bush(x, y, s, { leaf: ['#2c6a34', '#3a8040', '#4c964a'], fruit: '#e05a3a' })).join('')}
  ${featherPalm(r, { base: [96, 500], top: [120, 150], bend: 14, fronds: fr, dates: 22, scale: 0.95 })}
  ${featherPalm(r, { base: [256, 520], top: [250, 96], bend: -8, fronds: fr, dates: 26, scale: 1.05 })}
  ${featherPalm(r, { base: [420, 500], top: [398, 160], bend: -14, fronds: fr, dates: 22, scale: 0.95 })}
  <path d="M-20 440 Q130 420 256 436 Q400 420 532 440 V532 H-20 Z" fill="url(#garden)"/>
  ${meadow(r, { y0: 440, y1: 530, n: 120, flowers: 40 })}
  ${[[180, 480, 40], [350, 500, 34]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="5" fill="#a8c8d8" fill-opacity="0.55"/><ellipse cx="${x - 8}" cy="${y}" rx="6" ry="1.6" fill="none" stroke="#fff" stroke-opacity="0.7"/>`).join('')}
`, { sky: ['#5a6478', '#8a96a8', '#d8d8c8'], lattice: false, defs: `
  ${glow('breakLight', 0.5, 0.5, 0.5, '#fff4d0', 0.4)}
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3c24"/><stop offset="1" stop-color="#8a6640"/></linearGradient>
  <linearGradient id="garden" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a8a44"/><stop offset="1" stop-color="#2a5a2e"/></linearGradient>` });
