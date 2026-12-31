// The two HarfBuzz modules, driven directly: one shapes text, the other cuts a font down to the glyphs
// a document uses. harfbuzzjs ships a friendlier wrapper, but it fetches its .wasm from a URL as it is
// imported, which a Cloudflare Worker cannot do. Here the caller hands over compiled modules, so the
// same code runs in the Worker and in Node.

const RETAIN_GIDS = 0x2;
const NO_HINTING = 0x1;
const CLUSTER_CHARACTERS = 2;

export async function createHarfBuzz({ shaper, subsetter }) {
  let memory;
  const instance = await WebAssembly.instantiate(shaper, {
    wasi_snapshot_preview1: { proc_exit(code) { throw new Error(`HarfBuzz exited (${code})`); } },
    env: {
      _emscripten_runtime_keepalive_clear() {},
      _abort_js() { throw new Error('HarfBuzz aborted'); },
      _setitimer_js: () => 0,
      emscripten_resize_heap(size) {
        try {
          memory.grow(Math.ceil(((size >>> 0) - memory.buffer.byteLength) / 65536));
          return 1;
        } catch {
          return 0;
        }
      },
    },
  });
  const hb = instance.exports;
  memory = hb.memory;
  (hb._initialize ?? hb.__wasm_call_ctors)?.();
  const sub = (await WebAssembly.instantiate(subsetter, {})).exports;
  sub._initialize?.();

  const put = (exports, bytes) => {
    const pointer = exports.malloc(bytes.byteLength);
    new Uint8Array(exports.memory.buffer).set(bytes, pointer);
    return pointer;
  };

  /** A font ready to shape with. `bytes` is the whole TrueType file. */
  function openFont(bytes) {
    const pointer = put(hb, bytes);
    const face = hb.hb_face_create(hb.hb_blob_create(pointer, bytes.byteLength, 2, 0, 0), 0);
    const font = hb.hb_font_create(face);
    const upem = hb.hb_face_get_upem(face);
    const advances = new Map();
    const glyphs = new Map();
    return {
      upem,
      bytes,
      advance(glyph) {
        if (!advances.has(glyph)) advances.set(glyph, hb.hb_font_get_glyph_h_advance(font, glyph));
        return advances.get(glyph);
      },
      /** Whether the font has a glyph for a code point. */
      has(codePoint) {
        if (!glyphs.has(codePoint)) {
          const out = hb.malloc(4);
          glyphs.set(codePoint, hb.hb_font_get_nominal_glyph(font, codePoint, out) !== 0);
          hb.free(out);
        }
        return glyphs.get(codePoint);
      },
      /** Glyphs in visual order; `cluster` is the UTF-16 index of the character each came from. */
      shape(text, { rtl = false, script } = {}) {
        const buffer = hb.hb_buffer_create();
        const chars = new Uint16Array(text.length);
        for (let i = 0; i < text.length; i += 1) chars[i] = text.charCodeAt(i);
        const input = put(hb, new Uint8Array(chars.buffer));
        hb.hb_buffer_add_utf16(buffer, input, text.length, 0, text.length);
        hb.free(input);
        hb.hb_buffer_set_cluster_level(buffer, CLUSTER_CHARACTERS);
        hb.hb_buffer_set_direction(buffer, rtl ? 5 : 4);
        if (script) hb.hb_buffer_set_script(buffer, tag(script));
        hb.hb_buffer_guess_segment_properties(buffer);
        hb.hb_shape(font, buffer, 0, 0);
        const count = hb.hb_buffer_get_length(buffer);
        const infos = new Uint32Array(hb.memory.buffer, hb.hb_buffer_get_glyph_infos(buffer, 0), count * 5);
        const places = new Int32Array(hb.memory.buffer, hb.hb_buffer_get_glyph_positions(buffer, 0), count * 5);
        const out = [];
        for (let i = 0; i < count; i += 1) {
          out.push({
            glyph: infos[i * 5], cluster: infos[i * 5 + 2],
            advance: places[i * 5], dx: places[i * 5 + 2], dy: places[i * 5 + 3],
          });
        }
        hb.hb_buffer_destroy(buffer);
        return out;
      },
    };
  }

  /** The font with only `glyphs` in it, keeping their numbers, so nothing has to be renumbered. */
  function subset(bytes, glyphs) {
    const pointer = put(sub, bytes);
    const blob = sub.hb_blob_create(pointer, bytes.byteLength, 2, 0, 0);
    const face = sub.hb_face_create(blob, 0);
    const input = sub.hb_subset_input_create_or_fail();
    const wanted = sub.hb_subset_input_glyph_set(input);
    for (const glyph of glyphs) sub.hb_set_add(wanted, glyph);
    // Shaping is done by now, so the layout tables are dead weight in the file.
    const dropped = sub.hb_subset_input_set(input, 3);
    for (const name of ['GSUB', 'GPOS', 'GDEF', 'kern', 'morx', 'name', 'post', 'OS/2', 'cmap', 'FFTM', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill', 'DSIG', 'meta', 'STAT', 'MATH', 'JSTF', 'BASE']) sub.hb_set_add(dropped, tag(name));
    sub.hb_subset_input_set_flags(input, RETAIN_GIDS | NO_HINTING);
    const result = sub.hb_subset_or_fail(face, input);
    if (!result) throw new Error('Could not subset the font');
    const outBlob = sub.hb_face_reference_blob(result);
    const start = sub.hb_blob_get_data(outBlob, 0);
    const out = new Uint8Array(sub.memory.buffer, start, sub.hb_blob_get_length(outBlob)).slice();
    sub.hb_blob_destroy(outBlob);
    sub.hb_face_destroy(result);
    sub.hb_subset_input_destroy(input);
    sub.hb_face_destroy(face);
    sub.hb_blob_destroy(blob);
    sub.free(pointer);
    return out;
  }

  return { openFont, subset };
}

const tag = (name) => ((name.charCodeAt(0) << 24) | (name.charCodeAt(1) << 16) | (name.charCodeAt(2) << 8) | name.charCodeAt(3)) >>> 0;
