// Renders the lock-screen pictures the duas share, into assets/dua-art/<name>.jpg.
//
//   node pwa-website/tools/dua-art/render.mjs rain      one picture
//   node pwa-website/tools/dua-art/render.mjs all       all of them
//
// The same way as ../surah-art/render.mjs. Which dua gets which picture is in js/on-demand/dua-artwork.js;
// when a drawing changes, raise DUA_ART_VERSION there so phones fetch it again.
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sharp = createRequire(join(here, '..', '..', '..', 'package.json'))('sharp');
const [which, out = join(here, '..', '..', 'assets', 'dua-art'), quality = '82'] = process.argv.slice(2);
const all = readdirSync(here).filter((name) => !['render.mjs', 'parts.mjs'].includes(name)).map((name) => name.replace('.mjs', ''));
if (which !== 'all' && !all.includes(which)) throw new Error(`Give "all" or one of: ${all.join(', ')}.`);

mkdirSync(out, { recursive: true });
for (const name of which === 'all' ? all : [which]) {
  const file = join(out, `${name}.jpg`);
  await sharp(Buffer.from((await import(`./${name}.mjs`)).default())).jpeg({ quality: Number(quality), mozjpeg: true }).toFile(file);
  console.log(name, `${Math.round(statSync(file).size / 1024)}KB`);
}
