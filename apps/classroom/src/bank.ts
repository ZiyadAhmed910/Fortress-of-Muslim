// The questions. They live in this Worker, not in anything a student's phone downloads.
//
// It is the personal quiz's own bank, built by pwa-website/tools/quiz/build-quiz.mjs, so a question
// corrected there is corrected here with the next deploy. Questions whose clue is a recitation are
// left out: a classroom has one speaker and thirty phones.

import type { Question, Settings } from './game';
import bankFile from '../../../pwa-website/data/others/quiz/questions.json';

interface BankQuestion {
  id: string;
  topic: string;
  ages: string[];
  prompt: string;
  arabic?: { text: string; ref?: string };
  image?: { src: string; alt: string };
  audio?: unknown;
  options: { id: string; text: string }[];
  answer: string;
  explain: string;
  sources: { label: string }[];
}
export interface Bank {
  ages: { id: string; label: string; name: string }[];
  topics: { id: string; name: string; blurb?: string }[];
  questions: BankQuestion[];
}

const BANK = bankFile as unknown as Bank;

export function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

const usable = (bank: Bank) => bank.questions.filter((q) => !q.audio && q.options.length >= 2 && q.options.length <= 4);
const matches = (q: BankQuestion, topics: string[], age: string) =>
  (topics.length === 0 || topics.includes(q.topic)) && (age === 'any' || q.ages.includes(age));

export const optionText = (question: Pick<BankQuestion, 'options'>) => question.options.map((o) => o.text);

/** What the teacher can choose from, with how many questions each topic has for each age. */
export function catalogue(bank: Bank = BANK) {
  const questions = usable(bank);
  return {
    ages: bank.ages.map(({ id, label, name }) => ({ id, label, name })),
    topics: bank.topics.map(({ id, name, blurb }) => ({
      id, name, blurb: blurb ?? '',
      counts: Object.fromEntries(['any', ...bank.ages.map((a) => a.id)]
        .map((age) => [age, questions.filter((q) => matches(q, [id], age)).length])),
    })).filter((topic) => (topic.counts.any ?? 0) > 0),
  };
}

/**
 * Picks the questions for one game. Ones this class has already had are kept for last, so playing
 * again brings new questions until the topic runs out. `only` names the questions instead.
 */
export function pick(settings: Pick<Settings, 'topics' | 'age' | 'count'>, used: string[], random: () => number = Math.random, bank: Bank = BANK, only?: string[]): Question[] {
  const pool = shuffle(usable(bank).filter((q) => (only ? only.includes(q.id) : matches(q, settings.topics, settings.age))), random);
  const seen = new Set(used);
  // Topics take turns, so a mix is a mix though some topics have far more questions. And questions
  // worded the same ("Which surah is this ayah from?") fill at most a quarter of a quiz while there
  // are others to ask.
  const most = Math.ceil(settings.count / 4);
  const varied = (list: BankQuestion[]) => {
    const met = new Map<string, number>();
    const nth = (kind: string) => { met.set(kind, (met.get(kind) ?? 0) + 1); return met.get(kind)!; };
    const [some, extra] = [[] as BankQuestion[], [] as BankQuestion[]];
    for (const q of list) (nth(`asks ${q.prompt}`) <= most ? some : extra).push(q);
    return [...some, ...extra].map((q) => ({ q, turn: nth(`topic ${q.topic}`) })).sort((x, y) => x.turn - y.turn).map(({ q }) => q);
  };
  const chosen = [...varied(pool.filter((q) => !seen.has(q.id))), ...varied(pool.filter((q) => seen.has(q.id)))].slice(0, settings.count);
  return shuffle(chosen, random).map((q) => {
    // True/false keeps its order; anything else is shuffled, the same for the whole class so that
    // "B" on the wall is "B" on every phone.
    // The youngest get three to choose from, as in the personal quiz.
    const right = q.options.filter((o) => o.id === q.answer);
    const wrong = q.options.filter((o) => o.id !== q.answer);
    const some = settings.age === 'little' ? [...right, ...shuffle(wrong, random).slice(0, 2)] : q.options;
    const options = q.options.length === 2 && /^true$/i.test(q.options[0]?.text ?? '') ? q.options : shuffle(some, random);
    return {
      id: q.id, topic: q.topic, prompt: q.prompt,
      ...(q.arabic ? { arabic: q.arabic } : {}),
      ...(q.image ? { image: q.image } : {}),
      options: optionText({ options }),
      answer: options.findIndex((o) => o.id === q.answer),
      explain: q.explain,
      ...(q.sources[0] ? { source: q.sources[0].label } : {}),
    };
  });
}

/** A ready question the way a teacher's own quiz holds it (own.ts), or null if there is none by that id. */
export function ownOf(id: string, bank: Bank = BANK) {
  const q = usable(bank).find((one) => one.id === id);
  if (!q) return null;
  const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
  return {
    kind: 'choice' as const, ask: q.prompt, ar: q.arabic?.text ?? '', ref: q.arabic?.ref ?? '',
    right: q.options.find((o) => o.id === q.answer)?.text ?? '', wrong: [...wrong, '', '', ''].slice(0, 3),
    unsure: null, note: q.explain, from: q.id,
  };
}

/** A teacher's choices, held to what the game offers. */
export function cleanSettings(input: unknown, bank: Bank = BANK): Settings {
  const from = (typeof input === 'object' && input ? input : {}) as Record<string, unknown>;
  const known = new Set(bank.topics.map((t) => t.id));
  const oneOf = (value: unknown, allowed: number[], fallback: number) => (allowed.includes(value as number) ? (value as number) : fallback);
  return {
    topics: Array.isArray(from.topics) ? [...new Set(from.topics.filter((t): t is string => typeof t === 'string' && known.has(t)))] : [],
    age: typeof from.age === 'string' && bank.ages.some((a) => a.id === from.age) ? from.age : 'any',
    count: oneOf(from.count, [5, 10, 15, 20], 10),
    secs: oneOf(from.secs, [10, 20, 30, 45], 20),
    speed: from.speed !== false,
    names: from.names === 'given' ? 'given' : 'typed',
  };
}
