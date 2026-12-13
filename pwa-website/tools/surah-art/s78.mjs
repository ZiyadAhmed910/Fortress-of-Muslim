import { frame, rng, glow, S } from './common.mjs';
// 78 An-Naba: the earth spread out wide like a resting place, and the mountains set firmly
// across it like pegs (78:6-7).
const r = rng(780);
const BASE = 292;
// a mountain: a jagged outline from base to peak and back, split into a sunlit and a shaded face
const mountain = (cx, h, w, seed, { lit = '#a8a0b4', shade = '#6e6680', snow = true } = {}) => {
  const rr = rng(seed), top = BASE - h;
  const L = [[cx - w, BASE]], R = [[cx + w, BASE]];
  for (let i = 1; i < 9; i++) { const t = i / 9; const j = (1 - Math.abs(t - 0.5) * 1.2); L.push([cx - w * (1 - t) + (rr() - 0.5) * 26 * j, BASE - h * t + (rr() - 0.3) * h * 0.16 * j]); R.push([cx + w * (1 - t) + (rr() - 0.5) * 26 * j, BASE - h * t + (rr() - 0.3) * h * 0.16 * j]); }
  const peak = [cx + (rr() - 0.5) * 6, top];
  const ridge = [peak, [cx + w * 0.12, BASE - h * 0.6], [cx + w * 0.02, BASE - h * 0.3], [cx + w * 0.16, BASE]];
  const P = (a) => a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
  const out = `M${P(L)} L${P([peak])} L${P([...R].reverse())} Z`;
  const shadeFace = `M${P(ridge)} L${P([...R].slice(1).reverse().concat([R[0]]).reverse())} Z`;
  const cap = snow ? `<path d="M${P([peak, [peak[0] - w * 0.2, top + h * 0.2], [peak[0] - w * 0.12, top + h * 0.17], [peak[0] - w * 0.05, top + h * 0.24], [peak[0] + w * 0.04, top + h * 0.18], [peak[0] + w * 0.14, top + h * 0.22]])} Z" fill="#f4f2f6"/><path d="M${P([peak, [peak[0] + w * 0.04, top + h * 0.18], [peak[0] + w * 0.14, top + h * 0.22]])} Z" fill="#cfcad8"/>` : '';
  const creases = Array.from({ length: 4 }, (_, i) => { const x = cx - w * (0.2 + i * 0.16), y = BASE - h * (0.12 + rr() * 0.3); return `<path d="M${x.toFixed(1)} ${BASE} L${(x + w * 0.08).toFixed(1)} ${y.toFixed(1)}" stroke="${shade}" stroke-width="1.4" opacity="0.5"/>`; }).join('');
  const mid = `M${P([peak, [cx - w * 0.22, BASE - h * 0.55], [cx - w * 0.3, BASE - h * 0.25], [cx - w * 0.5, BASE], [cx - w * 0.36, BASE], [cx - w * 0.16, BASE - h * 0.3], [cx - w * 0.08, BASE - h * 0.6]])} Z`;
  return `<path d="${out}" fill="${lit}"/><path d="${mid}" fill="${shade}" opacity="0.35"/><path d="${shadeFace}" fill="${shade}"/>${creases}${cap}`;
};
export default () => frame(`
  <defs>${glow('sun', 0.2, 0.18, 0.5, '#fff2cc', 0.8)}</defs>
  <rect width="${S}" height="${BASE}" fill="url(#sun)"/>
  <!-- distant range, hazy -->
  ${[[60, 120, 110, 1], [190, 150, 120, 2], [330, 130, 110, 3], [460, 150, 120, 4]].map(([x, h, w, s]) => mountain(x, h, w, s, { lit: '#b8c0d6', shade: '#98a0bc', snow: true })).join('')}
  <!-- near range, standing firm -->
  ${[[110, 110, 110, 11, false], [256, 176, 140, 12, true], [410, 130, 120, 13, true]].map(([x, h, w, s, sn]) => mountain(x, h, w, s, { lit: '#9a8a7c', shade: '#6a5a52', snow: sn })).join('')}
  <!-- foothills where the mountains meet the plain -->
  <path d="M-20 300 Q40 282 100 292 Q160 280 220 294 Q300 278 360 292 Q430 280 532 296 V312 H-20 Z" fill="#6a8a54"/>
  <!-- the broad earth spread out: fields in perspective running to the mountains -->
  <path d="M-20 304 H532 V532 H-20 Z" fill="url(#plain)"/>
  ${(() => { const rows = [306, 316, 330, 350, 378, 418, 474, 540]; const cols = [-6, -4, -2.6, -1.4, -0.5, 0.5, 1.4, 2.6, 4, 6]; const fill = ['#8aa868', '#a8b870', '#7a9a5a', '#b8b478', '#94b06e']; let out = ''; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols.length - 1; j++) { const y0 = rows[i], y1 = rows[i + 1], k0 = (y0 - 290) * 2.4, k1 = (y1 - 290) * 2.4; const X = (c, k) => (256 + c * k * 0.55).toFixed(1); out += `<path d="M${X(cols[j], k0)} ${y0} L${X(cols[j + 1], k0)} ${y0} L${X(cols[j + 1], k1)} ${y1} L${X(cols[j], k1)} ${y1} Z" fill="${fill[Math.floor(r() * fill.length)]}" stroke="#6a8a4e" stroke-width="0.8"/>`; } return out; })()}
  <!-- a river crossing the plain -->
  <path d="M232 306 Q250 320 238 336 Q220 360 250 386 Q290 420 250 460 Q220 500 260 540 L310 540 Q270 500 300 460 Q340 420 296 386 Q264 360 280 336 Q290 320 244 306 Z" fill="url(#river)"/>
  <!-- hedgerows of small trees along some field edges -->
  ${[316, 330, 350, 378, 418].map((y, i) => { const k = (y - 290) / 60; let o = ''; for (let x = -10; x < 530; x += 7 * k + 4) { if (Math.abs(x - 266) < 40 * k + 10 || r() < 0.35) continue; o += `<ellipse cx="${x.toFixed(1)}" cy="${(y - 2.4 * k).toFixed(1)}" rx="${(2.4 * k).toFixed(1)}" ry="${(3 * k).toFixed(1)}" fill="${i % 2 ? '#3e6a36' : '#4a7a3e'}"/>`; } return o; }).join('')}
`, { sky: ['#7aaede', '#b4d4ee', '#f0ecdc'], lattice: false, defs: `
  <linearGradient id="plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8aa868"/><stop offset="1" stop-color="#5e8a46"/></linearGradient>
  <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6f4"/><stop offset="1" stop-color="#5a9ac4"/></linearGradient>` });
