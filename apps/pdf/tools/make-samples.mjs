// Writes sample PDFs to a folder: node tools/make-samples.mjs <folder> [surah numbers, or dua27...]
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { duaPdf, hadithPdf, surahPdf } from '../src/documents.js';
import { openEngine, readBytes, readJson, surahWords } from './node.mjs';

const [folder, ...rest] = process.argv.slice(2);
const duas = rest.filter((value) => value.startsWith('dua')).map((value) => Number(value.slice(3)));
const surahs = rest.map(Number).filter(Boolean);
await mkdir(folder, { recursive: true });
const engine = await openEngine();
const write = async (name, make) => {
  const started = performance.now();
  const bytes = await make();
  await writeFile(join(folder, name), bytes);
  console.log(name, `${(bytes.length / 1024).toFixed(0)} KB`, `${(performance.now() - started).toFixed(0)} ms`);
};

const { entries } = await readJson('pwa-website/data/duas.json');
const audio = await readJson('pwa-website/data/dua-audio.json');
for (const number of rest.length ? duas : [41]) {
  const entry = entries.find((candidate) => candidate.id === number);
  await write(`dua-${number}.pdf`, () => duaPdf(entry, { ...engine, hasAudio: Boolean(audio.readings[entry.uid]) }));
}
if (!rest.length) await write('hadith-bukhari-1.pdf', async () => hadithPdf(await readJson('apps/pdf/test/fixtures/bukhari-1.json'), engine));

const [bismillah] = await surahWords(1);
for (const number of rest.length ? surahs : [93]) {
  const surah = await readJson(`pwa-website/data/quran/surah-${number}.json`);
  const words = await surahWords(number);
  const id = String(number).padStart(3, '0');
  const picture = { name: id, bytes: await readBytes(`pwa-website/assets/surah-art/${id}.jpg`), alt: `Illustration for Surah ${surah.nameSimple}` };
  const plain = words.map((text, i) => ({ n: i + 1, text }));
  await write(`surah-${number}-arabic.pdf`, () => surahPdf(surah, { ...engine, ayahs: plain, bismillah, picture, credits: 'Arabic in the Uthmani script, via Quran.com.' }));
  await write(`surah-${number}-english.pdf`, () => surahPdf(surah, {
    ...engine, ayahs: plain.map((ayah, i) => ({ ...ayah, translation: surah.ayahs[i].en })), bismillah, picture,
    credits: 'Arabic in the Uthmani script, via Quran.com. English: Saheeh International.',
  }));
}
