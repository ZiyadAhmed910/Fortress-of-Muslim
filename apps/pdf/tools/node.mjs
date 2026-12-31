// The PDF engine running in Node, for tests and samples: the same code the Worker runs, with the
// fonts and data read from the repository.
import { readFile } from 'node:fs/promises';
import { createHarfBuzz } from '../src/hb.js';
import { openFonts } from '../src/fonts.js';

const root = new URL('../../../', import.meta.url);
const wasm = async (file) => WebAssembly.compile(await readFile(new URL(`node_modules/harfbuzzjs/dist/${file}`, root)));
export const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
export const readBytes = async (path) => new Uint8Array(await readFile(new URL(path, root)));

let engine;
export function openEngine() {
  engine ??= (async () => {
    const harfbuzz = await createHarfBuzz({ shaper: await wasm('harfbuzz.wasm'), subsetter: await wasm('harfbuzz-subset.wasm') });
    return { harfbuzz, fonts: await openFonts(harfbuzz, (file) => readBytes(`apps/pdf/fonts/${file}`)), date: new Date('2026-12-31T00:00:00Z') };
  })();
  return engine;
}

/** A surah's ayahs with the full Uthmani marks, one string each. */
export async function surahWords(number) {
  const { ayahs } = await readJson(`pwa-website/data/quran/words-${number}.json`);
  return ayahs.map((words) => words.map(([word]) => word).join(' '));
}
