// Writes PDF files: pages, embedded fonts, pictures, links and the text layer that makes Arabic copy
// out correctly. It knows nothing of duas or surahs (documents.js) or of lines and pages (layout.js).
//
// How the Arabic stays copyable. A PDF stores glyphs, not letters, and an Arabic glyph is a shape: one
// letter has four, a mark sits wherever the font puts it, and a line is drawn left to right though it
// reads the other way. Shown as ordinary text, with every glyph labelled correctly, a line of the Quran
// came back from Chrome and Firefox with most of its words scrambled. So Arabic is drawn as outlines,
// each shape stored once, and its letters lie underneath in a font that draws nothing -- what a scanned
// book does with the text it was read into. Selecting, searching and copying all use those letters.
// test/text.test.js reads files back and compares them with the data. English is ordinary text.

import { openOutlines } from './outlines.js';

const encoder = new TextEncoder();
const num = (value) => {
  const text = (Math.round(value * 100000) / 100000).toString();
  return text === '-0' ? '0' : text;
};
const hex4 = (value) => value.toString(16).toUpperCase().padStart(4, '0');
const utf16 = (text) => Array.from({ length: text.length }, (_, i) => hex4(text.charCodeAt(i))).join('');
export const textString = (text) => `<FEFF${utf16(text)}>`;
export const color = (value) => [1, 3, 5].map((at) => num(parseInt(value.slice(at, at + 2), 16) / 255)).join(' ');

const MIRROR = Object.fromEntries(['()', '[]', '{}', '«»', '<>'].flatMap(([a, b]) => [[a, b], [b, a]]));

async function deflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** One font as the document uses it: a code for every (glyph, letters) pair met while drawing. */
class PdfFont {
  constructor(name, font, index) {
    Object.assign(this, { name, font, resource: `F${index}`, codes: new Map(), entries: [] });
  }

  code(glyph, text) {
    const key = `${glyph}|${text}`;
    let code = this.codes.get(key);
    if (code === undefined) {
      this.entries.push({ glyph, text });
      code = this.entries.length;
      this.codes.set(key, code);
    }
    return code;
  }
}

export class PdfDocument {
  constructor({ harfbuzz, title, subject, author = 'Fortress of Muslim', keywords = '', language = 'en', width, height, date }) {
    Object.assign(this, { harfbuzz, info: { title, subject, author, keywords }, language, width, height, date });
    this.pages = [];
    this.fonts = new Map();
    this.images = new Map();
    this.shapes = new Map();
    this.letters = new Map();
    this.structure = [];
    this.bookmarks = [];
  }

  addPage() {
    const page = { ops: [], links: [], marks: [], images: new Set(), shades: [] };
    this.pages.push(page);
    this.page = page;
    return page;
  }

  op(text) { this.page.ops.push(text); }

  /** Everything is measured from the top left, in points, as on a screen. */
  y(value) { return this.height - value; }

  rect(x, y, width, height, fill, { radius = 0, stroke, lineWidth = 0.6 } = {}) {
    const paint = fill && stroke ? 'B' : fill ? 'f' : 'S';
    this.op('/Artifact BMC q');
    if (fill) this.op(`${color(fill)} rg`);
    if (stroke) this.op(`${color(stroke)} RG ${num(lineWidth)} w`);
    this.op(radius ? `${roundedRect(x, this.y(y + height), width, height, radius)} ${paint}`
      : `${num(x)} ${num(this.y(y + height))} ${num(width)} ${num(height)} re ${paint}`);
    this.op('Q EMC');
  }

  line(x1, y1, x2, y2, stroke, lineWidth = 0.6) {
    this.op(`/Artifact BMC q ${color(stroke)} RG ${num(lineWidth)} w ${num(x1)} ${num(this.y(y1))} m ${num(x2)} ${num(this.y(y2))} l S Q EMC`);
  }

  /** An SVG path (absolute M L C Z only), placed and scaled. */
  path(d, { x = 0, y = 0, scale = 1, fill, stroke, lineWidth = 0.6 }) {
    this.op(`/Artifact BMC q ${num(scale)} 0 0 ${num(-scale)} ${num(x)} ${num(this.y(y))} cm`);
    if (fill) this.op(`${color(fill)} rg`);
    if (stroke) this.op(`${color(stroke)} RG ${num(lineWidth / scale)} w`);
    this.op(`${d} ${fill && stroke ? 'B' : fill ? 'f' : 'S'} Q EMC`);
  }

  clipped(x, y, width, height, draw, radius = 0) {
    this.op(`q ${radius ? roundedRect(x, this.y(y + height), width, height, radius) : `${num(x)} ${num(this.y(y + height))} ${num(width)} ${num(height)} re`} W n`);
    draw();
    this.op('Q');
  }

  jpeg(name, bytes, x, y, width, height, alt = '') {
    if (!this.images.has(name)) this.images.set(name, { bytes, ...jpegSize(bytes), resource: `I${this.images.size + 1}` });
    const image = this.images.get(name);
    this.page.images.add(name);
    this.mark('Figure', { alt }, () => {
      this.op(`q ${num(width)} 0 0 ${num(height)} ${num(x)} ${num(this.y(y + height))} cm /${image.resource} Do Q`);
    });
  }

  link(x, y, width, height, url, label) {
    this.page.links.push({ rect: [x, this.y(y + height), x + width, this.y(y)], url, label });
  }

  /** A link to a place in this document: `page` as addPage() gave it, `top` how far down it. */
  jump(x, y, width, height, page, top, label) {
    this.page.links.push({ rect: [x, this.y(y + height), x + width, this.y(y)], page, top, label });
  }

  /** An entry in the reader's own list of contents. `inside` is the entry it belongs under. */
  bookmark(title, page, top = 0, inside) {
    const entry = { title, page, top, kids: [] };
    (inside?.kids ?? this.bookmarks).push(entry);
    return entry;
  }

  /** Marks what `draw` puts on the page as one element of the document, for screen readers. */
  mark(role, attributes, draw) {
    const element = attributes.element ?? { role, ...attributes, kids: [] };
    if (!attributes.element) this.structure.push(element);
    const id = this.page.marks.length;
    this.page.marks.push(element);
    element.kids.push({ page: this.page, id });
    this.op(`/${role} <</MCID ${id}>> BDC`);
    draw();
    this.op('EMC');
    return element;
  }

  pdfFont(name, font) {
    if (!this.fonts.has(name)) this.fonts.set(name, new PdfFont(name, font, this.fonts.size + 1));
    return this.fonts.get(name);
  }

  /**
   * Shaped words of Latin text in one font, side by side on a baseline: [{ x, glyphs }], the glyphs in
   * visual order with the letters each stands for (see layout.js). A line is one piece of text in the
   * file and not one for each word, which makes a book of it a third smaller.
   */
  words({ fontName, font, words, size, fill, y }) {
    const pdfFont = this.pdfFont(fontName, font);
    const unit = size / font.upem;
    const thousand = 1000 / font.upem;
    const [{ x }] = words;
    this.op(`BT /${pdfFont.resource} ${num(size)} Tf ${color(fill)} rg 1 0 0 1 ${num(x)} ${num(this.y(y))} Tm`);
    let drawn = 0; // where the PDF has got to, in font units
    let rise = 0;
    let array = [];
    let codes = '';
    const close = () => {
      if (codes) array.push(`<${codes}>`);
      codes = '';
    };
    const flush = () => {
      close();
      if (array.length) this.op(`[${array.join('')}] TJ`);
      array = [];
    };
    for (const word of words) {
      let pen = (word.x - x) / unit;
      for (const glyph of word.glyphs) {
        if (glyph.dy !== rise) {
          flush();
          rise = glyph.dy;
          this.op(`${num(rise * unit)} Ts`);
        }
        const shift = Math.round((pen + glyph.dx - drawn) * thousand);
        if (shift) {
          close();
          array.push(num(-shift));
          drawn += shift / thousand;
        }
        codes += hex4(pdfFont.code(glyph.glyph, glyph.text));
        drawn += font.advance(glyph.glyph);
        pen += glyph.advance;
      }
    }
    flush();
    this.op(`${rise ? '0 Ts ' : ''}ET`);
  }

  /** One shaped word of Arabic, as outlines. The letters go under the whole line: hiddenLine(). */
  outlinedWord({ fontName, font, glyphs, size, fill, x, y }) {
    const unit = size / font.upem;
    font.outline ??= openOutlines(font.bytes);
    // Each shape is placed from the one before it, in the font's own units. The steps are the same few
    // whole numbers over and over, which compress to a third of what places on the page did.
    this.op(`q ${color(fill)} rg ${num(unit)} 0 0 ${num(unit)} ${num(x)} ${num(this.y(y))} cm`);
    let pen = 0;
    let at = [0, 0];
    for (const glyph of glyphs) {
      const key = `${fontName}|${glyph.glyph}`;
      if (!this.shapes.has(key)) this.shapes.set(key, { ...font.outline(glyph.glyph), resource: `G${this.shapes.size + 1}` });
      const shape = this.shapes.get(key);
      if (shape.path) {
        const to = [pen + glyph.dx, glyph.dy];
        if (to[0] !== at[0] || to[1] !== at[1]) this.op(`1 0 0 1 ${num(to[0] - at[0])} ${num(to[1] - at[1])} cm`);
        this.op(`/${shape.resource} Do`);
        at = to;
      }
      pen += glyph.advance;
    }
    this.op('Q');
  }

  /**
   * The letters under a line of Arabic, in the order they lie on the page. `words` are its pieces left
   * to right, touching: { text, width, rtl }.
   */
  hiddenLine(words, size, x, y) {
    const units = (word) => {
      const parts = word.text.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
      if (!word.rtl) return parts;
      // A letter and its marks share a code, marks first: readers turn a right-to-left line round
      // letter by letter, which puts them back in order.
      // Brackets are given as they are seen, the other way round, as the readers expect.
      return parts.reverse().map((part) => [...part].reverse().map((char) => MIRROR[char] ?? char).join(''));
    };
    const ops = [];
    // Chrome's reader drops a letter shown on its own (a comma between spaces), so one is shown with
    // the space beside it.
    const groups = [];
    let spare = 0;
    for (const { width, ...word } of words) {
      const letters = units(word);
      if (!letters.length) continue;
      // Firefox's reader splits the line at a space wider than 0.6 of the size, and then reads the parts
      // in the wrong order, so in a stretched line the word beside the space takes up the rest.
      word.width = width + spare;
      // A narrow one, after a pause sign, borrows from that word in turn, or Chrome's reader loses it.
      const space = Math.min(size * 0.5, Math.max(size * 0.22, word.width));
      spare = word.text === ' ' ? word.width - space : 0;
      word.width -= spare;
      const alone = (list) => list.length === 1 && list[0] !== ' ';
      if (groups.length && (alone(letters) || alone(groups.at(-1).letters))) {
        groups.at(-1).letters.push(...letters);
        groups.at(-1).width += word.width;
      } else groups.push({ letters, width: word.width });
    }
    for (const word of groups) {
      const { letters } = word;
      for (const letter of letters) if (!this.letters.has(letter)) this.letters.set(letter, this.letters.size + 1);
      // Every letter of the hidden font is half its size wide; the word is squeezed to the width drawn.
      ops.push(`${num((word.width / (letters.length * size * 0.5)) * 100)} Tz <${letters.map((letter) => hex4(this.letters.get(letter))).join('')}> Tj`);
    }
    this.op(`BT 3 Tr /T1 ${num(size)} Tf 1 0 0 1 ${num(x)} ${num(this.y(y))} Tm ${ops.join(' ')} 0 Tr 100 Tz ET`);
  }

  async save() {
    const out = [];
    const offsets = [0];
    let length = 0;
    const emit = (part) => {
      const bytes = typeof part === 'string' ? encoder.encode(part) : part;
      out.push(bytes);
      length += bytes.length;
    };
    const reserve = () => offsets.push(0) - 1;
    const object = (id, body) => {
      offsets[id] = length;
      emit(`${id} 0 obj\n${body}\nendobj\n`);
      return id;
    };
    const stream = async (id, bytes, dictionary = '', compress = true) => {
      const data = compress ? await deflate(typeof bytes === 'string' ? encoder.encode(bytes) : bytes) : bytes;
      offsets[id] = length;
      emit(`${id} 0 obj\n<<${dictionary}${compress ? '/Filter/FlateDecode' : ''}/Length ${data.length}>>\nstream\n`);
      emit(data);
      emit('\nendstream\nendobj\n');
      return id;
    };

    emit('%PDF-1.7\n');
    emit(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    const catalog = reserve();
    const pagesId = reserve();
    const infoId = reserve();
    const resourcesId = reserve();
    const structRoot = reserve();
    const parentTree = reserve();
    const metadataId = reserve();

    const fontRefs = [];
    for (const font of this.fonts.values()) fontRefs.push(`/${font.resource} ${await this.saveFont(font, { reserve, object, stream })} 0 R`);
    if (this.letters.size) fontRefs.push(`/T1 ${await this.saveLetters({ reserve, object, stream })} 0 R`);
    const imageRefs = [];
    for (const shape of this.shapes.values()) {
      if (shape.path) imageRefs.push(`/${shape.resource} ${await stream(reserve(), `${shape.path} f`, `/Type/XObject/Subtype/Form/BBox[${shape.box.map(num).join(' ')}]/Resources<<>>`)} 0 R`);
    }
    for (const image of this.images.values()) {
      const id = await stream(reserve(), image.bytes, `/Type/XObject/Subtype/Image/Width ${image.width}/Height ${image.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, false);
      imageRefs.push(`/${image.resource} ${id} 0 R`);
    }
    object(resourcesId, `<</Font<<${fontRefs.join('')}>>/XObject<<${imageRefs.join('')}>>>>`);

    const pageIds = this.pages.map(() => reserve());
    const elementIds = new Map(this.structure.map((element) => [element, reserve()]));
    const documentElement = reserve();
    const pageNumbers = new Map(this.pages.map((page, i) => [page, i]));
    const place = ({ page, top }) => `[${pageIds[pageNumbers.get(page)]} 0 R/XYZ null ${num(this.y(top))} null]`;
    const parents = [];
    const linkElements = [];
    for (const [index, page] of this.pages.entries()) {
      const content = await stream(reserve(), page.ops.join('\n'));
      const annotations = [];
      for (const link of page.links) {
        const id = reserve();
        const element = reserve();
        const key = this.pages.length + linkElements.length;
        linkElements.push({ element, key });
        object(id, `<</Type/Annot/Subtype/Link/Rect[${link.rect.map(num).join(' ')}]/Border[0 0 0]/F 4/StructParent ${key}/Contents ${textString(link.label)}${link.url ? `/A<</S/URI/URI(${link.url.replace(/[\\()]/g, '\\$&')})>>` : `/Dest${place(link)}`}>>`);
        object(element, `<</Type/StructElem/S/Link/P ${documentElement} 0 R/Pg ${pageIds[index]} 0 R/Alt ${textString(link.label)}/K<</Type/OBJR/Obj ${id} 0 R>>>>`);
        annotations.push(`${id} 0 R`);
      }
      object(pageIds[index], `<</Type/Page/Parent ${pagesId} 0 R/MediaBox[0 0 ${num(this.width)} ${num(this.height)}]/Resources ${resourcesId} 0 R/Contents ${content} 0 R/StructParents ${index}/Tabs/S${annotations.length ? `/Annots[${annotations.join(' ')}]` : ''}>>`);
      parents.push(`${index} [${page.marks.map((element) => `${elementIds.get(element)} 0 R`).join(' ')}]`);
    }
    for (const link of linkElements) parents.push(`${link.key} ${link.element} 0 R`);
    for (const [element, id] of elementIds) {
      const kids = element.kids.map((kid) => `<</Type/MCR/Pg ${pageIds[pageNumbers.get(kid.page)]} 0 R/MCID ${kid.id}>>`).join('');
      object(id, `<</Type/StructElem/S/${element.role}/P ${documentElement} 0 R${element.lang ? `/Lang(${element.lang})` : ''}${element.alt ? `/Alt ${textString(element.alt)}` : ''}/K[${kids}]>>`);
    }
    object(documentElement, `<</Type/StructElem/S/Document/P ${structRoot} 0 R/K[${[...elementIds.values(), ...linkElements.map((link) => link.element)].map((id) => `${id} 0 R`).join(' ')}]>>`);
    object(parentTree, `<</Nums[${parents.join(' ')}]>>`);
    object(structRoot, `<</Type/StructTreeRoot/K ${documentElement} 0 R/ParentTree ${parentTree} 0 R/ParentTreeNextKey ${this.pages.length + linkElements.length}>>`);

    const { title, subject, author, keywords } = this.info;
    const stamp = this.date.toISOString();
    const pdfDate = `(D:${stamp.replace(/\D/g, '').slice(0, 14)}Z)`;
    object(infoId, `<</Title ${textString(title)}/Subject ${textString(subject)}/Author ${textString(author)}/Keywords ${textString(keywords)}/Producer(Fortress of Muslim)/Creator(fortressofmuslim.org)/CreationDate ${pdfDate}/ModDate ${pdfDate}>>`);
    await stream(metadataId, encoder.encode(xmp({ title, subject, author, keywords, stamp, language: this.language })), '/Type/Metadata/Subtype/XML', false);
    object(pagesId, `<</Type/Pages/Count ${this.pages.length}/Kids[${pageIds.map((id) => `${id} 0 R`).join(' ')}]>>`);
    let outline = '';
    if (this.bookmarks.length) {
      const list = (entries, parent) => {
        const ids = entries.map(() => reserve());
        entries.forEach((entry, i) => {
          const kids = entry.kids.length ? list(entry.kids, ids[i]) : '';
          object(ids[i], `<</Title ${textString(entry.title)}/Parent ${parent} 0 R/Dest${place(entry)}${i ? `/Prev ${ids[i - 1]} 0 R` : ''}${ids[i + 1] ? `/Next ${ids[i + 1]} 0 R` : ''}${kids}${kids ? `/Count -${entry.kids.length}` : ''}>>`);
        });
        return `/First ${ids[0]} 0 R/Last ${ids.at(-1)} 0 R`;
      };
      const root = reserve();
      object(root, `<</Type/Outlines${list(this.bookmarks, root)}/Count ${this.bookmarks.length}>>`);
      outline = `/Outlines ${root} 0 R`;
    }
    object(catalog, `<</Type/Catalog/Pages ${pagesId} 0 R${outline}/Lang(${this.language})/MarkInfo<</Marked true>>/StructTreeRoot ${structRoot} 0 R/Metadata ${metadataId} 0 R/ViewerPreferences<</DisplayDocTitle true>>>>`);

    const xref = length;
    emit(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`);
    emit(`trailer\n<</Size ${offsets.length}/Root ${catalog} 0 R/Info ${infoId} 0 R>>\nstartxref\n${xref}\n%%EOF\n`);

    const file = new Uint8Array(length);
    let at = 0;
    for (const part of out) {
      file.set(part, at);
      at += part.length;
    }
    return file;
  }

  /** The hidden font under the Arabic: one code per letter, and nothing to draw. */
  async saveLetters({ reserve, object, stream }) {
    const [{ font }] = this.fonts.values();
    const file = this.harfbuzz.subset(font.bytes, [0]);
    const letters = [...this.letters.keys()];
    const fileId = await stream(reserve(), file, `/Length1 ${file.length}`);
    const unicodeId = await stream(reserve(), toUnicode(letters.map((text) => ({ text }))));
    const mapId = await stream(reserve(), new Uint8Array((letters.length + 1) * 2));
    const descriptor = object(reserve(), `<</Type/FontDescriptor/FontName/LETTER+FortressText/Flags 4/FontBBox[0 -300 500 900]/ItalicAngle 0/Ascent 900/Descent -300/CapHeight 700/StemV 80/FontFile2 ${fileId} 0 R>>`);
    const descendant = object(reserve(), `<</Type/Font/Subtype/CIDFontType2/BaseFont/LETTER+FortressText/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${descriptor} 0 R/DW 500/CIDToGIDMap ${mapId} 0 R>>`);
    return object(reserve(), `<</Type/Font/Subtype/Type0/BaseFont/LETTER+FortressText/Encoding/Identity-H/DescendantFonts[${descendant} 0 R]/ToUnicode ${unicodeId} 0 R>>`);
  }

  async saveFont(pdfFont, { reserve, object, stream }) {
    const { font, entries } = pdfFont;
    const scale = 1000 / font.upem;
    const glyphs = [...new Set(entries.map((entry) => entry.glyph))];
    const file = this.harfbuzz.subset(font.bytes, glyphs);
    const metrics = fontMetrics(font.bytes);
    const baseName = `${subsetTag(pdfFont.name, glyphs)}+${pdfFont.name}`;
    const fileId = await stream(reserve(), file, `/Length1 ${file.length}`);
    const gidMap = new Uint8Array((entries.length + 1) * 2);
    entries.forEach(({ glyph }, i) => {
      gidMap[(i + 1) * 2] = glyph >> 8;
      gidMap[(i + 1) * 2 + 1] = glyph & 255;
    });
    const mapId = await stream(reserve(), gidMap);
    const unicodeId = await stream(reserve(), toUnicode(entries));
    const descriptor = object(reserve(), `<</Type/FontDescriptor/FontName/${baseName}/Flags 4/FontBBox[${metrics.box.map((v) => num(v * scale)).join(' ')}]/ItalicAngle ${metrics.italic}/Ascent ${num(metrics.ascent * scale)}/Descent ${num(metrics.descent * scale)}/CapHeight ${num(metrics.ascent * scale * 0.7)}/StemV 80/FontFile2 ${fileId} 0 R>>`);
    const descendant = object(reserve(), `<</Type/Font/Subtype/CIDFontType2/BaseFont/${baseName}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${descriptor} 0 R/DW 0/W[1[${entries.map(({ glyph }) => num(font.advance(glyph) * scale)).join(' ')}]]/CIDToGIDMap ${mapId} 0 R>>`);
    return object(reserve(), `<</Type/Font/Subtype/Type0/BaseFont/${baseName}/Encoding/Identity-H/DescendantFonts[${descendant} 0 R]/ToUnicode ${unicodeId} 0 R>>`);
  }
}

function toUnicode(entries) {
  const lines = entries.map(({ text }, i) => (text ? `<${hex4(i + 1)}> <${utf16(text)}>` : null)).filter(Boolean);
  const blocks = [];
  for (let i = 0; i < lines.length; i += 100) {
    const block = lines.slice(i, i + 100);
    blocks.push(`${block.length} beginbfchar\n${block.join('\n')}\nendbfchar`);
  }
  return `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${blocks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n`;
}

/** The six letters that mark a font as a subset, the same every time for the same glyphs. */
function subsetTag(name, glyphs) {
  let hash = 2166136261;
  for (const value of [...name].map((c) => c.charCodeAt(0)).concat(glyphs)) hash = Math.imul(hash ^ value, 16777619) >>> 0;
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += String.fromCharCode(65 + (hash % 26));
    hash = Math.floor(hash / 26);
  }
  return out;
}

export function fontMetrics(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tables = {};
  for (let i = 0; i < view.getUint16(4); i += 1) {
    const at = 12 + i * 16;
    tables[String.fromCharCode(...bytes.subarray(at, at + 4))] = view.getUint32(at + 8);
  }
  const head = tables.head;
  return {
    box: [36, 38, 40, 42].map((offset) => view.getInt16(head + offset)),
    ascent: view.getInt16(tables.hhea + 4),
    descent: view.getInt16(tables.hhea + 6),
    italic: tables.post ? view.getInt32(tables.post + 4) / 65536 : 0,
  };
}

function jpegSize(bytes) {
  for (let i = 2; i < bytes.length;) {
    if (bytes[i] !== 0xff) throw new Error('Not a JPEG');
    const marker = bytes[i + 1];
    const size = (bytes[i + 2] << 8) | bytes[i + 3];
    if (marker >= 0xc0 && marker <= 0xc2) return { height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] };
    i += 2 + size;
  }
  throw new Error('Not a JPEG');
}

function roundedRect(x, y, w, h, r) {
  const k = r * 0.5523;
  const p = (...values) => values.map(num).join(' ');
  return [
    `${p(x + r, y)} m ${p(x + w - r, y)} l ${p(x + w - r + k, y, x + w, y + r - k, x + w, y + r)} c`,
    `${p(x + w, y + h - r)} l ${p(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h)} c`,
    `${p(x + r, y + h)} l ${p(x + r - k, y + h, x, y + h - r + k, x, y + h - r)} c`,
    `${p(x, y + r)} l ${p(x, y + r - k, x + r - k, y, x + r, y)} c h`,
  ].join(' ');
}

const xmlText = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function xmp({ title, subject, author, keywords, stamp, language }) {
  return `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmlText(title)}</rdf:li></rdf:Alt></dc:title>
<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xmlText(subject)}</rdf:li></rdf:Alt></dc:description>
<dc:creator><rdf:Seq><rdf:li>${xmlText(author)}</rdf:li></rdf:Seq></dc:creator>
<dc:language><rdf:Bag><rdf:li>${language}</rdf:li></rdf:Bag></dc:language>
<pdf:Keywords>${xmlText(keywords)}</pdf:Keywords>
<xmp:CreateDate>${stamp}</xmp:CreateDate><xmp:ModifyDate>${stamp}</xmp:ModifyDate>
</rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="r"?>`;
}
