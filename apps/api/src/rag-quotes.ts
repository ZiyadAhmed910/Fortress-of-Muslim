/**
 * The Arabic in an answer, held to the sources it was written from.
 *
 * The model is given the Arabic and told to copy it, and nearly always does. Nearly is not good
 * enough for a supplication: asked for the evening it wrote part of the morning wording, one letter
 * away, and it adds vowel marks of its own. So its Arabic is never passed on. Each line is looked up
 * in the sources by its letters, vowel marks and punctuation aside, and the source's own words take
 * its place. A line that is in no source is left out, and the reader is sent to the source instead.
 */
export const ARABIC_IN_SOURCE = '(See the source below for the Arabic.)';

const LETTER = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FC]/;
const SAME: Record<string, string> = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ؤ': 'و', 'ئ': 'ي', 'ى': 'ي', 'ی': 'ي', 'ک': 'ك', 'ة': 'ه', 'ء': '', 'ـ': '' };
const MARK = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/;
// A quotation on one line: from an Arabic letter to the last one, with what may stand between words.
const RUN = /[\u0621-\u064A\u0671-\u06D3](?:[\u0600-\u06FF\uFD3E\uFD3F\uFDFA\uFDFB ()[\]{}«»"“”'.,:;!*…–-]*[\u0610-\u061A\u0621-\u065F\u0670-\u06D3\u06D6-\u06ED\uFDFA\uFDFB])?/g;
const CLAUSE = /[،؛؟.,:;!…«»"“”()[\]{}*\uFD3E\uFD3F–-]+/;

type Searchable = { text: string; letters: string; at: number[] };

function searchable(text: string): Searchable {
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
  return { text, letters, at };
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

function quote(run: string, sources: Searchable[]): string | null {
  const whole = searchable(run).letters;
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
      const { letters } = searchable(clause);
      const from = locate(source, letters, after);
      if (from === -1) break;
      found.push(excerpt(source, from, from + letters.length - 1));
      after = from + letters.length;
    }
    if (found.length === clauses.length) return found.join('، ');
  }
  return null;
}

/**
 * One finished line of an answer with its Arabic taken from the sources. `strict` is for answers in
 * another language, where every Arabic passage is a quotation; an answer written in Arabic has
 * sentences of its own, and those stay.
 */
function quoteLine(line: string, sources: Searchable[], strict: boolean) {
  return line.replace(RUN, (run) => {
    const words = quote(run, sources);
    if (words !== null) return words;
    // A name or a term, like توكل, is not a quotation.
    return !strict || wordsIn(run) < 3 ? run : ARABIC_IN_SOURCE;
  });
}

/** Passes an answer on as it arrives, holding back a line from its first Arabic letter to its end. */
export function createQuoter(texts: string[], question: string) {
  const sources = texts.map(searchable);
  const strict = (question.match(/\p{Script=Arabic}/gu) ?? []).length * 2 < (question.match(/\p{L}/gu) ?? []).length;
  let held = '';
  return {
    push(text: string) {
      held += text;
      let ready = '';
      for (let end = held.indexOf('\n'); end !== -1; end = held.indexOf('\n')) {
        ready += `${quoteLine(held.slice(0, end), sources, strict)}\n`;
        held = held.slice(end + 1);
      }
      if (!LETTER.test(held)) {
        ready += held;
        held = '';
      }
      return ready;
    },
    end() {
      const rest = quoteLine(held, sources, strict);
      held = '';
      return rest;
    },
  };
}

export function quoteFromSources(answer: string, texts: string[], question: string) {
  const quoter = createQuoter(texts, question);
  return quoter.push(answer) + quoter.end();
}

const latin = (text: string) => text.toLowerCase().normalize('NFKD').replace(/\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').replace(/[^\p{L}]/gu, '');

/**
 * Names the source of every line that was copied from one. A model that gives a dua as its Arabic, its
 * pronunciation and its meaning tends to cite only the last, and the whole answer was then thrown away
 * for want of a [1] on a line that is, letter for letter, the source's. `texts` holds one text for each
 * source, in the order of their numbers. Nothing else gains a citation: a sentence of the model's own
 * still has to bring one.
 */
export function citeCopiedLines(answer: string, texts: string[]) {
  const sources = texts.map(latin);
  return answer.split('\n').map((line) => {
    if (/\[[^\]]*\d[^\]]*\]/.test(line) || LETTER.test(line)) return line;
    // The model may put a word in front: "Pronunciation: ...".
    const letters = [line, line.replace(/^[^:]{1,40}:\s*/, '')].map(latin);
    const found = letters.map((text) => (text.length < 12 ? -1 : sources.findIndex((source) => source.includes(text)))).find((index) => index !== -1);
    return found === undefined ? line : `${line.trimEnd()} [${found + 1}]`;
  }).join('\n');
}
