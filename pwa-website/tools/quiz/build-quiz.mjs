// Builds data/others/quiz from tools/quiz/questions.mjs plus questions generated from the
// Quran data, and refuses to write anything it cannot stand behind.
//
//   node pwa-website/tools/quiz/build-quiz.mjs                 writes data/others/quiz/
//   node pwa-website/tools/quiz/build-quiz.mjs --review FILE   also writes the checker's list
//
// The questions go out twice: whole, in questions.json, for the class quiz and the pages search engines
// read; and in the parts the app opens, play.json (what is asked) and answers/<topic>.json (why, and
// where from), so that opening the quiz stays light.
//
// For every ayah a question cites, the words the question relies on must be in the translation this
// repository ships, so a mistyped reference fails the build instead of teaching something wrong.
// `checked` stays false until a knowledgeable person has read the question: see CHECKED below.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AGES, PICTURE_ALT, QUESTIONS, TOPICS } from './questions.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const VERSION = '2026-12-31';

// Ids a knowledgeable person has checked and approved. Empty until that review happens.
const CHECKED = new Set([]);

const index = read('data/quran/index.json').surahs;
const duas = read('data/duas.json').entries;
const events = read('data/hijri-events.json').events;
const surahCache = new Map();
const surah = (n) => {
  if (!surahCache.has(n)) surahCache.set(n, read(`data/quran/surah-${n}.json`));
  return surahCache.get(n);
};
const ayah = (s, a) => surah(s).ayahs[a - 1];
const problems = [];
const fail = (id, why) => problems.push(`${id}: ${why}`);

// This app's own page for a hadith, found by its number in the sitemap. Where a number covers several
// narrations (8a, 8b), the page shows one of them, which may not be the one meant, so those are named
// without a link. The ones listed here were read and do hold what the question relies on.
const SAME_NARRATION = new Set(['muslim 613a']);
// Preserve the exact edition and suffix of references without a unique local page.
const external = new Set(['muslim 8a', 'muslim 54a', 'muslim 162a', 'muslim 1218a', 'abudawud 2356']);
const sitemaps = new Map();
function hadithPage(collection, number) {
  if (external.has(`${collection} ${number}`)) return `https://sunnah.com/${collection}:${number}`;
  const file = join(root, `sitemap-hadith-${collection}.xml`);
  if (!existsSync(file) || (/[a-z]$/.test(number) && !SAME_NARRATION.has(`${collection} ${number}`))) return null;
  if (!sitemaps.has(collection)) sitemaps.set(collection, readFileSync(file, 'utf8'));
  return new RegExp(`/${collection}/book[^/<]+/${number.replace(/[a-z]$/, '')}(?=<)`).exec(sitemaps.get(collection))?.[0] ?? null;
}

function source(text, id) {
  const [ref, need = ''] = text.split(' | ');
  const [kind, ...rest] = ref.trim().split(' ');
  const where = rest.join(' ');
  const words = need.split(';').map((w) => w.trim()).filter(Boolean);
  if (kind === 'Q') {
    const [s, a] = where.split(':').map(Number);
    const verse = ayah(s, a);
    if (!verse) fail(id, `no ayah ${where}`);
    if (!words.length) fail(id, `Quran ${where} cites no words to check`);
    for (const word of words) if (!verse?.en.includes(word)) fail(id, `Quran ${where} does not contain "${word}": ${verse?.en}`);
    return { label: `Quran ${where}`, kind: 'quran', url: `/quran/${s}/${a}` };
  }
  if (kind === 'H') {
    const entry = duas[Number(where) - 1];
    const text = JSON.stringify(entry ?? '');
    for (const word of words) if (!text.toLowerCase().includes(word.toLowerCase())) fail(id, `dua chapter ${where} does not contain "${word}"`);
    return { label: `Hisn al-Muslim, chapter ${where}`, kind: 'dua', url: `/hisn/chapter${where}` };
  }
  const HADITH = { B: ['Sahih al-Bukhari', 'bukhari'], M: ['Sahih Muslim', 'muslim'], T: ['Jami at-Tirmidhi', 'tirmidhi'], AD: ['Sunan Abi Dawud', 'abudawud'] };
  if (HADITH[kind]) {
    if (!/^\d+[a-z]?$/.test(where)) fail(id, `bad hadith number "${where}"`);
    const url = hadithPage(HADITH[kind][1], where);
    return { label: `${HADITH[kind][0]} ${where}`, kind: 'hadith', ...(url ? { url } : {}) };
  }
  if (kind === 'INDEX') return { label: 'List of surahs in this app', kind: 'reference' };
  if (kind === 'JUZ') return { label: 'Juz divisions in this app', kind: 'reference' };
  if (kind === 'HIJRI') {
    const [key, month, day] = rest;
    const event = events.find((e) => e.key === key);
    if (!event || event.month !== Number(month) || event.day !== Number(day)) fail(id, `Hijri calendar does not have ${where}`);
    return { label: 'Islamic calendar in this app', kind: 'reference' };
  }
  fail(id, `unknown source "${text}"`);
  return null;
}

const agesOf = (codes) => AGES.filter((age) => codes.includes(age.code)).map((age) => age.id);
const picture = (n) => ({ src: `assets/surah-art/${String(n).padStart(3, '0')}.jpg?v=1`, full: `assets/others/quiz/${String(n).padStart(3, '0')}.svg`, alt: PICTURE_ALT[n] ?? '' });
const pictures = new Set();
const out = [];

function add(topic, number, ages, prompt, options, explain, sources, extras = {}) {
  const id = `${topic}-${String(number).padStart(3, '0')}`;
  const question = { id, topic, ages: agesOf(ages), prompt };
  if (extras.arabic) question.arabic = extras.arabic;
  if (extras.img) {
    if (!PICTURE_ALT[extras.img]) fail(id, `picture ${extras.img} has no description`);
    question.image = picture(extras.img);
    pictures.add(extras.img);
  }
  if (extras.audio) question.audio = extras.audio;
  question.options = options.map((text, i) => ({ id: 'abcd'[i], text }));
  question.answer = 'a';
  question.explain = explain;
  question.sources = sources.map((s) => source(s, id)).filter(Boolean)
    .filter((s, i, all) => all.findIndex((other) => other.label === s.label) === i);
  question.checked = CHECKED.has(id);

  if (!question.ages.length) fail(id, 'no age group');
  if (prompt.length > 120) fail(id, `prompt is ${prompt.length} characters`);
  if (options.length < 2 || options.length > 4) fail(id, 'needs 2 to 4 options');
  if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) fail(id, 'two options are the same');
  if (options.some((o) => o.length > 60)) fail(id, 'an option is too long');
  if (!question.sources.length) fail(id, 'no source');
  if (/[—–]/.test(prompt + options.join('') + explain)) fail(id, 'uses a dash');
  if (!/[.?!…]["”]?$/.test(explain)) fail(id, 'its explanation stops in the middle of a sentence');
  for (const mark of [/ﷺ|peace be upon/, /\(/]) {
    if (mark.test(options[0]) && !options.slice(1).some((o) => mark.test(o))) fail(id, `only the right answer has ${mark}`);
  }
  if (out.some((q) => q.id === id)) fail(id, 'id used twice');
  const says = explain.match(/^(.+?) means (.+?)\./);
  if (says && says[1].replace(/\W/g, '') === says[2].replace(/\W/g, '')) fail(id, 'explains a name with itself');
  out.push(question);
}

for (const topic of TOPICS) for (const [n, ages, prompt, options, explain, sources, extras] of QUESTIONS[topic.id]) add(topic.id, n, ages, prompt, options, explain, sources, extras);

// ---- Generated from the Quran data ---------------------------------------------------------------
// Fixed lists rather than random draws, so ids and wrong answers never shift between builds, and so
// no wrong option can also be right (The Dawn is never offered beside The Daybreak).
// The data types the letters ‘ayn and hamza as a plain '. Written here as in the rest of the quiz.
const name = (n) => index[n - 1].nameSimple.replace(/(^|[\s-])'/g, '$1‘').replace(/'/g, '’');
const meaning = (n) => index[n - 1].nameEnglish.replace(/(^|[\s-])'/g, '$1‘').replace(/'/g, '’');

// 101 to 199: what a surah's name means.
const MEANINGS = [
  [2, 'LJTA', [105, 16, 24]], [13, 'JTA', [91, 57, 68]], [16, 'LJTA', [27, 2, 29]], [17, 'JTA', [18, 62, 44]],
  [18, 'JTA', [24, 30, 68]], [21, 'JTA', [26, 30, 23]], [22, 'JTA', [18, 13, 57]], [24, 'JTA', [91, 53, 18]],
  [27, 'LJTA', [29, 16, 105]], [29, 'LJTA', [27, 2, 105]], [44, 'TA', [13, 46, 24]], [46, 'A', [85, 52, 43]],
  [49, 'TA', [18, 90, 42]], [53, 'JTA', [54, 91, 92]], [54, 'LJTA', [91, 53, 24]], [57, 'JTA', [95, 68, 29]],
  [59, 'A', [48, 42, 94]], [68, 'JTA', [57, 53, 105]], [85, 'TA', [70, 46, 90]], [89, 'JTA', [92, 53, 13]],
  [90, 'TA', [49, 18, 52]], [91, 'LJTA', [54, 53, 92]], [92, 'LJTA', [91, 89, 54]], [94, 'TA', [99, 48, 98]],
  [95, 'JTA', [2, 57, 111]], [98, 'A', [97, 94, 43]], [99, 'JTA', [13, 92, 105]], [105, 'LJTA', [2, 16, 27]],
  [107, 'TA', [48, 97, 68]], [108, 'TA', [94, 112, 98]], [111, 'TA', [95, 57, 68]],
];
for (const [n, ages, wrong] of MEANINGS) {
  add('surahs', 100 + n, ages, `What does the surah name “${name(n)}” mean?`, [meaning(n), ...wrong.map(meaning)],
    `${name(n)} is surah ${n}. It has ${index[n - 1].ayahCount} ayahs.`, ['INDEX']);
}

// 301 to 399 (300 + surah): the picture drawn for a surah's name.
const PICTURED = [
  [13, 'JTA', [91, 95, 46]], [16, 'LJTA', [105, 54, 68]], [18, 'JTA', [22, 99, 57]], [24, 'JTA', [13, 95, 46]],
  [46, 'TA', [54, 24, 16]], [51, 'TA', [68, 85, 95]], [53, 'JTA', [91, 57, 18]], [54, 'LJTA', [16, 95, 22]],
  [57, 'JTA', [54, 68, 99]], [68, 'LJTA', [13, 53, 105]], [85, 'TA', [46, 91, 24]], [89, 'JTA', [92, 57, 99]],
  [91, 'LJTA', [92, 54, 68]], [92, 'JTA', [91, 22, 95]], [95, 'JTA', [57, 53, 44]], [99, 'JTA', [24, 54, 91]],
  [113, 'JTA', [92, 13, 46]],
];
for (const [n, ages, wrong] of PICTURED) {
  const label = (x) => `${name(x)} (${meaning(x)})`;
  add('surahs', 300 + n, ages, 'Which surah’s name does this picture show?', [label(n), ...wrong.map(label)],
    `${name(n)} means ${meaning(n)}. It is surah ${n}.`, ['INDEX'], { img: n });
}

// 501 to 614 (500 + surah): the opening ayah in Arabic and English.
const opening = (n) => (n === 1 ? 2 : 1);
const texts = new Map();
for (let s = 1; s <= 114; s += 1) for (const a of surah(s).ayahs) texts.set(a.ar, [...(texts.get(a.ar) ?? []), `${s}:${a.n}`]);
const OPENINGS = [
  [1, 'JTA', [112, 114, 108]], [91, 'JTA', [105, 112, 97]], [97, 'JTA', [103, 106, 110]], [99, 'TA', [101, 110, 81]],
  [102, 'TA', [104, 107, 100]], [103, 'JTA', [97, 105, 109]], [105, 'JTA', [106, 108, 111]], [106, 'TA', [105, 107, 110]],
  [107, 'TA', [102, 104, 109]], [108, 'JTA', [103, 110, 112]], [109, 'JTA', [112, 113, 114]], [110, 'JTA', [108, 111, 107]],
  [112, 'JTA', [109, 113, 114]], [113, 'JTA', [112, 114, 109]], [114, 'JTA', [113, 112, 109]],
];
// An opening ayah often stops in the middle of a sentence. The ayahs that finish it are read with it, or,
// where that is a page long, it says that it goes on. The quiz writes Quran without the mark the
// translation gives it.
const plain = (en) => en.replace(/Qur'an/g, 'Quran').replace(/(\W?)\s+-\s*$/, (_, end) => end || ',').replace(/([^.,;?!"])$/, '$1,');
const closed = (text) => ((text.split('"').length - 1) % 2 ? `${text}"` : text);
function meaningOf(s, from) {
  let text = '';
  for (const { en } of surah(s).ayahs.slice(from - 1)) {
    text = `${text} ${plain(en)}`.trim();
    if (text.length > 280) break;
    if (/[.?!]"?$/.test(text)) return `${text === plain(ayah(s, from).en) ? 'It means' : 'With what follows, it means'}: ${closed(text)}`;
  }
  return `It means: ${closed(plain(ayah(s, from).en).replace(/,$/, '…'))}`;
}
for (const [n, ages, wrong] of OPENINGS) {
  const verse = ayah(n, opening(n));
  const id = `surahs-${500 + n}`;
  if (texts.get(verse.ar).length !== 1) fail(id, `this ayah is found at ${texts.get(verse.ar)}`);
  add('surahs', 500 + n, ages, 'Which surah is this ayah from?', [name(n), ...wrong.map(name)],
    meaningOf(n, opening(n)), [`Q ${n}:${opening(n)} | ${verse.en.slice(0, 8)}`],
    { arabic: { text: verse.ar, ref: `${n}:${opening(n)}` } });
}

// 701 to 814 (700 + surah): hear the opening ayah and name the surah.
const LISTENING = [
  [1, 'LJTA', [112, 114, 105]], [36, 'JTA', [55, 67, 18]], [55, 'JTA', [36, 67, 97]], [67, 'TA', [36, 55, 78]],
  [87, 'TA', [88, 91, 93]], [91, 'JTA', [92, 93, 95]], [93, 'JTA', [91, 103, 89]], [95, 'JTA', [91, 103, 94]],
  [97, 'JTA', [108, 110, 96]], [99, 'JTA', [101, 110, 84]], [102, 'TA', [104, 107, 101]], [103, 'JTA', [95, 93, 108]],
  [105, 'LJTA', [106, 108, 1]], [106, 'JTA', [105, 107, 111]], [107, 'TA', [105, 104, 98]], [108, 'LJTA', [110, 112, 97]],
  [109, 'JTA', [112, 113, 114]], [110, 'JTA', [108, 99, 97]], [111, 'TA', [104, 102, 107]], [112, 'LJTA', [109, 108, 1]],
  [113, 'LJTA', [114, 112, 109]], [114, 'LJTA', [113, 112, 109]],
];
// Two of these are named after a word the ayah itself opens with, which has no other meaning to give.
const NAMED_AFTER = {
  36: 'Ya-Sin is named after the two letters it opens with.',
  106: 'Quraysh is named after the people its first ayah speaks of.',
};
for (const [n, ages, wrong] of LISTENING) {
  const verse = ayah(n, opening(n));
  if (texts.get(verse.ar).length !== 1) fail(`surahs-${700 + n}`, `this ayah is found at ${texts.get(verse.ar)}`);
  add('surahs', 700 + n, ages, 'Listen. Which surah is this ayah from?', [name(n), ...wrong.map(name)],
    `${NAMED_AFTER[n] ?? `${name(n)} means ${meaning(n)}.`} It is surah ${n}.`, [`Q ${n}:${opening(n)} | ${verse.en.slice(0, 6)}`],
    { audio: { surah: n, ayah: opening(n) } });
}

// 901 to 1013 (900 + surah): which surah comes next.
for (const [n, wrong] of [[1, [3, 114, 112]], [93, [92, 95, 97]], [105, [104, 107, 112]], [107, [106, 109, 103]], [109, [108, 111, 114]], [111, [110, 113, 109]], [112, [114, 111, 110]]]) {
  add('surahs', 900 + n, 'JTA', `Which surah comes right after ${name(n)}?`, [name(n + 1), ...wrong.map(name)],
    `${name(n)} is surah ${n} and ${name(n + 1)} is surah ${n + 1}.`, ['INDEX']);
}

// Facts the written questions state about the data itself.
const claim = (id, ok) => { if (!ok) fail(id, 'the Quran data does not support this'); };
claim('quran-001', index.length === 114 && name(1) === 'Al-Fatihah' && name(114) === 'An-Nas');
claim('quran-002', read('data/quran/juz.json').totalJuz === 30);
claim('quran-009', ayah(2, 255).en.includes('Ever-Living'));
claim('surahs-003', Math.max(...index.map((s) => s.ayahCount)) === index[1].ayahCount && index[1].ayahCount === 286);
claim('surahs-004', index[0].ayahCount === 7);
const withoutBismillah = index.filter((s) => s.number !== 1 && surah(s.number).bismillahPre === false).map((s) => s.number);
claim('surahs-005', withoutBismillah.join() === '9');
const byName = [];
for (let s = 1; s <= 114; s += 1) for (const a of surah(s).ayahs) if (/محمد/.test(a.ar.normalize('NFD').replace(/\p{M}/gu, ''))) byName.push(`${s}:${a.n}`);
claim('seerah-015', byName.join() === '3:144,33:40,47:2,48:29');

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const bank = {
  format: 1,
  version: VERSION,
  ages: AGES.map(({ id, name: label, label: years }) => ({ id, name: label, label: years })),
  topics: TOPICS,
  questions: out,
};
const write = (file, value) => writeFileSync(join(root, 'data', 'others', 'quiz', file), `${JSON.stringify(value)}\n`);
mkdirSync(join(root, 'data', 'others', 'quiz', 'answers'), { recursive: true });
write('questions.json', bank);
write('play.json', {
  ...bank,
  checked: out.every((q) => q.checked),
  questions: out.map(({ explain, sources, checked, ...asked }) => asked),
});
for (const topic of TOPICS) {
  write(`answers/${topic.id}.json`, Object.fromEntries(out.filter((q) => q.topic === topic.id).map(({ id, explain, sources }) => [id, { explain, sources }])));
}

// The full-view pictures: the drawings themselves, sharp at any zoom, for the pictures in use.
mkdirSync(join(root, 'assets', 'others', 'quiz'), { recursive: true });
let svgBytes = 0;
for (const n of pictures) {
  // Two decimals is a hundredth of a pixel here; the longer tails only make the file bigger.
  const svg = (await import(`../surah-art/s${n}.mjs`)).default().replace(/(\.\d\d)\d+/g, '$1');
  svgBytes += svg.length;
  writeFileSync(join(root, 'assets', 'others', 'quiz', `${String(n).padStart(3, '0')}.svg`), svg);
}

const counts = TOPICS.map((t) => `${t.id} ${out.filter((q) => q.topic === t.id).length}`).join(', ');
console.log(`${out.length} questions (${counts}); ${AGES.map((a) => `${a.id} ${out.filter((q) => q.ages.includes(a.id)).length}`).join(', ')}; ${pictures.size} pictures, ${Math.round(svgBytes / 1024)}KB of SVG`);

const at = process.argv.indexOf('--review');
if (at > 0) {
  const file = process.argv[at + 1];
  const lines = ['# Quiz questions to check', '', `${out.length} questions, version ${VERSION}. None is marked as checked yet. For each one, please confirm the answer, the wording and the source, and note the id of anything to change. The right answer is in bold.`, ''];
  for (const topic of TOPICS) {
    lines.push(`## ${topic.name}`, '');
    for (const q of out.filter((x) => x.topic === topic.id)) {
      const extra = q.image ? ` [picture: ${q.image.alt}]` : q.audio ? ` [plays ${q.audio.surah}:${q.audio.ayah}]` : q.arabic ? ` [shows ${q.arabic.ref}: ${q.arabic.text}]` : '';
      lines.push(`- [ ] \`${q.id}\` (${q.ages.join(', ')}) ${q.prompt}${extra}`);
      lines.push(`  - ${q.options.map((o) => (o.id === q.answer ? `**${o.text}**` : o.text)).join(' / ')}`);
      lines.push(`  - Shown after: ${q.explain}`);
      lines.push(`  - Source: ${q.sources.map((s) => (s.url ? `[${s.label}](${new URL(s.url, 'https://fortressofmuslim.org')})` : s.label)).join(', ')}`);
    }
    lines.push('');
  }
  writeFileSync(file, lines.join('\n'));
  if (!existsSync(file)) throw new Error('review file was not written');
}
