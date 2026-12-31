import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BOOKS as LISTED } from '../../../pwa-website/edge/feature-pages.js';
import { BOOKS, makeHisn, makeQuran, makeQuranEnglish } from '../tools/make-books.mjs';
import { readJson, surahWords } from '../tools/node.mjs';
import { arabicOf, arabicPages, checkQuran, clean } from '../tools/read.mjs';

vi.setConfig({ testTimeout: 90000, hookTimeout: 90000 });

const date = new Date('2026-12-31T00:00:00Z');
const titles = (source) => [...source.matchAll(/<<\/Title <FEFF([0-9A-F]+)>\/Parent/g)]
  .map(([, hex]) => hex.match(/.{4}/g).map((unit) => String.fromCharCode(parseInt(unit, 16))).join(''));

/** The surahs whose heading, or heading and bismillah, stand at the foot of a page with nothing under them. */
async function loneHeadings(bytes) {
  const [bismillah] = await surahWords(1);
  return arabicPages(bytes).map((lines) => lines.map(clean).filter((line) => line && line !== clean(bismillah)).at(-1))
    .filter((line) => line?.startsWith('سورة '));
}

it('makes the books the sitemap lists', () => {
  expect(LISTED.map(({ path }) => path)).toEqual(Object.keys(BOOKS).map((name) => `/books/${name}`));
});

describe('the whole Quran', () => {
  let bytes;
  let source;
  beforeAll(async () => {
    bytes = await makeQuran(date); // which itself throws unless every ayah is there, whole and in order
    source = Buffer.from(bytes).toString('latin1');
  });

  it('is refused when an ayah is missing or changed', async () => {
    const surah = await readJson('pwa-website/data/quran/surah-1.json');
    const words = await surahWords(1);
    const ayahs = words.map((text, i) => ({ n: i + 1, text }));
    const check = (list) => () => checkQuran(bytes, [{ ...surah, ayahs: list }], words[0]);
    expect(check(ayahs)).not.toThrow();
    expect(check(ayahs.filter((ayah) => ayah.n !== 3))).toThrow(/Surah 1/);
    expect(check(ayahs.map((ayah) => (ayah.n === 5 ? { ...ayah, text: ayah.text.replace('\u064e', '\u0650') } : ayah)))).toThrow(/Surah 1/);
  });

  it('never leaves a surah heading alone at the foot of a page', async () => {
    expect(arabicPages(bytes).flat().filter((line) => line.startsWith('سورة '))).toHaveLength(114);
    expect(await loneHeadings(bytes)).toEqual([]);
  });

  it('has a title, a bookmark for every surah, and contents that lead to each', () => {
    expect(source).toMatch(/<dc:title>.*The Quran in Arabic/);
    const names = titles(source);
    expect(names.filter((name) => /^\d+\. /.test(name))).toHaveLength(114);
    expect(names.slice(0, 3)).toEqual(['Contents', '1. Al-Fatihah (The Opener)', '2. Al-Baqarah (The Cow)']);
    expect(source.match(/\/Subtype\/Link[^\n]*\/Dest\[/g)).toHaveLength(114);
  });
});

it('makes the Quran with its English, named and in order', async () => {
  const bytes = await makeQuranEnglish(date); // its ayahs are checked as it is made
  const source = Buffer.from(bytes).toString('latin1');
  expect(await loneHeadings(bytes)).toEqual([]);
  expect(source).toMatch(/<dc:title>.*The Quran in Arabic and English: Saheeh International/);
  expect(titles(source).filter((name) => /^\d+\. /.test(name))).toHaveLength(114);
});

describe('the whole of Hisn al-Muslim', () => {
  it('has every chapter, with the Arabic as the site has it', async () => {
    const bytes = await makeHisn(date);
    const { entries } = await readJson('pwa-website/data/duas.json');
    expect(titles(Buffer.from(bytes).toString('latin1')).filter((name) => /^\d+\. /.test(name))).toHaveLength(entries.length);
    const found = clean(arabicOf(bytes).join(' '));
    for (const entry of entries) {
      for (const { kind, text } of entry.parts.flat()) {
        // Digits inside Arabic run the other way; the reader does not undo that.
        if (kind === 'arabic' && !/\d/.test(text)) expect(found, `chapter ${entry.id}`).toContain(clean(text));
      }
    }
  });
});
