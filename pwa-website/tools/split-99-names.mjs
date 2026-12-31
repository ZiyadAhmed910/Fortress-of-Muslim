// Splits the pages of the 99 Names into the files the app downloads: ten names to a file, so that opening
// one name does not fetch the text of all of them.
//
// data/others/99-names/details.json is the one to edit. The site's own server reads it (edge/others/99-names.js)
// and the app never does. Run this after changing it; test/others-99-names.test.js fails when it was forgotten.
//   node pwa-website/tools/split-99-names.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const PER_FILE = 10;

/** { 'details-1.json': {...}, ..., 'about.json': {...} } */
export function split({ names, duas, about }) {
  const files = { 'about.json': { about } };
  for (const [n, name] of Object.entries(names)) {
    const file = files[`details-${Math.ceil(n / PER_FILE)}.json`] ??= { names: {}, duas: {} };
    file.names[n] = name;
    file.duas[name.dua] = duas[name.dua];
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = new URL('../data/others/99-names/', import.meta.url);
  const files = split(JSON.parse(await readFile(new URL('details.json', folder), 'utf8')));
  for (const [name, content] of Object.entries(files)) await writeFile(new URL(name, folder), JSON.stringify(content));
  console.log(`Wrote ${Object.keys(files).join(', ')}`);
}
