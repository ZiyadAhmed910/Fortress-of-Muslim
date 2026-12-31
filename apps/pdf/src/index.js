// The PDF Worker. The PWA Worker (pwa-website/edge/pdf.js) finds the dua, surah or hadith and hands it
// over a service binding; this one lays it out and returns the file. It is a Worker of its own so that
// the fonts and HarfBuzz are not loaded by every visit to the site, and it has no address of its own.

import { WorkerEntrypoint } from 'cloudflare:workers';
import shaper from 'harfbuzzjs/dist/harfbuzz.wasm';
import subsetter from 'harfbuzzjs/dist/harfbuzz-subset.wasm';
import arabic from '../fonts/Amiri-Regular.ttf';
import quran from '../fonts/AmiriQuran.ttf';
import serif from '../fonts/GentiumPlus-Regular.ttf';
import serifItalic from '../fonts/GentiumPlus-Italic.ttf';
import sans from '../fonts/NotoSans-Regular.ttf';
import sansBold from '../fonts/NotoSans-Bold.ttf';
import { duaPdf, hadithPdf, surahPdf } from './documents.js';
import { openFonts } from './fonts.js';
import { createHarfBuzz } from './hb.js';

const FILES = {
  'Amiri-Regular.ttf': arabic, 'AmiriQuran.ttf': quran, 'GentiumPlus-Regular.ttf': serif,
  'GentiumPlus-Italic.ttf': serifItalic, 'NotoSans-Regular.ttf': sans, 'NotoSans-Bold.ttf': sansBold,
};

const missing = (text) => console.error(JSON.stringify({ event: 'pdf_letter_missing', text: text.slice(0, 80) }));

let engine;
function open() {
  engine ??= (async () => {
    const harfbuzz = await createHarfBuzz({ shaper, subsetter });
    return { harfbuzz, fonts: await openFonts(harfbuzz, (file) => new Uint8Array(FILES[file]), missing) };
  })().catch((error) => {
    engine = undefined;
    throw error;
  });
  return engine;
}

export default class extends WorkerEntrypoint {
  async dua(entry, options) { return duaPdf(entry, { ...await open(), date: new Date(), ...options }); }

  async surah(surah, options) { return surahPdf(surah, { ...await open(), date: new Date(), ...options }); }

  async hadith(hadith) { return hadithPdf(hadith, { ...await open(), date: new Date() }); }

  fetch() { return new Response('Not found', { status: 404 }); }
}
