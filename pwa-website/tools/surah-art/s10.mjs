import { frame, glow, S, C } from './common.mjs';
// 10 Yunus: ships on a calm sea in fair wind, the storm clearing behind them (10:22).
const ship = (x, y, s, sail = '#f6ecd2') => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-60 0 Q-50 22 -30 26 H34 Q56 22 66 -2 Z" fill="#5a3a22"/>
  <path d="M-60 0 H66" stroke="#8a5f3a" stroke-width="3"/>
  <path d="M-52 8 H58" stroke="#3d2716" stroke-width="2"/>
  <line x1="0" y1="0" x2="0" y2="-120" stroke="#4a3020" stroke-width="4"/>
  <path d="M-4 -114 Q-60 -70 -48 -14 L-4 -14 Z" fill="${sail}"/>
  <path d="M4 -104 Q56 -64 52 -20 L4 -20 Z" fill="${sail}" fill-opacity="0.9"/>
  <path d="M0 -120 L18 -126 L0 -132" fill="#c8323a"/>
</g>`;
const ripples = Array.from({ length: 14 }, (_, i) => {
  const y = 350 + i * 12; const w = 30 + i * 6;
  return [60, 200, 330, 450].map((x) => `<path d="M${x + ((i * 37) % 60) - w / 2} ${y} q${w / 2} -3 ${w} 0" />`).join('');
}).join('');
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#clear)"/>
  <!-- the storm going away behind, a little lightning left in it -->
  <g fill="#3a4656" fill-opacity="0.9">
    <ellipse cx="380" cy="120" rx="150" ry="56"/><ellipse cx="460" cy="160" rx="110" ry="50"/><ellipse cx="300" cy="150" rx="100" ry="40"/>
  </g>
  <g fill="#566373"><ellipse cx="400" cy="170" rx="140" ry="28"/></g>
  <path d="M440 196 L428 226 L440 226 L426 262" stroke="#fff1cf" stroke-width="2.4" fill="none" stroke-opacity="0.8"/>
  <g stroke="#b7c3cc" stroke-opacity="0.35" stroke-width="1.4">${[340, 370, 400, 430, 460, 490].map((x) => `<line x1="${x}" y1="196" x2="${x - 8}" y2="300"/>`).join('')}</g>
  <circle cx="120" cy="140" r="34" fill="#fff6dc"/>
  <!-- the sea -->
  <path d="M0 320 H${S} V${S} H0 Z" fill="url(#sea)"/>
  <path d="M0 320 H${S}" stroke="#e9fff6" stroke-opacity="0.5" stroke-width="1.5"/>
  <path d="M100 330 L140 330 L170 ${S} L70 ${S} Z" fill="#fff6dc" fill-opacity="0.18"/>
  <g stroke="#e9fff6" stroke-opacity="0.3" stroke-width="1.4" fill="none">${ripples}</g>
  ${ship(380, 318, 0.55, '#e4dcc4')}
  ${ship(C - 20, 396, 1.0)}
  <ellipse cx="${C - 16}" cy="426" rx="90" ry="8" fill="#0d3f4a" fill-opacity="0.45"/>
`, { sky: ['#8fc3d6', '#cfe3df', '#f3e2b8'], lattice: false, defs: `
  ${glow('clear', 0.2, 0.25, 0.6, '#fff6d8', 0.8)}
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9bab"/><stop offset="1" stop-color="#14495a"/></linearGradient>` });
