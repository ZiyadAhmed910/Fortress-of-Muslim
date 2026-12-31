// The rules of tajweed the lessons teach, worked out from the letters alone.
//
// The colours in data/quran come from Quran.com's markup. This file never looks at that markup: it
// reads the plain letters of an ayah, applies the rules the way a beginner's book states them (Hafs from
// Asim, by the way of ash-Shatibiyyah), and says where each one falls. build-tajweed.mjs shows an example
// only where the two agree, so a slip in either one cannot reach a lesson.

const VOWELS = '\u064e\u064f\u0650';
const TANWEEN = '\u064b\u064c\u064d';
const SHADDA = '\u0651';
const SUKUN = '\u0652';
const MADDAH = '\u0653';
const SMALL_ALEF = '\u0670';
const HAMZAS = '\u0621\u0623\u0624\u0625\u0626';
const COMBINING = /[\u064b-\u0655\u0670\u06d6-\u06dc\u06df-\u06e8\u06ea-\u06ed\u200c]/;


export const LETTERS = {
  izhar: 'ءهعحغخ',
  idghamGhunnah: 'ينمو',
  idghamNone: 'رل',
  ikhfa: 'تثجدذزسشصضطظفقك',
  qalqalah: 'قطبجد',
  sun: 'تثدذرزسشصضطظلن',
  moon: 'ءبجحخعغفقكمهوي',
};

/** One name for a letter however it is written: every hamza is ء, alif maqsura is ي in a verb's ي. */
export const letterName = (letter) => {
  if (HAMZAS.includes(letter)) return 'ء';
  if (letter === 'ى' || letter === '\u06e7') return 'ي';
  if (letter === 'ٮ') return 'ا';
  return letter;
};

/** Splits plain text into letters, each with the marks it carries, where it is, and its word. */
export function lettersOf(plain) {
  const letters = [];
  let word = 0;
  for (let i = 0; i < plain.length; i += 1) {
    const char = plain[i];
    if (char === ' ') { word += 1; continue; }
    if ('\u06de\u06e9'.includes(char)) continue;
    const last = letters.at(-1);
    // A hamza drawn above a tatweel or a letter is a letter of its own.
    if (char === '\u0654' || char === '\u0655') {
      letters.push({ letter: 'ء', marks: '', at: i, end: i + 1, word });
      continue;
    }
    if (COMBINING.test(char) && last && last.word === word) {
      last.marks += char;
      last.end = i + 1;
      continue;
    }
    if (char === '\u0640') { letters.push({ letter: 'ـ', marks: '', at: i, end: i + 1, word }); continue; }
    letters.push({ letter: char, marks: '', at: i, end: i + 1, word });
  }
  // A tatweel only carries the mark above it.
  return letters.filter((l) => l.letter !== 'ـ' || l.marks);
}

const has = (l, set) => [...l.marks].some((mark) => set.includes(mark));
const voweled = (l) => has(l, VOWELS + TANWEEN + SHADDA);
// Before a ب the second vowel sign of tanween is written as a small meem.
const tanweenOn = (l) => has(l, TANWEEN) || (has(l, '\u06e2\u06ed') && has(l, VOWELS));
const isHamza = (l) => Boolean(l) && (HAMZAS.includes(l.letter));
const nameOf = (l) => (isHamza(l) ? 'ء' : letterName(l.letter));
// Letters on the page that no one says when reading on: the alif that carries a fathatan, the alif
// after a plural waw, and anything under the small circle.
const unsaid = (l, i, all) => {
  if (l.letter === 'ا' && !l.marks.replace(/[\u06d6-\u06dc\u200c]/g, '') && all[i - 1] && tanweenOn(all[i - 1])) return true;
  if (l.letter === 'ى' && all[i - 1] && has(all[i - 1], '\u064b')) return true;
  if (l.letter === 'ا' && has(l, SUKUN)) return true;
  return has(l, '\u06df');
};
const nextSaid = (all, i) => {
  let j = i + 1;
  while (j < all.length && unsaid(all[j], j, all)) j += 1;
  return all[j];
};

/**
 * Every place in an ayah where a rule falls: { rule, letter, at, end, word }. `letter` is the one that
 * sets the rule off (the ب of iqlab), `at` and `end` where in the text the rule's own letter stands.
 */
export function findRules(plain) {
  const all = lettersOf(plain);
  const found = [];
  const add = (rule, l, cause, more = {}) => found.push({ rule, letter: cause ? nameOf(cause) : null, at: l.at, end: l.end, word: l.word, toWord: cause?.word ?? l.word, ...more });
  all.forEach((l, i) => {
    const next = nextSaid(all, i);
    const lastLetter = !all.slice(i + 1).some((x, j) => !unsaid(x, i + 1 + j, all));

    // Noon with no vowel, and tanween.
    const tanween = tanweenOn(l);
    if ((l.letter === 'ن' && !voweled(l)) || tanween) {
      if (next && !(l.marks.includes('\u06dc'))) {
        const name = nameOf(next);
        const sameWord = next.word === l.word;
        // A connecting hamza after tanween gives the noon a vowel, so none of the four rules apply.
        if (next.letter !== 'ٱ') {
          if (LETTERS.izhar.includes(name)) add('izhar', l, next, { tanween });
          else if (name === 'ب') add('iqlab', l, next, { tanween });
          else if (LETTERS.ikhfa.includes(name)) add('ikhfa', l, next, { tanween });
          else if (!sameWord && LETTERS.idghamGhunnah.includes(name)) add('idgham-ghunnah', l, next, { tanween });
          else if (!sameWord && LETTERS.idghamNone.includes(name)) add('idgham-no-ghunnah', l, next, { tanween });
        }
      }
    }
    // Meem with no vowel. A lone meem in the opening letters is read by its name, so it is left out.
    if (l.letter === 'م' && !voweled(l) && !l.marks.includes(MADDAH) && next && next.letter !== 'ٱ') {
      const name = nameOf(next);
      if (name === 'ب') add('ikhfa-shafawi', l, next);
      else if (name === 'م') add('idgham-shafawi', l, next);
      else add('izhar-shafawi', l, next);
    }
    if ('نم'.includes(l.letter) && has(l, SHADDA)) add('ghunnah', l, l);

    // Qalqalah: no vowel, or the last letter of the ayah, where the reader stops.
    if (LETTERS.qalqalah.includes(l.letter)) {
      if (has(l, SUKUN)) add('qalqalah', l, l);
      else if (lastLetter && !has(l, '\u064b')) add('qalqalah', l, l, { stop: true });
    }

    // Long sounds.
    const before = all[i - 1];
    const smallLong = '\u06e5\u06e6';
    const long = (l.letter === 'ا' && !voweled(l) && !has(l, SUKUN) && before && has(before, '\u064e'))
      || l.marks.includes(SMALL_ALEF)
      || (l.letter === 'و' && !voweled(l) && !has(l, SUKUN) && before && has(before, '\u064f'))
      || ('ىي\u06e7'.includes(l.letter) && !voweled(l) && !has(l, SUKUN) && before && has(before, '\u0650'))
      || smallLong.includes(l.letter) || has(l, smallLong) || has(l, '\u06e7');
    // His or its, -hu and -hi: the long sound is only there when reading on.
    const dropped = lastLetter && has(l, smallLong);
    if (long && !dropped && !unsaid(l, i, all)) {
      const small = has(l, '\u06e7') || (l.marks.includes(SMALL_ALEF) && l.letter !== 'ى') || l.letter === '\u06e7' || smallLong.includes(l.letter) || has(l, smallLong);
      // يا and ها joined in writing to the word they call or point to, as in 109:1: one word on the page, two in
      // most tajweed books. A teacher is asked about it, so until then no lesson and no question uses one.
      const joined = next && isHamza(next) && next.word === l.word && 'يه'.includes(before?.letter) && l.letter === 'ـ' && [undefined, 'و', 'أ'].includes(all[i - 2]?.word === l.word ? all[i - 2].letter : undefined);
      if (joined) add('madd-joined', l, next, { small });
      else if (next && isHamza(next)) add(next.word === l.word ? 'madd-connected' : 'madd-separated', l, next, { small });
      else if (next && next.word === l.word && l.marks.includes(MADDAH) && (has(next, SHADDA) || has(next, SUKUN))) add('madd-necessary', l, next, { small });
      else if (next && next.word === l.word && isLast(all, i + 1) && !has(next, '\u064b')) add('madd-stopping', l, next, { small });
      else add('madd-natural', l, null, { small });
    }
    // و or ي with a sukun after a fatha, one letter before the stop: khawf, bayt.
    if ('وي'.includes(l.letter) && has(l, SUKUN) && before && has(before, '\u064e') && next && next.word === l.word && isLast(all, i + 1) && !has(next, '\u064b')) {
      add('madd-stopping', l, next, { soft: true });
    }
    // The opening letters whose names have a long sound in the middle and end without a vowel.
    if (l.marks.includes(MADDAH) && 'لمصسنقكع'.includes(l.letter) && !voweled(l)) add('madd-necessary', l, null, { opening: true });

    // The connecting hamza, silent because something is read before it.
    if (l.letter === 'ٱ' && i > 0) add('hamzat-wasl', l, null);
    if (l.letter === 'ل' && before?.letter === 'ٱ' && !l.marks && next && has(next, SHADDA) && LETTERS.sun.includes(nameOf(next))) add(/^ٱللَّه/.test(plain.slice(before.at)) ? 'name-of-allah' : 'sun-lam', l, next);
    if (l.letter === 'ل' && before?.letter === 'ٱ' && has(l, SUKUN)) add('moon-lam', l, next);
    if (l.letter === 'ا' && has(l, SUKUN)) add('silent', l, null);
    if (l.letter === 'و' && has(l, SUKUN) && before?.letter === 'أ' && has(before, '\u064f')) add('silent', l, null);

    // Two different letters side by side, the first with no vowel at all marked on it.
    if (next && !l.marks.replace(/[\u06d6-\u06dc\u200c]/g, '') && has(next, SHADDA)) {
      const pair = nameOf(l) + nameOf(next);
      if (['دت', 'تد', 'تط', 'ذظ', 'ثذ', 'بم'].includes(pair)) add('merge-same-place', l, next);
      if (['لر', 'قك'].includes(pair) && before?.letter !== 'ٱ') add('merge-near', l, next);
    }
  });
  return found;
}

const isLast = (all, i) => i < all.length && !all.slice(i + 1).some((x, j) => !unsaid(x, i + 1 + j, all));

/** Splits the site's markup into plain text and the coloured stretches in it. */
export function readMarkup(markup) {
  const clean = markup.replace(/<span class=end>.*?<\/span>/g, '').trim();
  let plain = '';
  const spans = [];
  const open = [];
  for (const part of clean.split(/(<[^>]+>)/)) {
    if (part.startsWith('<tajweed')) open.push({ cls: /class=([a-z_]+)/.exec(part)[1], at: plain.length });
    else if (part === '</tajweed>') spans.push({ ...open.pop(), end: plain.length });
    else plain += part;
  }
  return { plain, spans };
}

// Which lesson a class of the markup belongs to. madda_obligatory holds two lessons.
export const CLASS_OF = {
  ghunnah: 'ghunnah',
  'idgham-ghunnah': 'idgham_ghunnah',
  'idgham-no-ghunnah': 'idgham_wo_ghunnah',
  ikhfa: 'ikhafa',
  iqlab: 'iqlab',
  'ikhfa-shafawi': 'ikhafa_shafawi',
  'idgham-shafawi': 'idgham_shafawi',
  'merge-same-place': 'idgham_mutajanisayn',
  'merge-near': 'idgham_mutaqaribayn',
  qalqalah: 'qalaqah',
  'madd-natural': 'madda_normal',
  'madd-connected': 'madda_obligatory',
  'madd-separated': 'madda_obligatory',
  'madd-joined': 'madda_obligatory',
  'madd-necessary': 'madda_necessary',
  'madd-stopping': 'madda_permissible',
  'hamzat-wasl': 'ham_wasl',
  'sun-lam': 'laam_shamsiyah',
  silent: 'slnt',
};

/** The coloured stretch that a found rule stands in, when the markup agrees about it. */
export const agreeing = (hit, spans) => spans.find((span) => span.cls === CLASS_OF[hit.rule] && span.at < hit.end && span.end > hit.at);
