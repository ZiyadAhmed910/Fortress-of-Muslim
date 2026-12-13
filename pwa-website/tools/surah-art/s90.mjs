import { frame, rng, S } from './common.mjs';
// 90 Al-Balad: "this city" (90:1-2): Makkah's narrow, barren valley between steep dark
// mountains, the old town and the Kaaba small in the distance where the valley opens.
const r = rng(900);
// a rugged mountain mass from a list of outline points; a shaded face from a second list
const mass = (outline, face, lit, shade, rim) => `<path d="M${outline.map((p) => p.join(' ')).join(' L')} Z" fill="${lit}"/><path d="M${face.map((p) => p.join(' ')).join(' L')} Z" fill="${shade}"/><path d="M${outline.slice(1, -1).map((p) => p.join(' ')).join(' L')}" stroke="${rim}" stroke-width="1.6" fill="none" opacity="0.6"/>`;
const rocks = (x0, x1, y0, y1, n, c) => Array.from({ length: n }, () => { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), w = 3 + r() * 6; return `<path d="M${(x - w).toFixed(1)} ${y.toFixed(1)} L${(x - w * 0.3).toFixed(1)} ${(y - w * 0.7).toFixed(1)} L${(x + w * 0.6).toFixed(1)} ${(y - w * 0.4).toFixed(1)} L${(x + w).toFixed(1)} ${y.toFixed(1)} Z" fill="${c}" opacity="0.7"/>`; }).join('');
// a jagged ridge from a list of points, closed down to the frame, with boulder facets
function ridge(top, foot, corner, lit, shade, rim, seed) {
  const rr = rng(seed), pts = [];
  for (let i = 0; i < top.length - 1; i++) { const [x0, y0] = top[i], [x1, y1] = top[i + 1]; for (let k = 0; k < 4; k++) { const t = k / 4; pts.push([x0 + (x1 - x0) * t + (rr() - 0.5) * 6, y0 + (y1 - y0) * t - rr() * 12 * (k % 2)]); } }
  pts.push(top[top.length - 1]);
  const outline = [corner, ...pts, ...foot.slice(1)];
  const P = (a) => a.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
  let facets = '';
  const inward = corner[0] < 256 ? 1 : -1;
  // gullies: shaded creases running down from the crest toward the valley floor
  for (let j = 2; j < pts.length - 2; j += 2) {
    const [px, py] = pts[j]; let d = `M${px.toFixed(1)} ${py.toFixed(1)}`, x = px, y = py;
    const len = 60 + rr() * 140;
    for (let k = 0; k < 6; k++) { y += len / 6; x += (-inward * (4 + rr() * 8)) + (rr() - 0.5) * 6; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; }
    facets += `<path d="${d}" stroke="${shade}" stroke-width="${(3 + rr() * 4).toFixed(1)}" fill="none" stroke-linecap="round" opacity="0.55"/><path d="${d}" transform="translate(${inward * 4} 0)" stroke="${rim}" stroke-width="1.2" fill="none" opacity="0.35"/>`;
  }
  // a few rock outcrops, larger toward the foreground
  for (let i = 0; i < 14; i++) {
    const t = rr(), y = 320 + t * 200, x = corner[0] < 256 ? 10 + rr() * (150 - (520 - y) * 0.2) : 502 - rr() * (150 - (520 - y) * 0.2);
    const w = 10 + t * 26, h = 7 + t * 16;
    facets += `<path d="M${(x - w).toFixed(1)} ${y.toFixed(1)} Q${(x - w * 0.8).toFixed(1)} ${(y - h).toFixed(1)} ${(x - w * 0.1).toFixed(1)} ${(y - h * 1.1).toFixed(1)} Q${(x + w * 0.7).toFixed(1)} ${(y - h * 0.9).toFixed(1)} ${(x + w).toFixed(1)} ${y.toFixed(1)} Z" fill="${shade}"/><path d="M${(x - w * 0.7).toFixed(1)} ${(y - h * 0.6).toFixed(1)} Q${(x - w * 0.2).toFixed(1)} ${(y - h * 1.05).toFixed(1)} ${(x + w * 0.5).toFixed(1)} ${(y - h * 0.8).toFixed(1)}" stroke="${rim}" stroke-width="1.6" fill="none" opacity="0.7"/>`;
  }
  const sx = corner[0] < 256 ? 1 : -1;
  const shadeFace = `M${P(pts.map(([x, y]) => [x + sx * 18, y + 30]).concat(foot.slice(1).map(([x, y]) => [x - sx * 10, y]), [[foot[1][0] + sx * 40, 532]]))} L${foot[1][0] + sx * 40} 532 Z`;
  return `<path d="M${P(outline)} Z" fill="${lit}"/><path d="M${P(pts)} L${P(foot.slice(1))} L${(foot[1][0] - sx * 60).toFixed(1)} 532 L${P([...pts].reverse().map(([x, y]) => [x - sx * 26, y + 44]))} Z" fill="${shade}" opacity="0.6"/>${facets}<path d="M${P(pts)}" stroke="${rim}" stroke-width="1.6" fill="none" opacity="0.7"/>`;
}
export default () => frame(`
  <!-- far mountains closing the valley -->
  <path d="M-20 250 L60 214 L120 230 L170 196 L230 224 L290 200 L350 222 L410 190 L470 218 L532 206 V300 H-20 Z" fill="#a08a80"/>
  <path d="M170 196 L190 230 L176 260 L230 224 Z M410 190 L424 226 L410 256 L470 218 Z" fill="#8a7470"/>
  <!-- the valley floor far off, with the old town and the Kaaba -->
  <path d="M120 304 Q256 276 392 304 L392 330 H120 Z" fill="#d8c0a0"/>
  ${Array.from({ length: 70 }, () => { const x = 160 + r() * 192, y = 290 + r() * 30, w = 7 + r() * 9, h = 6 + r() * 8; if (Math.abs(x - 256) < 18 && y < 300) return ''; return `<rect x="${x.toFixed(1)}" y="${(y - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${['#e8d8bc', '#d8c4a4', '#c8b494'][Math.floor(r() * 3)]}"/><rect x="${x.toFixed(1)}" y="${(y - h).toFixed(1)}" width="${(w * 0.35).toFixed(1)}" height="${h.toFixed(1)}" fill="#b8a080" opacity="0.6"/>`; }).join('')}
  <rect x="228" y="286" width="56" height="20" fill="#ece2cc"/>
  <path d="M246 296 V280 L252 277 H266 V293 L260 296 Z" fill="#1a1a1a"/><path d="M246 283 L252 280 H266 V283 H252 L246 286 Z" fill="#c8a040"/><path d="M252 277 V293" stroke="#3a3a3a" stroke-width="0.8"/>
  <!-- the dry wadi bed running down the valley toward us -->
  <path d="M190 320 Q256 312 322 320 L460 532 H40 Z" fill="url(#wadi)"/>
  <path d="M246 320 Q238 360 260 390 Q290 430 250 470 Q226 500 250 532 H300 Q276 500 296 470 Q336 430 300 390 Q278 360 266 320 Z" fill="#e8d8b8" opacity="0.6"/>
  ${rocks(80, 440, 340, 520, 70, '#8a7460')}
  <!-- left and right mountains: rugged granite ridges stepping down to the valley -->
  ${ridge([[-20, 150], [30, 120], [70, 138], [110, 170], [140, 200], [176, 252], [200, 300], [214, 336]], [[214, 336], [170, 532]], [-20, 532], '#5a4a46', '#3e3230', '#9a8078', 901)}
  ${ridge([[532, 140], [490, 110], [452, 136], [420, 164], [388, 206], [356, 256], [322, 300], [302, 336]], [[302, 336], [350, 532]], [532, 532], '#64524c', '#463834', '#a8887a', 902)}
`, { sky: ['#5a9ad8', '#9ac4e8', '#f0e8d8'], lattice: false, defs: `
  <linearGradient id="wadi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8c09c"/><stop offset="1" stop-color="#b89a74"/></linearGradient>` });
