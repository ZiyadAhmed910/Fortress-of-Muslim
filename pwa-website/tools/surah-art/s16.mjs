import { frame, glow, ridgePath, rng, cloud, meadow, bush, S, C } from './common.mjs';
// 16 An-Nahl: wild honeycombs under a rock overhang in the mountains, honey running into a rock pool,
// flowering trees and a meadow below (16:68-69). No bee.
const r = rng(160);
const hexes = (x0, y0, cols, rows, s) => {
  const out = []; const w = s * Math.sqrt(3);
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) {
    const x = x0 + i * w + (j % 2 ? w / 2 : 0); const y = y0 + j * s * 1.5;
    const pts = Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 3 * k + Math.PI / 6; return `${(x + Math.cos(a) * s * 0.92).toFixed(1)},${(y + Math.sin(a) * s * 0.92).toFixed(1)}`; }).join(' ');
    const v = r(); const fill = v < 0.45 ? 'url(#honey)' : v < 0.85 ? '#f3d27a' : '#6a3a12';
    out.push(`<polygon points="${pts}" fill="${fill}"/>`);
  }
  return out.join('');
};
const comb = (i, x, y, w, h) => {
  const d = `M${x - w * 0.8} ${y} C${x - w * 1.25} ${y + h * 0.55} ${x - w * 0.7} ${y + h} ${x} ${y + h} C${x + w * 0.7} ${y + h} ${x + w * 1.25} ${y + h * 0.55} ${x + w * 0.8} ${y} Z`;
  return `<clipPath id="cc${i}"><path d="${d}"/></clipPath>
    <path d="${d}" fill="#c0781e"/>
    <g clip-path="url(#cc${i})">${hexes(x - w * 1.3, y - 2, Math.ceil(w / 5) + 2, Math.ceil(h / 9) + 2, 6)}</g>
    <path d="${d}" fill="url(#combShade)"/>
    <path d="${d}" fill="none" stroke="#7a420e" stroke-width="2"/>
    <path d="M${x - w * 0.5} ${y + 8} Q${x - w * 0.75} ${y + h * 0.5} ${x - w * 0.15} ${y + h * 0.88}" stroke="#fff6cc" stroke-opacity="0.45" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
};
const blossomTree = (x, y, s) => {
  const pts = Array.from({ length: 40 }, () => { const a = r() * Math.PI * 2; const d = Math.sqrt(r()) * 30 * s; return `<circle cx="${(x + Math.cos(a) * d * 1.2).toFixed(1)}" cy="${(y - 46 * s + Math.sin(a) * d * 0.8).toFixed(1)}" r="${(1.6 + r() * 1.6) * s}" fill="${r() > 0.5 ? '#fbe0ea' : '#f2a7c0'}"/>`; }).join('');
  return bush(x, y, s, { leaf: ['#3c6e3e', '#4b8248', '#5c9852'] }) + pts;
};
export default () => frame(`
  ${cloud(110, 70, 170, '#ffffff', 0.6)}${cloud(400, 46, 130, '#ffffff', 0.5)}
  <!-- distant mountains with trees -->
  <path d="${ridgePath(230, [[26, 0.011], [10, 0.035]], 2)}" fill="#a8c4bd"/>
  <path d="${ridgePath(272, [[18, 0.015], [8, 0.05]], 5)}" fill="#86ad94"/>
  ${Array.from({ length: 22 }, () => { const x = 330 + r() * 190; const y = 262 + r() * 40; const s = 4 + r() * 6; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="${r() > 0.5 ? '#5f8f68' : '#6e9e72'}"/>`; }).join('')}
  <!-- the cliff -->
  <path d="M-20 440 L-20 110 Q20 96 60 104 L90 86 Q130 74 170 92 Q210 80 250 96 L290 90 Q330 100 350 130 Q372 170 370 230 Q380 300 400 360 Q420 410 440 440 Z" fill="url(#rock)"/>
  <g fill="#000" fill-opacity="0.12"><path d="M-20 200 L30 190 L50 260 L20 330 L-20 340 Z"/><path d="M330 120 L360 160 L366 240 L340 230 L330 170 Z"/></g>
  <g fill="#fff" fill-opacity="0.08"><path d="M60 104 L90 86 L130 80 L110 120 L70 124 Z"/><path d="M370 230 L390 320 L370 330 L350 260 Z"/></g>
  <g stroke="#6e4f36" stroke-opacity="0.45" stroke-width="2" fill="none" stroke-linecap="round">
    <path d="M10 140 Q60 130 100 140"/><path d="M-10 380 Q60 366 130 380"/><path d="M30 300 L60 296"/><path d="M290 340 Q330 330 370 350"/><path d="M300 110 Q330 116 350 140"/>
  </g>
  <!-- the overhang: a recess in the rock with a jutting lip above -->
  <path d="M54 170 Q60 150 100 146 L300 140 Q334 150 336 190 Q340 250 314 300 Q270 330 190 330 Q110 330 74 296 Q48 250 54 170 Z" fill="url(#cave)"/>
  <path d="M40 160 Q70 128 130 130 L280 124 Q336 126 350 160 Q330 150 300 150 L110 156 Q70 158 40 160 Z" fill="#d9b48a"/>
  <path d="M40 160 Q70 158 110 156 L300 150 Q330 150 350 160" stroke="#7a5534" stroke-width="2.5" fill="none"/>
  <path d="M56 166 Q110 158 300 152 Q336 160 338 196 Q300 176 200 176 Q110 178 56 196 Z" fill="#1a0c04" fill-opacity="0.5"/>
  <circle cx="190" cy="230" r="150" fill="url(#glowHoney)"/>
  ${comb(0, 108, 154, 26, 92)}${comb(1, 168, 152, 32, 130)}${comb(2, 232, 150, 30, 112)}${comb(3, 290, 148, 22, 78)}
  <!-- honey running down to a little pool on the ledge -->
  <path d="M168 280 Q164 296 170 310 Q174 322 168 336" stroke="url(#drip)" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M232 262 Q236 284 230 300" stroke="url(#drip)" stroke-width="4" fill="none" stroke-linecap="round"/>
  <circle cx="230" cy="304" r="3" fill="#f2a630"/>
  <path d="M110 336 Q190 322 280 334 Q200 350 110 336 Z" fill="#8e6a4a"/>
  <ellipse cx="174" cy="338" rx="26" ry="5.5" fill="#e8a030"/><ellipse cx="168" cy="337" rx="9" ry="1.8" fill="#fff0b0"/>
  <!-- plants on the rock ledges -->
  ${[[20, 196], [356, 200], [12, 360], [380, 330], [340, 120]].map(([x, y]) => `<path d="M${x - 10} ${y} q4 -14 10 -2 q4 -14 10 0 q6 -10 8 2 Z" fill="#5b8a46"/>`).join('')}
  <!-- the slope and meadow -->
  <path d="M-20 440 Q120 400 260 410 Q380 420 532 380 V532 H-20 Z" fill="#5a9a4c"/>
  <path d="M-20 470 Q160 440 300 452 Q420 460 532 436 V532 H-20 Z" fill="url(#meadowG)"/>
  ${blossomTree(450, 400, 1.1)}${blossomTree(392, 420, 0.7)}${bush(490, 432, 0.6, { leaf: ['#3c6e3e', '#4b8248', '#5c9852'] })}
  ${meadow(r, { y0: 430, y1: 520, n: 170, flowers: 90, petals: ['#fff6dc', '#f6d36a', '#f2a7b8', '#c9a0e0', '#ffffff'] })}
`, { sky: ['#8fc4d4', '#dfe9d8', '#f6dca6'], lattice: false, defs: `
  ${glow('glowHoney', 0.5, 0.5, 0.5, '#ffc24a', 0.35)}
  <linearGradient id="rock" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#cfa77c"/><stop offset="1" stop-color="#8e6a4a"/></linearGradient>
  <radialGradient id="cave" cx="0.5" cy="0.3" r="0.75"><stop offset="0" stop-color="#5e3a1c"/><stop offset="1" stop-color="#261508"/></radialGradient>
  <radialGradient id="honey" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffe08a"/><stop offset="0.6" stop-color="#f2a630"/><stop offset="1" stop-color="#c06e14"/></radialGradient>
  <linearGradient id="combShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.05"/><stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></linearGradient>
  <linearGradient id="drip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd36a"/><stop offset="1" stop-color="#e08a1c"/></linearGradient>
  <linearGradient id="meadowG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a9046"/><stop offset="1" stop-color="#245c2e"/></linearGradient>` });
