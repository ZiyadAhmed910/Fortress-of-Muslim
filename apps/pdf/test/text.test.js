import { describe, expect, it, vi } from 'vitest';
import { Book, duaPdf, hadithPdf, surahPdf } from '../src/documents.js';
import { easeApart, inkOf, mushafMarks, paragraph } from '../src/layout.js';
import { openEngine, readJson, surahWords } from '../tools/node.mjs';
import { arabicOf, clean } from '../tools/read.mjs';

vi.setConfig({ testTimeout: 60000 }); // whole surahs, on a busy machine

describe('a page of the Quran', () => {
  it('keeps every pause sign clear of the line above and of its own word', async () => {
    const { fonts } = await openEngine();
    const style = { faces: [fonts.quran, fonts.arabic], size: 17.64, fill: '#000' };
    const lineHeight = 37;
    let signs = 0;
    for (const [surah, from, to] of [[26, 96, 117], [3, 152, 154], [2, 1, 60]]) {
      const text = (await surahWords(surah)).slice(from - 1, to).join(' ');
      const { lines } = paragraph({ text, style }, { width: 368, rtl: true, align: 'justify', lineHeight });
      const moved = easeApart(lines, lineHeight, 1);
      const inks = lines.map(inkOf);
      inks.forEach((ink, i) => {
        for (const sign of ink.filter(({ piece, index }) => /^[\u06d6-\u06dc]$/.test(piece.glyphs[index].text))) {
          signs += 1;
          const over = (other) => other !== sign && other.right > sign.left && other.left < sign.right;
          for (const other of ink.filter(over)) expect(sign.bottom).toBeGreaterThan(other.top);
          for (const other of (inks[i - 1] ?? []).filter(over)) expect(sign.top - lineHeight - moved[i]).toBeLessThan(other.bottom - moved[i - 1]);
        }
      });
    }
    expect(signs).toBeGreaterThan(40);
  });
});

describe('the Arabic in a PDF', () => {
  it('is the surah, letter for letter and mark for mark', async () => {
    const engine = await openEngine();
    // A short one, one that opens with letters, one with every kind of pause, and the one without a bismillah.
    for (const number of [93, 36, 6, 9]) {
      const surah = await readJson(`pwa-website/data/quran/surah-${number}.json`);
      const words = await surahWords(number);
      const [bismillah] = await surahWords(1);
      const bytes = await surahPdf(surah, { ...engine, ayahs: words.map((text, i) => ({ n: i + 1, text })), bismillah, credits: 'x' });
      const found = clean(arabicOf(bytes).join(' '));
      expect(found.slice(found.length - clean(words.join(' ')).length)).toBe(clean(words.join(' ')));
      expect(found.includes(clean(bismillah))).toBe(number !== 9);
    }
  });

  it('is the dua and the hadith as the site has them', async () => {
    const engine = await openEngine();
    const { entries } = await readJson('pwa-website/data/duas.json');
    for (const id of [1, 41, 74, 118]) {
      const entry = entries.find((candidate) => candidate.id === id);
      const found = clean(arabicOf(await duaPdf(entry, engine)).join(' '));
      for (const { kind, text } of entry.parts.flat()) {
        // Digits inside Arabic run the other way; the reader above does not undo that.
        if (kind === 'arabic' && !/\d/.test(text)) expect(found).toContain(clean(text));
      }
    }
    const hadith = await readJson('apps/pdf/test/fixtures/bukhari-1.json');
    expect(clean(arabicOf(await hadithPdf(hadith, engine)).join(' '))).toContain(clean(hadith.segments[0].text));
  });

  it('never parts a short source, a link or a heading from its text at the end of a page', async () => {
    const engine = await openEngine();
    const { entries } = await readJson('pwa-website/data/duas.json');
    const real = Book.prototype.flow;
    let placed = [];
    Book.prototype.flow = function record(spans, options) {
      real.call(this, spans, options);
      const first = [spans].flat()[0];
placed.push({ book: this, page: this.pdf.pages.length, text: [spans].flat()[0].text });
    };
    try {
      for (const id of [16, 24, 27, 28, 34, 118]) {
        placed = [];
        await duaPdf(entries.find((entry) => entry.sequence === id), engine);
        placed.forEach((block, i) => {
          if (/^Source: /.test(block.text) && block.text.length < 90 && placed[i - 1]?.book === block.book) expect(placed[i - 1].page, `${id}: ${block.text}`).toBe(block.page);
        });
      }
    } finally { Book.prototype.flow = real; }
  });

  it('can be drawn for every dua: the fonts have every letter', async () => {
    const engine = await openEngine();
    const { entries } = await readJson('pwa-website/data/duas.json');
    for (const entry of entries) expect((await duaPdf(entry, engine)).length).toBeGreaterThan(20000);
  });
});

describe('tanween', () => {
  it('is staggered before the letters it runs into, stacked before the throat letters, a meem before ba', async () => {
    const LETTER = /[\u0621-\u063a\u0641-\u064a\u0671-\u06d3]/;
    const wrong = [];
    for (let number = 1; number <= 114; number += 1) {
      (await surahWords(number)).forEach((ayah, i) => {
        const shown = mushafMarks(ayah);
        for (const match of shown.matchAll(/[\u064b-\u064d\u08f0-\u08f2]|[\u064e\u064f]\u06e2|\u0650\u06ed/g)) {
          const rest = shown.slice(match.index);
          const next = [...rest.slice(rest.indexOf(' ') + 1)].find((char) => LETTER.test(char));
          if (!rest.includes(' ') || !next || next === '\u0671') continue; // the end of an ayah, or a joining alef
          const throat = 'ءأإآهعحغخ'.includes(next);
          const kind = /[\u08f0-\u08f2]/.test(match[0]) ? 'staggered' : match[0].length === 2 ? 'meem' : 'stacked';
          if (kind !== (next === 'ب' ? 'meem' : throat ? 'stacked' : 'staggered')) wrong.push(`${number}:${i + 1} ${kind} before ${next}`);
        }
      });
    }
    expect(wrong).toEqual([]);
  });
});

describe('the page', () => {
  it('fills a Letter sheet, the widest that people print on, so A4 is filled across as well', async () => {
    const { entries } = await readJson('pwa-website/data/duas.json');
    const source = Buffer.from(await duaPdf(entries[0], await openEngine())).toString('latin1');
    const [, width, height] = source.match(/\/MediaBox\[0 0 ([\d.]+) ([\d.]+)\]/).map(Number);
    expect(width / height).toBeCloseTo(8.5 / 11, 4);
    // Its readings follow one another down the page. With each on a page of its own there were seven.
    expect(source.match(/\/Type\/Page\//g).length).toBeLessThanOrEqual(6);
  });
});

describe('the file', () => {
  it('has a title, its language, tags for a screen reader, and links back to its page', async () => {
    const { entries } = await readJson('pwa-website/data/duas.json');
    const source = Buffer.from(await duaPdf(entries[40], await openEngine())).toString('latin1');
    expect(source).toContain('<dc:title><rdf:Alt><rdf:li xml:lang="x-default">Settling a debt: dua 41 of Hisn al-Muslim</rdf:li>');
    expect(source).toContain('/Lang(en)/MarkInfo<</Marked true>>');
    expect(source).toContain('/URI(https://fortressofmuslim.org/hisn/chapter41)');
    expect(source.match(/\/Type\/Page\//g)).toHaveLength(1);
  });
});
