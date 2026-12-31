// Reads the letters back out of a finished file, the way a PDF reader does: the hidden text under each
// line of Arabic, through the font's ToUnicode table, turned round from page order to reading order.
import { inflateSync } from 'node:zlib';

const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '«': '»', '»': '«', '<': '>', '>': '<' };

/** Every line of Arabic in the file, in order. */
export const arabicOf = (bytes) => arabicPages(bytes).flat();

/** The same, a list for each page. */
export function arabicPages(bytes) {
  const file = Buffer.from(bytes);
  const source = file.toString('latin1');
  const streams = [...source.matchAll(/<<[^\n]*\/Length (\d+)>>\nstream\n/g)].map((match) => {
    const start = match.index + match[0].length;
    return { start, data: match[0].includes('FlateDecode') ? file.subarray(start, start + Number(match[1])) : null };
  });
  const text = (stream) => (stream.data ? inflateSync(stream.data).toString('latin1') : '');
  const object = (id) => source.match(new RegExp(`\\n${id} 0 obj\\n([^\\n]*)`))[1];
  const font = object(source.match(/\/T1 (\d+) 0 R/)[1]);
  const at = source.indexOf(`\n${font.match(/ToUnicode (\d+)/)[1]} 0 obj\n`);
  const letters = new Map([...text(streams.find((stream) => stream.start > at)).matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g)]
    .map(([, code, value]) => [code, value.match(/.{4}/g).map((unit) => String.fromCharCode(parseInt(unit, 16))).join('')]));
  return streams.map((stream) => [...text(stream).matchAll(/BT 3 Tr (.*?) ET/g)].map(([, line]) => {
    const codes = [...line.matchAll(/<([0-9A-F]+)> Tj/g)].flatMap(([, run]) => run.match(/.{4}/g));
    return codes.map((code) => letters.get(code)).reverse().map((unit) => [...unit].reverse().map((char) => MIRROR[char] ?? char).join('')).join('');
  }));
}

/** Text without direction marks and ayah numbers, for comparing. */
export const clean = (text) => text.replace(/[\u200b-\u200f]/g, '').replace(/\u06dd[٠-٩]+|[٠-٩]+\u06dd/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Throws unless the file holds every ayah of these surahs whole and in order, with nothing between two
 * ayahs of a surah, and only its name and the bismillah before the first.
 */
export function checkQuran(bytes, surahs, bismillah) {
  const found = clean(arabicOf(bytes).join(' '));
  let at = found.indexOf(clean(`سورة ${surahs[0].nameArabic}`));
  for (const surah of surahs) {
    const opening = clean(`سورة ${surah.nameArabic}${surah.bismillahPre && surah.number !== 1 ? ` ${bismillah}` : ''}`);
    for (const text of [opening, ...surah.ayahs.map((ayah) => clean(ayah.text))]) {
      if (at < 0 || !found.startsWith(text, at)) throw new Error(`Surah ${surah.number}: expected "${text.slice(0, 80)}", found "${found.slice(at, at + 80)}"`);
      at += text.length + 1;
    }
  }
}
