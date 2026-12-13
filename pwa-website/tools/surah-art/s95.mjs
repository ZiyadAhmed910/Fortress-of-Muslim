import { frame, rng, S, cloud, meadow } from './common.mjs';
// 95 At-Tin: by the fig and the olive, and Mount Sinai (95:1-2): a fig tree and an olive
// tree growing side by side at the foot of a rocky mountain.
const r = rng(950);
function figLeaf(x, y, s, rot, c) {
  // a palmate leaf: three rounded lobes, the side lobes smaller, a pale midrib
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(${s.toFixed(2)})">
    <ellipse cx="0" cy="-11" rx="6" ry="11" fill="${c}"/><ellipse cx="-8" cy="-6" rx="4.5" ry="8" transform="rotate(-42 -8 -6)" fill="${c}"/><ellipse cx="8" cy="-6" rx="4.5" ry="8" transform="rotate(42 8 -6)" fill="${c}"/>
    <path d="M0 0 V-19 M0 -4 L-9 -10 M0 -4 L9 -10" stroke="#cfe6a0" stroke-width="0.8" opacity="0.7"/></g>`;
}
function fig(x, y) {
  let out = '';
  // a smooth grey trunk that splits into spreading limbs
  const limbs = [[x, y, x - 4, y - 90, 24], [x + 6, y, x + 2, y - 60, 14], [x - 4, y - 90, x - 70, y - 170, 9], [x - 4, y - 90, x + 10, y - 200, 10], [x - 4, y - 90, x + 70, y - 160, 8], [x - 40, y - 132, x - 100, y - 140, 5], [x + 6, y - 150, x - 30, y - 220, 5], [x + 40, y - 126, x + 96, y - 120, 5]];
  limbs.forEach(([a, b, c, d, w]) => { out += `<path d="M${a} ${b} Q${(a + c) / 2 + (r() - 0.5) * 20} ${(b + d) / 2} ${c} ${d}" stroke="#7a7268" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="M${a - w * 0.25} ${b} Q${(a + c) / 2 - w * 0.25} ${(b + d) / 2} ${c - w * 0.25} ${d}" stroke="#a8a096" stroke-width="${w * 0.25}" fill="none" stroke-linecap="round" opacity="0.6"/>`; });
  // the dense crown of big leaves, darker behind, lighter in front
  const cx = x, cy = y - 180;
  for (let pass = 0; pass < 3; pass++) {
    const cols = [['#24501e', '#2e5e26'], ['#3e7430', '#4e8a36'], ['#5e9a3e', '#70ac48']][pass];
    for (let i = 0; i < 90; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      const lx = cx + Math.cos(a) * d * (112 + 16 * Math.sin(a * 3)), ly = cy + Math.sin(a) * d * (80 + 14 * Math.cos(a * 2)) + (pass - 1) * 10;
      out += figLeaf(lx, ly, 0.7 + r() * 0.7, (r() - 0.5) * 120, cols[Math.floor(r() * 2)]);
    }
    if (pass === 1) for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.85; const fx = cx + Math.cos(a) * d * 110, fy = cy + Math.sin(a) * d * 70 + 8; out += `<path d="M${fx.toFixed(1)} ${(fy - 6).toFixed(1)} Q${(fx + 6).toFixed(1)} ${(fy - 2).toFixed(1)} ${(fx + 5).toFixed(1)} ${(fy + 4).toFixed(1)} Q${fx.toFixed(1)} ${(fy + 9).toFixed(1)} ${(fx - 5).toFixed(1)} ${(fy + 4).toFixed(1)} Q${(fx - 6).toFixed(1)} ${(fy - 2).toFixed(1)} ${fx.toFixed(1)} ${(fy - 6).toFixed(1)} Z" fill="${r() < 0.5 ? '#6a2e5a' : '#7e3c66'}"/><circle cx="${(fx - 2).toFixed(1)}" cy="${(fy + 1).toFixed(1)}" r="1.4" fill="#c88ab0" opacity="0.8"/>`; }
  }
  return out;
}
function olive(x, y) {
  let out = '';
  // a gnarled, twisting trunk with two strands, then thin branches
  out += `<path d="M${x - 22} ${y} Q${x - 30} ${y - 40} ${x - 12} ${y - 70} Q${x + 4} ${y - 96} ${x - 16} ${y - 130} L${x - 6} ${y - 132} Q${x + 18} ${y - 96} ${x + 6} ${y - 66} Q${x - 6} ${y - 40} ${x + 4} ${y} Z" fill="#5e5044"/>`;
  out += `<path d="M${x + 2} ${y} Q${x + 20} ${y - 36} ${x + 8} ${y - 66} Q${x + 2} ${y - 90} ${x + 26} ${y - 124} L${x + 34} ${y - 120} Q${x + 14} ${y - 90} ${x + 20} ${y - 66} Q${x + 32} ${y - 34} ${x + 22} ${y} Z" fill="#6e6052"/>`;
  out += `<path d="M${x - 16} ${y - 20} Q${x - 22} ${y - 50} ${x - 8} ${y - 74}" stroke="#8a7c6c" stroke-width="2" fill="none"/><path d="M${x + 14} ${y - 14} Q${x + 24} ${y - 40} ${x + 14} ${y - 64}" stroke="#8a7c6c" stroke-width="2" fill="none"/>`;
  out += `<ellipse cx="${x - 2}" cy="${y - 52}" rx="4" ry="6" fill="#3a3028"/>`;
  [[x - 12, y - 130, x - 80, y - 170], [x - 12, y - 130, x - 20, y - 200], [x + 30, y - 122, x + 90, y - 160], [x + 30, y - 122, x + 40, y - 196]].forEach(([a, b, c, d]) => { out += `<path d="M${a} ${b} Q${(a + c) / 2} ${(b + d) / 2 - 10} ${c} ${d}" stroke="#5e5044" stroke-width="4" fill="none" stroke-linecap="round"/>`; });
  // clumps of narrow silver-green leaves, a dappled, open canopy
  const clumps = [[x - 70, y - 176], [x - 30, y - 200], [x + 10, y - 214], [x + 50, y - 200], [x + 90, y - 172], [x - 90, y - 146], [x + 108, y - 140], [x - 50, y - 150], [x + 60, y - 150], [x, y - 170], [x - 10, y - 236], [x + 36, y - 236]];
  clumps.forEach(([cx, cy]) => {
    out += `<ellipse cx="${cx}" cy="${cy}" rx="34" ry="20" fill="#6a7450" opacity="0.5"/>`;
    for (let i = 0; i < 90; i++) { const a2 = r() * 6.283, d2 = Math.sqrt(r()); const lx = cx + Math.cos(a2) * d2 * 44, ly = cy + Math.sin(a2) * d2 * 28; const c = ['#5e6c42', '#7a8a5a', '#93a070', '#aab488', '#c6ccb0', '#4e5a36'][Math.floor(r() * 6)]; out += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="6" ry="1.8" transform="rotate(${(r() * 180).toFixed(0)} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="${c}"/>`; }
    if (r() < 0.6) for (let i = 0; i < 2; i++) out += `<ellipse cx="${(cx + (r() - 0.5) * 50).toFixed(1)}" cy="${(cy + (r() - 0.2) * 24).toFixed(1)}" rx="1.6" ry="2.2" fill="#3e3a48"/>`;
  });
  return out;
}
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sky3)"/>
  ${cloud(110, 70, 130, '#fff', 0.7)}${cloud(420, 110, 110, '#fff', 0.6)}
  <!-- the mountain: a rugged granite massif with one high summit, gullies and shaded faces -->
  ${(() => {
    const q = rng(951), peaks = [[-20, 300], [60, 250], [120, 214], [170, 176], [210, 196], [250, 150], [300, 96], [340, 140], [380, 172], [430, 160], [470, 210], [532, 250]];
    const ol = []; for (let i = 0; i < peaks.length - 1; i++) { const [x0, y0] = peaks[i], [x1, y1] = peaks[i + 1]; for (let k = 0; k < 6; k++) { const t = k / 6; ol.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (k ? (q() - 0.5) * 10 - q() * 6 : 0)]); } }
    ol.push(peaks[peaks.length - 1]);
    const P = (a) => a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
    let g = `<path d="M${P(ol)} L532 380 L-20 380 Z" fill="#b07a5e"/>`;
    // shaded faces on the right side of each summit
    [[170, 176, 196], [300, 96, 240], [430, 160, 180]].forEach(([px, py, w]) => { g += `<path d="M${px} ${py} L${px + w * 0.5} ${py + w * 0.7} L${px + w * 0.25} 380 L${px + 6} 380 L${px + 10} ${py + w * 0.6} Z" fill="#7a4a3a" opacity="0.75"/>`; });
    // gullies running down from the crest
    for (let i = 2; i < ol.length - 2; i += 2) { const [x0, y0] = ol[i]; let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`, x = x0, y = y0; const n = 6; for (let k = 0; k < n; k++) { y += (380 - y0) / n * (0.6 + q() * 0.3); x += (q() - 0.5) * 10; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } g += `<path d="${d}" stroke="#5a3226" stroke-width="${(1.5 + q() * 2.5).toFixed(1)}" fill="none" opacity="0.45"/>`; }
    g += `<path d="M${P(ol)}" stroke="#ecc09a" stroke-width="2" fill="none" opacity="0.55"/>`;
    return g;
  })()}
  <!-- foothills and the green valley floor -->
  <path d="M-20 360 Q80 330 180 350 Q300 332 400 348 Q470 338 532 346 V532 H-20 Z" fill="#8a9a5a"/>
  <path d="M-20 392 Q120 370 260 384 Q400 398 532 380 V532 H-20 Z" fill="#6e8a48"/>
  <path d="M-20 440 Q140 424 280 436 Q420 448 532 432 V532 H-20 Z" fill="#5a7a3c"/>
  ${meadow(r, { y0: 440, y1: 530, n: 200, flowers: 14, blade: ['#7a9a4a', '#5a7a3a', '#9ab060'] })}
  ${[[250, 470, 10], [300, 490, 7], [470, 500, 12], [40, 506, 9]].map(([x, y, s]) => `<path d="M${x - s} ${y} Q${x - s * 0.9} ${y - s * 0.9} ${x} ${y - s} Q${x + s * 0.9} ${y - s * 0.7} ${x + s} ${y} Z" fill="#8a7a6a"/><path d="M${x - s * 0.6} ${y - s * 0.6} Q${x} ${y - s} ${x + s * 0.5} ${y - s * 0.7}" stroke="#c8baa8" stroke-width="1.4" fill="none"/>`).join('')}
  <ellipse cx="156" cy="476" rx="110" ry="14" fill="#2e4a22" opacity="0.4"/>
  <ellipse cx="382" cy="466" rx="100" ry="12" fill="#2e4a22" opacity="0.4"/>
  <!-- the fig on the left and the olive on the right -->
  ${fig(156, 474)}
  ${olive(382, 464)}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sky3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a92d0"/><stop offset="0.7" stop-color="#a8d4f0"/><stop offset="1" stop-color="#e8f2f4"/></linearGradient>` });
