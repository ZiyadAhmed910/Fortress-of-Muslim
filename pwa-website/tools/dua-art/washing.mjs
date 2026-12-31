import { frame, glow, grad, receding, rng, shadow, turned, S, C } from './parts.mjs';
// Washing before prayer, and leaving the washroom: water running into a stone basin, a brass jug and a towel beside it.
const r = rng(8);
const tile = (x, y, s) => { const h = s / 2; return `<g transform="translate(${x} ${y})"><rect width="${s}" height="${s}" fill="#e9f0ea"/><path d="M${h} 4 L${h + 7} ${h - 7} L${s - 4} ${h} L${h + 7} ${h + 7} L${h} ${s - 4} L${h - 7} ${h + 7} L4 ${h} L${h - 7} ${h - 7} Z" fill="#4f9a9c"/><circle cx="${h}" cy="${h}" r="5" fill="#e9f0ea"/><path d="M0 0 L11 0 L0 11 Z M${s} 0 L${s - 11} 0 L${s} 11 Z M0 ${s} L11 ${s} L0 ${s - 11} Z M${s} ${s} L${s - 11} ${s} L${s} ${s - 11} Z" fill="#2f6f86"/></g>`; };
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#wall)"/><circle cx="140" cy="40" r="300" fill="url(#light)"/>
  <!-- a band of tiles -->
  <g>${Array.from({ length: 24 }, (_, i) => tile(-4 + (i % 8) * 65, 150 + Math.floor(i / 8) * 65, 65)).join('')}</g>
  <g stroke="#b9cbc6" stroke-width="1.5">${[150, 215, 280, 345].map((y) => `<path d="M0 ${y} H512"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M${61 + i * 65} 150 V345"/>`).join('')}</g>
  <rect y="138" width="${S}" height="13" fill="#2f6f86"/><rect y="138" width="${S}" height="4" fill="#5b9fb2"/><rect y="345" width="${S}" height="13" fill="#2f6f86"/>
  <rect y="358" width="${S}" height="70" fill="#d8dfd6"/>
  <rect y="428" width="${S}" height="90" fill="url(#floor)"/>${receding(428, '#8fa19b', { rows: [444, 470], width: 1.2 })}
  <!-- towel on a brass rail -->
  <path d="M352 188 H478" stroke="#a87c34" stroke-width="7" stroke-linecap="round"/><circle cx="350" cy="188" r="7" fill="#c89a4a"/><circle cx="480" cy="188" r="7" fill="#c89a4a"/>
  <path d="M372 182 H458 V322 H372 Z" fill="#000" fill-opacity="0.12" transform="translate(6 6)"/><path d="M372 182 Q415 178 458 182 V320 Q415 326 372 320 Z" fill="#fbf6ea"/><path d="M372 182 Q415 178 458 182 V196 Q415 200 372 196 Z" fill="#e6dcc8"/>
  <path d="M372 292 Q415 297 458 292 M372 300 Q415 305 458 300" stroke="#c2584a" stroke-width="3" fill="none"/><path d="M394 200 V318 M432 200 V318" stroke="#e4dac6" stroke-width="2"/>
  ${Array.from({ length: 15 }, (_, i) => `<path d="M${374 + i * 6} 321 v8" stroke="#e6dcc8" stroke-width="2"/>`).join('')}
  <!-- the stone basin on its foot -->
  ${shadow(216, 470, 130, 13, 0.28)}
  ${turned(216, [[388, 26], [404, 22], [430, 24], [452, 44], [468, 62]], 'url(#stoneside)')}
  <path d="M98 330 Q104 392 216 396 Q328 392 334 330 Z" fill="url(#stoneside)"/>
  <ellipse cx="216" cy="330" rx="120" ry="24" fill="#f1ece0"/><ellipse cx="216" cy="332" rx="104" ry="18" fill="#9fb8b8"/><ellipse cx="216" cy="335" rx="98" ry="14" fill="url(#water)"/>
  ${[[34, 6], [54, 9], [76, 12]].map(([a, b], i) => `<ellipse cx="216" cy="335" rx="${a}" ry="${b * 0.9}" fill="none" stroke="#fff" stroke-opacity="${0.8 - i * 0.22}" stroke-width="1.6"/>`).join('')}
  <!-- a brass tap in the wall, running into the basin -->
  <circle cx="216" cy="214" r="20" fill="url(#brass)"/><circle cx="216" cy="214" r="12" fill="#b98a3c"/>
  <path d="M205 214 Q205 196 216 196 Q227 196 227 214 V244 H205 Z" fill="url(#brass)"/><rect x="202" y="242" width="28" height="8" rx="2" fill="#b98a3c"/>
  <path d="M216 198 V184" stroke="#96682a" stroke-width="7"/><path d="M194 182 H238" stroke="#c2923f" stroke-width="9" stroke-linecap="round"/><path d="M196 180 H232" stroke="#f0cf82" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M209 250 H223 Q222 290 221 334 H211 Q210 290 209 250 Z" fill="#d8f1f6" fill-opacity="0.9"/><path d="M213 252 V332 M219 252 Q218 292 217 332" stroke="#ffffff" stroke-width="1.6"/>
  ${[[200, 326, 3], [234, 324, 2.6], [192, 332, 2], [242, 330, 2]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#e9fbff"/>`).join('')}
  <!-- the washing jug on the floor beside it -->
  ${shadow(428, 474, 46, 7, 0.3)}
  <g transform="translate(301 263) scale(0.8)">
    <path d="M196 158 Q246 150 240 200 Q236 236 200 238" stroke="#96682a" stroke-width="9" fill="none"/>
    ${turned(160, [[112, 13], [124, 15], [142, 13], [168, 30], [206, 48], [238, 40], [252, 24], [262, 30]], 'url(#brass)')}
    ${turned(160, [[96, 3], [104, 7], [112, 13]], '#b98a3c')}<circle cx="160" cy="93" r="5" fill="#d8ac56"/>
    <path d="M116 208 Q84 196 78 160 Q74 146 62 144 L60 152 Q66 156 67 170 Q74 224 122 232 Z" fill="url(#brass)"/>
    <path d="M128 176 H192 M114 206 H206 M122 232 H198" stroke="#8a5e22" stroke-width="2" fill="none"/><path d="M118 196 q8 -10 16 0 t16 0 t16 0 t16 0 t16 0" stroke="#8a5e22" stroke-width="2" fill="none"/>
    <path d="M140 160 Q126 184 128 224" stroke="#fff3c8" stroke-opacity="0.75" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>
`, { sky: ['#d9e6e0', '#d9e6e0', '#d9e6e0'], lattice: false, defs: `
  ${glow('light', 0.5, 0.5, 0.5, '#ffffff', 0.8)}
  ${grad('wall', [[0, '#cfe0da'], [1, '#e8efe8']])}${grad('floor', [[0, '#bccac3'], [1, '#93a59e']])}${grad('water', [[0, '#a8dbe6'], [1, '#5aa9bf']])}
  ${grad('stoneside', [[0, '#d5cdbc'], [0.35, '#f6f1e6'], [1, '#b3a993']], [1, 0])}${grad('brass', [[0, '#9c6e2a'], [0.35, '#f0cf82'], [0.7, '#c2923f'], [1, '#85591f']], [1, 0])}` });
