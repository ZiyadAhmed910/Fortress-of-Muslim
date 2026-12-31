// What the How to pray screens (how-to-pray.js) and its search pages (edge/others/how-to-pray.js) both
// read out of the data. Nothing here may touch the page, because the second runs in a Worker.

/** The step ids of a whole prayer, rak‘ah by rak‘ah. */
export function prayerPlan(rakahs) {
  const bow = ['ruku', 'rise', 'sujud', 'between', 'sujud2'];
  return Array.from({ length: rakahs }, (_, index) => {
    const rakah = index + 1;
    const steps = rakah === 1 ? ['intention', 'takbir', 'opening', 'fatihah'] : ['fatihah'];
    if (rakah <= 2) steps.push('surah');
    steps.push(...bow);
    if (rakah === rakahs) steps.push('last', 'refuge', 'salam');
    else if (rakah === 2) steps.push('tashahhud');
    return { rakah, steps };
  });
}

/**
 * The words of one reading, by kind, from the app's own dua data (docs/dua-data.md). A step says
 * itself how often to say its words; a reading with several blocks says it between them.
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
  return { arabic: pick('arabic'), transliteration: pick('transliteration'), meaning };
}
