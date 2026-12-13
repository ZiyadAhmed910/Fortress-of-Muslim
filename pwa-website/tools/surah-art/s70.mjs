import { frame, glow, rng, S, C } from './common.mjs';
// 70 Al-Ma'arij: a stairway of light rising from the earth up into the sky (70:3-4, "the ways of ascent").
const r = rng(700);
// steps in one-point perspective: from the ground at the bottom, rising and narrowing toward a bright opening above
const N = 16;
const step = (i) => { const t = i / N; const z = 1 + t * 5; const w = 150 / z; const y = 500 - 470 * (1 - 1 / z) * 1.22; return { w, y, z }; };
export default () => frame(`
  <circle cx="${C}" cy="60" r="260" fill="url(#top)"/>
  ${Array.from({ length: 140 }, () => `<circle cx="${(r() * S).toFixed(1)}" cy="${(r() * 400).toFixed(1)}" r="${(0.3 + r() * 0.9).toFixed(1)}" fill="#fff" fill-opacity="${(0.2 + r() * 0.6).toFixed(2)}"/>`).join('')}
  <!-- soft clouds the stair passes through -->
  ${[[110, 300, 180], [420, 260, 200], [200, 180, 140], [380, 140, 120]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w * 0.08}" fill="#c8d0f0" fill-opacity="0.25" filter="url(#bl)"/>`).join('')}
  <!-- the earth below, at night -->
  <path d="M-20 470 Q256 446 532 470 V532 H-20 Z" fill="#141a30"/>
  <path d="M-20 470 Q256 446 532 470" stroke="#8a9ad0" stroke-opacity="0.4" stroke-width="1.4" fill="none"/>
  <path d="M${C - 160} 510 L${C - 10} 40 L${C + 10} 40 L${C + 160} 510 Z" fill="#ffe8b0" fill-opacity="0.35" filter="url(#bl)"/>
  <!-- glow around the whole stair -->
  <path d="M${C - 170} 520 L${C - 18} 40 L${C + 18} 40 L${C + 170} 520 Z" fill="url(#aura)"/>
  ${Array.from({ length: N }, (_, k) => { const i = N - 1 - k; const a = step(i), b = step(i + 1);
    const riser = `M${C - a.w} ${a.y} L${C - a.w} ${a.y - 26 / a.z} L${C + a.w} ${a.y - 26 / a.z} L${C + a.w} ${a.y} Z`;
    const tread = `M${C - a.w} ${a.y - 26 / a.z} L${C - b.w} ${b.y} L${C + b.w} ${b.y} L${C + a.w} ${a.y - 26 / a.z} Z`;
    const op = (0.7 - i * 0.025).toFixed(2);
    return `<path d="${tread}" fill="url(#tread)" fill-opacity="${op}"/><path d="${riser}" fill="#ffd888" fill-opacity="${op}"/><path d="M${C - a.w} ${a.y - 26 / a.z} H${C + a.w}" stroke="#ffffff" stroke-opacity="0.95" stroke-width="${(3 / a.z).toFixed(1)}"/><path d="M${C - a.w} ${a.y - 26 / a.z} H${C + a.w}" stroke="#fff2c8" stroke-opacity="0.6" stroke-width="${(10 / a.z).toFixed(1)}" filter="url(#bl2)"/>`; }).join('')}
  <!-- the light at the top of the stair -->
  <circle cx="${C}" cy="${step(N).y}" r="70" fill="url(#door)"/>
  <!-- motes of light drifting up along it -->
  ${Array.from({ length: 40 }, () => { const t = r(); const z = 1 + t * 5; const x = C + (r() - 0.5) * 360 / z, y = 500 - 470 * (1 - 1 / z) * 1.22 - 10 - r() * 30; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8 + r() * 1.6).toFixed(1)}" fill="#fff2c8" fill-opacity="${(0.4 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
`, { sky: ['#0a1030', '#1c2650', '#3a3a6a'], lattice: false, defs: `
  ${glow('top', 0.5, 0.5, 0.5, '#fff0c8', 0.4)}${glow('door', 0.5, 0.5, 0.5, '#ffffff', 0.9)}
  <filter id="bl" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="14"/></filter><filter id="bl2" x="-0.2" y="-2" width="1.4" height="5"><feGaussianBlur stdDeviation="3"/></filter>
  <linearGradient id="tread" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4d0"/><stop offset="1" stop-color="#ffe4a0" stop-opacity="0.5"/></linearGradient>
  <linearGradient id="aura" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe8b0" stop-opacity="0"/><stop offset="0.5" stop-color="#ffe8b0" stop-opacity="0.2"/><stop offset="1" stop-color="#ffe8b0" stop-opacity="0"/></linearGradient>` });
