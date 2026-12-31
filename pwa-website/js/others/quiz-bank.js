// Choosing questions. No DOM and no storage in here, so the same code can run in the app, in a test
// or in a Worker. The question format is described in tools/quiz/questions.mjs and build-quiz.mjs.

export const DAILY_COUNT = 5;

/** A small repeatable random source: the same seed always gives the same numbers. */
export function randomFrom(seed) {
  let state = 2166136261;
  for (const char of String(seed)) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(items, seed = Math.random()) {
  const random = randomFrom(seed);
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** What kind of clue a question gives, so a set does not turn into ten of the same thing. */
export function kindOf(question) {
  if (question.audio) return 'listen';
  if (question.image) return 'picture';
  if (question.arabic) return 'ayah';
  if (/^What does the surah name/.test(question.prompt)) return 'meaning';
  return 'text';
}

/** One from each group in turn: topic by topic, or clue by clue. */
function interleave(questions, groupOf, seed) {
  const groups = new Map();
  for (const question of questions) {
    const key = groupOf(question);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(question);
  }
  const queues = shuffled([...groups.values()], seed);
  const result = [];
  while (queues.some((queue) => queue.length)) for (const queue of queues) if (queue.length) result.push(queue.shift());
  return result;
}

/**
 * Picks a set of questions.
 *   topic    one topic id, or leave out for a mix of all of them
 *   age      an age id, or leave out for any age
 *   filter   an extra test a question has to pass
 *   history  { id: { right, wrong, last } }: questions not seen yet come first, then the ones missed
 */
export function selectQuestions(bank, { topic, age, count = 10, seed = Math.random(), filter = () => true, history = {} } = {}) {
  const pool = bank.questions.filter((q) => (!topic || q.topic === topic) && (!age || q.ages.includes(age)) && filter(q));
  const rank = (q) => (!history[q.id] ? 0 : history[q.id].last === 0 ? 1 : 2);
  const mixed = interleave(shuffled(pool, seed), topic ? kindOf : (q) => q.topic, seed);
  return mixed
    .map((question, order) => ({ question, order }))
    .sort((a, b) => rank(a.question) - rank(b.question) || a.order - b.order)
    .slice(0, count)
    .map(({ question }) => question);
}

/** The options in the order to show them. Little ones get three to choose from rather than four. */
export function displayOptions(question, { seed = Math.random(), most = 4 } = {}) {
  if (question.options.length === 2) return question.options;
  const right = question.options.find((o) => o.id === question.answer);
  const wrong = question.options.filter((o) => o !== right).slice(0, most - 1);
  return shuffled([right, ...wrong], seed);
}

/** 2026-12-31 for the reader's own day, not the day in London. */
export function dayKey(date = new Date()) {
  const two = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function dayNumber(key) {
  const [year, month, day] = key.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / 86400000);
}

/**
 * The five questions of a day: the same for everyone of that age, from five different topics, and
 * none repeated until the whole run has been used. Listening questions are left out, so the daily
 * quiz can be done with the sound off.
 */
export function dailyQuestions(bank, age, key = dayKey()) {
  const seed = `daily-${age}`;
  const perTopic = 25;
  const taken = new Map();
  const pool = shuffled(bank.questions.filter((q) => q.ages.includes(age) && !q.audio), seed).filter((q) => {
    const n = taken.get(q.topic) ?? 0;
    taken.set(q.topic, n + 1);
    return n < perTopic;
  });
  // Each day takes one question from the five topics with the most left, which spreads the big topics
  // over the whole run and never leaves a day short of five. Then the days are shuffled.
  const topics = new Map();
  for (const question of pool) topics.set(question.topic, [...(topics.get(question.topic) ?? []), question]);
  const days = [];
  for (;;) {
    const fullest = [...topics.values()].filter((left) => left.length).sort((a, b) => b.length - a.length).slice(0, DAILY_COUNT);
    if (fullest.length < DAILY_COUNT) break;
    days.push(shuffled(fullest.map((left) => left.pop()), `${seed}-${days.length}`));
  }
  return shuffled(days, seed)[dayNumber(key) % days.length];
}

/** How many days in a row end today, or yesterday if today is still to come. */
export function streakOf(daily, today = dayKey()) {
  const played = new Set(Object.keys(daily).map(dayNumber));
  let day = dayNumber(today);
  if (!played.has(day)) day -= 1;
  let streak = 0;
  while (played.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}

/** Pairs for the matching game: a surah and what its name means. */
export function pairsFor(bank, age, count, seed = Math.random()) {
  const pool = bank.questions.filter((q) => kindOf(q) === 'meaning' && q.ages.includes(age));
  return shuffled(pool, seed).slice(0, count).map((q) => ({
    id: q.id,
    left: q.prompt.match(/“(.+?)”/)[1],
    right: q.options.find((o) => o.id === q.answer).text,
  }));
}
