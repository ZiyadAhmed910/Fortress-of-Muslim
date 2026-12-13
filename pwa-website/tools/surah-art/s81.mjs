import { frame, rng, ridgePath, S } from './common.mjs';
// 81 At-Takwir: the sun wound round and its light folded away, and the stars falling (81:1-2).
const r = rng(810);
const CX = 256, CY = 206, R = 64;
// a band winding round the sun's disc: a thick arc of dark cloth-like shadow
const band = (a0, a1, rad, w, c, op) => {
  const p = (a, rr) => [CX + Math.cos(a * Math.PI / 180) * rr, CY + Math.sin(a * Math.PI / 180) * rr * 0.92];
  const pts = []; for (let a = a0; a <= a1; a += 6) pts.push(p(a, rad + (a - a0) * 0.02));
  const outer = pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
  const inner = pts.map(([x, y], i) => { const a = a0 + i * 6; const [ix, iy] = p(a, rad - w * Math.sin(Math.PI * (i / (pts.length - 1)))); return `${ix.toFixed(1)} ${iy.toFixed(1)}`; }).reverse().join(' L');
  return `<path d="M${outer} L${inner} Z" fill="${c}" opacity="${op}"/>`;
};
// a curl of smoke spiralling in towards the sun's centre
function spiral(a0, turns, r1, r0, w, c, op) {
  const pts = []; const n = 60;
  for (let i = 0; i <= n; i++) { const t = i / n, a = (a0 + t * turns * 360) * Math.PI / 180, rr = r0 - (r0 - r1) * t; pts.push(`${(CX + Math.cos(a) * rr).toFixed(1)} ${(CY + Math.sin(a) * rr * 0.9).toFixed(1)}`); }
  return `<path d="M${pts.join(' L')}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
}
// a falling star: head below, tail trailing up behind it
const fall = (x, y, len, tilt, w, o) => `<line x1="${(x - tilt).toFixed(1)}" y1="${(y - len).toFixed(1)}" x2="${x}" y2="${y}" stroke="url(#ftail)" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/><circle cx="${x}" cy="${y}" r="${w * 1.2}" fill="#fff2d0" opacity="${o}"/><circle cx="${x}" cy="${y}" r="${w * 3}" fill="#ffd8a0" opacity="${o * 0.25}" filter="url(#soft)"/>`;
export default () => frame(`
  <!-- the dimmed sun and what is left of its glow -->
  <circle cx="${CX}" cy="${CY}" r="150" fill="url(#dimglow)"/>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#sun)"/>
  <!-- long dark cloud strata drawn across the sun, folding its light away -->
  <g filter="url(#cs)">
  ${[[-40, 18, 60, 420, 0.85], [-8, 30, 20, 500, 0.94], [26, 22, 90, 470, 0.9], [54, 14, 140, 380, 0.75]].map(([dy, h, x0, len, op], i) => { const y = CY + dy, x1 = x0 + len; const pts = []; for (let k = 0; k <= 20; k++) { const t = k / 20, x = x0 + t * len, th = h * Math.sin(Math.PI * t) * (0.7 + 0.3 * Math.sin(t * 9 + i)); pts.push([x, y + Math.sin(t * 4 + i) * 4, th]); } return `<path d="M${pts.map(([x, yy, th]) => `${x.toFixed(1)} ${(yy - th / 2).toFixed(1)}`).join(' L')} L${pts.reverse().map(([x, yy, th]) => `${x.toFixed(1)} ${(yy + th / 2).toFixed(1)}`).join(' L')} Z" fill="#22120c" opacity="${op}"/>`; }).join('')}
  </g>
  ${[[-40, 60, 420], [-8, 20, 500], [26, 90, 470]].map(([dy, x0, len], i) => `<path d="M${x0 + len * 0.3} ${CY + dy - 3 + Math.sin(1.2 + i) * 4} Q${x0 + len * 0.5} ${CY + dy - 6} ${x0 + len * 0.7} ${CY + dy - 3 + Math.sin(2.8 + i) * 4}" stroke="#e08a48" stroke-width="1.2" fill="none" opacity="0.4"/>`).join('')}
  <!-- faint stars still in the sky, and stars falling -->
  ${Array.from({ length: 60 }, () => { const x = r() * S, y = r() * 300; if (Math.hypot(x - CX, y - CY) < 110) return ''; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + r() * 0.9).toFixed(2)}" fill="#f0e4d0" opacity="${(0.3 + r() * 0.5).toFixed(2)}"/>`; }).join('')}
  ${[[70, 150, 90, 14, 2.2, 0.95], [130, 260, 70, 10, 1.8, 0.8], [400, 120, 110, 16, 2.4, 0.95], [450, 250, 80, 12, 2, 0.85], [340, 300, 60, 8, 1.6, 0.7], [180, 330, 50, 6, 1.4, 0.6], [30, 300, 60, 8, 1.6, 0.7], [490, 330, 50, 6, 1.4, 0.6]].map((a) => fall(...a)).join('')}
  <!-- a bare, still land -->
  <path d="${ridgePath(370, [[10, 0.015], [5, 0.04], [2, 0.11]], 8.1)}" fill="#2a1c18"/>
  <path d="M-20 420 Q140 400 280 414 Q420 428 532 406 V532 H-20 Z" fill="#20150f"/>
  <path d="M-20 420 Q140 400 280 414 Q420 428 532 406" stroke="#8a5a3a" stroke-width="1.4" fill="none" opacity="0.5"/>
  ${[[80, 476, 34], [400, 486, 44], [240, 506, 24]].map(([x, y, w]) => `<path d="M${x - w} ${y + 12} L${x - w * 0.8} ${y - w * 0.2} L${x - w * 0.4} ${y - w * 0.5} L${x - w * 0.1} ${y - w * 0.42} L${x + w * 0.2} ${y - w * 0.7} L${x + w * 0.6} ${y - w * 0.3} L${x + w} ${y + 12} Z" fill="#181009"/><path d="M${x - w * 0.4} ${y - w * 0.5} L${x - w * 0.1} ${y - w * 0.42} L${x + w * 0.2} ${y - w * 0.7}" stroke="#7a4e34" stroke-width="1.4" fill="none" opacity="0.7"/><path d="M${x + w * 0.2} ${y - w * 0.7} L${x + w * 0.1} ${y + 12}" stroke="#0e0806" stroke-width="1.2" opacity="0.7"/>`).join('')}
`, { sky: ['#140c10', '#3a2018', '#6a3a22'], lattice: false, defs: `
  <radialGradient id="dimglow"><stop offset="0" stop-color="#ff9a50" stop-opacity="0.45"/><stop offset="0.5" stop-color="#c05a30" stop-opacity="0.15"/><stop offset="1" stop-color="#c05a30" stop-opacity="0"/></radialGradient>
  <radialGradient id="sun" cx="0.45" cy="0.42"><stop offset="0" stop-color="#f0a060"/><stop offset="0.7" stop-color="#c8602e"/><stop offset="1" stop-color="#8a3a1e"/></radialGradient>
  <linearGradient id="ftail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd8a0" stop-opacity="0"/><stop offset="1" stop-color="#fff2d0"/></linearGradient>
  <filter id="smoke" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="cs" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5"/></filter>` });
