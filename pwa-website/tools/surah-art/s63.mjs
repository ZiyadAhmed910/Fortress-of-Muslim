import { frame, glow, rng, S, C } from './common.mjs';
// 63 Al-Munafiqun: thick timbers propped up against a wall, the cut ends showing they are hollow inside (63:4).
const r = rng(630);
// a log leaning from foot (fx,fy) to top (tx,ty), radius w; its bottom end is a cut face facing us, hollow in the middle
const log = (fx, fy, tx, ty, w, tone) => {
  const a = Math.atan2(ty - fy, tx - fx); const nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
  const body = `M${fx + nx} ${fy + ny} L${tx + nx} ${ty + ny} L${tx - nx} ${ty - ny} L${fx - nx} ${fy - ny} Z`;
  const grain = Array.from({ length: 5 }, (_, i) => { const t = (i + 1) / 6 - 0.5; return `<path d="M${fx + nx * t * 1.6} ${fy + ny * t * 1.6} L${tx + nx * t * 1.6} ${ty + ny * t * 1.6}" stroke="#4a3018" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="${20 + r() * 30} ${6 + r() * 10}"/>`; }).join('');
  const knots = Array.from({ length: 3 }, () => { const t = 0.15 + r() * 0.7; return `<ellipse cx="${fx + (tx - fx) * t}" cy="${fy + (ty - fy) * t}" rx="${w * 0.25}" ry="${w * 0.15}" fill="#4a3018" fill-opacity="0.5" transform="rotate(${a * 180 / Math.PI} ${fx + (tx - fx) * t} ${fy + (ty - fy) * t})"/>`; }).join('');
  const deg = a * 180 / Math.PI + 90;
  return `<path d="${body}" fill="${tone}"/><path d="M${fx + nx * 0.6} ${fy + ny * 0.6} L${tx + nx * 0.6} ${ty + ny * 0.6}" stroke="#c89a62" stroke-opacity="0.6" stroke-width="${w * 0.3}"/>${grain}${knots}
    <g transform="rotate(${deg} ${fx} ${fy})"><ellipse cx="${fx}" cy="${fy}" rx="${w}" ry="${w * 0.45}" fill="#d8b47c"/>
    <ellipse cx="${fx}" cy="${fy}" rx="${w * 0.75}" ry="${w * 0.33}" fill="none" stroke="#b08a56" stroke-width="1"/>
    <ellipse cx="${fx}" cy="${fy}" rx="${w * 0.52}" ry="${w * 0.23}" fill="#2a1a0e"/>
    <ellipse cx="${fx}" cy="${fy - w * 0.04}" rx="${w * 0.4}" ry="${w * 0.16}" fill="#120a06"/></g>`;
};
export default () => frame(`
  <!-- plastered wall with a few cracks -->
  <rect x="0" y="0" width="${S}" height="400" fill="#d8c8a8"/>
  <rect x="0" y="0" width="${S}" height="400" fill="url(#wallshade)"/>
  ${Array.from({ length: 60 }, () => `<circle cx="${(r() * S).toFixed(0)}" cy="${(r() * 390).toFixed(0)}" r="${(0.6 + r() * 1.6).toFixed(1)}" fill="#b8a482" fill-opacity="0.5"/>`).join('')}
  <path d="M60 60 l12 20 l-6 16 l10 22 M420 90 l-10 18 l6 14 M300 30 l8 14" stroke="#a8946e" stroke-width="1.4" fill="none"/>
  <rect x="0" y="384" width="${S}" height="16" fill="#b8a482"/>
  <!-- packed earth ground -->
  <rect x="0" y="400" width="${S}" height="140" fill="#c4a272"/>
  <!-- the shadows the timbers throw on the wall -->
  <g fill="#7a6a50" fill-opacity="0.28">
    <path d="M150 400 L236 110 L262 112 L184 400 Z"/><path d="M262 400 L300 96 L326 100 L296 400 Z"/><path d="M370 400 L360 120 L386 120 L404 400 Z"/>
  </g>
  ${log(110, 470, 230, 120, 22, '#8a5e36')}
  ${log(250, 486, 296, 100, 24, '#7e5430')}
  ${log(400, 474, 350, 126, 21, '#8e6238')}
  ${log(40, 500, 120, 240, 16, '#946840')}
  ${Array.from({ length: 40 }, () => `<path d="M${(r() * S).toFixed(0)} ${(410 + r() * 110).toFixed(0)} l${(r() * 6 - 3).toFixed(1)} 1" stroke="#9a7a4e" stroke-width="2" stroke-linecap="round"/>`).join('')}
  <!-- a little sawdust and wood shavings by the hollow ends -->
  ${Array.from({ length: 30 }, () => `<circle cx="${(60 + r() * 380).toFixed(0)}" cy="${(486 + r() * 30).toFixed(0)}" r="${(0.8 + r() * 1.2).toFixed(1)}" fill="#e2c48e"/>`).join('')}
`, { sky: ['#d8c8a8', '#d8c8a8', '#d8c8a8'], lattice: false, defs: `
  <linearGradient id="wallshade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4dc" stop-opacity="0.35"/><stop offset="1" stop-color="#6a5638" stop-opacity="0.3"/></linearGradient>` });
