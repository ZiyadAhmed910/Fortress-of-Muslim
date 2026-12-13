import { frame, rng, S } from './common.mjs';
// 92 Al-Layl: by the night when it covers (92:1): a quiet town on a hillside under a deep
// night sky, white houses in moonlight, a few warm windows and a minaret.
const r = rng(920);
function house(x, y, w, h, k) {
  // front face, a sliver of flat roof seen from slightly above, a parapet line, a door or windows
  const roof = 3 + k * 4, shade = 0.72 + k * 0.28, tint = ['#7a86a8', '#727ea2', '#8290b0', '#6c789c'][Math.floor(r() * 4)];
  const mixc = (h) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * shade).toString(16).padStart(2, '0')).join('');
  const face = mixc(tint), side = mixc('#56607e'), top = mixc('#9aa6c4');
  const sw = w * 0.22;
  let win = '';
  const sc = 0.6 + k;
  // tall narrow arched windows at uneven spacing, a door on some houses, an upper room on a few
  const slots = [];
  for (let i = 0; i < Math.max(1, Math.round(w / 18)); i++) if (r() < 0.75) slots.push(x + 5 + r() * (w - 12));
  slots.sort((p, q) => p - q).forEach((wx, i) => {
    if (i > 0 && wx - slots[i - 1] < 8 * sc) return;
    const ww = 4 * sc, wh = 9 * sc, wy = y - h * (0.5 + r() * 0.2), lit = r() < 0.3;
    win += `<path d="M${wx.toFixed(1)} ${(wy + wh).toFixed(1)} V${(wy + ww / 2).toFixed(1)} a${(ww / 2).toFixed(1)} ${(ww / 2).toFixed(1)} 0 0 1 ${ww.toFixed(1)} 0 V${(wy + wh).toFixed(1)} Z" fill="${lit ? '#ffcf7a' : '#2a3150'}"/>`;
    if (lit) win += `<circle cx="${(wx + ww / 2).toFixed(1)}" cy="${(wy + wh / 2).toFixed(1)}" r="${(8 * sc).toFixed(1)}" fill="#ffcf7a" opacity="0.14"/>`;
  });
  if (r() < 0.5) { const dx = x + w * (0.2 + r() * 0.6), dw = 6 * sc, dh = 12 * sc; win += `<path d="M${dx.toFixed(1)} ${y} V${(y - dh + dw / 2).toFixed(1)} a${(dw / 2).toFixed(1)} ${(dw / 2).toFixed(1)} 0 0 1 ${dw.toFixed(1)} 0 V${y} Z" fill="#33395a"/>`; }
  let upper = '';
  if (r() < 0.3 && w > 30) { const uw = w * 0.45, ux = x + w - uw - 2, uh = h * 0.45; upper = `<rect x="${ux.toFixed(1)}" y="${(y - h - uh).toFixed(1)}" width="${uw.toFixed(1)}" height="${uh.toFixed(1)}" fill="${face}"/><path d="M${ux.toFixed(1)} ${(y - h - uh).toFixed(1)} h${uw.toFixed(1)}" stroke="#c4cee8" stroke-width="1"/><path d="M${(ux + uw / 2 - 2 * sc).toFixed(1)} ${(y - h - 3).toFixed(1)} v${(-uh * 0.5).toFixed(1)} h${(4 * sc).toFixed(1)} v${(uh * 0.5).toFixed(1)} Z" fill="${r() < 0.4 ? '#ffcf7a' : '#2a3150'}"/>`; }
  return `<path d="M${x + w} ${y} V${y - h} L${x + w + sw} ${y - h - roof} V${y - roof} Z" fill="${side}"/>
    ${''}<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${face}"/>
    <path d="M${x} ${y - h} L${x + sw} ${y - h - roof} H${x + w + sw} L${x + w} ${y - h} Z" fill="${top}"/>
    <path d="M${x} ${y - h} H${x + w}" stroke="#c4cee8" stroke-width="1.2" opacity="0.8"/>${upper}${win}`;
}
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#night)"/>
  ${Array.from({ length: 220 }, () => { const x = r() * 512, y = Math.pow(r(), 1.4) * 300; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + r() * 1.2).toFixed(2)}" fill="#eef2ff" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`; }).join('')}
  ${[[96, 70], [420, 120], [300, 46], [190, 160]].map(([x, y]) => `<path d="M${x} ${y - 5} V${y + 5} M${x - 5} ${y} H${x + 5}" stroke="#ffffff" stroke-width="1" opacity="0.7"/><circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/>`).join('')}
  <!-- a thin crescent and its glow -->
  <circle cx="392" cy="82" r="60" fill="url(#mglow)"/>
  <circle cx="392" cy="82" r="20" fill="#fff4d6" mask="url(#cres)"/>
  <!-- the hills behind the town -->
  <path d="M-20 300 Q80 262 180 280 Q280 250 380 272 Q460 258 532 270 V532 H-20 Z" fill="#1c2546"/>
  <path d="M-20 300 Q80 262 180 280 Q280 250 380 272 Q460 258 532 270" stroke="#8a98c8" stroke-width="1.2" fill="none" opacity="0.4"/>
  <path d="M-20 340 Q120 306 260 318 Q400 330 532 304 V532 H-20 Z" fill="#232d52"/>
  <!-- the town in rows up the hillside, smaller and dimmer as they go back -->
  ${(() => { let out = ''; [[322, 0.0, 16], [362, 0.25, 12], [410, 0.5, 9], [472, 0.8, 7]].forEach(([base, k, n]) => { let x = -14 - r() * 10; while (x < 520) { const w = 18 + k * 30 + r() * 30, h = 12 + k * 26 + r() * 20; out += house(x, base + (r() - 0.5) * 6, w, h, k); x += w + 6 + k * 14 + r() * 8; } }); return out; })()}
  <!-- the mosque: a dome and minaret among the houses -->
  <g transform="translate(250 396)">
    <rect x="-36" y="-34" width="72" height="34" fill="#7a86a8"/>
    <path d="M-36 -34 H36" stroke="#c4cee8" stroke-width="1.2"/>
    <path d="M-24 -34 Q-24 -66 0 -72 Q24 -66 24 -34 Z" fill="#8c98ba"/>
    <path d="M-24 -34 Q-24 -66 0 -72" stroke="#c4cee8" stroke-width="1.4" fill="none" opacity="0.8"/>
    <path d="M0 -72 V-84" stroke="#d8c08a" stroke-width="1.4"/><path d="M0 -88 a4 4 0 1 0 3 6 a3 3 0 1 1 -3 -6" fill="#d8c08a"/>
    ${[-22, -8, 8, 22].map((x) => `<path d="M${x - 4} -6 V-18 Q${x} -24 ${x + 4} -18 V-6 Z" fill="#ffcf7a"/>`).join('')}
    <rect x="44" y="-110" width="14" height="110" fill="#7a86a8"/>
    <rect x="40" y="-80" width="22" height="5" fill="#9aa6c4"/>
    <path d="M44 -110 L51 -130 L58 -110 Z" fill="#8c98ba"/>
    <rect x="48" y="-102" width="6" height="12" rx="3" fill="#ffcf7a"/>
    <path d="M51 -130 V-138" stroke="#d8c08a" stroke-width="1.2"/>
  </g>
  <!-- palms standing dark between the houses -->
  ${[[40, 410, 0.8], [470, 398, 0.9], [150, 352, 0.6]].map(([x, y, s]) => `<path d="M${x} ${y} Q${x + 4 * s} ${y - 30 * s} ${x + 2 * s} ${y - 62 * s}" stroke="#141a34" stroke-width="${4 * s}" fill="none"/>${[200, 230, 260, 290, 320, 345, 170].map((a) => { const t = a * Math.PI / 180, l = 26 * s; return `<path d="M${x + 2 * s} ${y - 62 * s} Q${(x + 2 * s + Math.cos(t) * l * 0.6).toFixed(1)} ${(y - 62 * s + Math.sin(t) * l * 0.6 - 8 * s).toFixed(1)} ${(x + 2 * s + Math.cos(t) * l).toFixed(1)} ${(y - 62 * s + Math.sin(t) * l * 0.5 + 10 * s).toFixed(1)}" stroke="#141a34" stroke-width="${3.4 * s}" fill="none" stroke-linecap="round"/>`; }).join('')}`).join('')}
  <!-- a lane in the front with a lamp -->
  <path d="M-20 532 Q200 500 532 512 V532 Z" fill="#1a2240"/>
  <circle cx="356" cy="470" r="30" fill="url(#lamp)"/>
  <path d="M356 520 V472" stroke="#141a30" stroke-width="3"/><rect x="351" y="462" width="10" height="12" rx="2" fill="#ffd890"/>
  <!-- night settling over everything -->
  <rect width="${S}" height="${S}" fill="url(#veil)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050818"/><stop offset="0.5" stop-color="#121a3c"/><stop offset="1" stop-color="#26305a"/></linearGradient>
  <radialGradient id="mglow"><stop offset="0" stop-color="#fff4d6" stop-opacity="0.35"/><stop offset="1" stop-color="#fff4d6" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#ffd890" stop-opacity="0.6"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
  <linearGradient id="veil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050818" stop-opacity="0.35"/><stop offset="0.35" stop-color="#050818" stop-opacity="0"/><stop offset="0.85" stop-color="#050818" stop-opacity="0"/><stop offset="1" stop-color="#050818" stop-opacity="0.35"/></linearGradient>
  <mask id="cres"><rect width="512" height="512" fill="#fff"/><circle cx="401" cy="75" r="18" fill="#000"/></mask>` });
