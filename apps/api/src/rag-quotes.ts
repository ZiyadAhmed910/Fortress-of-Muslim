/**
 * The Arabic in an answer, held to the sources it was written from.
 *
 * The model is given the Arabic and told to copy it, and nearly always does. Nearly is not good
 * enough for a supplication: asked for the evening it wrote part of the morning wording, one letter
 * away, and it adds vowel marks of its own. So its Arabic is never passed on. Each line is looked up
 * in the sources by its letters, vowel marks and punctuation aside, and the source's own words take
 * its place, and for a dua all of them: part of a supplication must not pass for the whole. A line that
 * is in no source is left out, and the reader is sent to the source instead.
 */
export const ARABIC_IN_SOURCE = '(See the source below for the Arabic.)';

const LETTER = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FC]/;
const SAME: Record<string, string> = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ؤ': 'و', 'ئ': 'ي', 'ى': 'ي', 'ی': 'ي', 'ک': 'ك', 'ة': 'ه', 'ء': '', 'ـ': '' };
const MARK = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/;
// A quotation on one line: from an Arabic letter to the last one, with what may stand between words.
const RUN = /[\u0621-\u064A\u0671-\u06D3](?:[\u0600-\u06FF\uFD3E\uFD3F\uFDFA\uFDFB ()[\]{}«»"“”'.,:;!*…–-]*[\u0610-\u061A\u0621-\u065F\u0670-\u06D3\u06D6-\u06ED\uFDFA\uFDFB])?/g;
const CLAUSE = /[،؛؟.,:;!…«»"“”()[\]{}*\uFD3E\uFD3F–-]+/;

/** One text of a source. `whole` marks a dua's own words, which are never given in part. */
export type SourceText = { text: string; number: number; whole?: boolean };
type Searchable = SourceText & { letters: string; at: number[] };

// Past this a dua is long enough that a question can be about one passage of it.
const WHOLE_LIMIT = 700;

/**
 * The dua that a copied line stands for. The same words can be in several, so a line that is only part
 * of one counts when it names that source, or when no other source has it.
 */
function pickDua<T extends SourceText & { letters: string }>(having: T[], letters: string, cited: string) {
  const numbers = (cited.match(/\d+/g) ?? []).map(Number);
  const named = having.filter((text) => numbers.includes(text.number));
  const among = named.length ? named : having;
  return among.find((text) => text.letters === letters)
    ?? (named.length || new Set(having.map((text) => text.number)).size === 1 ? among[0] : undefined);
}

function searchable(source: SourceText): Searchable {
  const { text } = source;
  let letters = '';
  const at: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]!;
    if (!LETTER.test(character)) continue;
    const letter = SAME[character] ?? character;
    if (!letter) continue;
    letters += letter;
    at.push(index);
  }
  return { ...source, letters, at };
}

const wordsIn = (text: string) => text.split(/\s+/).filter((word) => LETTER.test(word)).length;

/** The source's own words from one letter to another, with the marks that belong to the last. */
function excerpt(source: Searchable, from: number, to: number) {
  let end = source.at[to]! + 1;
  while (end < source.text.length && (MARK.test(source.text[end]!) || source.text[end] === 'ء')) end += 1;
  return source.text.slice(source.at[from]!, end);
}

/** Starts and ends with whole words: "له" is not a quotation of the end of "أهله". */
function locate(source: Searchable, letters: string, after: number) {
  for (let from = source.letters.indexOf(letters, after); from !== -1; from = source.letters.indexOf(letters, from + 1)) {
    const before = source.text.slice(from ? source.at[from - 1]! + 1 : 0, source.at[from]!);
    const next = source.at[from + letters.length];
    const behind = source.text.slice(source.at[from + letters.length - 1]! + 1, next ?? source.text.length);
    const apart = (gap: string) => [...gap].some((character) => !MARK.test(character) && character !== 'ء');
    if ((from === 0 || apart(before)) && (next === undefined || apart(behind))) return from;
  }
  return -1;
}

const lettersOf = (text: string) => searchable({ text, number: 0 }).letters;

function quote(run: string, sources: Searchable[]): string | null {
  const whole = lettersOf(run);
  for (const source of sources) {
    const from = locate(source, whole, 0);
    if (from !== -1) return excerpt(source, from, from + whole.length - 1);
  }
  // Words left out between two clauses are fine, as long as each clause is in one source and in its
  // order. The order matters: a morning clause does not belong in the evening text that follows it.
  const clauses = run.split(CLAUSE).filter((clause) => LETTER.test(clause));
  if (clauses.length < 2) return null;
  for (const source of sources) {
    const found: string[] = [];
    let after = 0;
    for (const clause of clauses) {
      const letters = lettersOf(clause);
      const from = locate(source, letters, after);
      if (from === -1) break;
      found.push(excerpt(source, from, from + letters.length - 1));
      after = from + letters.length;
    }
    if (found.length === clauses.length) return found.join('، ');
  }
  return null;
}

/** "Pronunciation: ", "**Arabic:** ". */
const NAME = /^[\s*_]*[\p{L} ]{1,30}:[\s*_]*/u;
const CITATIONS = /(?:\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\])+[\s.]*$/;

/**
 * One finished line of an answer with its Arabic taken from the sources, or null for a line that only
 * repeats a dua already given whole. `strict` is for answers in another language, where every Arabic
 * passage is a quotation; an answer written in Arabic has sentences of its own, and those stay.
 */
function quoteLine(line: string, sources: Searchable[], strict: boolean, given: Set<Searchable>): string | null {
  // A line of its own that holds words of a dua stands for that dua, also with a word in front: "Arabic: ...".
  const cited = line.match(CITATIONS)?.[0] ?? '';
  const body = line.slice(0, line.length - cited.length);
  const name = body.match(NAME)?.[0] ?? '';
  for (const lead of name ? [name, ''] : ['']) {
    const alone = body.slice(lead.length);
    if (!LETTER.test(alone) || /\p{Script=Latin}/u.test(alone)) continue;
    const letters = lettersOf(alone);
    const having = sources.filter((source) => source.whole && source.letters.length <= WHOLE_LIMIT
      && (locate(source, letters, 0) !== -1 || likeness(source.letters, letters) >= 0.9));
    const dua = pickDua(having, letters, cited);
    if (!dua) continue;
    if (given.has(dua)) return null;
    given.add(dua);
    return lead + dua.text.trim() + ` [${dua.number}]`;
  }
  return line.replace(RUN, (run) => {
    const words = quote(run, sources);
    if (words !== null) return words;
    // A name or a term, like توكل, is not a quotation.
    return !strict || wordsIn(run) < 3 ? run : ARABIC_IN_SOURCE;
  });
}

/** Passes an answer on as it arrives, holding back a line from its first Arabic letter to its end. */
export function createQuoter(texts: SourceText[], question: string) {
  const sources = texts.map(searchable);
  const strict = (question.match(/\p{Script=Arabic}/gu) ?? []).length * 2 < (question.match(/\p{L}/gu) ?? []).length;
  const given = new Set<Searchable>();
  let held = '';
  return {
    push(text: string) {
      held += text;
      let ready = '';
      for (let end = held.indexOf('\n'); end !== -1; end = held.indexOf('\n')) {
        const line = quoteLine(held.slice(0, end), sources, strict, given);
        if (line !== null) ready += `${line}\n`;
        held = held.slice(end + 1);
      }
      if (!LETTER.test(held)) {
        ready += held;
        held = '';
      }
      return ready;
    },
    end() {
      const rest = quoteLine(held, sources, strict, given) ?? '';
      held = '';
      return rest;
    },
  };
}

export function quoteFromSources(answer: string, texts: SourceText[], question: string) {
  const quoter = createQuoter(texts, question);
  return (quoter.push(answer) + quoter.end()).trimEnd();
}

const latin = (text: string) => text.toLowerCase().normalize('NFKD').replace(/\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').replace(/[^\p{L}]|\p{Lm}/gu, '');

/** How alike two texts are, from 0 to 1, by the pairs of letters they share. */
function likeness(left: string, right: string) {
  const pairs = new Map<string, number>();
  for (let at = 0; at < left.length - 1; at += 1) {
    const pair = left.slice(at, at + 2);
    pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
  }
  let shared = 0;
  for (let at = 0; at < right.length - 1; at += 1) {
    const pair = right.slice(at, at + 2);
    const count = pairs.get(pair) ?? 0;
    if (count > 0) shared += 1;
    pairs.set(pair, count - 1);
  }
  return (2 * shared) / Math.max(1, left.length + right.length - 2);
}

/**
 * The lines of an answer that were copied from a source, held to it and cited to it. `sources` holds
 * the texts of the sources in Latin letters.
 *
 * A dua's pronunciation and meaning are given in the source's own words and whole, like its Arabic: a
 * model drops a bracketed phrase or respells a word. Any line that is letter for letter in a source
 * gets that source's number; models tend to cite only the last line of a dua, and the whole answer
 * was then thrown away. A sentence of the model's own still has to bring its citation.
 */
export function settleCopiedLines(answer: string, sources: SourceText[]) {
  const texts = sources.map((source) => ({ ...source, letters: latin(source.text) }));
  const given = new Set<string>();
  let duas = 0;
  const lines = answer.split('\n').flatMap((line) => {
    if (LETTER.test(line)) return [line];
    const cited = line.match(CITATIONS)?.[0] ?? '';
    const body = line.slice(0, line.length - cited.length);
    // The model may put a word in front: "Pronunciation: ...".
    const name = body.match(NAME)?.[0] ?? '';
    for (const lead of name ? [name, ''] : ['']) {
      const letters = latin(body.slice(lead.length));
      if (letters.length < 12) continue;
      const dua = pickDua(texts.filter((text) => text.whole && text.letters.length <= WHOLE_LIMIT * 2
        && (text.letters.includes(letters) || likeness(text.letters, letters) >= 0.85)), letters, cited);
      if (dua) {
        duas += 1;
        if (given.has(dua.letters)) return [];
        given.add(dua.letters);
        return [`${lead}${dua.text.trim()} [${dua.number}]`];
      }
      const copied = !cited && !/\[[^\]]*\d[^\]]*\]/.test(line) && texts.find((text) => text.letters.includes(letters));
      if (copied) return [`${line.trimEnd()} [${copied.number}]`];
    }
    return [line];
  });
  return { answer: lines.join('\n'), duas };
}
