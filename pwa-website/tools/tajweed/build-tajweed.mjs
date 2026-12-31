// Builds data/others/tajweed/guide.json, and with --review the list a tajweed teacher checks.
//
//   node pwa-website/tools/tajweed/build-tajweed.mjs [--check] [--review <folder>]
//
// The words come from lessons.mjs. The Quran in it is copied from data/quran by reference, never typed, and an
// example is only accepted where two independent readings agree: the site's own colouring, and rules.mjs, which
// works from the letters alone. The build stops on the first example where they don't.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ABOUT, BASICS, COLOURS, LESSONS, SHOWCASE, SOURCES } from './lessons.mjs';
import { CLASS_OF, LETTERS, agreeing, findRules, readMarkup } from './rules.mjs';

const root = new URL('../../', import.meta.url);
const OUT = new URL('data/others/tajweed/guide.json', root);
const quran = new Map();
const surah = (number) => {
  if (!quran.has(number)) quran.set(number, JSON.parse(readFileSync(new URL(`data/quran/surah-${number}.json`, root), 'utf8')));
  return quran.get(number);
};
const fail = (message) => { throw new Error(`tajweed guide: ${message}`); };

const UNSURE = /[\u0672\u06d6-\u06dc]/;   // left out of examples picked by the script: odd shapes in some fonts, and pauses

const read = new Map();
/** One ayah: its text, its coloured stretches, and each rule found in it with the colour that agrees. */
function ayahAt(s, a) {
  const key = `${s}:${a}`;
  if (!read.has(key)) {
    const verse = surah(s).ayahs[a - 1] ?? fail(`there is no ayah ${key}`);
    const { plain, spans } = readMarkup(verse.tj);
    const hits = findRules(plain).map((hit) => ({ ...hit, span: CLASS_OF[hit.rule] ? agreeing(hit, spans) : null }));
    const starts = [0];
    for (let i = 0; i < plain.length; i += 1) if (plain[i] === ' ') starts.push(i + 1);
    read.set(key, { key, s, a, plain, spans, hits, words: plain.split(' '), starts, en: verse.en });
  }
  return read.get(key);
}
const confirmed = (hit) => !CLASS_OF[hit.rule] || Boolean(hit.span);

/** An example: the words a rule falls in, cut into [plain, coloured, plain, ...]. */
function exampleFrom(ayah, hit) {
  const same = ayah.hits.filter((other) => other.rule === hit.rule && other.word === hit.word && confirmed(other));
  // The connecting alif is silent because of what comes before it, so that is shown too.
  const from = hit.rule === 'hamzat-wasl' && hit.at === ayah.starts[hit.word] ? hit.word - 1 : hit.word;
  const to = Math.max(...same.map((other) => other.toWord));
  const begin = ayah.starts[from];
  const end = ayah.starts[to] + ayah.words[to].length;
  // Where the reader colours, take exactly the letters it colours. A clear noon or meem has no colour, so there
  // it is the letter itself.
  const marks = same.map((other) => (other.span ? [Math.max(begin, other.span.at), Math.min(end, other.span.end)] : [other.at, other.end]))
    .sort((x, y) => x[0] - y[0]);
  const parts = [];
  let at = begin;
  for (const [x, stop] of marks) {
    if (x < at) continue;
    // The wavy line belongs to the long letter under it.
    const y = ayah.plain[stop] === '\u0653' ? stop + 1 : stop;
    parts.push(ayah.plain.slice(at, x), ayah.plain.slice(x, y));
    at = y;
  }
  parts.push(ayah.plain.slice(at, end));
  const joined = parts.join('');
  if (joined !== ayah.words.slice(from, to + 1).join(' ')) fail(`${ayah.key} was not copied whole`);
  const last = marks.at(-1)[1] >= end - 1;
  const wholeWord = from === to && !last && !hit.stop && !['hamzat-wasl', 'madd-stopping', 'silent'].includes(hit.rule);
  const { nameSimple } = surah(ayah.s);
  return {
    k: ayah.key, n: nameSimple, w: hit.word + 1, p: parts, r: hit.rule,
    ...(hit.letter ? { l: hit.letter } : {}),
    ...(hit.tanween ? { t: 1 } : {}),
    ...(hit.stop || hit.rule === 'madd-stopping' ? { z: 1 } : {}),
    ...(wholeWord ? { h: 1 } : {}),
  };
}

const examples = [];
const known = new Map();
function keep(example) {
  const key = `${example.k}#${example.w}/${example.r}`;
  if (!known.has(key)) { known.set(key, examples.length); examples.push(example); }
  return known.get(key);
}

/** `96:15#5`: the first word where the rule starts. */
function byReference(reference, rules) {
  const [, s, a, word] = /^(\d+):(\d+)#(\d+)$/.exec(reference) ?? fail(`"${reference}" is not a reference`);
  const ayah = ayahAt(Number(s), Number(a));
  const hit = ayah.hits.find((candidate) => rules.includes(candidate.rule) && candidate.word === Number(word) - 1);
  if (!hit) fail(`${reference} does not show ${rules.join(' or ')}: ${ayah.words.map((w, i) => `${i + 1} ${w}`).join(' | ')}`);
  if (!confirmed(hit)) fail(`${reference}: the site's colouring does not agree about ${hit.rule}`);
  return keep(exampleFrom(ayah, hit));
}

const everyAyah = () => {
  const list = [];
  for (let s = 1; s <= 114; s += 1) for (const { n } of surah(s).ayahs) list.push(ayahAt(s, n));
  return list;
};
// Short, and from the surahs most people know, first.
const effort = (ayah) => ayah.words.length * 2 + (ayah.s === 1 || ayah.s >= 93 ? 0 : ayah.s >= 78 ? 8 : ayah.s >= 67 ? 25 : 60);
const familiar = everyAyah().sort((x, y) => effort(x) - effort(y) || x.s - y.s || x.a - y.a);

/** One example for each letter that sets a rule off. */
function byLetter(rule, set) {
  return Object.fromEntries([...set].map((letter) => {
    for (const strict of [true, false]) {
      for (const ayah of familiar) {
        const hit = ayah.hits.find((candidate) => candidate.rule === rule && candidate.letter === letter && confirmed(candidate));
        if (!hit) continue;
        const text = ayah.words.slice(hit.word, hit.toWord + 1).join(' ');
        if (strict && UNSURE.test(text)) continue;
        return [letter, keep(exampleFrom(ayah, hit))];
      }
    }
    return fail(`no example of ${rule} with ${letter}`);
  }));
}

// "Find the letters": a short ayah where the rule falls inside single words, and where both readings find it in
// exactly the same words. Then a tap is right or wrong, with nothing in between.
const FIND = ['ghunnah', 'qalqalah', 'madd-connected', 'sun-lam', 'madd-necessary', 'ikhfa'];
function findable(rule) {
  const list = [];
  for (const ayah of familiar) {
    if (list.length === 10) break;
    if (ayah.words.length < 3 || ayah.words.length > 9 || UNSURE.test(ayah.plain) || /[\u06de\u06e9]/.test(ayah.plain)) continue;
    const mine = ayah.hits.filter((hit) => hit.rule === rule);
    if (!mine.length || mine.length > 3 || mine.some((hit) => hit.word !== hit.toWord || !confirmed(hit))) continue;
    if (ayah.hits.some((hit) => hit.rule === 'name-of-allah') && rule === 'sun-lam') continue;
    const coloured = ayah.spans.filter((span) => span.cls === CLASS_OF[rule]);
    if (coloured.some((span) => !mine.some((hit) => hit.span === span))) continue;
    const words = [...new Set(mine.map((hit) => hit.word))];
    if (words.length === ayah.words.length) continue;
    list.push({ k: ayah.key, n: surah(ayah.s).nameSimple, m: colouredText(ayah), f: words, r: rule, ...(mine.some((hit) => hit.stop) ? { z: 1 } : {}) });
  }
  return list;
}

const lessonOf = (rule) => LESSONS.findIndex((lesson) => lesson.rules.includes(rule));
/** The whole ayah as [text, lesson, text, lesson, ...]: 0 for no colour, or the lesson's place counted from 1. */
function colouredText(ayah) {
  const flat = [];
  let at = 0;
  const outer = ayah.spans.filter((span) => !ayah.spans.some((other) => other !== span && other.at <= span.at && other.end >= span.end))
    .sort((x, y) => x.at - y.at);
  for (const span of outer) {
    if (span.at > at) flat.push(ayah.plain.slice(at, span.at), 0);
    flat.push(ayah.plain.slice(span.at, span.end), lessonOf(ayah.hits.find((hit) => hit.span === span)?.rule) + 1);
    at = span.end;
  }
  if (at < ayah.plain.length) flat.push(ayah.plain.slice(at), 0);
  return flat;
}

const sourceOf = ({ s, part, url }) => ({ t: part ? `${SOURCES[s].name}: ${part}` : SOURCES[s].name, u: url ?? SOURCES[s].url });

const TABLES = {
  izhar: 'izhar', 'idgham-with-ghunnah': 'idghamGhunnah', 'idgham-without-ghunnah': 'idghamNone', ikhfa: 'ikhfa', qalqalah: 'qalqalah', 'sun-letters': 'sun',
};

const lessons = LESSONS.map((lesson) => {
  const { rules, letters, pairs, more, examples: wanted, sources, ...words } = lesson;
  const table = LETTERS[TABLES[lesson.id]];
  if (table && [...table].sort().join('') !== [...letters.set].sort().join('')) fail(`${lesson.id}: the letters differ from rules.mjs`);
  return {
    ...words,
    rules,
    cls: [...new Set(rules.map((rule) => CLASS_OF[rule]).filter(Boolean))],
    ...(letters ? { letters: { title: letters.title, by: byLetter(rules[0], letters.set) } } : {}),
    ...(pairs ? { pairs: pairs.map((reference) => byReference(reference, rules)) } : {}),
    ...(more ? { more: { title: more.title, text: more.text, by: byLetter(more.rule, more.set) } } : {}),
    ex: wanted.map((reference) => byReference(reference, rules)),
    src: sources.map(sourceOf),
  };
});
const { sources: basicsSources, ...basics } = BASICS;

const guide = {
  format: 1,
  // Turned to true when a tajweed teacher has been through the review list.
  checked: false,
  colours: COLOURS,
  lessons,
  ex: examples,
  show: SHOWCASE.map((reference) => {
    const ayah = ayahAt(...reference.split(':').map(Number));
    return { k: ayah.key, n: surah(ayah.s).nameSimple, m: colouredText(ayah), en: ayah.en };
  }),
  find: FIND.flatMap(findable),
  basics: { ...basics, src: basicsSources.map(sourceOf) },
  about: ABOUT,
};

const json = `${JSON.stringify(guide)}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8') !== json) fail('data/others/tajweed/guide.json is out of date. Run node pwa-website/tools/tajweed/build-tajweed.mjs');
  console.log('The tajweed guide is up to date.');
} else {
  mkdirSync(new URL('.', OUT), { recursive: true });
  writeFileSync(OUT, json);
  console.log(`${fileURLToPath(OUT)}: ${lessons.length} lessons, ${examples.length} examples, ${guide.find.length} ayahs to search, ${json.length} bytes`);
}

const review = process.argv.indexOf('--review');
if (review > 0) (await import('./review.mjs')).writeReview(guide, process.argv[review + 1]);
