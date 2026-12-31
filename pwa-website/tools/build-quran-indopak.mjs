// Builds data/quran/indopak-v1/: the Quran in the IndoPak writing style, for Settings > Quran > Writing style.
//
//   node tools/build-quran-indopak.mjs <script.json> <font.woff2>
//
// Text  "Indopak Nastaleeq script - Ayah by Ayah" (Hanafi print), prepared by Ayman Siddiqui and
//       R. Siddiqua of QuranWBW.com, published on the Quranic Universal Library:
//       https://qul.tarteel.ai/resources/quran-script/indopak-nastaleeq-script-ayah-by-ayah
// Font  "AlQuran IndoPak by QuranWBW" v4.2.2, by the same makers, for this text and no other:
//       https://qul.tarteel.ai/resources/font/242
//
// Downloading either there needs a free account. The makers' terms, on each page's Licence tab: free
// apps with no ads and no paywall, with clear credit; the text and the font are not to be changed or
// relicensed. So the text is copied character for character, the font file is copied byte for byte,
// NOTICE.txt travels with them, and neither goes through the platform API.
//
// The text cannot be shown in another font: it writes some letters, the ayah numbers and the margin
// signs with the font's own private characters. That is also why copying an ayah gives the other style.
//
// A corrected text or font from the makers replaces these files in place. Phones that saved the old ones
// fetch the changed ones again by themselves (correctSavedQuran in sw.js).

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../data/quran/indopak-v1/', import.meta.url);
export const SOURCE_SHA256 = {
  text: '4b803f399a82b8cc7267b05b3584c6f2052679811b8b87cab5605cf76e956eb3',
  font: '01f10434c0f0e30303647603e0018fb9fe08b81e3e7716804e00dfc37d2b5a7c',
};

const [textPath, fontPath] = process.argv.slice(2);
if (!textPath || !fontPath) throw new Error('Usage: node tools/build-quran-indopak.mjs <script.json> <font.woff2>');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const textBytes = await readFile(textPath);
if (sha256(textBytes) !== SOURCE_SHA256.text) throw new Error('The text is not the file this was checked against.');
if (sha256(await readFile(fontPath)) !== SOURCE_SHA256.font) throw new Error('The font is not the file this was checked against.');

const source = JSON.parse(textBytes);
const { surahs } = JSON.parse(await readFile(new URL('../data/quran/index.json', import.meta.url)));
await mkdir(OUT, { recursive: true });

// The Bismillah over a surah is the words of 1:1 without its ayah sign, taken from the text itself.
const bismillah = source['1:1'].text.split(' ').slice(0, 4).join(' ');
let total = 0;
for (const { number, ayahCount } of surahs) {
  const ayahs = Array.from({ length: ayahCount }, (_, i) => {
    const entry = source[`${number}:${i + 1}`];
    if (!entry?.text || entry.surah !== number || entry.ayah !== i + 1) throw new Error(`${number}:${i + 1} is missing`);
    return entry.text;
  });
  if (source[`${number}:${ayahCount + 1}`]) throw new Error(`Surah ${number} has more ayahs than ${ayahCount}`);
  total += ayahs.length;
  await writeFile(new URL(`${number}.json`, OUT), JSON.stringify({ number, bismillah, ayahs }), 'utf8');
}
if (total !== 6236 || Object.keys(source).length !== 6236) throw new Error(`Expected 6236 ayahs, got ${total}`);
await copyFile(fontPath, new URL('font.woff2', OUT));
console.log(`Built 114 surahs / ${total} ayahs into data/quran/indopak-v1/.`);
