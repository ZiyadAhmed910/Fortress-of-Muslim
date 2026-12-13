import { frame, rng, S } from './common.mjs';
// 110 An-Nasr: "and you see the people entering into the religion of Allah in crowds" (110:2) —
// Makkah at night seen from the surrounding hills: the Sacred Mosque glowing at the centre and
// streams of light flowing in along every road toward it. People are shown only as light.
const r = rng(1100);
const CX = 256, CY = 330;
function crestOf(pts, j) { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; for (let k = 0; k < 5; k++) { const t = k / 5; o.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (k ? (r() - 0.5) * j : 0)]); } } o.push(pts[pts.length - 1]); return o; }
const mt = (pts, j, fill) => { const o = crestOf(pts, j); return `<path d="M${o.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} L${o[o.length - 1][0]} 540 L${o[0][0]} 540 Z" fill="${fill}"/>`; };
// roads: from an edge point, curving in to the mosque
const roads = [[-20, 300, -20], [-20, 420, 30], [60, 540, 20], [200, 540, -10], [330, 540, 14], [470, 540, -24], [532, 430, -30], [532, 290, 20], [120, 250, 0], [400, 250, 0]];
const roadPt = ([sx, sy, b], t) => { const x = sx + (CX - sx) * t + Math.sin(t * Math.PI) * b; const y = sy + (CY - sy) * t + Math.sin(t * Math.PI) * Math.abs(b) * 0.3; return [x, y]; };
const roadPolys = roads.map((rd) => Array.from({ length: 30 }, (_, i) => roadPt(rd, i / 29)));
const nearRoad = (x, y, d) => roadPolys.some((pts) => pts.some(([px, py]) => Math.hypot(px - x, (py - y) * 1.6) < d));
const blocks = (() => { const out = []; for (let i = 0; i < 900 && out.length < 190; i++) { const x = 10 + r() * 492, y = 236 + Math.pow(r(), 0.9) * 230; const dx = (x - CX) / 150, dy = (y - CY - 6) / 56; if (dx * dx + dy * dy < 1) continue; const k = 0.4 + (y - 236) / 230 * 1.2; if (nearRoad(x, y, 7 + 6 * k)) continue; out.push([x, y, k]); } return out.sort((a, b) => a[1] - b[1]); })();
const block = ([x, y, k]) => { const w = (6 + r() * 9) * k, h = (5 + r() * 9) * k, d = 3 * k; let g = `<path d="M${x.toFixed(1)} ${y.toFixed(1)} h${w.toFixed(1)} v${(-h).toFixed(1)} h${(-w).toFixed(1)} Z" fill="#2a2640"/><path d="M${(x + w).toFixed(1)} ${y.toFixed(1)} l${d.toFixed(1)} ${(-d * 0.6).toFixed(1)} v${(-h).toFixed(1)} l${(-d).toFixed(1)} ${(d * 0.6).toFixed(1)} Z" fill="#1c1a30"/><path d="M${x.toFixed(1)} ${(y - h).toFixed(1)} l${d.toFixed(1)} ${(-d * 0.6).toFixed(1)} h${w.toFixed(1)} l${(-d).toFixed(1)} ${(d * 0.6).toFixed(1)} Z" fill="#36324c"/>`; const nw = Math.max(1, Math.floor(w / (3.2 * k))), nh = Math.max(1, Math.floor(h / (3.6 * k))); for (let i = 0; i < nw; i++) for (let j = 0; j < nh; j++) if (r() < 0.55) g += `<rect x="${(x + 1 * k + i * 3.2 * k).toFixed(1)}" y="${(y - h + 1.2 * k + j * 3.6 * k).toFixed(1)}" width="${(1.4 * k).toFixed(1)}" height="${(1.6 * k).toFixed(1)}" fill="${r() < 0.7 ? '#ffd890' : '#fff4e0'}" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`; return g; };
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk110)"/>
  ${Array.from({ length: 80 }, () => `<circle cx="${(r() * 512).toFixed(1)}" cy="${(r() * 190).toFixed(1)}" r="${(0.4 + r() * 1).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('')}
  <!-- the city's glow on the sky -->
  <ellipse cx="${CX}" cy="${CY - 20}" rx="300" ry="150" fill="url(#cg110)"/>
  <!-- surrounding mountains -->
  ${mt([[-20, 200], [40, 160], [100, 190], [160, 176], [220, 214], [300, 196], [360, 168], [420, 186], [480, 158], [532, 180]], 16, '#1a1e34')}
  <path d="M-20 260 Q256 236 532 260 V540 H-20 Z" fill="#1e2038"/>
  <!-- city lights spread across the valley floor and up the slopes -->
  ${Array.from({ length: 240 }, () => { const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7); const x = CX + Math.cos(a) * d * 300, y = CY + Math.sin(a) * d * 120 - 10; if (y < 214) return ''; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + r() * 0.9).toFixed(1)}" fill="${r() < 0.7 ? '#ffd890' : '#fff4e0'}" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
  <!-- nearer dark hills on both sides, with scattered lights -->
  ${mt([[-20, 330], [30, 300], [80, 340], [120, 380], [160, 430], [190, 540]], 14, '#14162a')}
  ${mt([[330, 540], [370, 430], [410, 380], [450, 330], [500, 300], [532, 316]], 14, '#14162a')}
  ${Array.from({ length: 60 }, () => { const left = r() < 0.5; const x = left ? r() * 150 : 380 + r() * 150, y = 360 + r() * 170; if (left ? x > 120 + (y - 380) * 0.6 : x < 410 - (y - 380) * 0.6) return ''; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8 + r()).toFixed(1)}" fill="#ffd890" opacity="${(0.3 + r() * 0.4).toFixed(2)}"/>`; }).join('')}
  <!-- the roads, each carrying a stream of light toward the mosque -->
  ${roads.map((rd) => { const pts = Array.from({ length: 30 }, (_, i) => roadPt(rd, i / 29)); return `<path d="M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}" stroke="#ffcf78" stroke-width="5" fill="none" opacity="0.18" filter="url(#bl110s)"/><path d="M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}" stroke="#3a3048" stroke-width="2" fill="none" opacity="0.6"/>`; }).join('')}
  ${roads.map((rd) => Array.from({ length: 46 }, () => { const t = Math.pow(r(), 0.6) * 0.96; const [x, y] = roadPt(rd, t); const s = 0.5 + (1 - t) * 0.9; return `<circle cx="${(x + (r() - 0.5) * 3).toFixed(1)}" cy="${(y + (r() - 0.5) * 2).toFixed(1)}" r="${s.toFixed(1)}" fill="${r() < 0.6 ? '#fff2c8' : '#ffd890'}" opacity="${(0.6 + r() * 0.4).toFixed(2)}"/>`; }).join('')).join('')}
  ${blocks.filter((b) => b[1] < CY).map(block).join('')}
  <!-- the Sacred Mosque: a ring of arcaded halls around a bright open courtyard, the Kaaba at its heart -->
  <ellipse cx="${CX}" cy="${CY + 4}" rx="190" ry="80" fill="url(#hg110)"/>
  ${(() => { const RX = 106, RY = 37, Hh = 15; const arc = (rx, ry, dy, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [CX + Math.cos(a) * rx, CY + dy + Math.sin(a) * ry]; });
    const lower = arc(RX, RY, 0, 0, Math.PI); const lowerB = arc(RX, RY, Hh, Math.PI, 0);
    let g = `<path d="M${lower.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} L${lowerB.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z" fill="#8a7a64"/>`;
    // two rows of lit arches on the outer front face
    for (let row = 0; row < 2; row++) for (let i = 1; i < 34; i++) { const a = Math.PI * i / 34; const x = CX + Math.cos(a) * RX, y = CY + Math.sin(a) * RY + 3 + row * 8; const w = 2.6 * Math.sin(a) + 0.6; g += `<path d="M${(x - w).toFixed(1)} ${(y + 5).toFixed(1)} V${(y + 1.5).toFixed(1)} Q${x.toFixed(1)} ${(y - 0.6).toFixed(1)} ${(x + w).toFixed(1)} ${(y + 1.5).toFixed(1)} V${(y + 5).toFixed(1)} Z" fill="${row ? '#ffd890' : '#ffe8b0'}" opacity="0.9"/>`; }
    g += `<ellipse cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}" fill="#d8ccb4"/>`;
    // little domes on the roof ring
    g += Array.from({ length: 40 }, (_, i) => { const a = Math.PI * 2 * i / 40; const x = CX + Math.cos(a) * (RX - 10), y = CY + Math.sin(a) * (RY - 4); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.6" ry="1.4" fill="#eee4d0"/>`; }).join('');
    // courtyard: the inner far wall face is seen, lit arches in it
    const IRX = 70, IRY = 23;
    const upper = arc(IRX, IRY, 0, Math.PI, 2 * Math.PI); const upperB = arc(IRX, IRY, 12, 2 * Math.PI, Math.PI);
    g += `<ellipse cx="${CX}" cy="${CY}" rx="${IRX}" ry="${IRY}" fill="#f8f0dc"/>`;
    g += `<path d="M${upper.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} L${upperB.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z" fill="#b8a888"/>`;
    for (let i = 1; i < 26; i++) { const a = Math.PI + Math.PI * i / 26; const x = CX + Math.cos(a) * IRX, y = CY + Math.sin(a) * IRY + 3; const w = 2 * Math.abs(Math.sin(a)) + 0.6; g += `<path d="M${(x - w).toFixed(1)} ${(y + 7).toFixed(1)} V${(y + 2).toFixed(1)} Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + 2).toFixed(1)} V${(y + 7).toFixed(1)} Z" fill="#fff0c0"/>`; }
    g += `<ellipse cx="${CX}" cy="${CY + 8}" rx="${IRX - 4}" ry="${IRY - 8}" fill="#fffaf0"/>`;
    g += [0.35, 0.6, 0.85].map((k) => `<ellipse cx="${CX}" cy="${CY + 8}" rx="${(64 * k).toFixed(1)}" ry="${(14 * k).toFixed(1)}" fill="none" stroke="#f0dcb0" stroke-width="1.4" opacity="0.7"/>`).join('');
    return g; })()}
  <g transform="translate(0 8)"><path d="M${CX - 7} ${CY + 3} L${CX + 1} ${CY + 5} L${CX + 1} ${CY - 6} L${CX - 7} ${CY - 8} Z" fill="#141010"/><path d="M${CX + 1} ${CY + 5} L${CX + 8} ${CY + 2} L${CX + 8} ${CY - 8} L${CX + 1} ${CY - 6} Z" fill="#000"/><path d="M${CX - 7} ${CY - 8} L${CX + 1} ${CY - 6} L${CX + 8} ${CY - 8} L${CX} ${CY - 10} Z" fill="#2a2424"/><path d="M${CX - 7} ${CY - 5} L${CX + 1} ${CY - 3} L${CX + 8} ${CY - 5}" stroke="#d8b050" stroke-width="1" fill="none"/></g>
  <!-- slender minarets with balconies around the halls -->
  ${[[-92, -20, 60], [92, -20, 60], [-50, -35, 54], [50, -35, 54], [-110, 8, 64], [110, 8, 64]].sort((p, q) => p[1] - q[1]).map(([dx, dy, h]) => { const x = CX + dx, y = CY + dy; return `<path d="M${x - 3.4} ${y} L${x - 2.6} ${y - h} L${x + 2.6} ${y - h} L${x + 3.4} ${y} Z" fill="url(#mn110)"/>${[0.4, 0.68, 0.9].map((k) => `<rect x="${x - 4.6}" y="${(y - h * k).toFixed(1)}" width="9.2" height="2" fill="#e8dcc4"/><rect x="${x - 4}" y="${(y - h * k + 2).toFixed(1)}" width="8" height="1.6" fill="#ffd890" opacity="0.8"/>`).join('')}<path d="M${x - 2.6} ${y - h} Q${x} ${y - h - 9} ${x + 2.6} ${y - h} Z" fill="#c8b890"/><path d="M${x} ${y - h - 8} V${y - h - 13}" stroke="#d8c08a" stroke-width="0.9"/><circle cx="${x}" cy="${y - h - 14}" r="1.3" fill="#d8c08a"/>`; }).join('')}
  ${blocks.filter((b) => b[1] >= CY).map(block).join('')}
  <rect width="${S}" height="${S}" fill="url(#vig110)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk110" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06081a"/><stop offset="0.45" stop-color="#1a1a3e"/><stop offset="1" stop-color="#3a2a48"/></linearGradient>
  <radialGradient id="cg110" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffb870" stop-opacity="0.35"/><stop offset="1" stop-color="#ffb870" stop-opacity="0"/></radialGradient>
  <radialGradient id="hg110" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff0c8" stop-opacity="0.7"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
  <filter id="bl110s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <linearGradient id="mn110" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8aa90"/><stop offset="0.5" stop-color="#f0e6d0"/><stop offset="1" stop-color="#c8b898"/></linearGradient>
  <radialGradient id="vig110" cx="0.5" cy="0.55" r="0.72"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient>` });
