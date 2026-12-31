import { escapeHtml } from '../utils.js';

// The IndoPak writing style: its own text, and the one font that can show it. This file is fetched only
// for someone who has chosen the style. tools/build-quran-indopak.mjs says where the text and font come
// from. The rules that draw it are .is-indopak in css/online.css.
const DIR = './data/quran/indopak-v1/';
const FONT = `${DIR}font.woff2`;
const surahUrl = (number) => `${DIR}${number}.json`;
// Its tajweed colours: places in that text, worked out by tools/indopak-tajweed/build.py, whose RULES
// these are, in the same order. The class names are the ones the Uthmani text uses.
const coloursUrl = (number) => `./data/quran/indopak-tajweed-v1/${number}.json`;
const RULES = ['ham_wasl', 'laam_shamsiyah', 'slnt', 'madda_normal', 'madda_permissible', 'madda_obligatory', 'madda_necessary',
  'ghunnah', 'idgham_ghunnah', 'idgham_wo_ghunnah', 'idgham_shafawi', 'idgham_mutajanisayn', 'idgham_mutaqaribayn',
  'ikhafa', 'ikhafa_shafawi', 'iqlab', 'qalaqah'];

const surahs = new Map();
const colours = new Map();
let font = null;

/**
 * Gets a surah's text and the font ready to draw, or throws. In any other font this text has empty boxes
 * where some letters should be, so it is never drawn without its own. The colours are extra: without them
 * the surah is drawn plain.
 */
export async function loadSurah(number) {
  try {
    font ??= new FontFace('AlQuran IndoPak', `url("${new URL(FONT, document.baseURI).href}")`).load();
    const [face, text, coloured] = await Promise.all([
      font,
      surahs.get(number) ?? fetchJson(surahUrl(number)),
      colours.get(number) ?? fetchJson(coloursUrl(number)).catch(() => null),
    ]);
    document.fonts.add(face);
    surahs.set(number, text);
    if (coloured) colours.set(number, coloured);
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

/** Drops a surah's text and colours, so that they are read again. */
export function forgetSurah(number) {
  surahs.delete(number);
  colours.delete(number);
}

/** { bismillah, ayahs } of a surah that has been loaded. */
export const surahText = (number) => surahs.get(number);

// [start, end, rule] for each coloured place. A file holds them as letters skipped, letters coloured, rule.
function placesIn(number, ayah) {
  const flat = colours.get(number)?.[ayah - 1] ?? [];
  const places = [];
  for (let i = 0, at = 0; i < flat.length; i += 3) {
    const start = at + flat[i];
    at = start + flat[i + 1];
    places.push([start, at, RULES[flat[i + 2]]]);
  }
  return places;
}

/** One ayah to draw, in its tajweed colours when they are wanted. The text is only wrapped, never changed. */
export function ayahHtml(number, ayah, { tajweed }) {
  const text = surahs.get(number).ayahs[ayah - 1];
  const places = tajweed ? placesIn(number, ayah) : [];
  const piece = (from, to) => {
    let html = '';
    let at = from;
    for (const [start, end, rule] of places) {
      if (start < from || start >= to) continue;
      html += `${escapeHtml(text.slice(at, start))}<span class="tj tj-${rule}">${escapeHtml(text.slice(start, end))}</span>`;
      at = end;
    }
    return html + escapeHtml(text.slice(at, to));
  };
  // A pause sign or an ayah's number stands after a space of its own. Kept with the word before it, so
  // that a line never begins with one.
  let html = '';
  let at = 0;
  for (const kept of text.matchAll(/\S+(?: [^\s\u0621-\u064a\u0671-\u06d3]+)+/g)) {
    const end = kept.index + kept[0].length;
    html += `${piece(at, kept.index)}<span class="with-sign">${piece(kept.index, end)}</span>`;
    at = end;
  }
  return html + piece(at, text.length);
}

/** What a reader needs to know above a surah. Al-Fatihah is the only one whose numbers differ. */
export const surahNote = (number) => (number === 1
  ? '<p class="indopak-numbering">This print counts the ayahs of Al-Fatihah from after the Bismillah, so the numbers in its circles are one lower than the ones beside them until the last ayah.</p>'
  : '');

/** What a surah needs to open offline. The font is one file for the whole Quran, so it goes with the first. */
export const surahFiles = (number) => [surahUrl(number), coloursUrl(number), ...(number === 1 ? [FONT] : [])];
