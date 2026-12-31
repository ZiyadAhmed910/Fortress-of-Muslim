// Pieces the duas' pictures share. Frame, glow, palms, clouds and the rest come from ../surah-art/common.mjs.
export * from '../surah-art/common.mjs';

const n = (value) => Number(value).toFixed(1);

/** A linear gradient from [offset, colour] stops, top to bottom unless told otherwise. */
export const grad = (id, stops, [x2, y2] = [0, 1]) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([at, colour, opacity = 1]) => `<stop offset="${at}" stop-color="${colour}"${opacity < 1 ? ` stop-opacity="${opacity}"` : ''}/>`).join('')}</linearGradient>`;

/** A body of revolution seen straight on: half-widths down its height, as [y, halfWidth] points, smoothed. */
export function turned(x, points, fill, extra = '') {
  const side = (sign) => points.map(([y, w]) => [x + sign * w, y]);
  const curve = (list) => list.slice(1).map(([px, py], i) => {
    const [ax, ay] = list[i];
    return `C${n(ax)} ${n((ay + py) / 2)} ${n(px)} ${n((ay + py) / 2)} ${n(px)} ${n(py)}`;
  }).join(' ');
  const right = side(1); const left = side(-1).reverse();
  return `<path d="M${n(right[0][0])} ${n(right[0][1])} ${curve(right)} L${n(left[0][0])} ${n(left[0][1])} ${curve(left)} Z" fill="${fill}"${extra}/>`;
}

/** Stars over a band of sky. */
export const stars = (r, count, { x0 = 0, x1 = 512, y0 = 0, y1 = 200 } = {}) => Array.from({ length: count }, () => `<circle cx="${n(x0 + r() * (x1 - x0))}" cy="${n(y0 + r() * (y1 - y0))}" r="${n(0.4 + r() * 1.1)}" fill="#fff" fill-opacity="${n(0.3 + r() * 0.6)}"/>`).join('');

/** The moon as a crescent, lit on its lower left as before dawn, or on its lower right (`evening`) as after sunset. `thin` is from 0 (half) to 1 (a hair). */
export function crescent(x, y, radius, { colour = '#fff4cf', thin = 0.5, turn = -28, evening = false } = {}) {
  const inner = radius * (1.05 + thin * 0.35) ;
  return `<path transform="${evening ? `translate(${2 * x} 0) scale(-1 1) ` : ''}rotate(${turn} ${x} ${y})" d="M${x} ${y - radius} A${radius} ${radius} 0 1 0 ${x} ${y + radius} A${n(inner)} ${n(inner)} 0 0 1 ${x} ${y - radius} Z" fill="${colour}"/>`;
}

/** Soft shadow under a thing that stands on something. */
export const shadow = (x, y, rx, ry = rx * 0.16, opacity = 0.28) => `<ellipse cx="${x}" cy="${y}" rx="${n(rx)}" ry="${n(ry)}" fill="#000" fill-opacity="${opacity}"/>`;

/** A hanging brass lantern with a lit glass, from its hook at (x, y0) down to y. */
export function lantern(x, y0, y, s = 1, glowId = 'lampglow') {
  return `<g><line x1="${x}" y1="${y0}" x2="${x}" y2="${y}" stroke="#8a6a34" stroke-width="${n(1.6 * s)}"/>
    <circle cx="${x}" cy="${n(y + 24 * s)}" r="${n(64 * s)}" fill="url(#${glowId})"/>
    <path d="M${n(x - 4 * s)} ${n(y + 2 * s)} Q${x} ${n(y - 8 * s)} ${n(x + 4 * s)} ${n(y + 2 * s)} L${n(x + 13 * s)} ${n(y + 12 * s)} H${n(x - 13 * s)} Z" fill="#b48a42"/>
    <path d="M${n(x - 11 * s)} ${n(y + 12 * s)} H${n(x + 11 * s)} L${n(x + 14 * s)} ${n(y + 38 * s)} H${n(x - 14 * s)} Z" fill="#ffe2a0"/>
    <path d="M${n(x - 4 * s)} ${n(y + 12 * s)} L${n(x - 5 * s)} ${n(y + 38 * s)} M${n(x + 4 * s)} ${n(y + 12 * s)} L${n(x + 5 * s)} ${n(y + 38 * s)}" stroke="#b48a42" stroke-width="${n(1.6 * s)}"/>
    <path d="M${n(x)} ${n(y + 34 * s)} q${n(-5 * s)} ${n(-7 * s)} 0 ${n(-15 * s)} q${n(5 * s)} ${n(8 * s)} 0 ${n(15 * s)} Z" fill="#fff8dc"/>
    <path d="M${n(x - 16 * s)} ${n(y + 38 * s)} H${n(x + 16 * s)} L${n(x + 9 * s)} ${n(y + 46 * s)} H${n(x - 9 * s)} Z" fill="#9a7434"/></g>`;
}

/** A potted plant: clay pot and arching leaves. */
export function potted(r, x, y, s = 1, { pot = '#b0643c', leaf = ['#2f6b3f', '#3f8250', '#58995c'], spread = 34, tall = 54 } = {}) {
  const leaves = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12 - 0.5) * 2; const h = (tall * (1 - a * a * 0.45) + r() * 8) * s; const ex = x + a * spread * s; const ey = y - 28 * s - h;
    return `<path d="M${n(x + a * 5 * s)} ${n(y - 28 * s)} Q${n(x + a * spread * 0.35 * s - 5 * s)} ${n(ey + h * 0.35)} ${n(ex)} ${n(ey + Math.abs(a) * 16 * s)} Q${n(x + a * spread * 0.35 * s + 7 * s)} ${n(ey + h * 0.5)} ${n(x + a * 5 * s + 3 * s)} ${n(y - 28 * s)} Z" fill="${leaf[i % 3]}"/>`;
  }).join('');
  return `<g>${leaves}<path d="M${n(x - 17 * s)} ${n(y - 32 * s)} H${n(x + 17 * s)} L${n(x + 12 * s)} ${n(y)} H${n(x - 12 * s)} Z" fill="${pot}"/><path d="M${n(x - 17 * s)} ${n(y - 32 * s)} H${n(x - 6 * s)} L${n(x - 4 * s)} ${n(y)} H${n(x - 12 * s)} Z" fill="#fff" fill-opacity="0.12"/><rect x="${n(x - 19 * s)}" y="${n(y - 36 * s)}" width="${n(38 * s)}" height="${n(7 * s)}" rx="${n(2 * s)}" fill="${pot}"/><rect x="${n(x - 19 * s)}" y="${n(y - 31 * s)}" width="${n(38 * s)}" height="${n(2.4 * s)}" fill="#000" fill-opacity="0.16"/></g>`;
}

/** Floorboards or paving running away from the viewer, from y0 down, meeting far off at `eye`. */
export const receding = (y0, colour, { eye = 256, step = 46, reach = 2.7, rows = [], width = 1.4 } = {}) => `<g stroke="${colour}" stroke-width="${width}" fill="none">${Array.from({ length: 17 }, (_, i) => `<line x1="${n(eye + (i - 8) * step)}" y1="${y0}" x2="${n(eye + (i - 8) * step * reach)}" y2="532"/>`).join('')}${rows.map((y) => `<line x1="-20" y1="${y}" x2="532" y2="${y}"/>`).join('')}</g>`;

/** A wooden bed seen from its side, its head on the left, with a mattress and a pillow. Needs grad 'wood'. */
export const bedFrame = `
  <path d="M58 460 V296 Q58 280 74 280 H84 Q98 280 98 296 V460 Z" fill="url(#wood)"/><path d="M414 460 V366 Q414 354 426 354 H438 Q450 354 450 366 V460 Z" fill="url(#wood)"/>
  <rect x="92" y="408" width="330" height="30" fill="#7a4d2b"/><rect x="92" y="408" width="330" height="6" fill="#a87447"/>
  <path d="M96 374 H418 V410 H96 Z" fill="#f4ecdf"/><path d="M96 396 H418 V410 H96 Z" fill="#d9cbb6"/>
  <!-- pillow -->
  <path d="M104 372 Q96 340 116 334 Q150 326 184 336 Q200 342 194 372 Q150 380 104 372 Z" fill="#fffaf0"/><path d="M110 368 Q150 376 190 366" stroke="#d8c9b2" stroke-width="2" fill="none"/><path d="M120 350 Q150 342 182 347" stroke="#e8dcc8" stroke-width="2" fill="none"/>`;

/** A pair of slippers left on the floor. */
export const slippers = (x0, y0) => [[x0 - 18, y0 - 2], [x0 + 18, y0 + 2]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 4}" rx="20" ry="4" fill="#000" fill-opacity="0.2"/><path d="M${x - 18} ${y} Q${x - 18} ${y - 9} ${x - 4} ${y - 9} H${x + 12} Q${x + 20} ${y - 6} ${x + 18} ${y + 2} H${x - 16} Z" fill="#8c4a34"/><path d="M${x - 2} ${y - 9} H${x + 12} Q${x + 18} ${y - 6} ${x + 18} ${y - 1} L${x + 2} ${y - 1} Z" fill="#c98556"/>`).join('');
