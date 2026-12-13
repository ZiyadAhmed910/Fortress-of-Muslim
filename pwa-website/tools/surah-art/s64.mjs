import { frame, glow, rng, S, C } from './common.mjs';
// 64 At-Taghabun: an empty market street at sunset, stalls closed down on both sides,
// the sun setting at the far end (the day of loss and gain).
const r = rng(640);
const VX = C, VY = 270;
// a point at street position: side -1/1, depth z>=1 (1 = nearest), height h above ground (in near units)
const pt = (side, z, along, h) => [VX + (side * along - 0) / z, VY + (240 - h) / z];
const stall = (side, z1, z2, awn, i) => {
  // z1 = near edge, z2 = far edge. x offsets are in "near units" from the street centre.
  const s = side; const X = (x, z) => VX + s * x / z; const Y = (h, z) => VY + (240 - h) / z;
  const quadR = (x, h1, h2) => `M${X(x, z1)} ${Y(h1, z1)} L${X(x, z2)} ${Y(h1, z2)} L${X(x, z2)} ${Y(h2, z2)} L${X(x, z1)} ${Y(h2, z1)} Z`;
  const back = quadR(320, 0, 360);
  const counter = quadR(210, 0, 100);
  const counterTop = `M${X(210, z1)} ${Y(100, z1)} L${X(210, z2)} ${Y(100, z2)} L${X(240, z2)} ${Y(100, z2)} L${X(240, z1)} ${Y(100, z1)} Z`;
  // partition wall facing us at the near edge, from the street-side post to the back
  const part = `M${X(284, z1)} ${Y(0, z1)} L${X(284, z1)} ${Y(372, z1)} L${X(320, z1)} ${Y(372, z1)} L${X(320, z1)} ${Y(0, z1)} Z`;
  const awning = `M${X(320, z1)} ${Y(372, z1)} L${X(320, z2)} ${Y(372, z2)} L${X(150, z2)} ${Y(262, z2)} L${X(150, z1)} ${Y(262, z1)} Z`;
  const stripes = Array.from({ length: 4 }, (_, k) => { const a = z1 + (z2 - z1) * k / 4, b = z1 + (z2 - z1) * (k + 0.5) / 4; return `<path d="M${X(320, a)} ${Y(372, a)} L${X(320, b)} ${Y(372, b)} L${X(150, b)} ${Y(262, b)} L${X(150, a)} ${Y(262, a)} Z" fill="#f4e2c0" fill-opacity="0.8"/>`; }).join('');
  const valance = `M${X(150, z1)} ${Y(262, z1)} L${X(150, z2)} ${Y(262, z2)} L${X(150, z2)} ${Y(246, z2)} L${X(150, z1)} ${Y(246, z1)} Z`;
  const crate = [0.35, 0.7].map((t) => { const z = z1 + (z2 - z1) * t; const x = X(225, z), y = Y(100, z), w = 26 / z, h = 20 / z; return `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="#9a6a3a"/><path d="M${x - w / 2} ${y - h / 2} h${w}" stroke="#6a4424" stroke-width="${(1.6 / z).toFixed(1)}"/>`; }).join('');
  return `<path d="${back}" fill="#5a3a3a"/><path d="${counter}" fill="${['#8a5a3e', '#7e5238', '#946446'][i % 3]}"/><path d="${counterTop}" fill="#b88660"/>${crate}
    <path d="${part}" fill="${['#c89a74', '#bc8e6a', '#d2a47c'][i % 3]}"/>
    <path d="${awning}" fill="${awn}"/>${stripes}<path d="${valance}" fill="${awn}"/>
    <path d="M${X(156, z1)} ${Y(250, z1)} V${Y(0, z1)}" stroke="#4a3020" stroke-width="${(5 / z1).toFixed(1)}"/>`;
};
export default () => frame(`
  <circle cx="${VX}" cy="${VY - 20}" r="200" fill="url(#sun)"/>
  <circle cx="${VX}" cy="${VY - 6}" r="34" fill="#ffd89a"/>
  <path d="M-20 ${VY} H532 V${VY + 240} H-20 Z" fill="#9a6a50"/>
  <!-- the street, paved, narrowing to the far end -->
  <path d="M-200 ${VY + 240} L${VX} ${VY} L712 ${VY + 240} V540 H-200 Z" fill="#b88a64"/>
  <g stroke="#9a6e4c" stroke-width="1.2">${Array.from({ length: 9 }, (_, i) => `<line x1="${VX}" y1="${VY}" x2="${VX + (i - 4) * 60}" y2="532"/>`).join('')}${[1.2, 1.6, 2.2, 3.2, 5].map((z) => `<line x1="${VX - 250 / z}" y1="${VY + 240 / z}" x2="${VX + 250 / z}" y2="${VY + 240 / z}"/>`).join('')}</g>
  <!-- stalls, far to near so the near ones overlap -->
  ${[[7, 10], [5, 7], [3.6, 5], [2.6, 3.6], [1.85, 2.6], [1.3, 1.85]].map(([a, b], i) => stall(-1, b, a, ['#a8402e', '#2e6a6a', '#c8862e', '#7a3a5a', '#3a5a8a', '#b8602e'][i], i) + stall(1, b, a, ['#3a5a8a', '#c8862e', '#a8402e', '#2e6a6a', '#b8602e', '#7a3a5a'][i], i + 1)).join('')}
  <!-- a few things left behind on the street -->
  <ellipse cx="${VX - 60}" cy="470" rx="22" ry="7" fill="#6a4424" fill-opacity="0.4"/>
  <path d="M${VX - 80} 468 Q${VX - 60} 446 ${VX - 40} 468 Z" fill="#c8a060"/>
  <path d="M${VX - 80} 468 Q${VX - 60} 452 ${VX - 40} 468" stroke="#8a6434" stroke-width="2" fill="none"/>
  <path d="M${VX + 40} 430 l18 -4 l4 6 l-18 4 Z" fill="#e2c48e"/>
  <rect x="0" y="0" width="${S}" height="${S}" fill="url(#dusk)"/>
`, { sky: ['#3a3060', '#c06a5a', '#f4b47a'], lattice: false, defs: `
  ${glow('sun', 0.5, 0.5, 0.5, '#ffcc88', 0.7)}
  <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="#2a1a30" stop-opacity="0"/><stop offset="1" stop-color="#2a1a30" stop-opacity="0.35"/></linearGradient>` });
