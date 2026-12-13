import { frame, rng, S } from './common.mjs';
// 79 An-Nazi'at: the night made dark and the morning brought out (79:29): one sky passing
// from deep night on the left to full morning on the right, over the same hills.
const r = rng(790);
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#pass)"/>
  <rect width="${S}" height="${S}" fill="url(#lift)"/>
  <!-- stars only where it is still night -->
  ${Array.from({ length: 120 }, () => { const x = Math.pow(r(), 1.8) * 300, y = r() * 300, o = Math.max(0, 1 - x / 260) * (0.5 + r() * 0.5); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + r() * 1.1).toFixed(2)}" fill="#e8f0ff" opacity="${o.toFixed(2)}"/>`; }).join('')}
  <!-- the setting crescent on the night side -->
  <circle cx="90" cy="96" r="26" fill="#fff6dc" opacity="0.15" filter="url(#soft)"/>
  <circle cx="90" cy="96" r="16" fill="#fff4d8" mask="url(#cres)"/>
  <!-- the morning sun rising on the day side -->
  <circle cx="430" cy="300" r="120" fill="url(#sunglow)"/>
  <circle cx="430" cy="300" r="34" fill="#fff4c8"/>
  ${Array.from({ length: 12 }, (_, i) => { const a = (-170 + i * 14) * Math.PI / 180; return `<path d="M${(430 + Math.cos(a) * 44).toFixed(1)} ${(300 + Math.sin(a) * 44).toFixed(1)} L${(430 + Math.cos(a) * 80).toFixed(1)} ${(300 + Math.sin(a) * 80).toFixed(1)}" stroke="#fff4c8" stroke-width="2" opacity="0.45" stroke-linecap="round"/>`; }).join('')}
  <!-- light morning clouds -->
  ${[[360, 150, 90], [470, 196, 70], [300, 220, 60]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y} Q${x - w / 4} ${y - 10} ${x} ${y - 6} Q${x + w / 4} ${y - 14} ${x + w / 2} ${y} Z" fill="#ffffff" opacity="0.7"/>`).join('')}
  <!-- the hills: same land, dark under night and lit by morning -->
  <path d="M-20 316 Q80 286 180 306 Q290 280 400 300 Q470 290 532 304 V532 H-20 Z" fill="url(#hill1)"/>
  <path d="M-20 372 Q120 340 250 362 Q380 382 532 350 V532 H-20 Z" fill="url(#hill2)"/>
  <path d="M-20 440 Q150 410 300 432 Q420 448 532 424 V532 H-20 Z" fill="url(#hill3)"/>
  <path d="M250 362 Q380 382 532 350" stroke="#fff0b0" stroke-width="2" fill="none" opacity="0.5"/>
  <path d="M300 432 Q420 448 532 424" stroke="#fff0b0" stroke-width="2" fill="none" opacity="0.5"/>
  <!-- trees along the hill, silhouettes at night and green by day -->
  ${[[40, 330], [96, 320], [170, 318], [240, 306], [320, 302], [370, 306], [470, 312]].map(([x, y]) => { const t = x / S; const c = t < 0.4 ? '#121a30' : t < 0.6 ? '#2e4440' : '#3e7040'; return `<path d="M${x} ${y + 14} V${y}" stroke="${t < 0.5 ? '#121a30' : '#5a3e26'}" stroke-width="3"/><ellipse cx="${x}" cy="${y - 6}" rx="11" ry="13" fill="${c}"/>`; }).join('')}
  <!-- morning grass and flowers only on the day side -->
  ${Array.from({ length: 120 }, () => { const x = 260 + Math.pow(r(), 0.7) * 280, y = 440 + r() * 90; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q2 -6 1 -11" stroke="#7aaa52" stroke-width="1.4" fill="none" opacity="${Math.min(1, (x - 260) / 120).toFixed(2)}"/>`; }).join('')}
  ${Array.from({ length: 12 }, () => { const x = 340 + r() * 170, y = 450 + r() * 70; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="#fff6dc"/>`; }).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="pass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a1030"/><stop offset="0.3" stop-color="#1e2a5a"/><stop offset="0.5" stop-color="#7a6aa0"/><stop offset="0.68" stop-color="#f0b890"/><stop offset="1" stop-color="#bfe0f4"/></linearGradient>
  <linearGradient id="lift" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.2"/><stop offset="0.6" stop-color="#000" stop-opacity="0"/></linearGradient>
  <radialGradient id="sunglow"><stop offset="0" stop-color="#fff6d0" stop-opacity="0.9"/><stop offset="0.5" stop-color="#ffe0a0" stop-opacity="0.35"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></radialGradient>
  ${[['hill1', '#141c34', '#3a4a5a', '#7aa060'], ['hill2', '#18223e', '#4a5a5a', '#86b464'], ['hill3', '#1c2848', '#566a5a', '#94c070']].map(([id, a, b, c]) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.35" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="0.8" stop-color="${c}"/></linearGradient>`).join('')}
  <mask id="cres"><rect width="512" height="512" fill="#fff"/><circle cx="97" cy="91" r="14" fill="#000"/></mask>
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>` });
