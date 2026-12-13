import { frame, glow, rng, archPath, palm, S, C } from './common.mjs';
// 36 Ya-Sin: the moon through its phases arcing over a sleeping town (36:39).
const r = rng(360);
// f = lit fraction 0..1, waxing lights the right side
const phase = (cx0, cy0, R0, f, waxing) => {
  const cx = +cx0, cy = +cy0, R = +R0;
  const rx = (R * Math.abs(1 - 2 * f)).toFixed(2);
  const outer = waxing ? 1 : 0;
  const inner = waxing ? (f < 0.5 ? 0 : 1) : (f < 0.5 ? 1 : 0);
  return `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#2a3a5a" fill-opacity="0.55"/>
  <path d="M${cx} ${cy - R} A${R} ${R} 0 0 ${outer} ${cx} ${cy + R} A${rx} ${R} 0 0 ${inner} ${cx} ${cy - R} Z" fill="url(#moonFill)"/>`;
};
const phases = [[0.12, true], [0.3, true], [0.6, true], [1, true], [0.6, false], [0.3, false], [0.12, false]];
export default () => frame(`
  ${Array.from({ length: 90 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 300).toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(1)}" fill="#fff" fill-opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('')}
  <circle cx="${C}" cy="96" r="90" fill="url(#halo)"/>
  <path d="M60 250 Q${C} -10 452 250" fill="none" stroke="#c8d8f0" stroke-opacity="0.12" stroke-width="1.4" stroke-dasharray="3 6"/>
  ${phases.map(([f, w], i) => { const t = i / 6; const x = 60 + t * 392; const y = 250 - Math.sin(t * Math.PI) * 170; const R = i === 3 ? 30 : 15 + Math.sin(t * Math.PI) * 8; return phase(x.toFixed(1), y.toFixed(1), R.toFixed(1), f, w); }).join('')}
  <!-- distant hills -->
  <path d="M-20 360 Q90 320 180 344 Q280 368 370 334 Q450 310 532 340 V532 H-20 Z" fill="#1a2a44"/>
  <!-- the sleeping town -->
  <g>
    ${[[20, 380, 60, 70], [74, 396, 50, 56], [330, 386, 64, 64], [390, 372, 54, 80], [440, 392, 80, 60]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h + 80}" fill="#22304a"/><rect x="${x - 2}" y="${y - 4}" width="${w + 4}" height="5" fill="#2c3c5a"/>`).join('')}
    <!-- mosque with dome and minaret -->
    <rect x="176" y="390" width="160" height="160" fill="#26365a"/>
    <path d="M206 390 Q204 322 ${C - 26} 312 Q${C} 302 ${C} 290 Q${C} 302 ${C + 26} 312 Q308 322 306 390 Z" fill="#2e4068"/>
    <line x1="${C - 26}" y1="290" x2="${C - 26}" y2="276" stroke="#c9a24a" stroke-width="2" transform="translate(26 0)"/>
    <path d="M${C - 2} 262 A7 7 0 1 0 ${C + 5} 274 A5.5 5.5 0 1 1 ${C - 2} 262 Z" fill="#c9a24a"/>
    <rect x="344" y="290" width="22" height="240" fill="#2a3a5e"/><rect x="340" y="330" width="30" height="7" fill="#33466e"/>
    <path d="M344 290 Q355 262 366 290 Z" fill="#33466e"/><line x1="355" y1="268" x2="355" y2="256" stroke="#c9a24a" stroke-width="1.6"/>
    ${[196, 236, 276, 316].map((x) => `<path d="${archPath(x - 10, x + 10, 470, 430, 416)}" fill="#141e34"/>`).join('')}
    ${[[40, 420], [96, 430], [350, 420], [410, 410], [470, 430]].map(([x, y]) => `<path d="${archPath(x - 6, x + 6, y + 20, y + 6, y)}" fill="#141e34"/>`).join('')}
    <!-- two windows still lit -->
    <path d="${archPath(404, 416, 430, 416, 410)}" fill="#f2c870"/><circle cx="410" cy="420" r="18" fill="url(#win)"/>
    <path d="${archPath(90, 102, 450, 436, 430)}" fill="#f2c870" fill-opacity="0.8"/>
    ${palm(130, 470, 120, -6, '#162640', '#1e2c44', false)}${palm(490, 470, 110, 8, '#162640', '#1e2c44', false)}
  </g>
  <path d="M-20 480 H532 V532 H-20 Z" fill="#141e30"/>
`, { sky: ['#060c22', '#102044', '#28406a'], lattice: false, defs: `
  ${glow('halo', 0.5, 0.5, 0.5, '#dbe6ff', 0.25)}${glow('win', 0.5, 0.5, 0.5, '#ffd98a', 0.4)}
  <radialGradient id="moonFill" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stop-color="#fffaea"/><stop offset="1" stop-color="#e6dcc0"/></radialGradient>` });
