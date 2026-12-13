import { frame, rng, archPath, S } from './common.mjs';
// 73 Al-Muzzammil: a prayer mat laid by a window in the depth of the night, moonlight
// falling across it (73:1-6).
const r = rng(730);
// back wall rectangle and the vanishing point of the room
const BW = { x0: 70, x1: 442, y0: 30, y1: 330 };
// a point on the mat: u across (-1..1), v from far end (0) to near end (1)
const P = (u, v) => { const y = 352 + v * 132, hw = 64 + v * 46; return [256 + u * hw, y]; };
const poly = (pts) => pts.map(([u, v]) => P(u, v).map((n) => n.toFixed(1)).join(' ')).join(' L');
const rugArch = (k) => {
  // the mihrab arch woven into the mat, in mat coordinates
  const pts = [];
  pts.push([-0.62 * k, 0.92]);
  for (let i = 0; i <= 20; i++) { const t = i / 20, a = Math.PI * t; pts.push([-0.62 * k * Math.cos(a), 0.36 - 0.2 * k * Math.sin(a) - (i === 10 ? 0.06 * k : 0)]); }
  pts.push([0.62 * k, 0.92]);
  return `M${poly(pts)} Z`;
};
export default () => frame(`
  <!-- room: back wall, side walls, floor -->
  <rect x="0" y="0" width="${S}" height="${S}" fill="#1a1626"/>
  <rect x="${BW.x0}" y="${BW.y0}" width="${BW.x1 - BW.x0}" height="${BW.y1 - BW.y0}" fill="url(#wall)"/>
  <path d="M0 0 L${BW.x0} ${BW.y0} L${BW.x0} ${BW.y1} L0 ${S} Z" fill="#14111e"/>
  <path d="M${S} 0 L${BW.x1} ${BW.y0} L${BW.x1} ${BW.y1} L${S} ${S} Z" fill="#17131f"/>
  <path d="M0 ${S} L${BW.x0} ${BW.y1} L${BW.x1} ${BW.y1} L${S} ${S} Z" fill="url(#floor)"/>
  <g stroke="#2a2434" stroke-width="1">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => `<line x1="${256 + i * 46}" y1="${BW.y1}" x2="${256 + i * 140}" y2="${S}"/>`).join('')}</g>
  <!-- the arched window with the night outside -->
  <path d="${archPath(168, 344, 300, 140, 64)}" fill="#3a3248"/>
  <path d="${archPath(180, 332, 292, 146, 78)}" fill="url(#night)"/>
  <g clip-path="url(#win)">
    ${Array.from({ length: 50 }, () => `<circle cx="${(180 + r() * 152).toFixed(1)}" cy="${(80 + r() * 200).toFixed(1)}" r="${(0.5 + r() * 1).toFixed(2)}" fill="#e8f0ff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`).join('')}
    <circle cx="290" cy="130" r="30" fill="#fff6dc" opacity="0.18" filter="url(#soft)"/>
    <circle cx="290" cy="130" r="17" fill="#fff4d8"/><circle cx="298" cy="125" r="15" fill="#162040"/>
    <path d="M180 270 Q220 256 256 262 Q300 252 332 266 V300 H180 Z" fill="#0c1022"/>
  </g>
  <!-- window bars and sill -->
  <g stroke="#3a3248" stroke-width="5"><line x1="256" y1="80" x2="256" y2="292"/><line x1="180" y1="200" x2="332" y2="200"/></g>
  <rect x="158" y="298" width="196" height="12" rx="2" fill="#4a4058"/>
  <rect x="158" y="298" width="196" height="3" fill="#6a5e7a"/>
  <!-- moonlight through the window falling onto the floor -->
  <path d="M184 300 L332 300 L300 ${S} L110 ${S} Z" fill="url(#beam)"/>
  <!-- the prayer mat -->
  <path d="M${poly([[-1, 0], [1, 0], [1, 1], [-1, 1]])} Z" fill="#7a1e2a"/>
  <path d="M${poly([[-0.86, 0.06], [0.86, 0.06], [0.86, 0.96], [-0.86, 0.96]])} Z" fill="none" stroke="#d8a64a" stroke-width="2"/>
  <path d="M${poly([[-0.78, 0.1], [0.78, 0.1], [0.78, 0.94], [-0.78, 0.94]])} Z" fill="#8e2632"/>
  <path d="${rugArch(1)}" fill="#5a1620" stroke="#d8a64a" stroke-width="1.6"/>
  <path d="${rugArch(0.7)}" fill="none" stroke="#c89040" stroke-width="1" stroke-opacity="0.7"/>
  ${[0.5, 0.62, 0.74].map((v) => `<path d="M${poly([[-0.3, v], [0, v - 0.05], [0.3, v], [0, v + 0.05]])} Z" fill="#c89040" opacity="0.7"/>`).join('')}
  ${[-0.92, 0.92].map((u) => Array.from({ length: 11 }, (_, i) => `<circle cx="${P(u, 0.08 + i * 0.084)[0].toFixed(1)}" cy="${P(u, 0.08 + i * 0.084)[1].toFixed(1)}" r="1.4" fill="#d8a64a"/>`).join('')).join('')}
  <!-- fringe on the near end -->
  <g stroke="#e8d8b0" stroke-width="1.2">${Array.from({ length: 30 }, (_, i) => { const [x, y] = P(-1 + (i + 0.5) * 2 / 30, 1); return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 6).toFixed(1)}"/>`; }).join('')}</g>
  <!-- moonlight laid over the mat -->
  <path d="M${poly([[-1, 0], [1, 0], [1, 1], [-1, 1]])} Z" fill="url(#beam)" opacity="0.9"/>
  <!-- a folded book stand with the Qur'an beside the mat -->
  <g transform="translate(386 404)">
    <!-- folding wooden book stand: two crossed boards, the open Qur'an resting in the upper V -->
    <ellipse cx="0" cy="34" rx="40" ry="5" fill="#0e0b14" opacity="0.6"/>
    <path d="M-28 34 L22 -6 L28 -2 L-20 36 Z" fill="#6a4a2c"/>
    <path d="M28 34 L-22 -6 L-28 -2 L20 36 Z" fill="#7e5834"/>
    <path d="M-22 -6 L28 34" stroke="#9a7448" stroke-width="1.2"/>
    <path d="M0 14 L-34 -14 L-30 -18 L0 6 L30 -18 L34 -14 Z" fill="#f0e6cc"/>
    <path d="M0 6 L-30 -18 L-28 -20 L0 3 L28 -20 L30 -18 Z" fill="#fff8e6"/>
    <path d="M0 14 L-36 -12 L-34 -14 L0 12 L34 -14 L36 -12 Z" fill="#1e5a3a"/>
    ${[0.3, 0.5, 0.7].map((t) => `<path d="M${(-30 * t).toFixed(1)} ${(6 - 24 * t).toFixed(1)} L${(-30 * t - 6).toFixed(1)} ${(6 - 24 * t - 4).toFixed(1)} M${(30 * t).toFixed(1)} ${(6 - 24 * t).toFixed(1)} L${(30 * t + 6).toFixed(1)} ${(6 - 24 * t - 4).toFixed(1)}" stroke="#b8a888" stroke-width="0.8"/>`).join('')}
  </g>
`, { sky: ['#1a1626', '#1a1626', '#1a1626'], lattice: false, defs: `
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#221c30"/><stop offset="1" stop-color="#2c2438"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241e2c"/><stop offset="1" stop-color="#1a1520"/></linearGradient>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1030"/><stop offset="1" stop-color="#1e2a54"/></linearGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8d8ff" stop-opacity="0.22"/><stop offset="1" stop-color="#c8d8ff" stop-opacity="0.08"/></linearGradient>
  <clipPath id="win"><path d="${archPath(180, 332, 292, 146, 78)}"/></clipPath>
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>` });
