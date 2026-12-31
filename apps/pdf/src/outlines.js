// Reads glyph outlines out of a TrueType font (the glyf table) as PDF path operators, in font units.

const n = (value) => String(Math.round(value * 100) / 100);

export function openOutlines(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tables = {};
  for (let i = 0; i < view.getUint16(4); i += 1) {
    const at = 12 + i * 16;
    tables[String.fromCharCode(...bytes.subarray(at, at + 4))] = view.getUint32(at + 8);
  }
  const long = view.getInt16(tables.head + 50) === 1;
  const offset = (glyph) => (long ? view.getUint32(tables.loca + glyph * 4) : view.getUint16(tables.loca + glyph * 2) * 2);

  /** The glyph's contours: lists of { x, y, on }. */
  function contours(glyph, depth = 0) {
    const start = tables.glyf + offset(glyph);
    if (offset(glyph + 1) === offset(glyph)) return [];
    const count = view.getInt16(start);
    let at = start + 10;
    if (count < 0) {
      if (depth > 6) throw new Error('Composite glyph nested too deep');
      const out = [];
      for (let more = true; more;) {
        const flags = view.getUint16(at);
        const part = view.getUint16(at + 2);
        at += 4;
        const wide = flags & 1;
        if (!(flags & 2)) throw new Error('Composite glyph placed by point numbers');
        const dx = wide ? view.getInt16(at) : view.getInt8(at);
        const dy = wide ? view.getInt16(at + 2) : view.getInt8(at + 1);
        at += wide ? 4 : 2;
        let [a, b, c, d] = [1, 0, 0, 1];
        const fixed = () => { at += 2; return view.getInt16(at - 2) / 16384; };
        if (flags & 8) a = d = fixed();
        else if (flags & 0x40) [a, d] = [fixed(), fixed()];
        else if (flags & 0x80) [a, b, c, d] = [fixed(), fixed(), fixed(), fixed()];
        for (const contour of contours(part, depth + 1)) {
          out.push(contour.map((p) => ({ x: a * p.x + c * p.y + dx, y: b * p.x + d * p.y + dy, on: p.on })));
        }
        more = Boolean(flags & 0x20);
      }
      return out;
    }
    const ends = [];
    for (let i = 0; i < count; i += 1) ends.push(view.getUint16(at + i * 2));
    at += count * 2;
    at += 2 + view.getUint16(at);
    const total = (ends.at(-1) ?? -1) + 1;
    const flags = [];
    while (flags.length < total) {
      const flag = view.getUint8(at);
      at += 1;
      flags.push(flag);
      if (flag & 8) {
        for (let repeat = view.getUint8(at); repeat > 0; repeat -= 1) flags.push(flag);
        at += 1;
      }
    }
    const axis = (short, same) => {
      let value = 0;
      return flags.map((flag) => {
        if (flag & short) {
          value += flag & same ? view.getUint8(at) : -view.getUint8(at);
          at += 1;
        } else if (!(flag & same)) {
          value += view.getInt16(at);
          at += 2;
        }
        return value;
      });
    };
    const xs = axis(2, 16);
    const ys = axis(4, 32);
    let from = 0;
    return ends.map((end) => {
      const contour = [];
      for (let i = from; i <= end; i += 1) contour.push({ x: xs[i], y: ys[i], on: Boolean(flags[i] & 1) });
      from = end + 1;
      return contour;
    });
  }

  /** { path, box } for a glyph; an empty path for a space. */
  return function outline(glyph) {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    const parts = [];
    for (const contour of contours(glyph)) {
      if (contour.length < 2) continue;
      for (const { x, y } of contour) {
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], y);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], y);
      }
      const middle = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, on: true });
      // Start on a point that is on the curve, making one if the contour has none there.
      const first = contour.findIndex((point) => point.on);
      const points = first >= 0 ? [...contour.slice(first), ...contour.slice(0, first)] : [middle(contour.at(-1), contour[0]), ...contour];
      let pen = points[0];
      parts.push(`${n(pen.x)} ${n(pen.y)} m`);
      for (let i = 1; i <= points.length; i += 1) {
        const point = points[i % points.length];
        if (point.on) {
          if (i < points.length) parts.push(`${n(point.x)} ${n(point.y)} l`);
          pen = point;
          continue;
        }
        const next = points[(i + 1) % points.length];
        const to = next.on ? next : middle(point, next);
        // A TrueType curve has one control point and a PDF curve two.
        parts.push([pen.x + (2 / 3) * (point.x - pen.x), pen.y + (2 / 3) * (point.y - pen.y),
          to.x + (2 / 3) * (point.x - to.x), to.y + (2 / 3) * (point.y - to.y), to.x, to.y].map(n).join(' ') + ' c');
        pen = to;
        if (next.on) i += 1;
      }
      parts.push('h');
    }
    return { path: parts.join(' '), box: parts.length ? box : [0, 0, 0, 0] };
  };
}
