// The site's mark (pwa-website/icons/logo.svg) as PDF path operators, and the eight-pointed star
// pattern behind the page headings.

const LOGO = [
  '64.26 17.06 m 45.67 16.12 28.42 26.73 20.87 43.74 c 13.32 60.75 17.02 80.66 30.18 93.82 c 43.34 106.98 63.25 110.68 80.26 103.13 c 97.27 95.58 107.88 78.33 106.94 59.74 c 105.46 81.06 87.48 97.45 66.11 96.95 c 44.74 96.46 27.54 79.26 27.05 57.89 c 26.55 36.52 42.94 18.54 64.26 17.06 c h',
  '94 24 m 97 31 l 104 34 l 97 37 l 94 44 l 91 37 l 84 34 l 91 31 l h',
  '65 74 m 65 63 l 65 53 74 50 78 44 c 82 50 91 53 91 63 c 91 74 l 84 74 l 84 63 l 84 59 80 57 78 55 c 76 57 72 59 72 63 c 72 74 l h',
].join(' ');

export function drawLogo(pdf, x, y, size, fill) {
  const scale = size / 96;
  pdf.path(LOGO, { x: x - 16 * scale, y: y - 15 * scale, scale, fill });
}

const n = (value) => Math.round(value * 100) / 100;

/** Two squares, one turned an eighth: the star that most of this geometry is built from. */
function star(cx, cy, r) {
  const points = [];
  for (let i = 0; i < 16; i += 1) {
    const radius = i % 2 ? r * 0.765 : r;
    const angle = (i * Math.PI) / 8;
    points.push(`${n(cx + radius * Math.cos(angle))} ${n(cy + radius * Math.sin(angle))} ${i ? 'l' : 'm'}`);
  }
  return `${points.join(' ')} h`;
}

export function drawPattern(pdf, x, y, width, height, stroke) {
  const step = 44;
  const r = step / 2;
  const parts = [];
  for (let row = 0; row * step <= height + step; row += 1) {
    for (let column = 0; column * step <= width + step; column += 1) {
      const cx = column * step;
      const cy = row * step;
      parts.push(star(cx, cy, r), star(cx, cy, r * 0.56));
      // The four-armed cross left between four stars.
      const inner = r * 0.707;
      parts.push(`${n(cx + inner)} ${n(cy + inner)} m ${n(cx + step - inner)} ${n(cy + step - inner)} l`);
      parts.push(`${n(cx + step - inner)} ${n(cy + inner)} m ${n(cx + inner)} ${n(cy + step - inner)} l`);
    }
  }
  pdf.clipped(x, y, width, height, () => pdf.path(parts.join(' '), { x, y, stroke, lineWidth: 0.5 }));
}

/** The small star that numbers the readings of a dua and divides sections. */
export function drawStar(pdf, cx, cy, r, options) {
  pdf.path(star(0, 0, r), { x: cx, y: cy, ...options });
}
