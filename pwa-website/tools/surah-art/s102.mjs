import { frame, rng, S, archPath } from './common.mjs';
// 102 At-Takathur: rivalry in wealth distracts you until you visit the graves (102:1-2):
// a grand mansion with domes and arcades on one side, and a plain graveyard of simple
// stones on the other, in late golden light.
const r = rng(1020);
export default () => frame(`
  <rect width="${S}" height="${S}" fill="url(#sk102)"/>
  <circle cx="300" cy="250" r="160" fill="url(#sun102)"/>
  <circle cx="300" cy="250" r="22" fill="#fff0c8"/>
  <path d="M-20 300 Q120 280 260 292 Q400 300 532 284 V532 H-20 Z" fill="#b8946a"/>
  <!-- the mansion: a two-storey palace with flat roofs, a columned portico, balconies and a side wing -->
  <g>
    <!-- side wing behind, right -->
    <rect x="170" y="196" width="80" height="140" fill="#d8c4a4"/><rect x="166" y="190" width="88" height="8" fill="#b89868"/>
    ${[0,1,2].map((row)=>[0,1].map((c)=>`<rect x="${184+c*32}" y="${210+row*40}" width="14" height="24" fill="${r()<0.5?'#ffd890':'#6a4e3c'}"/><rect x="${182+c*32}" y="${234+row*40}" width="18" height="3" fill="#a88a68"/>`).join('')).join('')}
    <!-- main block -->
    <rect x="-10" y="176" width="200" height="160" fill="url(#wall102)"/>
    <rect x="-14" y="168" width="208" height="10" fill="#c8a878"/>
    ${Array.from({length:13},(_,i)=>`<rect x="${-12+i*16}" y="158" width="9" height="12" fill="#c8a878"/>`).join('')}
    <!-- upper floor: tall windows with balconies -->
    ${[10,48,86,124,162].map((x)=>`<rect x="${x}" y="190" width="20" height="40" fill="${r()<0.6?'#ffd890':'#6a4e3c'}"/><path d="M${x-2} 190 Q${x+10} 180 ${x+22} 190" fill="#c8a878"/><rect x="${x-4}" y="228" width="28" height="3" fill="#a88a68"/>${[0,1,2,3,4].map((k)=>`<rect x="${x-3+k*6}" y="231" width="1.6" height="9" fill="#a88a68"/>`).join('')}<rect x="${x-4}" y="239" width="28" height="2.4" fill="#a88a68"/>`).join('')}
    <rect x="-10" y="246" width="200" height="6" fill="#c8a878"/>
    <!-- portico: pediment on columns, with a grand door -->
    <path d="M30 258 L96 226 L162 258 Z" fill="#f2e6d0"/><path d="M44 254 L96 232 L148 254 Z" fill="#e0ccaa"/>
    <rect x="28" y="256" width="136" height="8" fill="#c8a878"/>
    <rect x="34" y="264" width="124" height="68" fill="#8a6a50"/>
    <path d="M82 332 V292 Q96 278 110 292 V332 Z" fill="#5a3e2c"/><path d="M86 330 V294 Q96 284 106 294 V330 Z" fill="#ffcf78" opacity="0.7"/>
    ${[38,60,126,148].map((x)=>`<rect x="${x}" y="264" width="9" height="68" fill="#f8eedc"/><rect x="${x+6}" y="264" width="3" height="68" fill="#d8c4a4"/><rect x="${x-2}" y="262" width="13" height="4" fill="#f8eedc"/><rect x="${x-2}" y="330" width="13" height="4" fill="#f8eedc"/>`).join('')}
    <!-- lamps beside the door -->
    ${[74,118].map((x)=>`<circle cx="${x}" cy="292" r="9" fill="#ffd890" opacity="0.35"/><rect x="${x-2.5}" y="288" width="5" height="8" fill="#ffe8a8"/>`).join('')}
    <!-- steps and terrace -->
    ${[0,1,2,3].map((k)=>`<rect x="${70-k*8}" y="${334+k*5}" width="${52+k*16}" height="5" fill="${k%2?'#e8d6b8':'#d8c4a4'}"/>`).join('')}
    <rect x="-10" y="354" width="270" height="6" fill="#a8876a"/>
    <!-- garden with fountain and trimmed cypresses in front -->
    <rect x="-10" y="358" width="270" height="62" fill="#6a8a48"/>
    <path d="M86 358 L106 358 L130 420 L62 420 Z" fill="#d8c4a4"/>
    <ellipse cx="200" cy="386" rx="34" ry="9" fill="#c8b090"/><ellipse cx="200" cy="384" rx="28" ry="6" fill="#7ab0d0"/>
    <path d="M200 384 V366" stroke="#e8f4ff" stroke-width="2.5"/><path d="M200 368 q-8 4 -12 14 M200 368 q8 4 12 14" stroke="#e8f4ff" stroke-width="1.4" fill="none" opacity="0.8"/>
    ${[16,48,150,246].map((x)=>`<path d="M${x} 414 Q${x-9} 384 ${x} 344 Q${x+9} 384 ${x} 414 Z" fill="#2e5a30"/><path d="M${x} 408 Q${x-4} 384 ${x} 354" stroke="#4e7a40" stroke-width="2" fill="none"/>`).join('')}
    ${Array.from({length:18},()=>{const x=r()*250,y=366+r()*48;return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" fill="${r()<0.5?'#f0b0b8':'#f8e8a0'}"/>`}).join('')}
  </g>
  <!-- a low dividing wall -->
  <path d="M262 296 L272 298 L272 424 L262 424 Z" fill="#a88a6a"/>${Array.from({length:12},(_,i)=>`<path d="M262 ${300+i*11} H272" stroke="#8a6e52" stroke-width="1"/>`).join("")}
  <!-- the graveyard: plain earth mounds with simple upright stones, in rows going back -->
  <path d="M270 296 Q400 290 532 286 V470 H270 Z" fill="#c4a27c"/>
  ${(() => { const pts = []; for (let i = 0; i < 24; i++) { const v = r(); const y = 306 + Math.pow(v, 1.2) * 150; const k = 0.4 + (y - 306) / 150 * 1.1; pts.push([284 + r() * 236, y, k]); } pts.sort((a, b) => a[1] - b[1]); return pts.map(([x, y, k]) => { const w = 24 * k, h = 5 * k, lean = (r() - 0.5) * 10, sx = x - w / 2 + 2, sh = (13 + r() * 6) * k, sw = 6 * k; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(w / 2).toFixed(1)}" ry="${h.toFixed(1)}" fill="#a8845e"/><ellipse cx="${x.toFixed(1)}" cy="${(y - h * 0.3).toFixed(1)}" rx="${(w / 2 - 2).toFixed(1)}" ry="${(h * 0.6).toFixed(1)}" fill="#b8946c"/><g transform="rotate(${lean.toFixed(1)} ${sx.toFixed(1)} ${y.toFixed(1)})"><path d="M${sx.toFixed(1)} ${y.toFixed(1)} L${(sx + 0.6).toFixed(1)} ${(y - sh).toFixed(1)} L${(sx + sw - 0.4).toFixed(1)} ${(y - sh - 1.5 * k).toFixed(1)} L${(sx + sw).toFixed(1)} ${y.toFixed(1)} Z" fill="#d4c8b2"/><path d="M${(sx + sw).toFixed(1)} ${y.toFixed(1)} L${(sx + sw - 0.4).toFixed(1)} ${(y - sh - 1.5 * k).toFixed(1)}" stroke="#8a7a68" stroke-width="${(1.4 * k).toFixed(1)}"/></g>${r() < 0.5 ? `<path d="M${(x + w / 2 - 2).toFixed(1)} ${y.toFixed(1)} L${(x + w / 2 - 1).toFixed(1)} ${(y - 8 * k).toFixed(1)} L${(x + w / 2 + 3 * k).toFixed(1)} ${(y - 7 * k).toFixed(1)} L${(x + w / 2 + 3 * k).toFixed(1)} ${y.toFixed(1)} Z" fill="#c4b8a2"/>` : ''}`; }).join(''); })()}
  ${Array.from({ length: 30 }, () => { const x = 280 + r() * 240, y = 310 + r() * 120; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q1.5 -4 0.5 -7 M${(x + 2).toFixed(1)} ${y.toFixed(1)} q-1 -3 0 -5" stroke="#8a7a48" stroke-width="1" fill="none" opacity="0.8"/>`; }).join('')}
  <!-- a lone bare tree over the graves -->
  <path d="M470 300 Q466 250 474 210 M472 250 Q490 236 504 214 M470 236 Q452 222 444 200 M474 214 Q480 196 476 178" stroke="#5a4232" stroke-width="3" fill="none" stroke-linecap="round"/>
  <!-- the ground in front -->
  <path d="M-20 420 Q140 416 270 424 Q300 468 532 470 V532 H-20 Z" fill="url(#gr102)"/>
  ${Array.from({ length: 50 }, () => { const x = r() * 512, y = 440 + r() * 90; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q2 -5 1 -9" stroke="#8a7a48" stroke-width="1.2" fill="none"/>`; }).join('')}
  <!-- long shadows across both sides -->
  <rect width="${S}" height="${S}" fill="url(#ev102)"/>
`, { sky: ['#000', '#000', '#000'], lattice: false, defs: `
  <linearGradient id="sk102" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7aa8"/><stop offset="0.5" stop-color="#e8b088"/><stop offset="1" stop-color="#f8d8a8"/></linearGradient>
  <radialGradient id="sun102" cx="300" cy="250" r="160" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff0c8" stop-opacity="0.8"/><stop offset="1" stop-color="#fff0c8" stop-opacity="0"/></radialGradient>
  <linearGradient id="dome102" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4d68a"/><stop offset="0.6" stop-color="#d8a850"/><stop offset="1" stop-color="#a87830"/></linearGradient>
  <linearGradient id="wall102" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e2ceac"/><stop offset="1" stop-color="#f4e6cc"/></linearGradient>
  <linearGradient id="gr102" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8885e"/><stop offset="1" stop-color="#7a5e40"/></linearGradient>
  <linearGradient id="ev102" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1030" stop-opacity="0.2"/><stop offset="0.4" stop-color="#1a1030" stop-opacity="0"/><stop offset="1" stop-color="#1a1030" stop-opacity="0.25"/></linearGradient>` });
