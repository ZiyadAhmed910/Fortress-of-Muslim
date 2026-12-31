// Corrections to the colours of the coloured Quran text, never to its words.
//
// The text comes from Quran.com with its colours already in it (tools/build-quran-data.mjs). In a few
// places a colour teaches the wrong sound. They were found by comparing every colour with the letter
// rules in rules.mjs, and each was then looked up in two places that are separate from that text:
//   1. The same word in Quran.com's newer tajweed mushaf, whose letters are coloured one by one.
//   2. A tajweed text that states the rule, named in RULES below.
// No tajweed teacher has read this list yet.
//
// build-quran-data.mjs applies them, so a fresh download keeps them. To apply them to the files as they
// are, or to check that they are in: node tools/tajweed/corrections.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const t = (rule, text) => `<tajweed class=${rule}>${text}</tajweed>`;

export const RULES = {
  lam: {
    was: 'grey, silent', now: 'no colour, said clearly',
    why: 'The ل belongs to the verb. It is said clearly, not merged like the ل of “al”.',
    source: 'Tuhfat al-Atfal, which names this very word: “qul naam, wa qulna, waltaqa”',
  },
  pause: {
    was: 'blue, merged', now: 'no colour, said clearly',
    why: 'Hafs makes a short pause without a breath after “man”, so the ن does not merge into the ر.',
    source: 'University of Diyala, lecture on the sakt, which names this ayah',
  },
  soft: {
    was: 'red, 4 or 5 counts', now: 'no colour',
    why: 'A ya with a sukun after a fatha is not a long sound, so a hamza in the next word does not stretch it.',
    source: 'Abd al-Hakim Abd ar-Raziq on mtafsir.net: no reader stretches it, with “ibnay Adam” as his example',
  },
  alifNotLong: {
    was: 'red, 4 or 5 counts', now: 'grey, silent',
    why: 'The و has a fatha and the alif after it is only written, so there is no long sound before the hamza.',
    source: 'alagme.com, letters written and not said, which names this ayah',
  },
  connected: {
    was: 'orange, 2 counts', now: 'red, 4 or 5 counts',
    why: 'The hamza comes after the long sound in the same word.',
    source: 'Saheeh International, An Introduction to Tajweed, page 42',
  },
  hidden: {
    was: 'no colour', now: 'teal, hidden behind a hum',
    why: 'A ن with a sukun is hidden before ز, س, د and ك, inside a word as well as between two.',
    source: 'Saheeh International, An Introduction to Tajweed, page 32',
  },
  silent: {
    was: 'no colour', now: 'grey, silent',
    why: 'The alif is written and not said. The small circle above it says so.',
    source: 'alagme.com, letters written and not said: what the small circle over a letter means',
  },
};

const iltaqa = [`${t('laam_shamsiyah', 'ل')}ْتَقَ`, 'لْتَقَ'];
const riba = [`${t('madda_normal', 'ٲ')}اْ`, `${t('madda_normal', 'ٲ')}${t('slnt', 'اْ')}`];
// The letter after the ن already has a colour of its own from the next word, and keeps it.
const hidden = (before) => [`${before}ن<tajweed class=idgham`, `${before}${t('ikhafa', 'ن')}<tajweed class=idgham`];

// at, the word as it is written, the rule, the markup before and after, and how often it comes in the ayah.
export const CORRECTIONS = [
  ['2:275', 'ٱلرِّبَوٰاْ', 'silent', ...riba, 3],
  ['2:276', 'ٱلرِّبَوٰاْ', 'silent', ...riba],
  ['3:13', 'ٱلْتَقَتَا', 'lam', ...iltaqa],
  ['3:155', 'ٱلْتَقَى', 'lam', ...iltaqa],
  ['3:166', 'ٱلْتَقَى', 'lam', ...iltaqa],
  ['4:161', 'ٱلرِّبَوٰاْ', 'silent', ...riba],
  ['4:176', 'ٱمْرُؤٌاْ', 'silent', 'رُؤٌاْ', `رُؤٌ${t('slnt', 'اْ')}`],
  ['5:27', 'ٱبْنَىْ', 'soft', `ن${t('madda_obligatory', 'َىْ')}`, 'نَىْ'],
  ['8:41', 'ٱلْتَقَى', 'lam', ...iltaqa],
  ['8:44', 'ٱلْتَقَيْتُمْ', 'lam', ...iltaqa],
  ['17:7', 'لِيَسُـۥٓـُٔواْ', 'connected', t('madda_normal', 'ــۥٓ'), t('madda_obligatory', 'ــۥٓ')],
  ['18:63', 'أَنسَىٰنِيهُ', 'hidden', 'أَنْسَ', `أَ${t('ikhafa', 'نْس')}َ`],
  ['18:82', 'كَنزٌ', 'hidden', ...hidden('كَ')],
  ['20:124', 'ضَنكًا', 'hidden', ...hidden('َ')],
  ['34:16', 'ذَوَاتَىْ', 'soft', `ذَوَات${t('madda_obligatory', 'َىْ')}`, 'ذَوَاتَىْ'],
  ['36:28', 'جُندٍ', 'hidden', ...hidden('ُ')],
  ['36:75', 'جُندٌ', 'hidden', ...hidden('جُ')],
  ['38:11', 'جُندٌ', 'hidden', ...hidden('جُ')],
  ['38:67', 'نَبَؤٌاْ', 'silent', 'نَبَؤٌاْ', `نَبَؤٌ${t('slnt', 'اْ')}`],
  ['43:13', 'لِتَسْتَوُۥاْ', 'silent', `وُ${t('madda_normal', 'ۥ')}اْ`, `وُ${t('madda_normal', 'ۥ')}${t('slnt', 'اْ')}`],
  ['44:24', 'جُندٌ', 'hidden', ...hidden('جُ')],
  ['44:33', 'بَلَـٰٓؤٌاْ', 'silent', 'ؤٌاْ', `ؤٌ${t('slnt', 'اْ')}`],
  ['47:31', 'وَنَبْلُوَاْ', 'alifNotLong', t('madda_obligatory', `َ${t('slnt', 'اْ')}`), `َ${t('slnt', 'اْ')}`],
  ['55:39', 'إِنسٌ', 'hidden', ...hidden('إِ')],
  ['67:20', 'جُندٌ', 'hidden', ...hidden('جُ')],
  ['75:27', 'مَنْ ۜ', 'pause', `م${t('idgham_wo_ghunnah', 'َنْۜ ر')}`, 'مَنْۜ ر'],
].map(([at, word, rule, from, to, times = 1]) => ({ at, word, rule, from, to, times }));

const count = (text, part) => text.split(part).length - 1;
const plain = (markup) => markup.replace(/<[^>]*>/g, '');

// Puts the corrections of one ayah into its markup. Stops if the text isn't the text they were written for,
// or if a letter, vowel, sign or space would change.
export function correct(at, markup) {
  let out = markup;
  for (const { from, to, times } of CORRECTIONS.filter((entry) => entry.at === at)) {
    if (count(out, from) === 0 && count(out, to) === times) continue; // already in
    if (count(out, from) !== times) throw new Error(`${at}: expected ${times} of ${from}, found ${count(out, from)}`);
    out = out.replaceAll(from, to);
  }
  if (plain(out) !== plain(markup)) throw new Error(`${at}: a correction changed the text`);
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const check = process.argv.includes('--check');
  let changed = 0;
  for (const surah of new Set(CORRECTIONS.map(({ at }) => at.split(':')[0]))) {
    const file = new URL(`../../data/quran/surah-${surah}.json`, import.meta.url);
    const before = readFileSync(file, 'utf8');
    const data = JSON.parse(before);
    data.ayahs.forEach((ayah) => { ayah.tj = correct(`${surah}:${ayah.n}`, ayah.tj); });
    const after = JSON.stringify(data);
    if (after === before) continue;
    changed += 1;
    if (!check) writeFileSync(file, after, 'utf8');
  }
  if (check && changed) { console.error(`${changed} surah files are missing a correction. Run node tools/tajweed/corrections.mjs`); process.exit(1); }
  console.log(check ? `All ${CORRECTIONS.length} ayahs have their corrected colours.` : `${changed} surah files written.`);
}
