export const S = 512;
export const C = S / 2;

// Shared background: the app's deep green, its eight-point lattice and a soft vignette.
export function frame(body, { sky = ['#05261f', '#0c4a3e', '#127a62'], defs = '', lattice = true } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="${sky[0]}"/><stop offset="0.55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/>
    </linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.48" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.34"/>
    </radialGradient>
    <pattern id="lattice" width="112" height="112" patternUnits="userSpaceOnUse" x="32" y="8">
      <polygon points="56,10 67,34 91,23 80,47 104,56 80,65 91,89 67,78 56,102 45,78 21,89 32,65 8,56 32,47 21,23 45,34" fill="none" stroke="#e9fff6" stroke-opacity="0.07" stroke-width="1.2"/>
    </pattern>
    ${defs}
  </defs>
  <rect width="${S}" height="${S}" fill="url(#sky)"/>
  ${lattice ? `<rect width="${S}" height="${S}" fill="url(#lattice)"/>` : ''}
  ${body}
  <rect width="${S}" height="${S}" fill="url(#vig)"/>
</svg>`;
}

export const glow = (id, cx, cy, r, color = '#ffe2a6', opacity = 0.7) => `
  <radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">
    <stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/>
    <stop offset="0.45" stop-color="${color}" stop-opacity="${opacity * 0.3}"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/>
  </radialGradient>`;

// A small pseudo-random source so the drawings come out the same every run.
export function rng(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

// A pointed (Islamic) arch from x0 to x1 standing on y, springing at ys, peaking at yt.
export function archPath(x0, x1, ybase, yspring, ytop) {
  const m = (x0 + x1) / 2;
  const w = (x1 - x0) / 2;
  return `M${x0} ${ybase} V${yspring} C${x0} ${yspring - w * 0.55} ${m - w * 0.25} ${ytop + w * 0.25} ${m} ${ytop} C${m + w * 0.25} ${ytop + w * 0.25} ${x1} ${yspring - w * 0.55} ${x1} ${yspring} V${ybase} Z`;
}

// A date palm: a curved trunk with ring marks and a crown of arching fronds.
export function palm(x, y, h, lean = 0, color = '#2f6b3f', trunk = '#6b4a2c', dates = true) {
  const tx = x + lean; const ty = y - h;
  const rings = Array.from({ length: Math.floor(h / 9) }, (_, i) => {
    const t = (i + 0.5) / Math.floor(h / 9);
    const px = x + lean * t * t; const py = y - h * t;
    return `<line x1="${px - 4}" y1="${py}" x2="${px + 4}" y2="${py + 2}"/>`;
  }).join('');
  const frond = (ang, len) => {
    const a = (ang * Math.PI) / 180;
    const ex = tx + Math.cos(a) * len; const ey = ty + Math.sin(a) * len * 0.75 + len * 0.25;
    const cx = tx + Math.cos(a) * len * 0.5; const cy = ty + Math.sin(a) * len * 0.5 - len * 0.18;
    return `<path d="M${tx} ${ty} Q${cx} ${cy} ${ex} ${ey}" stroke="${color}" stroke-width="${len * 0.13}" fill="none" stroke-linecap="round"/>
      <path d="M${tx} ${ty} Q${cx} ${cy} ${ex} ${ey}" stroke="#9fd18a" stroke-opacity="0.35" stroke-width="1.2" fill="none"/>`;
  };
  const l = h * 0.42;
  return `<g>
    <path d="M${x - 5} ${y} Q${x + lean * 0.4 - 3} ${y - h * 0.5} ${tx - 3} ${ty} L${tx + 3} ${ty} Q${x + lean * 0.4 + 3} ${y - h * 0.5} ${x + 5} ${y} Z" fill="${trunk}"/>
    <g stroke="#3d2a18" stroke-opacity="0.5" stroke-width="1.2">${rings}</g>
    ${[200, 225, 250, 275, 300, 325, 340, 160, 180].map((a, i) => frond(a, l * (0.85 + (i % 3) * 0.1))).join('')}
    ${dates ? `<g fill="#c8742e">${[-6, -2, 2, 6, -4, 0, 4].map((d, i) => `<circle cx="${tx + d}" cy="${ty + 6 + (i > 3 ? 5 : 0)}" r="2.6"/>`).join('')}</g>` : ''}
  </g>`;
}

// A rounded broadleaf tree (olive, pomegranate) with optional fruit.
export function bush(x, y, s, { leaf = ['#2c5e3a', '#3a7348', '#4a8856'], fruit = null, trunk = '#5a3e26' } = {}) {
  const f = fruit ? [[-16, -40], [12, -46], [-2, -30], [20, -30], [-22, -56], [4, -62], [-8, -50]]
    .map(([fx, fy]) => `<circle cx="${x + fx * s}" cy="${y + fy * s}" r="${4 * s}" fill="${fruit}"/>`).join('') : '';
  return `<g>
    <path d="M${x - 3 * s} ${y} Q${x - 6 * s} ${y - 14 * s} ${x - 2 * s} ${y - 26 * s} L${x + 3 * s} ${y - 26 * s} Q${x + 2 * s} ${y - 14 * s} ${x + 4 * s} ${y} Z" fill="${trunk}"/>
    <ellipse cx="${x}" cy="${y - 44 * s}" rx="${34 * s}" ry="${26 * s}" fill="${leaf[0]}"/>
    <ellipse cx="${x - 14 * s}" cy="${y - 38 * s}" rx="${20 * s}" ry="${15 * s}" fill="${leaf[1]}"/>
    <ellipse cx="${x + 12 * s}" cy="${y - 54 * s}" rx="${20 * s}" ry="${14 * s}" fill="${leaf[2]}"/>
    ${f}
  </g>`;
}

export function ridgePath(base, amps, seed, step = 8) {
  const pts = [];
  for (let x = -20; x <= 532; x += step) {
    let y = base;
    amps.forEach(([a, f], i) => { y += a * Math.sin(x * f + seed * (i + 1)); });
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')} L532 532 L-20 532 Z`;
}

// A soft, flat cloud.
export function cloud(x, y, w, color = '#ffffff', op = 0.55) {
  return `<g fill="${color}" fill-opacity="${op}"><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w * 0.08}"/><ellipse cx="${x - w * 0.12}" cy="${y - w * 0.06}" rx="${w * 0.2}" ry="${w * 0.09}"/><ellipse cx="${x + w * 0.12}" cy="${y - w * 0.045}" rx="${w * 0.17}" ry="${w * 0.07}"/></g>`;
}

// Grass blades and small flowers scattered over a band of ground.
export function meadow(r, { y0, y1, n = 120, blade = ['#5d9a4e', '#3f7d3c', '#7ab05e'], flowers = 0, petals = ['#fff6dc', '#f3e6a0', '#f2a7b8', '#c9a0e0'], x0 = -10, x1 = 522 } = {}) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const x = x0 + r() * (x1 - x0); const y = y0 + r() * (y1 - y0); const k = (y - y0) / (y1 - y0 || 1); const h = 4 + k * 10 + r() * 5;
    out.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${((r() - 0.5) * 3).toFixed(1)} ${(-h / 2).toFixed(1)} ${((r() - 0.5) * 7).toFixed(1)} ${(-h).toFixed(1)}" stroke="${blade[Math.floor(r() * blade.length)]}" stroke-width="${(0.8 + k).toFixed(1)}" fill="none" stroke-linecap="round"/>`);
  }
  for (let i = 0; i < flowers; i += 1) {
    const x = x0 + r() * (x1 - x0); const y = y0 + r() * (y1 - y0); const k = (y - y0) / (y1 - y0 || 1);
    out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.2 + k * 2 + r()).toFixed(1)}" fill="${petals[Math.floor(r() * petals.length)]}"/>`);
  }
  return out.join('');
}

// A date palm with a curved, ringed trunk and feathery fronds.
export function featherPalm(r, { base, top, bend = 18, width = 11, fronds, dates = 0, scale = 1, dark = '#2f6b36', light = '#3f7d42', trunkFill = 'url(#trunk)' }) {
  const [bx, by] = base; const [tx, ty] = top;
  const at = (t) => [bx + (tx - bx) * t + Math.sin(t * Math.PI) * bend, by + (ty - by) * t];
  const L = []; const R = []; const rings = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24; const [x, y] = at(t); const w = (width - t * width * 0.3) * scale;
    L.push(`${(x - w).toFixed(1)} ${y.toFixed(1)}`); R.unshift(`${(x + w).toFixed(1)} ${y.toFixed(1)}`);
    if (i > 0 && i < 24) rings.push(`<path d="M${(x - w).toFixed(1)} ${y.toFixed(1)} Q${x.toFixed(1)} ${(y + 4 * scale).toFixed(1)} ${(x + w).toFixed(1)} ${y.toFixed(1)}" stroke="#3a2414" stroke-opacity="0.7" stroke-width="${(1.6 * scale).toFixed(1)}" fill="none"/>`);
  }
  const frond = ([ang, len, droop]) => {
    const a = ang * Math.PI / 180; len *= scale; droop *= scale;
    const pt = (t) => [tx + Math.cos(a) * len * t, ty + Math.sin(a) * len * t + droop * t * t];
    const out = []; const [ex, ey] = pt(1); const [mx, my] = pt(0.5);
    out.push(`<path d="M${tx} ${ty} Q${(2 * mx - (tx + ex) / 2).toFixed(1)} ${(2 * my - (ty + ey) / 2).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${dark}" stroke-width="${(2.4 * scale).toFixed(1)}" fill="none"/>`);
    for (let i = 3; i < 20; i += 1) {
      const t = i / 20; const [px, py] = pt(t); const [qx, qy] = pt(t + 0.02);
      const dx = qx - px; const dy = qy - py; const n = Math.hypot(dx, dy) || 1; const nx = -dy / n; const ny = dx / n;
      const ll = (24 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 5) * scale;
      for (const sg of [1, -1]) {
        const ex2 = px + nx * ll * sg + dx / n * 9 * scale; const ey2 = py + ny * ll * sg + dy / n * 9 * scale + 6 * scale;
        out.push(`<path d="M${px.toFixed(1)} ${py.toFixed(1)} Q${((px + ex2) / 2).toFixed(1)} ${((py + ey2) / 2 - 2 * scale).toFixed(1)} ${ex2.toFixed(1)} ${ey2.toFixed(1)}" stroke="${sg > 0 ? light : dark}" stroke-width="${(2.2 * scale).toFixed(1)}" fill="none" stroke-linecap="round"/>`);
      }
    }
    return out.join('');
  };
  const d = [];
  for (let i = 0; i < dates; i += 1) {
    const side = i % 2 ? 1 : -1; const k = Math.floor(i / 2);
    const x = tx + side * (6 + (k % 4) * 5) * scale + (r() - 0.5) * 3; const y = ty + (14 + Math.floor(k / 4) * 6) * scale + (r() - 0.5) * 3;
    d.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(2.6 * scale).toFixed(1)}" ry="${(3.4 * scale).toFixed(1)}" fill="${r() > 0.4 ? '#b0521c' : '#86361a'}"/>`);
  }
  const stalks = dates ? `<path d="M${tx - 3} ${ty + 4} Q${tx - 18 * scale} ${ty + 12 * scale} ${tx - 22 * scale} ${ty + 34 * scale} M${tx + 3} ${ty + 4} Q${tx + 18 * scale} ${ty + 12 * scale} ${tx + 24 * scale} ${ty + 32 * scale}" stroke="#c9a25a" stroke-width="${(2 * scale).toFixed(1)}" fill="none"/>` : '';
  return `<g><path d="M${L.join(' L')} L${R.join(' L')} Z" fill="${trunkFill}"/>${rings.join('')}${fronds.map(frond).join('')}${stalks}${d.join('')}</g>`;
}
