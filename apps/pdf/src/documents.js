// The designs: a dua, a surah and a hadith as pages the size of a small book, because most of these are
// opened on a phone, where an A4 page has to be zoomed.
//
// The page has the proportions of US Letter paper, the widest of the sizes people print on. A phone's
// print screen makes a page as large as fits and puts it in the top left corner. A page with narrower
// proportions (A5, which this was at first) left a white strip down the right side of a Letter sheet,
// with the heading cut short and everything off centre. This one fills Letter, and on A4 it fills the
// width and leaves its space at the foot, where a page has space anyway.

import { qrCells } from '../../classroom/public/static/qr.js';
import { linkPath, orderedPieces } from '../../../pwa-website/js/dua-layout.js';
import { drawLogo, drawPattern, drawStar } from './art.js';
import { drawLine, easeApart, paragraph } from './layout.js';
import { PdfDocument } from './writer.js';

export const SITE = 'https://fortressofmuslim.org';
export const WIDTH = 440;
export const HEIGHT = (WIDTH * 11) / 8.5;
export const MARGIN = 36;
export const INNER = WIDTH - MARGIN * 2;
export const BOTTOM = HEIGHT - 44;

// The colours of the site's own mark.
export const TEAL = '#0f3b42';
export const TEAL_LINE = '#1c4e55';
export const GOLD_LIGHT = '#eccf92';
export const GOLD = '#8f6410';
export const INK = '#17252a';
export const SOFT = '#33474d';
export const MUTED = '#5b6b70';
export const LINE = '#dcd5c4';
export const CREAM = '#f8f4ea';
export const WHITE = '#ffffff';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arabicNumber = (value) => String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[digit]);

/**
 * Tries a document at its natural size, then a little tighter if that saves a page: a last page with
 * two lines on it, or only the way back to the site, is a page nobody wanted.
 */
async function fitted(make, { tighten = false } = {}) {
  let best;
  for (const [density, compact] of [[1, false], [0.95, false], [1, true], [0.93, true], [0.87, true], [0.82, true]]) {
    const book = make({ density, compact });
    if (!best || book.pdf.pages.length < best.pdf.pages.length) best = book;
    if (best.pdf.pages.length === 1 || (best.pdf.pages.length > 2 && best.fullness > 0.5)) break;
  }
  // Eight pages of duas read as well a touch smaller, on seven, unless the last is then nearly empty.
  for (const density of tighten && best.pdf.pages.length > 2 ? [0.93, 0.9] : []) {
    const book = make({ density, compact: false });
    if (book.pdf.pages.length < best.pdf.pages.length && book.fullness > 0.4) best = book;
  }
  return best.finish();
}

export class Book {
  constructor({ harfbuzz, fonts, date, density = 1, compact = false, ...info }) {
    this.density = density;
    this.compact = compact;
    this.pdf = new PdfDocument({ harfbuzz, width: WIDTH, height: HEIGHT, date, ...info });
    this.fonts = fonts;
    this.y = 0;
  }

  style(kind, size, fill, extra = {}) {
    const { sans, sansBold, serif, serifItalic, arabic, quran } = this.fonts;
    // Arabic letters that turn up in Latin text (ﷺ, a name) come from the Arabic font.
    const faces = {
      sans: [sans, serif, arabic], bold: [sansBold, serif, arabic], serif: [serif, arabic], italic: [serifItalic, serif, arabic],
      arabic: [arabic, serif], quran: [quran, arabic],
    }[kind];
    return { faces, size, fill, ...extra };
  }

  /** One paragraph at a fixed place, for headings and footers. Returns its height. */
  text(spans, x, y, options, role = 'P', extra = {}) {
    const block = paragraph(spans, { align: 'start', ...options });
    const ascent = options.lineHeight * (options.baseline ?? 0.76);
    this.pdf.mark(role, { lang: options.rtl ? 'ar' : undefined, ...extra }, () => {
      block.lines.forEach((line, i) => drawLine(this.pdf, line, x, y + ascent + i * options.lineHeight));
    });
    return block.height;
  }

  newPage() {
    this.pdf.addPage();
    if (this.pdf.pages.length > 1) {
      drawLogo(this.pdf, MARGIN, 22, 13, GOLD);
      if (this.runningTitle) {
        // Later pages carry the title small, so a loose printed page still says what it is.
        let { runningTitle } = this;
        const options = { width: 2000, lineHeight: 12 };
        const tooLong = (text) => paragraph({ text, style: this.style('sans', 8, MUTED) }, options).lines[0].width > INNER - 19;
        if (tooLong(runningTitle)) [runningTitle] = runningTitle.split(' · ');
        while (tooLong(runningTitle)) runningTitle = `${runningTitle.replace(/…$/, '').split(' ').slice(0, -1).join(' ')}…`;
        this.text({ text: runningTitle, style: this.style('sans', 8, MUTED) }, MARGIN + 19, 23, { width: INNER - 19, lineHeight: 12 });
      }
      this.pdf.line(MARGIN, 42, WIDTH - MARGIN, 42, LINE);
      this.y = 56;
    }
  }

  room() { return BOTTOM - this.y; }

  /** A size, line height or gap of the body, at this document's density. */
  d(value) { return value * this.density; }

  /** Flows a paragraph down the page and on to the next, with at least `least` lines on either. `after` is the room its
   *  last lines need under them, for something that must not stand alone on the next page. */
  flow(spans, { gap = 0, x = MARGIN, width = INNER, role = 'P', baseline = 0.72, keep = false, least = 2, after = 0, ...options }) {
    const block = paragraph(spans, { width, ...options });
    const { lineHeight, lines } = block;
    let element = { role, lang: options.rtl ? 'ar' : undefined, kids: [] };
    this.pdf.structure.push(element);
    let index = 0;
    if (keep && block.height + after > this.room() + 0.01 && block.height < BOTTOM - 56) this.newPage();
    while (index < lines.length) {
      let fit = Math.floor((this.room() + lineHeight * 0.15) / lineHeight);
      const left = lines.length - index;
      if (fit < left || (after && left * lineHeight + after > this.room() + 1)) {
        if (left - fit < least) fit = left - least;
        if (fit < least) {
          this.newPage();
          continue;
        }
      }
      const batch = lines.slice(index, index + fit);
      const moved = easeApart(batch, lineHeight, 1);
      this.pdf.mark(role, { element }, () => {
        batch.forEach((line, i) => drawLine(this.pdf, line, x, this.y + (i + baseline) * lineHeight + moved[i]));
      });
      this.y += batch.length * lineHeight;
      index += batch.length;
      if (index < lines.length) this.newPage();
    }
    this.y += gap;
    return element;
  }

  /** The room a paragraph needs to begin on a page: the whole of a short one, `least` lines of others. */
  toBegin(spans, options, least = 2) {
    const { lines, lineHeight } = paragraph(spans, { width: INNER, ...options });
    return (lines.length < least * 2 ? lines.length : least) * lineHeight;
  }

  measure(spans, options) { return paragraph(spans, { width: INNER, ...options }).height; }

  /** The heading band. `picture` is a square JPEG; without one the Arabic title has the room. */
  heading({ eyebrow, title, subtitle, titleArabic, arabicFont = 'arabic', picture }) {
    const { pdf } = this;
    const small = this.compact;
    const side = picture ? (small ? 84 : 100) : 0;
    const textWidth = INNER - (side ? side + 18 : 0);
    const titleSpan = { text: title, style: this.style('bold', 20, WHITE) };
    const subtitleSpan = subtitle && { text: subtitle, style: this.style('serif', 11.5, '#cfe0dd') };
    const arabicSpan = titleArabic && { text: titleArabic, style: this.style(arabicFont, 20, GOLD_LIGHT) };
    const arabicOptions = { width: textWidth, lineHeight: 32, rtl: true, align: 'end' };
    // Both titles on one line, English left and Arabic right, when they are short enough.
    const natural = (span, options) => Math.max(...paragraph(span, { width: 2000, ...options }).lines.map((line) => line.width));
    const beside = titleArabic && !picture && natural(titleSpan, { lineHeight: 26 }) + natural(arabicSpan, arabicOptions) + 24 < INNER;
    const titleOptions = { width: textWidth, lineHeight: 26 };
    const content = 20 + this.measure(titleSpan, titleOptions) + (subtitle ? this.measure(subtitleSpan, { width: textWidth, lineHeight: 16 }) : 0)
      + (titleArabic && !beside ? this.measure(arabicSpan, arabicOptions) + 2 : 0);
    const top = small ? 50 : 58;
    const height = Math.max(content, side) + top + (small ? 14 : 20);
    pdf.rect(0, 0, WIDTH, height, TEAL);
    drawPattern(pdf, 0, 0, WIDTH, height, TEAL_LINE);
    pdf.rect(0, height, WIDTH, 2.4, '#c39a52');
    const brand = small ? 18 : 23;
    drawLogo(pdf, MARGIN, brand, 19, GOLD_LIGHT);
    this.text({ text: 'Fortress of Muslim', style: this.style('bold', 10, WHITE) }, MARGIN + 27, brand + 2, { width: 200, lineHeight: 14 });
    this.text({ text: 'fortressofmuslim.org', style: this.style('sans', 8.5, '#cfe0dd') }, WIDTH - MARGIN - 160, brand + 2.5, { width: 160, lineHeight: 14, align: 'end' });
    pdf.link(MARGIN, brand - 3, INNER, 24, SITE, 'Fortress of Muslim');

    let y = top + Math.max(0, (side - content) / 2);
    y += this.text({ text: eyebrow.toUpperCase(), style: this.style('bold', 8, GOLD_LIGHT) }, MARGIN, y, { width: textWidth, lineHeight: 14 });
    y += 6;
    if (beside) this.text(arabicSpan, MARGIN, y - 5, { ...arabicOptions, align: 'start' }, 'H1');
    y += this.text(titleSpan, MARGIN, y, titleOptions, 'H1');
    if (subtitle) y += this.text(subtitleSpan, MARGIN, y, { width: textWidth, lineHeight: 16 });
    if (titleArabic && !beside) this.text(arabicSpan, MARGIN, y + 2, arabicOptions, 'H1');
    if (picture) {
      const x = WIDTH - MARGIN - side;
      const py = top + Math.max(0, (content - side) / 2);
      pdf.clipped(x, py, side, side, () => pdf.jpeg(picture.name, picture.bytes, x, py, side, side, picture.alt), 10);
      pdf.rect(x, py, side, side, null, { radius: 10, stroke: '#c39a52', lineWidth: 1 });
    }
    this.y = height + (small ? 18 : 26);
  }

  /** The way back to the site: a button to press on a screen, and a QR code for a printed page. */
  invitation({ url, title, note, button }) {
    const { pdf } = this;
    const small = this.compact;
    const height = small ? 58 : 92;
    if (this.room() < height + 2) this.newPage();
    // At the foot of the page when that is near, so it reads as the end and not as part of the text.
    const y = Math.max(this.y, this.room() < 260 ? BOTTOM - height - 4 : 0);
    pdf.rect(MARGIN, y, INNER, height, CREAM, { radius: 10, stroke: LINE });
    const code = small ? 42 : 68;
    const qx = MARGIN + (small ? 8 : 12);
    const qy = y + (height - code) / 2;
    const cells = qrCells(url);
    const unit = code / cells.length;
    const squares = [];
    cells.forEach((row, r) => {
      for (let c = 0; c < row.length;) {
        let end = c;
        while (end < row.length && row[end]) end += 1;
        if (end > c) squares.push(`${(c * unit).toFixed(3)} ${(r * unit).toFixed(3)} ${((end - c) * unit).toFixed(3)} ${unit.toFixed(3)} re`);
        c = end + 1;
      }
    });
    pdf.path(squares.join(' '), { x: qx, y: qy, fill: TEAL });
    const x = qx + code + (small ? 12 : 16);
    const label = { text: button, style: this.style('bold', small ? 8.5 : 9, WHITE) };
    const labelWidth = paragraph(label, { width: 400, lineHeight: 12 }).lines[0].width;
    const bx = small ? WIDTH - MARGIN - 12 - labelWidth - 26 : x;
    const by = small ? y + height / 2 - 11.5 : y + height - 34;
    const width = small ? bx - x - 10 : WIDTH - MARGIN - x - 12;
    this.text({ text: title, style: this.style('bold', small ? 9.5 : 10.5, INK) }, x, y + (small ? 8 : 11), { width, lineHeight: small ? 14 : 15 });
    this.text({ text: note, style: this.style('serif', small ? 8.5 : 9.5, SOFT) }, x, y + (small ? 22 : 26), { width, lineHeight: small ? 11 : 12.5 });
    pdf.rect(bx, by, labelWidth + 26, 23, TEAL, { radius: 11.5 });
    this.text(label, bx + 13, by + 5, { width: labelWidth + 1, lineHeight: 12, baseline: 0.8 });
    pdf.link(bx, by, labelWidth + 26, 23, url, button);
    pdf.link(qx, qy, code, code, url, button);
    this.url = url;
    this.fullness = pdf.pages.length === 1 || pdf.pages.length > 20 ? 1 : (y + height) / BOTTOM;
    this.y = y + height + 10;
  }

  finish() {
    const { pdf } = this;
    const url = this.whole ? SITE : this.url;
    const total = pdf.pages.length;
    const shown = url.replace('https://', '');
    pdf.pages.forEach((page, index) => {
      if (page === this.cover) return;
      pdf.page = page;
      const y = HEIGHT - 30;
      pdf.line(MARGIN, y, WIDTH - MARGIN, y, LINE);
      this.text({ text: shown, style: this.style('sans', 7.5, MUTED) }, MARGIN, y + 5, { width: INNER - 60, lineHeight: 11 });
      pdf.link(MARGIN, y + 2, 180, 16, url, shown);
      if (total > 1) this.text({ text: this.whole ? String(index + 1) : `${index + 1} / ${total}`, style: this.style('sans', 7.5, MUTED) }, WIDTH - MARGIN - 60, y + 5, { width: 60, lineHeight: 11, align: 'end' });
    });
    return pdf.save();
  }
}

// An Arabic text of up to this many lines is never parted by the end of a page.
const KEEP = 5;

const LABELS = { note: 'Note', virtue: 'The reward' };
const isLeadIn = (piece) => piece.text.length <= 44 && piece.text.endsWith(':');

/**
 * One piece of a reading (docs/dua-data.md) as the paragraphs it is printed as. `words` is false for a
 * reading with nothing to recite, whose Arabic is the hadith itself and stands quietly under the English.
 */
function piece(book, segment, words) {
  const d = (value) => book.d(value);
  const { text, arabic } = segment;
  // Centred lines suit a few words. A long passage is set as a paragraph.
  const align = (value, long = 'start') => (value.length < 280 ? 'center' : long);
  const said = (value, size, fill, gap) => ({
    spans: { text: value, style: book.style('arabic', size, fill) },
    options: { rtl: true, align: align(value, 'justify'), lastLine: 'center', lineHeight: size * 1.83, baseline: 0.66, gap },
  });
  const plain = (style, lineHeight, gap, extra) => ({ spans: { text, style }, options: { lineHeight, align: align(text), gap, ...extra } });
  // Where the English is a few words, the Arabic that says the same stands beside it, isolated so that
  // its own full stop or colon stays at its end.
  const beside = (style, gap) => ({
    spans: [{ text: arabic ? `${text}   ` : text, style }, { text: arabic ? `\u2067${arabic}\u2069` : '', style: book.style('arabic', d(13), style.fill) }],
    options: { lineHeight: d(20), align: 'center', gap },
  });
  const narration = arabic ? [said(arabic, d(13), SOFT, d(8))] : [];
  switch (segment.kind) {
    case 'arabic': return [words ? said(text, d(20), INK, d(6)) : said(text, d(14.5), SOFT, d(7))];
    case 'transliteration': return [plain(book.style('italic', d(11.5), '#1b5a62'), d(17), d(8))];
    case 'reference': return [plain(book.style('sans', 8, MUTED), 12, 0)];
    case 'heading': return [beside(book.style('bold', d(11.5), GOLD), d(2))];
    case 'count': return [beside(book.style('bold', d(9.5), GOLD), d(6))];
    case 'context': return isLeadIn(segment) ? [beside(book.style('italic', d(11), SOFT), d(3))]
      : [plain(book.style('serif', d(11), SOFT), d(16), d(6)), ...narration];
    case 'note':
    case 'virtue': return [{
      spans: [{ text: `${segment.label || LABELS[segment.kind]}: `, style: book.style('bold', d(9.5), '#1b5a62') }, { text, style: book.style('serif', d(11), SOFT) }],
      options: { lineHeight: d(16), align: align(text), gap: d(7) },
    }, ...narration];
    case 'link': return [plain(book.style('bold', d(9), '#0d6b78'), d(14), d(6), { url: `${SITE}${linkPath(segment)}`, label: text })];
    default: return [plain(book.style('serif', d(12), INK), d(17.5), d(7))];
  }
}

/** The paragraphs of one reading, and the room it needs to begin on a page. */
function reading(book, entry, index) {
  const role = entry.partRoles?.[index] ?? 'supplication';
  const words = role !== 'instruction' && role !== 'virtue';
  const blocks = orderedPieces(entry.parts[index], role).flatMap((segment) => piece(book, segment, words));
  blocks.at(-1).options.gap = book.d(index === entry.parts.length - 1 ? 8 : 18);
  // Its first words, whole when they are a few lines, and whatever stands before them.
  const first = Math.max(0, blocks.findIndex(({ options }) => options.rtl));
  const needs = blocks.slice(0, first + 1).reduce((sum, { spans, options }, at) => {
    const own = book.measure(spans, options);
    return sum + (at === first && own > options.lineHeight * KEEP ? options.lineHeight * 4 : own + (at < first ? options.gap : 0));
  }, entry.parts.length > 1 ? book.d(22) : 0);
  return { blocks, needs };
}
readings.needs = (book, entry) => reading(book, entry, 0).needs;

/** The readings of a chapter, numbered when there are several. */
export function readings(book, entry) {
  const d = (value) => book.d(value);
  const many = entry.parts.length > 1;
  entry.parts.forEach((_part, index) => {
    const { blocks, needs } = reading(book, entry, index);
    if (index && needs > book.room()) book.newPage();
    if (many) {
      const cy = book.y + d(4);
      if (index && book.y > 60) {
        book.pdf.line(MARGIN + 60, cy, WIDTH / 2 - 20, cy, LINE);
        book.pdf.line(WIDTH / 2 + 20, cy, WIDTH - MARGIN - 60, cy, LINE);
      }
      drawStar(book.pdf, WIDTH / 2, cy, 12, { fill: CREAM, stroke: '#c39a52', lineWidth: 0.8 });
      book.text({ text: String(index + 1), style: book.style('bold', 9, GOLD) }, WIDTH / 2 - 15, cy - 6, { width: 30, lineHeight: 12, align: 'center' });
      book.y += d(22);
    }
    const heights = blocks.map(({ spans, options }) => book.measure(spans, options));
    // What closes a reading, its links and its source, stays with the lines before it.
    const closes = (at) => at > 0 && at < blocks.length && heights[at] <= 48 && Boolean(blocks[at].options.url || at === blocks.length - 1);
    const after = (at) => (closes(at + 1) ? blocks[at].options.gap + heights[at + 1] + after(at + 1) : 0);
    blocks.forEach(({ spans, options }, at) => {
      const next = blocks[at + 1];
      const own = heights[at];
      // A heading or "Then say:" goes with what it introduces, all of it when that is a few lines.
      if (next && own < d(24)) {
        const least = next.options.rtl ? 3 : 2;
        const short = next.options.lineHeight * (next.options.rtl ? KEEP : least * 2 - 1);
        const begins = heights[at + 1] <= short + 0.01 ? heights[at + 1] : next.options.lineHeight * least;
        if (book.room() < own + options.gap + begins) book.newPage();
      }
      const { url, label, ...rest } = options;
      rest.after = after(at);
      if (url && book.room() < own + rest.after) book.newPage();
      if (url) book.pdf.link(MARGIN, book.y - 2, INNER, own + 4, url, label);
      book.flow(spans, rest.rtl ? { ...rest, keep: own <= rest.lineHeight * KEEP + 0.01, least: 3 } : rest);
    });
  });
}

/** A chapter of Hisn al-Muslim: `entry` as it is in pwa-website/data/duas.json. */
export const duaPdf = (entry, options) => fitted((fit) => duaBook(entry, { ...options, fit }), { tighten: true });
function duaBook(entry, { harfbuzz, fonts, date, hasAudio, title, fit }) {
  const url = `${SITE}/hisn/chapter${entry.sequence}`;
  const book = new Book({
    harfbuzz, fonts, date, ...fit,
    title: title ?? `${entry.title}: dua ${entry.id} of Hisn al-Muslim`,
    subject: `The Arabic, transliteration, translation and source of "${entry.title}", from Hisn al-Muslim.`,
    keywords: ['dua', 'Hisn al-Muslim', entry.title, entry.titleArabic].filter(Boolean).join(', '),
  });
  book.runningTitle = `${entry.title} · dua ${entry.id} of Hisn al-Muslim`;
  book.newPage();
  book.heading({ eyebrow: `Dua ${entry.id} · Hisn al-Muslim`, title: entry.title, titleArabic: entry.titleArabic });

  readings(book, entry);
  book.invitation({
    url,
    title: hasAudio ? 'Hear this dua and save it' : 'Open this dua on the site',
    note: 'Free, without adverts, and it works offline once saved to your phone.',
    button: 'Open this dua',
  });
  return book;
}

/** A hadith as the API returns it (/v1/hadith/resolve). */
export const hadithPdf = (hadith, options) => fitted((fit) => hadithBook(hadith, { ...options, fit }));
function hadithBook(hadith, { harfbuzz, fonts, date, fit }) {
  const url = hadith.canonicalUrl;
  const name = `${hadith.collection.title} ${hadith.displayNumber}`;
  const where = hadith.book ? `Book ${hadith.book.number}: ${hadith.book.title}` : hadith.collection.title;
  const book = new Book({
    harfbuzz, fonts, date, ...fit,
    title: hadith.book?.title ? `${name}: ${hadith.book.title}` : name,
    subject: `${name} in Arabic and English${hadith.chapter?.title ? `. ${hadith.chapter.title}` : ''}`,
    keywords: ['hadith', hadith.collection.title, name, hadith.book?.title].filter(Boolean).join(', '),
  });
  book.runningTitle = `${name} · ${where}`;
  book.newPage();
  book.heading({ eyebrow: `Hadith · ${where}`, title: name, subtitle: hadith.chapter?.title });

  const d = (value) => book.d(value);
  const arabic = hadith.segments.filter((segment) => segment.kind === 'arabic');
  const rest = hadith.segments.filter((segment) => segment.kind !== 'arabic');
  for (const segment of arabic) {
    book.flow({ text: segment.text, style: book.style('arabic', d(17), INK) }, { rtl: true, align: 'justify', lastLine: 'center', lineHeight: d(32), baseline: 0.66, gap: d(12) });
  }
  if (arabic.length && rest.length) {
    book.pdf.line(WIDTH / 2 - 44, book.y, WIDTH / 2 - 12, book.y, '#c39a52');
    book.pdf.line(WIDTH / 2 + 12, book.y, WIDTH / 2 + 44, book.y, '#c39a52');
    drawStar(book.pdf, WIDTH / 2, book.y, 4.5, { fill: '#c39a52' });
    book.y += 16;
  }
  if (hadith.narrator) book.flow({ text: hadith.narrator, style: book.style('bold', 10, '#1b5a62') }, { lineHeight: 15, gap: 5 });
  for (const segment of rest) {
    book.flow({ text: segment.text, style: book.style(segment.kind === 'transliteration' ? 'italic' : 'serif', d(12), INK) }, { lineHeight: d(17.5), gap: d(9) });
  }
  const facts = [`Source: ${name}, ${where}.`];
  if (hadith.grade?.value) facts.push(`Grade: ${hadith.grade.value}${hadith.grade.authority ? ` (${hadith.grade.authority})` : ''}.`);
  book.flow({ text: facts.join(' '), style: book.style('sans', 8, MUTED) }, { lineHeight: 12, gap: 12 });
  book.invitation({
    url,
    title: 'Read it on the site',
    note: 'Search more than 14,000 hadith in Arabic and English, free and without adverts.',
    button: 'Open this hadith',
  });
  return book;
}

const BISMILLAH_FROM = 1; // Al-Fatihah's first ayah is the bismillah that opens the other surahs.

/**
 * A surah. `ayahs` is [{ n, text, translation? }]; with translations each ayah has its English under
 * it, and without them the Arabic runs on as it does in a mushaf.
 */
export const surahPdf = (surah, options) => fitted((fit) => surahBook(surah, { ...options, fit }));
function surahBook(surah, { harfbuzz, fonts, date, ayahs, bismillah, picture, credits, fit }) {
  const url = `${SITE}/quran/${surah.number}/1`;
  const translated = ayahs.some((ayah) => ayah.translation);
  const name = `Surah ${surah.nameSimple}`;
  const book = new Book({
    harfbuzz, fonts, date, ...fit,
    title: `${name} (${surah.nameEnglish}) in Arabic${translated ? ' and English' : ''}`,
    subject: `${name}, surah ${surah.number} of the Quran, ${surah.ayahCount} ayahs${translated ? ', with English translation' : ''}.`,
    keywords: ['Quran', name, `Surah ${surah.number}`, surah.nameArabic, surah.nameEnglish].join(', '),
  });
  // A long surah is set at the size of a printed mushaf, a short one larger.
  const long = ayahs.reduce((sum, ayah) => sum + ayah.text.length, 0) > 2600;
  const d = (value) => book.d(value) * (long ? 0.84 : 1);
  const place = surah.revelationPlace === 'madinah' ? 'Madinah' : 'Makkah';
  book.runningTitle = `${name} · ${surah.nameEnglish}`;
  book.newPage();
  book.heading({
    eyebrow: `Surah ${surah.number} · ${place} · ${surah.ayahCount} ayahs`, title: surah.nameSimple, subtitle: surah.nameEnglish,
    titleArabic: `سورة ${surah.nameArabic}`, picture,
  });
  if (surah.bismillahPre && surah.number !== BISMILLAH_FROM) {
    book.flow({ text: bismillah, style: book.style('quran', book.d(20), TEAL) }, { rtl: true, align: 'center', lineHeight: book.d(42), baseline: 0.62, gap: 3 });
  }
  const marker = (n) => `\u06dd${arabicNumber(n)}`;
  if (translated) withMeaning(book, ayahs, marker, d);
  else mushaf(book, ayahs, marker, d);
  book.flow({ text: credits, style: book.style('sans', 7.5, MUTED) }, { lineHeight: 11, gap: 10, align: 'center' });
  book.invitation({
    url,
    title: 'Listen as you read',
    note: 'Hear the recitation ayah by ayah, with tajweed colours. Free and without adverts.',
    button: 'Open this surah',
  });
  return book;
}

/** An ayah with its English under it, and the room it needs to begin on a page. */
function ayahWithMeaning(book, ayah, marker, d) {
  const spans = [{ text: `${ayah.text} `, style: book.style('quran', d(19), INK) }, { text: marker(ayah.n), style: book.style('quran', d(19), GOLD) }];
  const options = { rtl: true, align: 'justify', lastLine: 'start', lineHeight: d(39), baseline: 0.62 };
  const english = { text: ayah.translation, style: book.style('serif', d(11.5), SOFT) };
  const englishOptions = { lineHeight: d(16) };
  const height = book.measure(spans, options) + book.measure(english, { ...englishOptions, width: INNER - 24 });
  // An ayah and its meaning stay together unless they would not fit on any page.
  return { spans, options, english, englishOptions, needs: height < BOTTOM - 70 ? height + 12 : 160 };
}
withMeaning.needs = (book, ayahs, marker, d) => ayahWithMeaning(book, ayahs[0], marker, d).needs;

/** Each ayah with its English under it. */
export function withMeaning(book, ayahs, marker, d, onBlock) {
  for (const ayah of ayahs) {
    const { spans, options, english, englishOptions, needs } = ayahWithMeaning(book, ayah, marker, d);
    if (needs > book.room()) book.newPage();
    onBlock?.([ayah]);
    book.flow(spans, { ...options, gap: d(2) });
    if (book.room() < Math.min(book.measure(english, { ...englishOptions, width: INNER - 24 }), d(32)) - 2) book.newPage();
    book.text({ text: String(ayah.n), style: book.style('bold', 8.5, GOLD) }, MARGIN, book.y + 0.6, { width: 22, lineHeight: d(16) });
    book.flow(english, { ...englishOptions, x: MARGIN + 24, width: INNER - 24, gap: d(9) });
  }
}

const mushafOptions = (d) => ({ rtl: true, align: 'justify', lastLine: 'center', lineHeight: d(44), baseline: 0.62 });
const mushafSpans = (book, list, marker, d) => list.flatMap((ayah, i) => [
  { text: `${ayah.text} `, style: book.style('quran', d(21), INK) },
  { text: `${marker(ayah.n)}${i < list.length - 1 ? ' ' : ''}`, style: book.style('quran', d(21), GOLD) },
]);
mushaf.needs = (book, ayahs, marker, d) => book.toBegin(mushafSpans(book, ayahs.slice(0, 1), marker, d), mushafOptions(d));

/** Running Arabic, page by page: a page ends where an ayah does whenever one ends near its foot. */
export function mushaf(book, ayahs, marker, d, onBlock) {
  const options = mushafOptions(d);
  const { lineHeight } = options;
  const spansOf = (list) => mushafSpans(book, list, marker, d);
  let start = 0;
  while (start < ayahs.length) {
    const fit = Math.floor((book.room() + lineHeight * 0.15) / lineHeight);
    let end = start;
    while (end < ayahs.length && book.measure(spansOf(ayahs.slice(start, end + 1)), options) <= fit * lineHeight + 0.01) end += 1;
    const lines = end > start ? Math.round(book.measure(spansOf(ayahs.slice(start, end)), options) / lineHeight) : 0;
    // A long ayah that would leave a third of the page empty is let run over the page instead.
    // Not when that would carry what does fit here to the next page with it, away from the surah's heading.
    if (end < ayahs.length && lines < fit * 0.66 && (!lines || book.toBegin(spansOf(ayahs.slice(start, end + 1)), options) <= book.room() + lineHeight * 0.15)) end += 1;
    onBlock?.(ayahs.slice(start, end));
    book.flow(spansOf(ayahs.slice(start, end)), options);
    start = end;
    if (start < ayahs.length && book.room() < lineHeight * 2) book.newPage();
    else if (start < ayahs.length && lines >= fit * 0.66) book.newPage();
  }
  book.y += d(10);
}
