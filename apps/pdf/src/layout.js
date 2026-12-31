// Turns text into lines of shaped words: which font each letter needs, right-to-left order, where the
// lines break. Words are shaped whole, so an Arabic word is never cut, and lines are chosen together
// so a paragraph comes out even rather than with one word stranded at the end.

import bidiFactory from 'bidi-js';

const bidi = bidiFactory();

// A space is a place to break, except before a mark: the Quran's pause signs are written after a space
// ("رَيْبَ ۛ") and belong to the word before them.
const BREAK = / (?!\p{M})/u;
const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/u;
// Direction marks steer the ordering and have no shape of their own.
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/u;

/**
 * The Quran's text marks a tanween by what follows it with a small meem beside it, a convention of
 * the fonts it was first typed for. A general font takes the meem literally and prints one where a
 * mushaf has none, so the pairs are turned into what a mushaf shows:
 *   before a letter it runs into   the two strokes staggered (U+08F0 to U+08F2)
 *   before ب                       one stroke and a real small meem
 * test/tanween.test.js checks the rule against the letter that follows, over the whole Quran.
 */
export const mushafMarks = (text) => text
  .replace(/\u064b\u06ed/g, '\u08f0').replace(/\u064c\u06ed/g, '\u08f1').replace(/\u064d\u06e2/g, '\u08f2')
  .replace(/\u064b\u06e2/g, '\u064e\u06e2').replace(/\u064c\u06e2/g, '\u064f\u06e2').replace(/\u064d\u06ed/g, '\u0650\u06ed');

// Any kind of white space in the data is a space on the page.
const spaces = (text) => text.replace(/[\t\r\u00a0\u2000-\u200a\u202f\u3000]/g, ' ');

/** Shapes a run and gives every glyph the letters it stands for. */
function shapeRun(face, text, rtl) {
  const key = `${rtl ? 'r' : 'l'}${text}`;
  const cached = face.cache.get(key);
  if (cached) return cached;
  const shaped = face.font.shape(text, { rtl, script: ARABIC.test(text) ? 'Arab' : 'Latn' });
  const starts = [...new Set(shaped.map((glyph) => glyph.cluster))].sort((a, b) => a - b);
  const letters = new Map(starts.map((start, i) => [start, text.slice(start, starts[i + 1] ?? text.length)]));
  const glyphs = shaped.map((glyph) => {
    const own = letters.get(glyph.cluster) ?? '';
    letters.set(glyph.cluster, '');
    return { ...glyph, text: own };
  });
  if (glyphs.some((glyph) => glyph.glyph === 0 && !INVISIBLE.test(glyph.text))) {
    face.missing(text);
  }
  const run = { glyphs, units: glyphs.reduce((sum, glyph) => sum + glyph.advance, 0) };
  face.cache.set(key, run);
  return run;
}

/**
 * Splits styled spans into words. A span is { text, style }, a style { faces, size, fill, scales }:
 * `faces` are tried in order for each character, so ﷺ inside English comes from the Arabic font.
 */
function toWords(spans, rtl) {
  const text = spaces(spans.map((span) => span.text).join(''));
  const levels = bidi.getEmbeddingLevels(text, rtl ? 'rtl' : 'ltr').levels;
  const styles = [];
  for (const span of spans) for (let i = 0; i < span.text.length; i += 1) styles.push(span.style);

  const words = [];
  let at = 0;
  let quoteOpen = false;
  for (const part of text.split(new RegExp(BREAK.source, 'u'))) {
    if (part) {
      const word = toRuns(at, at + part.length);
      // The hadith texts have spaces round their punctuation. A comma or closing quote still belongs to
      // the word before it, and an opening quote or dash to the word after, so no line parts them.
      const bare = part.replace(new RegExp(INVISIBLE.source, 'gu'), '');
      if (/^[\p{P}\u0640]+$/u.test(bare) && words.length) {
        const paired = /^["'\u0640\-]$/u.test(bare);
        const opens = /^[([«“]$/u.test(bare) || (paired && !quoteOpen);
        if (paired) quoteOpen = !quoteOpen;
        if (opens) word.stay = true;
        else words.at(-1).stay = true;
      }
      if (bare.startsWith('\u06dd') && words.length) words.at(-1).stay = true; // an ayah and its number
      if (/ [\u06d6-\u06dc]$/u.test(part)) word.space *= 0.3; // the pause sign already stands in a space
      words.push(word);
    }
    at += part.length + 1;
  }
  return words;

  function faceFor(index, style) {
    const codePoint = text.codePointAt(index);
    const char = String.fromCodePoint(codePoint);
    if (INVISIBLE.test(char) || /\p{M}/u.test(char)) return null; // follows the letter before it
    // Punctuation and digits next to Arabic are drawn by the Arabic font, to match it.
    return style.faces.find((face) => face.font.has(codePoint) && (!face.arabicOnly || ARABIC.test(char))) ?? style.faces[0];
  }

  function toRuns(start, end) {
    const runs = [];
    for (let i = start; i < end;) {
      const width = text.codePointAt(i) > 0xffff ? 2 : 1;
      const last = runs.at(-1);
      const face = faceFor(i, styles[i]) ?? last?.face ?? styles[i].faces[0];
      if (last && last.face === face && last.level === levels[i] && last.style === styles[i]) last.end = i + width;
      else runs.push({ start: i, end: i + width, face, level: levels[i], style: styles[i] });
      i += width;
    }
    for (const run of runs) {
      const source = text.slice(run.start, run.end);
      run.text = source;
      // HarfBuzz turns brackets round itself in a right-to-left run.
      run.visible = source.replace(new RegExp(INVISIBLE.source, 'gu'), '');
      if (run.face.mushaf) run.visible = mushafMarks(run.visible);
      if (run.visible) {
        const shaped = shapeRun(run.face, run.visible, run.level % 2 === 1);
        run.scale = (run.style.size * (run.face.scale ?? 1)) / run.face.font.upem;
        // The font sets a pause sign high enough to look like part of the line above. Brought down to sit
        // just over its own.
        run.glyphs = run.face.mushaf ? shaped.glyphs.map((glyph) => (/^[\u06d6-\u06db]$/.test(glyph.text) ? { ...glyph, dy: glyph.dy - 210 } : glyph)) : shaped.glyphs;
        run.width = shaped.units * run.scale;
      }
    }
    const drawnRuns = runs.filter((run) => run.visible);
    // The space after this word is as wide as the word's own font says, and at the level of the text there.
    const tail = drawnRuns.at(-1) ?? { face: styles[start].faces[0], style: styles[start] };
    const spaceFace = tail.face;
    const space = shapeRun(spaceFace, ' ', false);
    return {
      runs: drawnRuns,
      width: drawnRuns.reduce((sum, run) => sum + run.width, 0),
      space: space.units * ((tail.style.size * (spaceFace.scale ?? 1)) / spaceFace.font.upem) * (tail.style.wordSpace ?? 1),
      spaceLevel: levels[end] ?? (rtl ? 1 : 0),
      end,
    };
  }
}

/** Chooses the breaks that leave the least uneven space over the whole paragraph. */
function breakLines(words, width, { justify, centred }) {
  const count = words.length;
  const best = new Array(count + 1).fill(Infinity);
  const from = new Array(count + 1).fill(0);
  best[0] = 0;
  for (let start = 0; start < count; start += 1) {
    let used = 0;
    for (let end = start + 1; end <= count; end += 1) {
      used += words[end - 1].width + (end - 1 > start ? words[end - 2].space : 0);
      const slack = width - used;
      if (slack < 0 && end > start + 1 && best[end - 1] < Infinity) break;
      if (words[end - 1].stay && end < count) continue;
      const last = end === count;
      const ratio = Math.max(0, slack) / width;
      let cost = ratio * ratio * (last && !centred ? 0.05 : 1);
      if (slack < 0) cost = 10 + slack ** 2; // one word, or words that must stay together, too wide for the line
      if (last && justify && ratio > 0.8) cost += 0.02;
      if (last && end - start === 1 && count > 3) cost += 0.05; // no single word on the last line
      if (best[start] + cost < best[end]) {
        best[end] = best[start] + cost;
        from[end] = start;
      }
    }
  }
  const lines = [];
  for (let end = count; end > 0; end = from[end]) lines.unshift(words.slice(from[end], end));
  return lines;
}

/** Unicode's rule L2: reverse each stretch of right-to-left text, innermost first. */
function visualOrder(pieces) {
  const out = [...pieces];
  const highest = Math.max(0, ...out.map((piece) => piece.level));
  for (let level = highest; level > 0; level -= 1) {
    for (let i = 0; i < out.length; i += 1) {
      if (out[i].level < level) continue;
      let end = i;
      while (end < out.length && out[end].level >= level) end += 1;
      out.splice(i, end - i, ...out.slice(i, end).reverse());
      i = end;
    }
  }
  return out;
}

/**
 * Lays a paragraph out. Returns its lines, each a list of pieces with their x, and its height.
 * `align` is start, center, end or justify; a justified paragraph's last line is centred when
 * `lastLine` says so, as a mushaf's is.
 */
export function paragraph(spans, { width, rtl = false, align = 'start', lineHeight, lastLine = 'start' }) {
  const list = (Array.isArray(spans) ? spans : [spans]).filter((span) => span.text);
  if (list.some((span) => span.text.includes('\n'))) {
    // A line break in the text (a numbered list) starts a new line on the page.
    const groups = [[]];
    for (const span of list) {
      span.text.split(/\s*\n\s*/).forEach((text, i) => {
        if (i) groups.push([]);
        groups.at(-1).push({ ...span, text });
      });
    }
    const options = { width, rtl, align, lineHeight, lastLine };
    const lines = groups.filter((group) => group.some((span) => span.text)).flatMap((group) => paragraph(group, options).lines);
    return { lines, width, lineHeight, height: lines.length * lineHeight, rtl };
  }
  const words = toWords(list, rtl);
  const lines = breakLines(words, width, { justify: align === 'justify', centred: align === 'center' }).map((line, index, all) => {
    const natural = line.reduce((sum, word, i) => sum + word.width + (i < line.length - 1 ? word.space : 0), 0);
    const isLast = index === all.length - 1;
    const slack = width - natural;
    const gaps = line.length - 1;
    // A line left short on purpose is not stretched across the page.
    const stretch = align === 'justify' && gaps > 0 && (slack < 0 || (!isLast && slack < width * 0.35)
      || (isLast && slack < width * 0.06)) ? slack / gaps : 0;
    const pieces = [];
    line.forEach((word, i) => {
      word.runs.forEach((run) => pieces.push({ ...run }));
      if (i < line.length - 1) pieces.push({ gap: word.space + stretch, width: word.space + stretch, level: word.spaceLevel });
    });
    const drawn = natural + stretch * gaps;
    const mode = align === 'justify' ? (stretch ? 'start' : lastLine) : align;
    const left = mode === 'center' ? (width - drawn) / 2 : (mode === 'start') === rtl ? width - drawn : 0;
    let x = left;
    const placed = visualOrder(pieces);
    for (const piece of placed) {
      piece.x = x;
      x += piece.width;
    }
    // Drawn in reading order, each word carrying the space that follows it, so text copies as written.
    const reading = [];
    for (const piece of pieces) {
      if (piece.gap !== undefined) {
        if (reading.length) reading.at(-1).spaceAfter = true;
      } else reading.push(piece);
    }
    return { pieces: reading, placed, left, width: drawn, rtl };
  });
  return { lines, width, lineHeight, height: lines.length * lineHeight, rtl };
}

/** Puts a line on the page with its baseline at y. */
export function drawLine(pdf, line, x, y) {
  // Arabic is drawn as outlines with its letters laid underneath; writer.js says why.
  if (line.pieces.some((piece) => ARABIC.test(piece.text)) && line.rtl) {
    const size = Math.max(...line.pieces.map((piece) => piece.style.size));
    for (const { face, style, glyphs, x: left } of line.pieces) {
      pdf.outlinedWord({ fontName: face.name, font: face.font, glyphs, size: style.size * (face.scale ?? 1), fill: style.fill, x: x + left, y });
    }
    const visible = line.placed.map((piece) => (piece.gap === undefined
      ? { text: piece.text, width: piece.width, rtl: piece.level % 2 === 1 } : { text: ' ', width: piece.gap, rtl: true }));
    // Between a marked letter and a comma, readers give the mark to the comma. An invisible
    // right-to-left mark keeps them apart, and keeps an ayah's
    // number or a pause sign in its place; the hadith texts carry their own for the same reason.
    for (const word of visible) if (word.rtl) word.text = word.text.replace(/(\p{M})(?=[،؛:.,!؟"»)\]])/gu, '$1\u200f').replace(/(\u06dd[٠-٩]+| [\u06d6-\u06dc]$)/gu, '$1\u200f');
    pdf.hiddenLine(visible, size, x + line.left, y);
    return;
  }
  // Neighbours in the same font go together. Only where they stand in the order they are read.
  let group;
  const draw = () => { if (group) pdf.words({ fontName: group.face.name, font: group.face.font, words: group.words, size: group.style.size * (group.face.scale ?? 1), fill: group.style.fill, y }); };
  for (const piece of line.pieces) {
    const { face, style } = piece;
    let { glyphs } = piece;
    if (piece.spaceAfter && piece.level % 2 === 0) glyphs = [...glyphs, ...shapeRun(face, ' ', false).glyphs];
    if (!group || group.face !== face || group.style !== style || piece.level % 2 || piece.x < group.at) {
      draw();
      group = { face, style, words: [] };
    }
    group.words.push({ x: x + piece.x, glyphs });
    group.at = piece.level % 2 ? Infinity : piece.x;
  }
  draw();
}
