import { frame, rng, S } from './common.mjs';
// 99 Az-Zalzalah: when the earth is shaken and brings out its burdens (99:1-2): dry cracked
// earth stretching to the horizon, split by a deep rift from which light rises.
const r = rng(990);
const H = 250;
// ground plane: u across (-1..1 at the near edge), v depth 0 (near) .. 1 (horizon)
const P = (u, v) => { const d = 1 / (0.35 + v * 3.2); return [256 + u * 300 * d, H + (532 - H) * d * 0.35 / 0.35 * 0.98]; };
const Z = (v) => 1 + 30 * Math.pow(v, 1.6);
const proj = (u, v) => { const z = Z(v); return [256 + (u * 420) / z, H + 300 / z]; };
export default () => {
  // jittered grid of mud plates, drawn as quads with a gap, in perspective
  let plates = '';
  const NU = 16, NV = 26; const pts = [];
  for (let j = 0; j <= NV; j++) { pts.push([]); const v = j / NV, span = 1.5 * Z(v); for (let i = -1; i <= NU; i++) pts[j].push([((i + (j % 2) * 0.5) / NU * 2 - 1) * span + (r() - 0.5) * span * 0.07, v + (j % NV ? (r() - 0.5) * 0.012 : 0)]); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU + 1; i++) {
    const q = [pts[j][i], pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]];
    const c = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const sh = q.map(([u, v]) => proj(c[0] + (u - c[0]) * 0.9, c[1] + (v - c[1]) * 0.9));
    const lit = 0.55 + r() * 0.25 + (1 - c[1]) * 0.1;
    const col = `rgb(${Math.round(196 * lit + 30)},${Math.round(150 * lit + 20)},${Math.round(104 * lit + 14)})`;
    plates += `<path d="M${sh.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z" fill="${col}"/>`;
    if (c[1] < 0.3) { const [a, b] = [sh[0], sh[1]]; plates += `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="#f0d4a8" stroke-width="${(1.6 - c[1] * 4).toFixed(1)}" opacity="0.6"/>`; }
  }
  // the rift: a jagged opening running from the near ground toward the horizon
  const rift = []; let ru = 0; for (let k = 0; k <= 20; k++) { const v = (k / 20) * 0.55; ru += (r() - 0.5) * 0.22; ru *= 0.85; rift.push([ru + Math.sin(v * 9) * 0.18, v]); }
  const L = rift.map(([u, v]) => proj(u - 0.26 * (1 - v * 1.5) - r() * 0.12 + (r() < 0.3 ? 0.06 : 0), v));
  const R = rift.map(([u, v]) => proj(u + 0.26 * (1 - v * 1.5) + r() * 0.12 - (r() < 0.3 ? 0.06 : 0), v)).reverse();
  const riftD = `M${[...L, ...R].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`;
  const innerL = rift.map(([u, v]) => proj(u - 0.11 * (1 - v * 1.6), v)), innerR = rift.map(([u, v]) => proj(u + 0.11 * (1 - v * 1.6), v)).reverse();
  const innerD = `M${[...innerL, ...innerR].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`;
  return frame(`
  <rect width="${S}" height="${H + 2}" fill="url(#sk99)"/>
  ${Array.from({ length: 40 }, () => { const x = r() * 512, y = r() * 140; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 0.8).toFixed(2)}" fill="#fff" opacity="${(0.2 + r() * 0.4).toFixed(2)}"/>`; }).join('')}
  <path d="M-20 ${H} L60 ${H - 12} L120 ${H - 6} L180 ${H - 18} L240 ${H - 8} L300 ${H - 14} L370 ${H - 4} L440 ${H - 16} L532 ${H - 6} V${H + 2} H-20 Z" fill="#5a3e3a"/>
  <rect y="${H}" width="${S}" height="${S - H}" fill="#3a2418"/>
  ${plates}
  <rect y="${H}" width="${S}" height="60" fill="url(#haze99)"/>
  <!-- the rift and the light rising out of it -->
  <path d="${riftD}" fill="#2a160e"/>
  <path d="${innerD}" fill="url(#riftglow)"/>
  <path d="${innerD}" fill="#fff6d8" opacity="0.5" transform="translate(0 2)"/>
  ${L.map(([x, y], i) => i % 2 ? '' : `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(-2 - r() * 6).toFixed(1)} ${(2 + r() * 4).toFixed(1)}" stroke="#ffd890" stroke-width="1.5" opacity="0.6"/>`).join('')}
  <ellipse cx="262" cy="300" rx="120" ry="260" fill="url(#rise2)"/>
  ${Array.from({ length: 80 }, () => { const t = r(), x = 256 + (r() - 0.5) * (60 + t * 220), y = 500 - t * 380; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8 + r() * 1.6).toFixed(1)}" fill="#fff4d0" opacity="${(0.25 + (1 - t) * 0.6).toFixed(2)}"/>`; }).join('')}
  <!-- dust lifted by the shaking, low over the ground -->
  ${Array.from({ length: 8 }, () => { const x = r() * 512, y = H + 10 + r() * 40, w = 60 + r() * 100; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(w / 2).toFixed(1)}" ry="${(6 + r() * 6).toFixed(1)}" fill="#c8a080" opacity="0.18"/>`; }).join('')}
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk99" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e1a34"/><stop offset="0.6" stop-color="#5a3a48"/><stop offset="1" stop-color="#b8705a"/></linearGradient>
  <linearGradient id="haze99" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8705a" stop-opacity="0.6"/><stop offset="1" stop-color="#b8705a" stop-opacity="0"/></linearGradient>
  <linearGradient id="riftglow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4d0"/><stop offset="1" stop-color="#ffc870"/></linearGradient>
  <radialGradient id="rise2" cx="0.5" cy="0.6" r="0.45"><stop offset="0" stop-color="#fff4d0" stop-opacity="0.5"/><stop offset="0.5" stop-color="#fff4d0" stop-opacity="0.15"/><stop offset="1" stop-color="#fff4d0" stop-opacity="0"/></radialGradient><linearGradient id="rise" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4d0" stop-opacity="0.45"/><stop offset="0.6" stop-color="#fff4d0" stop-opacity="0.12"/><stop offset="1" stop-color="#fff4d0" stop-opacity="0"/></linearGradient>` });
};
