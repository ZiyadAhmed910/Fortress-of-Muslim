import { frame, glow, rng, cloud, archPath, featherPalm, meadow, S, C } from './common.mjs';
// 23 Al-Mu'minun: a mosque at dawn, the first light in its windows, the morning star still in the sky.
const r = rng(230);
const FR = [[200, 110, 40], [230, 100, 30], [260, 90, 20], [300, 100, 25], [330, 110, 40], [-10, 110, 50], [160, 110, 60], [20, 100, 60]];
const minaret = (x, base, h, w) => `
  <rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="url(#wallL)"/>
  ${[0.4, 0.75].map((k) => `<rect x="${x - w / 2 - 4}" y="${base - h * k}" width="${w + 8}" height="5" fill="#4a3e5e"/><rect x="${x - w / 2 - 4}" y="${base - h * k - 6}" width="${w + 8}" height="2" fill="#4a3e5e"/>`).join('')}
  ${[0.2, 0.55, 0.86].map((k) => `<path d="${archPath(x - 2.5, x + 2.5, base - h * k + 6, base - h * k, base - h * k - 3)}" fill="#ffd98a"/>`).join('')}
  <path d="M${x - w / 2} ${base - h} Q${x - w / 2} ${base - h - w * 0.9} ${x} ${base - h - w * 1.5} Q${x + w / 2} ${base - h - w * 0.9} ${x + w / 2} ${base - h} Z" fill="url(#domeD)"/>
  <line x1="${x}" y1="${base - h - w * 1.5}" x2="${x}" y2="${base - h - w * 2.1}" stroke="#e8c070" stroke-width="1.4"/>`;
const dome = (x, base, w) => `<path d="M${x - w} ${base} C${x - w} ${base - w * 1.1} ${x - w * 0.3} ${base - w * 1.3} ${x} ${base - w * 1.45} C${x + w * 0.3} ${base - w * 1.3} ${x + w} ${base - w * 1.1} ${x + w} ${base} Z" fill="url(#domeD)"/>
  <path d="M${x - w * 0.6} ${base - w * 0.2} C${x - w * 0.6} ${base - w * 0.8} ${x - w * 0.3} ${base - w * 1.1} ${x - w * 0.1} ${base - w * 1.25}" stroke="#fff2d0" stroke-opacity="0.5" stroke-width="${w * 0.08}" fill="none" stroke-linecap="round"/>
  <line x1="${x}" y1="${base - w * 1.45}" x2="${x}" y2="${base - w * 1.75}" stroke="#e8c070" stroke-width="2"/>
  <path d="M${x - 4} ${base - w * 1.76} A5 5 0 1 0 ${x + 4} ${base - w * 1.78}" stroke="#e8c070" stroke-width="1.6" fill="none"/>`;
export default () => frame(`
  <ellipse cx="${C}" cy="380" rx="360" ry="200" fill="url(#dawn)"/>
  ${cloud(100, 160, 180, '#f6b89a', 0.45)}${cloud(410, 120, 150, '#e8a8b4', 0.4)}${cloud(300, 220, 120, '#fbd2a8', 0.4)}
  <circle cx="400" cy="60" r="2.6" fill="#fff"/><circle cx="400" cy="60" r="12" fill="url(#star)"/>
  ${Array.from({ length: 20 }, () => `<circle cx="${(r() * S).toFixed(0)}" cy="${(r() * 90).toFixed(0)}" r="${(0.4 + r() * 0.6).toFixed(1)}" fill="#fff" fill-opacity="${(0.3 + r() * 0.4).toFixed(2)}"/>`).join('')}
  <!-- the mosque -->
  ${minaret(96, 380, 230, 18)}${minaret(416, 380, 230, 18)}
  <rect x="110" y="290" width="292" height="90" fill="url(#wallL)"/>
  <g fill="#4a3e5e">${Array.from({ length: 24 }, (_, i) => `<path d="M${112 + i * 12} 290 l5 -7 l5 7 Z"/>`).join('')}</g>
  <rect x="110" y="290" width="292" height="4" fill="#6e6080"/>
  ${dome(156, 290, 26)}${dome(356, 290, 26)}
  <rect x="190" y="230" width="132" height="60" fill="url(#wallL)"/>
  ${[204, 226, 248, 270, 292].map((x) => `<path d="${archPath(x, x + 12, 270, 254, 244)}" fill="#ffd98a"/>`).join('')}
  ${dome(C, 230, 58)}
  ${[124, 152, 180, 312, 340, 368].map((x) => `<path d="${archPath(x, x + 18, 366, 330, 314)}" fill="#ffd98a" fill-opacity="0.92"/><path d="${archPath(x + 4, x + 14, 366, 332, 320)}" fill="#ffefc4"/>`).join('')}
  <path d="${archPath(226, 286, 380, 326, 292)}" fill="#ffe7b0"/>
  <path d="${archPath(220, 292, 380, 324, 286)}" fill="none" stroke="#e8c070" stroke-width="2.4"/>
  <circle cx="${C}" cy="340" r="110" fill="url(#doorGlow)"/>
  <!-- courtyard with a pool reflecting the dawn -->
  <path d="M-20 380 H532 V532 H-20 Z" fill="url(#court)"/>
  <g stroke="#6a5a70" stroke-opacity="0.35" stroke-width="1">${Array.from({ length: 8 }, (_, i) => `<line x1="-20" y1="${392 + i * i * 2.4}" x2="532" y2="${392 + i * i * 2.4}"/>`).join('')}${Array.from({ length: 13 }, (_, i) => `<line x1="${C + (i - 6) * 18}" y1="380" x2="${C + (i - 6) * 90}" y2="532"/>`).join('')}</g>
  <path d="M176 420 H336 L370 486 H142 Z" fill="url(#pool)"/>
  <path d="M176 420 H336 L370 486 H142 Z" fill="none" stroke="#d8c8b8" stroke-width="3"/>
  <ellipse cx="${C}" cy="440" rx="26" ry="14" fill="#ffe2a8" fill-opacity="0.45"/><ellipse cx="${C}" cy="456" rx="40" ry="8" fill="#ffe2a8" fill-opacity="0.25"/>
  ${featherPalm(r, { base: [40, 440], top: [52, 300], bend: 8, width: 6, scale: 0.7, fronds: FR, dark: '#2a2440', light: '#3a3456', trunkFill: '#2a2440' })}
  ${featherPalm(r, { base: [478, 446], top: [466, 310], bend: -8, width: 6, scale: 0.65, fronds: FR, dark: '#2a2440', light: '#3a3456', trunkFill: '#2a2440' })}
`, { sky: ['#2a3466', '#9a7aa6', '#f6c08a'], lattice: false, defs: `
  ${glow('doorGlow', 0.5, 0.5, 0.5, '#ffd98a', 0.3)}
  ${glow('star', 0.5, 0.5, 0.5, '#ffffff', 0.6)}
  <radialGradient id="dawn" cx="0.5" cy="0.6" r="0.5"><stop offset="0" stop-color="#ffd8a0" stop-opacity="0.8"/><stop offset="1" stop-color="#ffd8a0" stop-opacity="0"/></radialGradient>
  <linearGradient id="wallL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4e4266"/><stop offset="1" stop-color="#655780"/></linearGradient>
  <linearGradient id="domeD" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6d8a0"/><stop offset="0.55" stop-color="#c9a0a0"/><stop offset="1" stop-color="#6e5a7a"/></linearGradient>
  <linearGradient id="court" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7488"/><stop offset="1" stop-color="#4a3e56"/></linearGradient>
  <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2c8a0"/><stop offset="1" stop-color="#7a7aa6"/></linearGradient>` });
