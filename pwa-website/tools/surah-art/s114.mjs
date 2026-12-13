import { frame, rng, S } from './common.mjs';
// 114 An-Nas: mankind — a quiet lane between people's homes at night, seen at street level:
// houses on both sides with warmly lit windows, wall lamps and steps, the lane rising gently
// away under a starry strip of sky. No people shown.
const r = rng(1140);
const VX = 262, VY = 236, W = 170, G = 250, Hh = 330;
const P = (side, z, h = 0) => [VX + side * W / z, VY + G / z - h / z]; // h in world units above the ground
const pt = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const pal = ['#a8805e', '#987252', '#b08a66', '#8a6a4e', '#a07a58'];
function facade(side, z0, z1, h, col) {
  const a = P(side, z0), b = P(side, z1), c = P(side, z1, h), d = P(side, z0, h);
  let g = `<path d="M${pt(a)} L${pt(b)} L${pt(c)} L${pt(d)} Z" fill="${col}"/>`;
  g += `<path d="M${pt(a)} L${pt(b)} L${pt(c)} L${pt(d)} Z" fill="url(#shade114)" opacity="0.85"/>`;
  // parapet line
  g += `<path d="M${pt(d)} L${pt(c)}" stroke="#e0c49c" stroke-width="${(5 / z0).toFixed(1)}"/>`;
  // windows: arched, some lit
  const nW = Math.max(1, Math.round((z1 - z0) * 1.4));
  for (let floor = 0; floor < (h > 260 ? 2 : 1); floor++) for (let i = 0; i < nW; i++) {
    const zz = z0 + (z1 - z0) * (i + 0.5) / nW, ww = 0.16 * (z1 - z0) / nW;
    const y0 = 120 + floor * 130, wh = 80;
    const p1 = P(side, zz - ww, y0), p2 = P(side, zz + ww, y0), p3 = P(side, zz + ww, y0 + wh), p4 = P(side, zz - ww, y0 + wh);
    const lit = r() < 0.7;
    const top = P(side, zz, y0 + wh + 22);
    g += `<path d="M${pt(p1)} L${pt(p2)} L${pt(p3)} Q${pt(top)} ${pt(p4)} Z" fill="${lit ? 'url(#win114)' : '#2a2030'}"/>`;
    if (lit) { const m1 = P(side, zz, y0), m2 = P(side, zz, y0 + wh + 8); g += `<path d="M${pt(m1)} L${pt(m2)}" stroke="#5a3820" stroke-width="${(3 / zz).toFixed(1)}"/>`; const sp = P(side, zz, y0 + wh * 0.5); g += `<circle cx="${sp[0].toFixed(1)}" cy="${sp[1].toFixed(1)}" r="${(90 / zz).toFixed(1)}" fill="url(#wglow114)"/>`; }
    const s1 = P(side, zz - ww * 1.3, y0 - 6), s2 = P(side, zz + ww * 1.3, y0 - 6);
    g += `<path d="M${pt(s1)} L${pt(s2)}" stroke="#e0c49c" stroke-width="${(5 / zz).toFixed(1)}"/>`;
  }
  return g;
}
function door(side, z, lit) {
  const ww = 0.09; const p1 = P(side, z - ww, 0), p2 = P(side, z + ww, 0), p3 = P(side, z + ww, 100), p4 = P(side, z - ww, 100), top = P(side, z, 128);
  return `<path d="M${pt(p1)} L${pt(p2)} L${pt(p3)} Q${pt(top)} ${pt(p4)} Z" fill="${lit ? '#7a4a28' : '#4a2e1c'}"/>`;
}
function lamp(side, z) {
  const b = P(side, z, 170), t = P(side * 0.92, z, 170), s = 1 / z;
  return `<circle cx="${t[0].toFixed(1)}" cy="${t[1].toFixed(1)}" r="${(120 * s).toFixed(1)}" fill="url(#lglow114)"/><path d="M${pt(b)} L${pt(t)}" stroke="#2a1e18" stroke-width="${(4 * s).toFixed(1)}"/><path d="M${(t[0] - 9 * s).toFixed(1)} ${t[1].toFixed(1)} h${(18 * s).toFixed(1)} l${(-3 * s).toFixed(1)} ${(26 * s).toFixed(1)} h${(-12 * s).toFixed(1)} Z" fill="#ffe6a0"/><path d="M${(t[0] - 11 * s).toFixed(1)} ${t[1].toFixed(1)} h${(22 * s).toFixed(1)}" stroke="#2a1e18" stroke-width="${(4 * s).toFixed(1)}"/>`;
}
const segs = (side, seed) => { const out = []; let z = 9; while (z > 0.45) { const z0 = Math.max(0.45, z - (0.6 + r() * 1.2) * (z / 3)); out.push([z0, z, 220 + r() * 160, pal[Math.floor(r() * pal.length)]]); z = z0; } return out; };
export default () => {
  const L = segs(-1), R = segs(1);
  const far = (arr, side) => arr.map(([z0, z1, h, c]) => facade(side, z0, z1, h, c) + (r() < 0.6 ? door(side, (z0 + z1) / 2, r() < 0.5) : '')).join('');
  return frame(`
  <rect width="${S}" height="${S}" fill="url(#sk114)"/>
  ${Array.from({ length: 70 }, () => `<circle cx="${(120 + r() * 280).toFixed(1)}" cy="${(r() * 220).toFixed(1)}" r="${(0.4 + r() * 1).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('')}
  <!-- the far end of the lane: a small lit arch and a dome beyond -->
  <path d="M232 236 Q262 196 292 236 Z" fill="#2a2440"/>
  <path d="M${VX - 30} 262 V210 H${VX + 30} V262 Z" fill="#8a6a54"/>
  <path d="M${VX - 12} 262 V236 Q${VX} 222 ${VX + 12} 236 V262 Z" fill="#ffd890"/>
  <!-- the lane's paving, rising gently away -->
  <path d="M${pt(P(-1, 0.4))} L${pt(P(-1, 9))} L${pt(P(1, 9))} L${pt(P(1, 0.4))} Z" fill="url(#pave114)"/>
  ${Array.from({ length: 22 }, (_, i) => { const z = 0.5 + Math.pow(i / 21, 1.6) * 8.4; return `<path d="M${pt(P(-1, z))} L${pt(P(1, z))}" stroke="#2a2030" stroke-width="${(2.4 / z).toFixed(1)}" opacity="0.6"/>`; }).join('')}
  ${[-0.6, -0.2, 0.2, 0.6].map((k) => `<path d="M${pt(P(k, 0.8))} L${pt(P(k, 9))}" stroke="#2a2030" stroke-width="1" opacity="0.35"/>`).join('')}
  <!-- warm pools of lamplight on the paving -->
  ${[1.4, 2.6, 4.6].map((z, i) => { const [x, y] = P(i % 2 ? 0.5 : -0.5, z); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(200 / z).toFixed(1)}" ry="${(50 / z).toFixed(1)}" fill="url(#pool114)"/>`; }).join('')}
  <!-- houses on both sides, far to near -->
  ${far(L, -1)}${far(R, 1)}
  ${[2.2, 4.4, 7].map((z) => lamp(-1, z)).join('')}${[1.6, 3.2, 5.6].map((z) => lamp(1, z)).join('')}
  <!-- a potted plant by a near doorstep, and a step -->
  <path d="M${pt(P(1, 1.5))} L${pt(P(0.8, 1.5))} L${pt(P(0.8, 1.5, 18))} L${pt(P(1, 1.5, 18))} Z" fill="#8a7a6a"/>
  <g transform="translate(${P(0.84, 1.3)[0].toFixed(1)} ${P(0.84, 1.3)[1].toFixed(1)})"><path d="M-16 0 L-12 -26 H12 L16 0 Z" fill="#9a4e2c"/>${Array.from({ length: 10 }, (_, i) => { const a = -1.3 + i * 0.29, l = 30 + r() * 14; return `<path d="M0 -26 q${(Math.sin(a) * l * 0.4).toFixed(1)} ${(-l * 0.6).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)} ${(-Math.cos(a) * l).toFixed(1)}" stroke="${i % 2 ? '#2e4a2e' : '#3e5e36'}" stroke-width="3" fill="none" stroke-linecap="round"/>`; }).join('')}</g>
  <rect width="${S}" height="${S}" fill="url(#vig114)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk114" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060a24"/><stop offset="0.45" stop-color="#1a2050"/><stop offset="0.6" stop-color="#3a3060"/></linearGradient>
  <linearGradient id="pave114" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a40"/><stop offset="1" stop-color="#6a5248"/></linearGradient>
  <linearGradient id="shade114" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101030" stop-opacity="0.75"/><stop offset="1" stop-color="#101030" stop-opacity="0.35"/></linearGradient>
  <linearGradient id="win114" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe8a8"/><stop offset="1" stop-color="#f0a850"/></linearGradient>
  <radialGradient id="wglow114" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd890" stop-opacity="0.3"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
  <radialGradient id="lglow114" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd890" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
  <radialGradient id="pool114" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffc870" stop-opacity="0.35"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig114" cx="0.5" cy="0.5" r="0.72"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient>` });
};
