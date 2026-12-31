// A QR code as an SVG path. Byte mode, medium error correction, versions 1 to 10: enough for any of
// our addresses. test/qr.test.ts checks it cell by cell against the full library in
// packages/portal-ui, which is ten times the size.

const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const TOTAL = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i += 1) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 285 : 0);
}
const times = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function correction(data, size) {
  let gen = [1];
  for (let i = 0; i < size; i += 1) {
    const next = [...gen, 0];
    gen.forEach((c, j) => { next[j + 1] ^= times(c, EXP[i]); });
    gen = next;
  }
  const rest = [...data, ...new Array(size).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const lead = rest[i];
    if (lead) gen.forEach((c, j) => { rest[i + j] ^= times(c, lead); });
  }
  return rest.slice(data.length);
}

function codewords(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let version = 1;
  const room = (v) => TOTAL[v] - ECC[v] * BLOCKS[v];
  while (version <= 10 && bytes.length + (version > 9 ? 3 : 2) > room(version)) version += 1;
  if (version > 10) throw new Error('Too long for a QR code');
  const bits = [];
  const put = (value, n) => { for (let i = n - 1; i >= 0; i -= 1) bits.push((value >> i) & 1); };
  put(4, 4);
  put(bytes.length, version > 9 ? 16 : 8);
  bytes.forEach((b) => put(b, 8));
  const space = room(version) * 8;
  put(0, Math.min(4, space - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0; data.length < room(version); pad ^= 1) data.push(pad ? 17 : 236);
  const count = BLOCKS[version];
  const short = Math.floor(data.length / count);
  const longer = data.length % count;
  const blocks = [];
  for (let i = 0, at = 0; i < count; i += 1) {
    const size = short + (i >= count - longer ? 1 : 0);
    blocks.push(data.slice(at, at + size));
    at += size;
  }
  const fixes = blocks.map((b) => correction(b, ECC[version]));
  const out = [];
  for (let i = 0; i <= short; i += 1) blocks.forEach((b) => { if (i < b.length) out.push(b[i]); });
  for (let i = 0; i < ECC[version]; i += 1) fixes.forEach((f) => out.push(f[i]));
  return { version, out };
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function bch(value, poly, shift) {
  let rest = value << shift;
  const top = 31 - Math.clz32(poly);
  while (rest && 31 - Math.clz32(rest) >= top) rest ^= poly << (31 - Math.clz32(rest) - top);
  return (value << shift) | rest;
}

function layout({ version, out }, mask) {
  const size = version * 4 + 17;
  const cells = Array.from({ length: size }, () => new Array(size).fill(null));
  const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < size && c < size) cells[r][c] = on; };
  for (const [top, left] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const edge = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        set(top + r, left + c, edge !== 2 && edge !== 4);
      }
    }
  }
  const spots = ALIGN[version];
  for (const r of spots) {
    for (const c of spots) {
      if (cells[r][c] !== null) continue;
      for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) set(r + y, c + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    }
  }
  for (let i = 8; i < size - 8; i += 1) {
    if (cells[6][i] === null) cells[6][i] = i % 2 === 0;
    if (cells[i][6] === null) cells[i][6] = i % 2 === 0;
  }
  // Medium correction is 00 in the format bits, so the format is the mask number alone.
  const format = bch(mask, 0x537, 10) ^ 0x5412;
  for (let i = 0; i < 15; i += 1) {
    const on = ((format >> i) & 1) === 1;
    set(i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, 8, on);
    set(8, i < 8 ? size - 1 - i : i < 9 ? 7 : 14 - i, on);
  }
  set(size - 8, 8, true);
  if (version >= 7) {
    const info = bch(version, 0x1f25, 12);
    for (let i = 0; i < 18; i += 1) {
      const on = ((info >> i) & 1) === 1;
      set(Math.floor(i / 3), (i % 3) + size - 11, on);
      set((i % 3) + size - 11, Math.floor(i / 3), on);
    }
  }
  let bit = 0;
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right -= 1;
    for (let i = 0; i < size; i += 1) {
      const r = up ? size - 1 - i : i;
      for (const c of [right, right - 1]) {
        if (cells[r][c] !== null) continue;
        const on = ((out[bit >> 3] ?? 0) >> (7 - (bit & 7))) & 1;
        cells[r][c] = (on === 1) !== MASKS[mask](r, c);
        bit += 1;
      }
    }
  }
  return cells;
}

/** How hard a pattern is to scan: long runs and solid squares. The least of the eight is used. */
function penalty(cells) {
  const size = cells.length;
  let score = 0;
  let dark = 0;
  for (let r = 0; r < size; r += 1) {
    for (const at of [(i) => cells[r][i], (i) => cells[i][r]]) {
      let run = 0;
      for (let i = 0; i < size; i += 1) {
        run = i && at(i) === at(i - 1) ? run + 1 : 1;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      }
      for (let i = 0; i + 6 < size; i += 1) {
        if (at(i) && !at(i + 1) && at(i + 2) && at(i + 3) && at(i + 4) && !at(i + 5) && at(i + 6)) score += 40;
      }
    }
    for (let c = 0; c < size; c += 1) {
      dark += cells[r][c] ? 1 : 0;
      if (r && c && cells[r][c] === cells[r - 1][c] && cells[r][c] === cells[r][c - 1] && cells[r][c] === cells[r - 1][c - 1]) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 100) / size / size - 50) / 5) * 10;
}

export function qrCells(text, mask) {
  const words = codewords(text);
  if (mask !== undefined) return layout(words, mask);
  return MASKS.map((_, i) => layout(words, i)).sort((a, b) => penalty(a) - penalty(b))[0];
}

/** An <svg> with the quiet border scanners need. */
export function qrSvg(text, label) {
  const cells = qrCells(text);
  const size = cells.length + 8;
  let path = '';
  cells.forEach((row, r) => row.forEach((on, c) => { if (on) path += `M${c + 4} ${r + 4}h1v1h-1z`; }));
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#0a2229"/></svg>`;
}
