import { escapeHtml } from '../utils.js';

// The IndoPak writing style: its own text, and the one font that can show it. This file is fetched only
// for someone who has chosen the style. tools/build-quran-indopak.mjs says where the text and font come
// from. The rules that draw it are .is-indopak in css/online.css.
const DIR = './data/quran/indopak-v1/';
const FONT = `${DIR}font.woff2`;
const surahUrl = (number) => `${DIR}${number}.json`;

const surahs = new Map();
let font = null;

/**
 * Gets a surah's text and the font ready to draw, or throws. In any other font this text has empty boxes
 * where some letters should be, so it is never drawn without its own.
 */
export async function loadSurah(number) {
  try {
    font ??= new FontFace('AlQuran IndoPak', `url("${new URL(FONT, document.baseURI).href}")`).load();
    const [face, text] = await Promise.all([font, surahs.get(number) ?? fetchJson(surahUrl(number))]);
    document.fonts.add(face);
    surahs.set(number, text);
  } catch (error) {
    font = null;
    throw error;
  }
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** { bismillah, ayahs } of a surah that has been loaded. */
export const surahText = (number) => surahs.get(number);

// A pause sign or an ayah's number stands after a space of its own. Kept with the word before it, so that
// a line never begins with one. Only wrapped, never changed.
export const ayahHtml = (text) => escapeHtml(text)
  .replace(/\S+(?: [^\s\u0621-\u064a\u0671-\u06d3]+)+/g, '<span class="with-sign">$&</span>');

/** What a reader needs to know above a surah. Al-Fatihah is the only one whose numbers differ. */
export const surahNote = (number) => (number === 1
  ? '<p class="indopak-numbering">This print counts the ayahs of Al-Fatihah from after the Bismillah, so the numbers in its circles are one lower than the ones beside them until the last ayah.</p>'
  : '');

/** What a surah needs to open offline. The font is one file for the whole Quran, so it goes with the first. */
export const surahFiles = (number) => (number === 1 ? [surahUrl(1), FONT] : [surahUrl(number)]);
