// The rules of a teacher's own quiz (OWN-QUIZZES.md), with no storage in them: what may be saved, how
// two devices' changes are put together, and what a class is asked. shelf.ts keeps the quizzes.

import { cleanSettings, ownOf, pick, shuffle } from './bank';
import type { Game, Question, Settings } from './game';
import { ALPHABET } from './keys';

/** One question as a teacher's page sends and gets it. */
export interface Q {
  id: string;
  /** The save that last changed it. */
  r: number;
  kind: 'choice' | 'tf';
  ask: string;
  ar: string;
  ref: string;
  /** Original position in the editor, -1 until chosen. Absent on legacy questions. */
  slot?: number;
  right: string;
  wrong: string[];
  unsure: string[] | null;
  note: string;
  long: boolean;
  from: string;
  twin: boolean;
}
/** The part of a quiz that is saved as one piece. */
export interface Sheet { title: string; by: string; rev: number; qs: Q[] }
/** `rev` is the save the sender last saw. */
export interface Patch { rev?: number; title?: string; by?: string; order: string[]; known: string[]; qs: Q[] }

export const MAX = { title: 60, by: 40, ask: 150, ar: 400, ayah: 600, answer: 60, note: 250, questions: 50, quizzes: 100 };
const QUESTION = new RegExp(`^[${ALPHABET}]{8}$`);
export const newId = (letters: number) => [...crypto.getRandomValues(new Uint8Array(letters))].map((b) => ALPHABET[b % 32]).join('');

/** Thrown when something is longer than it may be: refused whole, never cut. */
export class TooLong extends Error {}

// Letters that show nothing, or turn the text around them the other way: nobody types them on purpose
// but a joiner, which Urdu and Persian need.
const UNSEEN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2060-\u2069\ufeff\ufffe\uffff]/g;
function text(value: unknown, most: number): string {
  if (typeof value !== 'string') return '';
  const clean = value.replace(UNSEEN, '').replace(/[\ud800-\udfff]/gu, '').replace(/[ \t]+/g, ' ').trim();
  if (clean.length > most) throw new TooLong();
  return clean;
}
export const titleOf = (value: unknown) => text(value, MAX.title) || 'My new quiz';
export const byOf = (value: unknown) => text(value, MAX.by);

/** A question as sent, held to the rules; null for something that is not one. */
export function cleanQuestion(input: unknown): Q | null {
  if (typeof input !== 'object' || !input) return null;
  const x = input as Record<string, unknown>;
  if (typeof x.id !== 'string' || !QUESTION.test(x.id)) return null;
  const list = (value: unknown, n: number) => (Array.isArray(value) ? value.slice(0, n) : []);
  const same = { id: x.id, r: Number.isInteger(x.r) && (x.r as number) > 0 ? (x.r as number) : 0, long: x.long === true, twin: x.twin === true };
  // One copied unchanged is only pointed at: its words are always the bank's.
  const site = typeof x.from === 'string' && x.from ? ownOf(x.from) : null;
  if (site) return { ...same, ...site };
  const ref = typeof x.ref === 'string' && /^\d{1,3}:\d{1,3}$/.test(x.ref) ? x.ref : '';
  const ar = text(x.ar, ref ? MAX.ayah : MAX.ar);
  const tf = x.kind === 'tf';
  if (!tf && ((Array.isArray(x.wrong) && x.wrong.length > 4) || (Array.isArray(x.unsure) && x.unsure.length > 5))) throw new TooLong();
  const wrong = tf ? ['', '', ''] : list(x.wrong, 4).map((t) => text(t, MAX.answer));
  const unsure = tf ? [] : list(x.unsure, 5).map((t) => text(t, MAX.answer));
  const slot = tf ? undefined : x.slot;
  if (slot !== undefined && (typeof slot !== 'number' || !Number.isInteger(slot)
    || (slot === -1 ? unsure.length < 2 || wrong.length || x.right : slot < 0 || slot > wrong.length || unsure.length || !wrong.length))) return null;
  const right = text(x.right, MAX.answer);
  return {
    ...same, kind: tf ? 'tf' : 'choice', ask: text(x.ask, MAX.ask), ar, ref: ar ? ref : '',
    right: tf && right !== 'True' && right !== 'False' ? '' : right,
    wrong, ...(typeof slot === 'number' ? { slot } : {}),
    unsure: unsure.length ? unsure : null, note: text(x.note, MAX.note), from: '',
  };
}

/** The list of questions in a save. */
export const cleanQuestions = (input: unknown) => (Array.isArray(input) ? input.slice(0, 2 * MAX.questions).map(cleanQuestion).filter((q): q is Q => q !== null) : []);

/** The bank's words as they are today, or the ones kept when it no longer has that question. */
export const fresh = (q: Q): Q => (q.from ? { ...q, ...(ownOf(q.from) ?? { from: '' }) } : q);

/** Whether a class could be asked it. */
export function finished(q: Q): boolean {
  if (q.from) return true;
  if (!q.ask || q.unsure || !q.right) return false;
  if (q.kind === 'tf') return true;
  if (q.wrong.length > 4 || (q.slot !== undefined && q.wrong.includes(''))) return false;
  const answers = [q.right, ...q.wrong.filter(Boolean)];
  return answers.length > 1 && new Set(answers).size === answers.length;
}

const words = ({ id: _id, r: _r, ...rest }: Q) => JSON.stringify(rest.from ? [rest.from, rest.long, rest.twin]
  : [rest.kind, rest.ask, rest.ar, rest.ref, rest.right, rest.wrong, rest.unsure, rest.note, rest.long, rest.twin, rest.slot]);

/**
 * Puts a save into the quiz as it now stands. A question changed on two devices keeps both versions; one
 * the sender has never seen, or not since somebody changed it, is kept where it was. Null when that
 * would make too many.
 */
export function merge(sheet: Sheet, patch: Patch): { sheet: Sheet; twins: string[] } | null {
  const rev = sheet.rev + 1;
  const now = new Map(sheet.qs.map((q) => [q.id, q]));
  const known = new Set(patch.known);
  const seen = patch.rev ?? Infinity;
  const wanted = [...new Set(patch.order)];
  const listed = new Set(wanted);
  const twinOf = new Map<string, Q>();
  for (const q of patch.qs) {
    if (!listed.has(q.id)) continue;
    const was = now.get(q.id);
    if (was && words(was) === words(q)) continue;
    if (was && q.r < was.r) twinOf.set(q.id, { ...was, id: newId(8), r: rev, twin: true });
    now.set(q.id, { ...q, r: rev });
  }
  const order = wanted.filter((id) => now.has(id));
  sheet.qs.forEach(({ id, r }, i) => {
    if (listed.has(id) || (known.has(id) && r <= seen)) return;
    const before = sheet.qs[i - 1]?.id;
    order.splice(before === undefined ? 0 : order.indexOf(before) + 1, 0, id);
  });
  if (order.length > MAX.questions && order.length > sheet.qs.length) return null;
  if (order.length + twinOf.size > 2 * MAX.questions) return null;
  const qs = order.flatMap((id) => [now.get(id)!, ...(twinOf.has(id) ? [twinOf.get(id)!] : [])]);
  return { sheet: { title: patch.title ?? sheet.title, by: patch.by ?? sheet.by, rev, qs }, twins: [...twinOf.values()].map((q) => q.id) };
}

/** The same questions for another quiz: new ids, so that the two never mix. */
export const copied = (qs: Q[]): Q[] => qs.map((q) => ({ ...q, id: newId(8), r: 1, twin: false }));

// Answers like "All of these" only make sense at the end.
const LAST = /^(all|none|both|neither)\b.*\b(these|those|above|them)\b|^(both|neither)$|^(all|none)$/i;

/** A question the way the game asks it, its answers mixed. */
function asked(q: Q, random: () => number): Question {
  const all = q.kind === 'tf' ? ['True', 'False'] : shuffle([q.right, ...q.wrong.filter(Boolean)], random);
  const options = q.kind === 'tf' ? all : [...all.filter((t) => !LAST.test(t)), ...all.filter((t) => LAST.test(t))];
  return {
    id: q.id, topic: '', prompt: q.ask, options, answer: options.indexOf(q.right), explain: q.note, own: true,
    ...(q.ar ? { arabic: { text: q.ar, ...(q.ref ? { ref: q.ref } : {}) } } : {}),
  };
}

/** `extra` is how many of the questions, the last ones, are ready ones that were added. */
export interface Lesson { title: string; own: 'all' | 'some'; questions: Question[]; extra: number }

/** What a class is asked: the finished questions, then as many ready ones as the teacher wants. */
export function lessonOf(sheet: Pick<Sheet, 'title' | 'qs'>, settings: Settings, seen: string[], random: () => number = Math.random): Lesson | null {
  const mine = sheet.qs.filter(finished);
  if (mine.length === 0) return null;
  const questions = (settings.order === 'mixed' ? shuffle(mine, random) : mine).map((q) => {
    const site = q.from ? pick({ topics: [], age: 'any', count: 1 }, [], random, undefined, [q.from])[0] : undefined;
    return { ...(site ? { ...site, id: q.from } : asked(q, random)), ...(q.long ? { long: true } : {}) };
  });
  const had = new Set(mine.map((q) => q.from));
  const extra = settings.extra ? pick({ ...settings, count: settings.extra + had.size }, seen, random).filter((q) => !had.has(q.id)).slice(0, settings.extra) : [];
  const all = [...questions, ...extra];
  return { title: sheet.title, own: all.every((q) => q.own) ? 'all' : 'some', questions: all, extra: extra.length };
}

/** The same questions for the next class, as written or mixed. The ready ones stay last. */
export function sameAgain(questions: Question[], own: NonNullable<Game['own']>, settings: Settings, random: () => number = Math.random): Question[] {
  const list = own.order.flatMap((id) => questions.find((q) => q.id === id) ?? []);
  if (settings.order !== 'mixed') return list;
  const mine = list.slice(0, list.length - own.extra);
  return [...shuffle(mine, random), ...list.slice(mine.length)];
}

/**
 * The choices for a lesson. The ones that came with own quizzes count only where those are switched
 * on; without them this is cleanSettings and nothing more.
 */
export function lessonSettings(input: unknown, on: boolean, own = false): Settings {
  const settings = cleanSettings(input);
  if (!on || typeof input !== 'object' || !input) return settings;
  const from = input as Record<string, unknown>;
  return {
    ...settings,
    ...(from.solo === true ? { solo: true, secs: from.secs === 0 ? 0 : settings.secs } : {}),
    ...(own ? { order: from.order === 'mixed' ? 'mixed' as const : 'mine' as const, extra: [3, 5, 10].includes(from.extra as number) ? (from.extra as number) : 0 } : {}),
  };
}
