// Step 1 of the tajweed colours for the IndoPak writing style: runs DigitalKhatt's tajweed rules, as they
// publish them, over their own copy of the IndoPak text, and writes down which letter gets which colour.
//
//   git clone https://github.com/DigitalKhatt/digitalkhatt-js          (MIT; used at 37d0f14, 25 Dec 2026)
//   node --experimental-strip-types tools/indopak-tajweed/run-digitalkhatt.mjs <clone> <out.json>
//
// Their rules follow the King Fahd Complex's "At-Tajweed al-Muyassar". Only Angular's wrapper and the
// function that needs their page viewer are left out; no rule is touched. Step 2 is build.py.

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [clone, out] = process.argv.slice(2);
if (!clone || !out) throw new Error('Usage: run-digitalkhatt.mjs <digitalkhatt-js clone> <out.json>');
const services = join(clone, 'apps/site-angular/src/app/services');

const source = (await readFile(join(services, 'tajweed.service.ts'), 'utf8'))
  .replace(/^import [\s\S]*?;\n/gm, '')
  .replace(/@Injectable\(\{[\s\S]*?\}\)\n/, '');
const work = await mkdtemp(join(tmpdir(), 'tajweed-'));
const file = join(work, 'engine.ts');
await writeFile(file, `${source.slice(0, source.indexOf('  applyTajweedByPage('))}}\n`);
const { TajweedService } = await import(pathToFileURL(file).href);
await rm(work, { recursive: true });

const corpus = JSON.parse(await readFile(join(services, 'indopak/corpus.json'), 'utf8'));
const layout = JSON.parse(await readFile(join(services, 'indopak/original.json'), 'utf8'));
const surahs = [];
for (const row of layout.pages.flat()) {
  if (row[0] === 'surah_name') surahs.push([]);
  else if (row[0] !== 'basmallah') for (let word = row[0] - 1; word < row[1]; word += 1) surahs.at(-1).push(word);
}

// Whole surahs rather than their printed pages, so that a rule between two words is seen over a page turn.
const engine = new TajweedService();
const colours = corpus.words.map(() => []);
surahs.forEach((words, n) => {
  let text = n === 0 || n === 8 ? '' : `${corpus.basmalas[n]} \u06dd `;
  const at = words.map((word) => {
    const start = text.length;
    text += `${corpus.words[word]} `;
    return start;
  });
  const found = new Map();
  engine.applyTajweedForText(text, (pos, colour) => (colour ? found.set(pos, colour) : found.delete(pos)), () => {}, true);
  words.forEach((word, i) => {
    for (let j = 0; j < corpus.words[word].length; j += 1) {
      if (found.has(at[i] + j)) colours[word].push([j, found.get(at[i] + j)]);
    }
  });
});
await writeFile(out, JSON.stringify({ surahs, words: corpus.words, colours }));
console.log(`${surahs.length} surahs, ${corpus.words.length} words.`);
