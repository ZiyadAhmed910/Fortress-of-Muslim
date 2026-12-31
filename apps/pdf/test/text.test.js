import { inflateSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';
import { duaPdf, hadithPdf, surahPdf } from '../src/documents.js';
import { mushafMarks } from '../src/layout.js';
import { openEngine, readJson, surahWords } from '../tools/node.mjs';

vi.setConfig({ testTimeout: 60000 }); // whole surahs, on a busy machine

// Reads the letters back out of a finished file, the way a PDF reader does: the hidden text under each
// line of Arabic, through the font's ToUnicode table, turned round from page order to reading order.
const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '«': '»', '»': '«', '<': '>', '>': '<' };
function arabicOf(bytes) {
  const file = Buffer.from(bytes);
  const source = file.toString('latin1');
  const streams = [...source.matchAll(/<<[^\n]*\/Length (\d+)>>\nstream\n/g)].map((match) => {
    const start = match.index + match[0].length;
    const data = file.subarray(start, start + Number(match[1]));
    return match[0].includes('FlateDecode') ? inflateSync(data).toString('latin1') : '';
  });
  const object = (id) => source.match(new RegExp(`\\n${id} 0 obj\\n([^\\n]*)`))[1];
  const font = object(source.match(/\/T1 (\d+) 0 R/)[1]);
  const start = source.indexOf(`\n${font.match(/ToUnicode (\d+)/)[1]} 0 obj\n`);
  const table = streams[[...source.slice(0, start).matchAll(/>>\nstream\n/g)].length];
  const letters = new Map([...table.matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g)]
    .map(([, code, text]) => [code, text.match(/.{4}/g).map((unit) => String.fromCharCode(parseInt(unit, 16))).join('')]));
  return streams.flatMap((stream) => [...stream.matchAll(/BT 3 Tr (.*?) ET/g)].map(([, line]) => {
    const codes = [...line.matchAll(/<([0-9A-F]+)> Tj/g)].flatMap(([, run]) => run.match(/.{4}/g));
    return codes.map((code) => letters.get(code)).reverse().map((unit) => [...unit].reverse().map((char) => MIRROR[char] ?? char).join('')).join('');
  }));
}
const clean = (text) => text.replace(/[\u200b-\u200f]/g, '').replace(/\u06dd[٠-٩]+|[٠-٩]+\u06dd/g, ' ').replace(/\s+/g, ' ').trim();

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
