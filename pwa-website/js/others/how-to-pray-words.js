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

// The dua texts carry how often to say them, "(three times in Arabic)". The step says that itself.
const withoutCount = (text) => text
  .replace(/\s*\((?:This is said )?three times[^)]*\)\.?/gi, '')
  .replace(/\s*\(ثلاث مرات\)/g, '')
  .trim();

/** The words of one reading, by kind, from the app's own dua data. */
export function duaWords(entries, uid, part) {
  const segments = entries.find((entry) => entry.uid === uid)?.parts?.[part - 1];
  if (!segments) return null;
  const pick = (kind) => withoutCount(segments.filter((segment) => segment.kind === kind).map((segment) => segment.text).join('\n'));
  return { arabic: pick('arabic'), transliteration: pick('transliteration'), meaning: pick('translation') };
}
