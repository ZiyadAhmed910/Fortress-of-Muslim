import { frame, glow, rng, featherPalm, S, C } from './common.mjs';
// 49 Al-Hujurat: simple mud-brick rooms around a quiet courtyard, each with its door closed.
const r = rng(490);
const door = (x, y, w, h, tone = '#6a4428') => `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 4}" fill="#9a7a58"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tone}"/>${Array.from({ length: Math.floor(w / 9) }, (_, i) => `<line x1="${x + 9 * (i + 1)}" y1="${y}" x2="${x + 9 * (i + 1)}" y2="${y + h}" stroke="#3a2414" stroke-opacity="0.45"/>`).join('')}<line x1="${x}" y1="${y + h * 0.25}" x2="${x + w}" y2="${y + h * 0.25}" stroke="#3a2414" stroke-width="2.4" stroke-opacity="0.6"/><line x1="${x}" y1="${y + h * 0.75}" x2="${x + w}" y2="${y + h * 0.75}" stroke="#3a2414" stroke-width="2.4" stroke-opacity="0.6"/><circle cx="${x + w * 0.82}" cy="${y + h * 0.5}" r="2.6" fill="#c9a24a"/>`;
const beams = (x0, x1, y) => Array.from({ length: Math.floor((x1 - x0) / 22) }, (_, i) => `<rect x="${x0 + 8 + i * 22}" y="${y}" width="6" height="7" rx="2" fill="#6a4a2c"/>`).join('');
export default () => frame(`
  ${[[100, 70, 160], [400, 90, 140]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="10" fill="#ffffff" fill-opacity="0.55"/>`).join('')}
  <!-- back row of rooms -->
  <rect x="70" y="180" width="372" height="150" fill="url(#mudBack)"/>
  <rect x="64" y="172" width="384" height="12" fill="#c8a478"/>
  ${beams(70, 442, 184)}
  ${[96, 196, 296, 386].map((x) => door(x, 250, 36, 80)).join('')}
  ${[146, 246, 346].map((x) => `<rect x="${x}" y="220" width="14" height="16" fill="#4a3220"/><line x1="${x + 7}" y1="220" x2="${x + 7}" y2="236" stroke="#9a7a58"/>`).join('')}
  <!-- side rooms in perspective -->
  <path d="M-20 140 L70 180 L70 330 L-20 400 Z" fill="url(#mudL)"/>
  <path d="M-20 128 L70 172 L70 184 L-20 142 Z" fill="#c8a478"/>
  <path d="M532 140 L442 180 L442 330 L532 400 Z" fill="url(#mudR)"/>
  <path d="M532 128 L442 172 L442 184 L532 142 Z" fill="#b89468"/>
  <path d="M10 240 L48 232 L48 330 L10 350 Z" fill="#6a4428"/><path d="M10 240 L48 232 L48 330 L10 350 Z" fill="none" stroke="#9a7a58" stroke-width="5"/><line x1="10" y1="268" x2="48" y2="258" stroke="#3a2414" stroke-width="2" stroke-opacity="0.6"/><line x1="10" y1="324" x2="48" y2="310" stroke="#3a2414" stroke-width="2" stroke-opacity="0.6"/>
  <path d="M502 240 L464 232 L464 330 L502 350 Z" fill="#5e3c22"/><path d="M502 240 L464 232 L464 330 L502 350 Z" fill="none" stroke="#8a6a4a" stroke-width="5"/><line x1="502" y1="268" x2="464" y2="258" stroke="#3a2414" stroke-width="2" stroke-opacity="0.6"/><line x1="502" y1="324" x2="464" y2="310" stroke="#3a2414" stroke-width="2" stroke-opacity="0.6"/>
  <!-- courtyard floor -->
  <path d="M70 330 H442 L532 400 V532 H-20 V400 Z" fill="url(#ground)"/>
  <g stroke="#a88a64" stroke-opacity="0.3">${Array.from({ length: 6 }, (_, i) => `<line x1="-20" y1="${345 + i * i * 6}" x2="532" y2="${345 + i * i * 6}"/>`).join('')}</g>
  <path d="M70 330 H442" stroke="#7a5a3a" stroke-opacity="0.4" stroke-width="3"/>
  <!-- palm, well and shadows -->
  <ellipse cx="290" cy="482" rx="80" ry="14" fill="#000" fill-opacity="0.12"/>
  ${featherPalm(r, { base: [270, 484], top: [264, 190], bend: 10, scale: 0.85, fronds: [[195, 80, 24], [225, 86, 16], [265, 70, 4], [305, 86, 16], [340, 80, 24], [170, 60, 34], [10, 60, 34]], dates: 6 })}
  <ellipse cx="130" cy="430" rx="40" ry="12" fill="#8a6a48"/>
  <rect x="90" y="430" width="80" height="34" fill="#b8946a"/><ellipse cx="130" cy="464" rx="40" ry="12" fill="#b8946a"/>
  <ellipse cx="130" cy="430" rx="32" ry="8" fill="#3a2a1e"/>
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${94 + i * 13}" y="${436 + (i % 2) * 8}" width="10" height="6" fill="#a8845a"/>`).join('')}
`, { sky: ['#6aa8d8', '#a8d0e8', '#eae6d0'], lattice: false, defs: `
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset="1" stop-color="#9a7448"/></linearGradient>
  <linearGradient id="mudBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b488"/><stop offset="1" stop-color="#c49c70"/></linearGradient>
  <linearGradient id="mudL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0c094"/><stop offset="1" stop-color="#cca87c"/></linearGradient>
  <linearGradient id="mudR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#a88460"/><stop offset="1" stop-color="#b8946a"/></linearGradient>
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8bc94"/><stop offset="1" stop-color="#b89a70"/></linearGradient>` });
