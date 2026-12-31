// Builds the whole Quran and the whole of Hisn al-Muslim into a folder, from the data in this checkout:
//   node apps/pdf/tools/make-books.mjs <folder>
// pwa-website/tools/build-dist.mjs runs it for every deploy, so a book cannot be older than its data.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hisnPdf, quranPdf } from '../src/books.js';
import { openEngine, readJson, surahWords } from './node.mjs';
import { checkQuran } from './read.mjs';

async function quran(english, date) {
  const engine = await openEngine();
  const { juz } = await readJson('pwa-website/data/quran/juz.json');
  const surahs = [];
  for (let number = 1; number <= 114; number += 1) {
    const { ayahs, ...facts } = await readJson(`pwa-website/data/quran/surah-${number}.json`);
    const words = await surahWords(number);
    if (words.length !== facts.ayahCount || ayahs.length !== facts.ayahCount) throw new Error(`Surah ${number} should have ${facts.ayahCount} ayahs, not ${words.length}`);
    surahs.push({ ...facts, ayahs: words.map((text, i) => ({ n: i + 1, text, ...(english && { translation: ayahs[i].en }) })) });
  }
  const bismillah = surahs[0].ayahs[0].text;
  const bytes = await quranPdf({ surahs, juz, bismillah }, { ...engine, date });
  checkQuran(bytes, surahs, bismillah);
  return bytes;
}
export const makeQuran = (date = new Date()) => quran(false, date);
export const makeQuranEnglish = (date = new Date()) => quran(true, date);

export async function makeHisn(date = new Date()) {
  const { entries } = await readJson('pwa-website/data/duas.json');
  return hisnPdf([...entries].sort((a, b) => a.sequence - b.sequence), { ...await openEngine(), date });
}

export const BOOKS = { 'quran-arabic.pdf': makeQuran, 'quran-arabic-english.pdf': makeQuranEnglish, 'hisn-al-muslim.pdf': makeHisn };

// Cloudflare refuses a file over 25 MiB, and a phone would rather not have one half that.
const LIMIT = 16 * 1048576;

export async function makeBooks(folder) {
  await mkdir(folder, { recursive: true });
  const made = {};
  for (const [name, make] of Object.entries(BOOKS)) {
    const started = performance.now();
    const bytes = await make();
    if (bytes.length > LIMIT) throw new Error(`${name} is ${bytes.length} bytes; it may be ${LIMIT}.`);
    await writeFile(join(folder, name), bytes);
    made[name] = bytes.length;
    console.log(`${name}: ${(bytes.length / 1048576).toFixed(1)} MB in ${((performance.now() - started) / 1000).toFixed(0)} s`);
  }
  // The PDF books page reads this to say how big each file is before anyone opens it.
  await writeFile(join(folder, 'sizes.json'), JSON.stringify(made));
  return made;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await makeBooks(process.argv[2]);
