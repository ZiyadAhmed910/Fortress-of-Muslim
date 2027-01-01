// What the How to pray screens (how-to-pray.js) and its search pages (edge/others/how-to-pray.js) both
// read out of the data. Nothing here may touch the page, because the second runs in a Worker.

/** The step ids of a whole prayer, rak‘ah by rak‘ah. The second and third steps are the standing up. */
export function prayerPlan(rakahs) {
  const bow = ['ruku', 'rise', 'sujud', 'between', 'sujud2'];
  return Array.from({ length: rakahs }, (_, index) => {
    const rakah = index + 1;
    const steps = rakah === 1 ? ['intention', 'takbir', 'opening', 'fatihah'] : [rakah === 2 ? 'second' : 'third', 'fatihah'];
    if (rakah <= 2) steps.push('surah');
    steps.push(...bow);
    if (rakah === rakahs) steps.push('last', 'refuge', 'salam');
    else if (rakah === 2) steps.push('tashahhud');
    return { rakah, steps };
  });
}

/** Whether one rak‘ah of a prayer is recited aloud. */
export const isAloud = (prayer, rakah) => rakah <= prayer.aloud;

/**
 * One of the five prayers from the intention to the salam, and the words said after it: every step of the
 * plan above in turn, each knowing its rak‘ah and its own address below the guide. What a step tells
 * someone reading the steps on their own, such as to pray a whole rak‘ah before the next one, is left out.
 */
export function prayerWalk(guide, prayer) {
  const byId = new Map(guide.prayer.map((step) => [step.id, step]));
  const at = (rakah, step) => ({ ...step, rakah, address: `times/${prayer.id}/${rakah}/${step.id}` });
  const inPlan = (rakah, step) => {
    const recited = isAloud(prayer, rakah) ? 'Recite aloud in this rak‘ah.' : 'Recite quietly in this rak‘ah.';
    if (step.id === 'fatihah' || step.id === 'surah') return { ...step, note: recited };
    // Its note is for Fajr, which has no middle sitting.
    if (step.id === 'tashahhud') return { ...step, note: '' };
    if (step.id === 'second') return { ...step, do: step.do.slice(0, 2) };
    if (step.id === 'third') {
      return { ...step, title: `Stand for the ${rakah === 3 ? 'third' : 'fourth'} rak‘ah`, do: [byId.get('second').do[0], step.do[1]] };
    }
    if (step.id === 'sujud2') return { ...step, do: [step.do[0], `That completes rak‘ah ${rakah} of ${prayer.rakahs}.`] };
    // Said for someone reading the steps alone: a plan already knows which sitting is the last.
    if (step.id === 'tashahhud') return { ...step, note: undefined };
    return step;
  };
  const walk = prayerPlan(prayer.rakahs).flatMap(({ rakah, steps }) => steps.map((id) => at(rakah, inPlan(rakah, byId.get(id)))));
  return [...walk, { ...at(prayer.rakahs, byId.get('after')), isAfter: true }];
}

/**
 * How to read a short surah in Latin letters, one line for each ayah with the Bismillah first, from the
 * three the app's duas already have. Null for any other: the app has no such text for it.
 */
export function surahReading(entries, number, ayahs) {
  const segments = entries.find((entry) => entry.uid === 'dua-025')?.parts?.[4] ?? [];
  const start = segments.findIndex((segment) => segment.kind === 'heading' && segment.text.endsWith(`(${number})`));
  if (start < 0) return null;
  const lines = segments.slice(start).find((segment) => segment.kind === 'transliteration')?.text.match(/[^.]+\./g)?.map((line) => line.trim());
  return lines?.length === ayahs + 1 ? lines : null;
}

/**
 * The words of one reading, by kind, from the app's own dua data (docs/dua-data.md). A step says
 * itself how often to say its words; a reading with several blocks says it between them, and has them one
 * by one in `pieces` too.
 */
export function duaWords(entries, uid, part) {
  const segments = entries.find((entry) => entry.uid === uid)?.parts?.[part - 1];
  if (!segments) return null;
  const pick = (kind) => segments.filter((segment) => segment.kind === kind).map((segment) => segment.text).join('\n');
  const meaning = segments.filter((segment) => segment.kind === 'arabic').length > 1
    ? segments.map((segment, index) => {
      if (segment.kind === 'context' && index) return segment.text;
      if (segment.kind !== 'translation') return '';
      const count = segments.slice(0, index).findLast((earlier) => earlier.kind === 'arabic' || earlier.kind === 'count');
      return count.kind === 'count' ? `${segment.text} (${count.text})` : segment.text;
    }).filter(Boolean).join('\n')
    : pick('translation');
  const pieces = [];
  let lead = '';
  for (const { kind, text } of segments) {
    if (kind === 'arabic') pieces.push({ arabic: text, label: lead });
    lead = kind === 'context' ? text : '';
    const piece = pieces.at(-1) ?? {};
    if (kind === 'count') piece.times = text;
    if (kind === 'transliteration') piece.transliteration = text;
    if (kind === 'translation') piece.meaning = text;
  }
  return { arabic: pick('arabic'), transliteration: pick('transliteration'), meaning, pieces };
}
