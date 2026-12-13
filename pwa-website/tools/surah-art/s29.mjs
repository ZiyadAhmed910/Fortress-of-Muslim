import { frame, glow, ridgePath, rng, cloud, meadow, S, C } from './common.mjs';
// 29 Al-'Ankabut: the broken doorway of a ruined house, a fine web of silk threads across it catching the evening light,
// the frailest of houses (29:41). No spider is shown.
const r = rng(290);
// A stone wall built of blocks, with a gap for a doorway.
const blocks = (x0, x1, y0, y1, skip) => {
  const out = [];
  for (let y = y0, row = 0; y < y1; y += 22, row += 1) {
    for (let x = x0 - (row % 2 ? 20 : 0); x < x1; x += 40) {
      const bx = Math.max(x, x0); const bw = Math.min(x + 38, x1) - bx; if (bw <= 4) continue;
      if (skip(bx, y, bw)) continue;
      const shade = 0.85 + r() * 0.3;
      out.push(`<rect x="${bx.toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="20" rx="2" fill="#b8a07a" fill-opacity="${shade.toFixed(2)}"/>`);
    }
  }
  return out.join('');
};
// Web: spokes from a centre and a spiral of threads between them.
const topAt = (x) => 110 + 40 * Math.abs(Math.sin(x * 0.021 + 1)) + 22 * Math.abs(Math.sin(x * 0.07)) + (x < 80 ? (80 - x) * 1.2 : 0) + (x > 400 ? (x - 400) * 0.9 : 0);
const CX = 256; const CY = 268;
const anchors = [[196, 150], [256, 136], [318, 150], [326, 220], [326, 300], [320, 372], [256, 392], [196, 372], [188, 300], [188, 214]];
const web = () => {
  const out = [];
  anchors.forEach(([x, y]) => out.push(`<line x1="${CX}" y1="${CY}" x2="${x}" y2="${y}"/>`));
  for (let k = 1; k <= 11; k += 1) {
    const t = k / 12; const pts = anchors.map(([x, y]) => [CX + (x - CX) * t, CY + (y - CY) * t]);
    const d = pts.map(([x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; const mx = (x + nx) / 2; const my = (y + ny) / 2; return `M${x.toFixed(1)} ${y.toFixed(1)} Q${(mx + (CX - mx) * 0.08).toFixed(1)} ${(my + (CY - my) * 0.08 + 1.5).toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`; }).join(' ');
    out.push(`<path d="${d}"/>`);
  }
  // one thread broken and hanging loose
  out.push('<path d="M326 300 Q300 320 304 350" stroke-opacity="0.6"/>');
  return out.join('');
};
const dew = () => Array.from({ length: 26 }, () => { const a = anchors[Math.floor(r() * anchors.length)]; const t = 0.15 + r() * 0.8; return `<circle cx="${(CX + (a[0] - CX) * t).toFixed(1)}" cy="${(CY + (a[1] - CY) * t).toFixed(1)}" r="${(0.9 + r() * 1.3).toFixed(1)}" fill="#fffbe8"/>`; }).join('');
export default () => frame(`
  ${cloud(100, 70, 180, '#f8c0a0', 0.45)}${cloud(420, 110, 150, '#f6b4a8', 0.4)}
  <path d="${ridgePath(300, [[16, 0.012], [6, 0.04]], 2)}" fill="#8a6a7a"/>
  <path d="M-20 330 Q${C} 316 532 332 V532 H-20 Z" fill="#7a6a58"/>
  <!-- seen through the doorway: the sunset over open land -->
  <!-- the ruined wall -->
  <g>${blocks(30, 482, 110, 440, (x, y, w) => (x + w > 176 && x < 336 && y >= 130) || y < topAt(x + w / 2))}</g>
  <!-- the doorway: a cracked lintel and broken jambs -->
  <path d="M168 130 L344 130 L344 112 L262 110 L254 122 L244 110 L168 112 Z" fill="#9a845e"/><path d="M168 112 L244 110 L254 122 L262 110 L344 112" stroke="#6a5440" stroke-width="1.5" fill="none"/>
  <path d="M254 122 L250 136 L258 148" stroke="#4a3a2a" stroke-width="2" fill="none"/>
  <rect x="164" y="130" width="14" height="310" fill="#a08a64"/><rect x="334" y="130" width="14" height="310" fill="#a08a64"/>
  <path d="M164 260 L178 252 M334 200 L348 212" stroke="#4a3a2a" stroke-width="2"/>
  <!-- rubble -->
  ${Array.from({ length: 14 }, () => { const x = 20 + r() * 470; const y = 430 + r() * 50; const w = 10 + r() * 22; return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${(w * 0.5).toFixed(0)}" rx="2" transform="rotate(${((r() - 0.5) * 30).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="#a08a64"/>`; }).join('')}
  <path d="M-20 440 Q${C} 430 532 444 V532 H-20 Z" fill="url(#ground)"/>
  ${meadow(r, { y0: 440, y1: 520, n: 100, blade: ['#6a7a44', '#7a8a52', '#8a9058'], flowers: 10, petals: ['#f6e0a0', '#fff6dc'] })}
  ${[[60, 200], [452, 260], [40, 380]].map(([x, y]) => `<path d="M${x} ${y} q-8 -6 -14 -2 M${x} ${y} q4 -10 12 -10 M${x} ${y} q8 4 14 2" stroke="#6a7a44" stroke-width="2" fill="none"/>`).join('')}
  <!-- the web, catching the low sun -->
  <g stroke="#fffbe8" stroke-opacity="0.75" stroke-width="0.9" fill="none">${web()}</g>
  ${dew()}
  <circle cx="${CX}" cy="${CY}" r="120" fill="url(#webGlow)"/>
`, { sky: ['#4a4a7a', '#c48a8a', '#f6c088'], lattice: false, defs: `
  ${glow('webGlow', 0.5, 0.5, 0.5, '#fff0c8', 0.18)}
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7a58"/><stop offset="1" stop-color="#5a4a38"/></linearGradient>` });
