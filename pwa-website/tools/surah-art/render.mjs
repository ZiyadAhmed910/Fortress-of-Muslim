// Renders the lock-screen picture for one surah, or for every surah, into assets/surah-art/NNN.jpg.
//
//   node pwa-website/tools/surah-art/render.mjs 112        one surah
//   node pwa-website/tools/surah-art/render.mjs all        all 114
//
// Each sNNN.mjs draws its picture as SVG (shared pieces are in common.mjs); sharp turns it into a
// 512x512 JPEG. The pictures in the repo are the approved ones: re-render a surah only when its
// drawing changes, and raise SURAH_ART_VERSION in js/player-artwork.js so phones fetch it again.
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sharp = createRequire(join(here, '..', '..', '..', 'package.json'))('sharp');
const out = join(here, '..', '..', 'assets', 'surah-art');

const [which, quality = '82'] = process.argv.slice(2);
const numbers = which === 'all' ? Array.from({ length: 114 }, (_, i) => i + 1) : [Number(which)];
if (!numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 114)) {
  throw new Error('Give a surah number from 1 to 114, or "all".');
}
for (const n of numbers) {
  const svg = (await import(`./s${n}.mjs`)).default();
  const file = join(out, `${String(n).padStart(3, '0')}.jpg`);
  await sharp(Buffer.from(svg)).jpeg({ quality: Number(quality), mozjpeg: true }).toFile(file);
  console.log(n, `${Math.round(statSync(file).size / 1024)}KB`);
}
