// Two spellings in Quran.com's coloured text, brought into line with the standard Uthmani text.
//
//   1. The small alif of words like ٱلصِّرَٰطَ came as U+0672, a different letter: an alif with a wavy hamza. Common
//      Arabic fonts, Android's among them, draw it that way, as a full alif with a hamza. The standard sign is
//      U+0670, which stands on the letter before it. 1,561 places.
//   2. After a ل, the hamza and long a of words like ٱلْـَٔاخِرَةِ came as أَ, a hamza with a short a. 277 places.
//
// Only the spelling of the same sound changes. A word is only changed where the result is, letter for letter, the
// word in a second copy of the text (words-N.json, the standard Uthmani text by Quran.com's word-by-word data).
//
//   node pwa-website/tools/tajweed/spelling.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const OPEN = '<tajweed class=';
const plain = (markup) => markup.replace(/<span class=end>.*?<\/span>/g, '').replace(/<[^>]*>/g, '').trim();
// What a word says, so that the two copies can be compared letter for letter. They write four things differently,
// and those are left as they are: pause signs, the order of the signs on one letter, the kind of tanween, and
// the sign on a silent letter.
const letters = (word) => word
  .replace(/[\u06d6-\u06db\u06de\u06e9\u200c]/g, '')
  .replace(/([\u064e-\u0650])([\u06e2\u06ed])/g, (_, vowel) => String.fromCharCode(vowel.charCodeAt(0) - 3))
  .replace(/[\u06e2\u06ed]/g, '')
  .replace(/\u0627([\u064b-\u064d])/g, '$1\u0627')
  .replace(/\u0640+/g, '\u0640')
  .replace(/[\u06df\u06e0]/g, '\u0652')
  .normalize('NFD');
const wordsOf = (text) => text.replace(/[\u06d6-\u06db\u06de\u06e9]/g, '').trim().split(/\s+/);

/** The small alif as the sign it is. It has no body of its own, so its colour goes to the letter that carries it. */
function smallAlif(markup) {
  return markup
    // On a silent waw, as in ٱلصَّلَوٰةَ: the two are one long a.
    .replace(/<tajweed class=slnt>و<\/tajweed><tajweed class=(\w+)>\u0672(\u0653?)<\/tajweed>/g, `${OPEN}$1>و\u0670$2</tajweed>`)
    .replace(/<tajweed class=(\w+)><tajweed class=slnt>و<\/tajweed>\u0672/g, `${OPEN}$1>و\u0670`)
    // After a hamza on an alif, 43:58 only, it stands on a line of its own.
    .replace(/\u0623<tajweed class=(\w+)>\u064e\u0672<\/tajweed>/g, `\u0623\u064e${OPEN}$1>\u0640\u0670</tajweed>`)
    // On a letter that already has a colour, as in the و of an idgham: one letter can only show one, and it keeps that.
    .replace(/([\u0621-\u064a]\u0651?)<\/tajweed><tajweed class=\w+>\u064e\u0672(\u0653?)<\/tajweed>/g, '$1</tajweed>\u064e\u0670$2')
    // On any other letter, as in ذَٰلِكَ.
    .replace(/([\u0621-\u064a]\u0651?)<tajweed class=(\w+)>\u064e\u0672(\u0653?)<\/tajweed>/g, `${OPEN}$2>$1\u064e\u0670$3</tajweed>`)
    .replaceAll('\u064e\u0672', '\u064e\u0670');
}

const LONG = '\u0640\u064e\u0654\u0627';
/** أَ after a ل, only in the words that the second copy writes with a long a. */
function longA(markup, now, wanted) {
  let word = 0;
  let seen = 0;
  return markup.replace(/<span class=end>.*$|<[^>]*>| |\u0623\u064e/g, (part) => {
    if (part === ' ') { word += 1; seen = 0; return part; }
    if (part[0] === '<') return part;
    const nth = seen++;
    let at = -1;
    const text = now[word] ?? '';
    for (let i = 0; i <= nth; i += 1) at = text.indexOf('\u0623\u064e', at + 1);
    const changed = text.slice(0, at) + LONG + text.slice(at + 2);
    return /ل[\u064e-\u0652]*$/.test(text.slice(0, at)) && letters(changed) === letters(wanted[word] ?? '') ? LONG : part;
  });
}

/** One ayah's markup in the standard spelling. `words` is that ayah in words-N.json. */
export function spell(at, markup, words) {
  const second = wordsOf(words.map(([arabic]) => arabic).join(' '));
  const before = plain(markup).split(/\s+/);
  // A sign that stands between words, such as ۞, is not one.
  const wanted = before.map((word) => (letters(word) ? second.shift() : ''));
  let out = smallAlif(markup);
  out = longA(out, plain(out).split(/\s+/), wanted);
  const after = plain(out).split(/\s+/);
  const wrong = after.filter((word, i) => word !== before[i] && letters(word) !== letters(wanted[i] ?? ''));
  if (after.length !== before.length || wrong.length) throw new Error(`${at}: not the second copy's spelling: ${wrong.join(' ')}`);
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const check = process.argv.includes('--check');
  let changed = 0;
  for (let surah = 1; surah <= 114; surah += 1) {
    const read = (name) => readFileSync(new URL(`../../data/quran/${name}-${surah}.json`, import.meta.url), 'utf8');
    const before = read('surah');
    const data = JSON.parse(before);
    const words = JSON.parse(read('words')).ayahs;
    data.ayahs.forEach((ayah, i) => { ayah.tj = spell(`${surah}:${ayah.n}`, ayah.tj, words[i]); });
    const after = JSON.stringify(data);
    if (after === before) continue;
    changed += 1;
    if (!check) writeFileSync(new URL(`../../data/quran/surah-${surah}.json`, import.meta.url), after, 'utf8');
  }
  if (check && changed) { console.error(`${changed} surah files have the old spelling. Run node tools/tajweed/spelling.mjs`); process.exit(1); }
  console.log(check ? 'Every ayah has the standard spelling of the small alif.' : `${changed} surah files written.`);
}
