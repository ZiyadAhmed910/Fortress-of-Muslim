// What a teacher can take from the site into a quiz: its ready questions and the text of the Quran.
// Each file is asked for once, and only when a screen needs it.

const kept = new Map();
function get(path, shape) {
  if (!kept.has(path)) {
    const asked = fetch(path).then((reply) => { if (!reply.ok) throw new Error(path); return reply.json(); }).then(shape);
    asked.catch(() => kept.delete(path));
    kept.set(path, asked);
  }
  return kept.get(path);
}

/** The ready questions by id, once they are here. */
let known = new Map();
export const banked = () => known.size > 0;

const PUT = {
  topic: (q) => q.topic, ask: (q) => q.prompt, right: (q) => q.options.find((o) => o.id === q.answer).text,
  wrong: (q) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text),
  note: (q) => q.explain ?? '', ar: (q) => q.arabic?.text ?? '', ref: (q) => q.arabic?.ref ?? '',
  source: (q) => q.sources?.[0]?.label ?? '', image: (q) => q.image ?? null,
};

/** { topics, list }: every ready question but the ones that need a recitation played. */
export const bank = () => get('/data/others/quiz/questions.json', (file) => {
  const list = file.questions.filter((q) => !q.audio && q.options.length >= 2 && q.options.length <= 5).map((q) => ({ id: q.id, ...Object.fromEntries(Object.entries(PUT).map(([name, from]) => [name, from(q)])) }));
  known = new Map(list.map((q) => [q.id, q]));
  return { topics: file.topics.filter((t) => list.some((q) => q.topic === t.id)).map(({ id, name }) => ({ id, name })), list };
});

/** A question as people see it. One copied unchanged takes its words, source and picture from the site. */
export function shown(x) {
  const site = x.from && known.get(x.from);
  if (!site) return x;
  const { ask, right, wrong, note, ar, ref, source, image } = site;
  return { ...x, kind: 'choice', ask, right, wrong, note, ar, ref, source, image, unsure: null };
}

export const surahs = () => get('/data/quran/index.json', (file) => file.surahs.map((s) => ({ n: s.number, name: s.nameSimple, count: s.ayahCount })));

/** The fully marked text. `ar` in the same file leaves out some marks, so it is not used here. */
export const plain = (tajweed) => tajweed.replace(/<span class=["']?end["']?>[^<]*<\/span>/g, '').replace(/<[^>]*>/g, '').trim();
export const ayahs = (n) => get(`/data/quran/surah-${n}.json`, (file) => file.ayahs.map((a) => ({ n: a.n, ar: plain(a.tj), en: a.en })));
