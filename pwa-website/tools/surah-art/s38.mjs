import { frame, glow, rng, ridgePath, cloud, S, C } from './common.mjs';
// 38 Sad: great mountain ranges in layers as the sun stands on the horizon, the sky glowing (38:18, evening and sunrise).
const r = rng(380);
const range = (pts, fill) => `<path d="M-20 532 L${pts.map(([x, y]) => `${x} ${y}`).join(' L')} L532 532 Z" fill="${fill}"/>`;
const jag = (base, n, amp, seed, gap = null) => { const rr = rng(seed); const p = []; let x = -20; let i = 0; while (x < 540) { let a = i % 2 ? amp * (0.45 + rr() * 0.6) : amp * (0.05 + rr() * 0.25); if (gap && Math.abs(x - gap[0]) < gap[1]) a *= 0.25; p.push([x.toFixed(0), (base - a).toFixed(0)]); x += (552 / n) * (0.5 + rr()); i += 1; } p.push(['540', String(base)]); return p; };
export default () => frame(`
  <circle cx="${C}" cy="262" r="230" fill="url(#sunGlow)"/>
  <circle cx="${C}" cy="262" r="34" fill="#fff4d0"/>
  ${[[100, 120, 200], [380, 90, 180], [250, 170, 220], [60, 220, 150], [450, 210, 160]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="9" fill="#ffb88a" fill-opacity="0.5"/><ellipse cx="${x + 10}" cy="${y + 4}" rx="${w / 2.4}" ry="5" fill="#c86a7a" fill-opacity="0.45"/>`).join('')}
  <!-- layered ranges, back to front -->
  ${range(jag(300, 14, 70, 1, [256, 40]), '#b07a8e')}
  <ellipse cx="256" cy="310" rx="300" ry="18" fill="#f4c8a8" fill-opacity="0.3"/>
  ${range(jag(340, 10, 110, 2, [256, 60]), '#8a5a7a')}
  <g>${jag(340, 10, 110, 2, [256, 60]).filter(([, y], i) => i % 2 && +y < 280).map(([x, y]) => `<path d="M${x} ${y} l-14 22 l8 -2 l6 8 l6 -8 l8 2 Z" fill="#fff" fill-opacity="0.5"/>`).join('')}</g>
  <ellipse cx="256" cy="380" rx="300" ry="16" fill="#e8b0a0" fill-opacity="0.22"/>
  ${range(jag(400, 8, 120, 3, [256, 80]), '#5e3a5e')}
  ${range(jag(460, 6, 110, 4), '#3a2440')}
  ${range(jag(520, 5, 70, 5), '#22142a')}
  
`, { sky: ['#3a2a5a', '#d87a6a', '#f8d4a0'], lattice: false, defs: `
  ${glow('sunGlow', 0.5, 0.5, 0.5, '#ffe2b0', 0.75)}` });
