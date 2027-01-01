import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARABIC_IN_SOURCE, createQuoter, quoteFromSources, settleCopiedLines } from '../src/rag-quotes';

// Ask once showed the evening dua with morning endings: the model had the right words in front of it
// and wrote others. What it writes in Arabic is now replaced by the source's own words.

type Piece = { kind: string; text: string };
const { entries } = JSON.parse(readFileSync(resolve(__dirname, '../../../pwa-website/data/duas.json'), 'utf8')) as {
  entries: Array<{ id: number; parts: Piece[][] }>;
};
const arabicOf = (chapter: number, part: number) => entries[chapter - 1]!.parts[part - 1]!
  .filter((piece) => piece.kind === 'arabic').map((piece) => piece.text);
const passages = (texts: string[]) => texts.map((text, index) => ({ text, number: index + 1 }));
const duas = (texts: string[]) => passages(texts).map((text) => ({ ...text, whole: true }));
const bare = (text: string) => text.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
const ASKED = 'What do I say?';

describe('the Arabic of an answer', () => {
  it('is the source\'s, mark for mark, whatever marks the model wrote', () => {
    const [source] = arabicOf(13, 1);
    const answer = `On entering the mosque:\n${bare(source!)} [1]\nI seek refuge in Allah. [1]`;
    const quoted = quoteFromSources(answer, passages([source!]), ASKED);
    expect(quoted).toBe(`On entering the mosque:\n${source!.trim()} [1]\nI seek refuge in Allah. [1]`);
  });

  it('is found again for every dua, from its letters alone', () => {
    for (const entry of entries) {
      entry.parts.forEach((part, index) => {
        for (const text of arabicOf(entry.id, index + 1)) {
          for (const line of text.split('\n').filter((item) => /[\u0621-\u064A]{2}/.test(item))) {
            const quoted = quoteFromSources(bare(line), passages([text]), ASKED);
            expect(quoted, `${entry.id}:${index + 1}`).not.toContain(ARABIC_IN_SOURCE);
          }
        }
      });
    }
  });

  it('never mixes the morning into the evening', () => {
    const [morning, evening] = arabicOf(27, 16);
    const mixed = bare(evening!).replace('فتحها', 'فتحه');
    expect(mixed).not.toBe(bare(evening!));
    expect(quoteFromSources(`${mixed} [1]`, passages([morning!, evening!]), ASKED)).toBe(`${ARABIC_IN_SOURCE} [1]`);
    expect(quoteFromSources(bare(evening!), passages([morning!, evening!]), ASKED)).toBe(evening!.trim());
  });

  it('may leave out a clause, but not change one or its order', () => {
    const source = 'بِسْمِ اللهِ، وَالصَّلاَةُ وَالسَّلاَمُ عَلَى رَسُولِ اللهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ';
    expect(quoteFromSources('بسم الله، اللهم افتح لي أبواب رحمتك', passages([source]), ASKED))
      .toBe('بِسْمِ اللهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ');
    expect(quoteFromSources('اللهم افتح لي أبواب رحمتك، بسم الله', passages([source]), ASKED)).toBe(ARABIC_IN_SOURCE);
    expect(quoteFromSources('اللهم افتح لي أبواب فضلك', passages([source]), ASKED)).toBe(ARABIC_IN_SOURCE);
  });

  it('leaves names, English and an answer written in Arabic alone', () => {
    const plain = 'The word توكل (tawakkul) means reliance. [1]\nThe Prophet (ﷺ) taught it. [2]';
    expect(quoteFromSources(plain, passages([]), ASKED)).toBe(plain);
    const arabic = 'يقول المسلم هذا الدعاء عند دخول المسجد [1]';
    expect(quoteFromSources(arabic, passages([]), 'ماذا أقول عند دخول المسجد؟')).toBe(arabic);
  });

  it('comes out the same when it arrives in pieces, and no wrong word is shown on the way', () => {
    const [source] = arabicOf(13, 1);
    const answer = `Say:\n${bare(source!).replace('رحمتك', 'فضلك')} [1]\nIt is said on entering. [1]`;
    const quoter = createQuoter(passages([source!]), ASKED);
    let shown = '';
    for (let at = 0; at < answer.length; at += 7) {
      shown += quoter.push(answer.slice(at, at + 7));
      expect(shown).not.toContain('فضلك');
    }
    shown += quoter.end();
    expect(shown).toBe(quoteFromSources(answer, passages([source!]), ASKED));
  });
});

describe('a dua in an answer', () => {
  const said = (chapter: number, part: number, kind: string) => entries[chapter - 1]!.parts[part - 1]!
    .filter((piece) => piece.kind === kind).map((piece) => piece.text);
  const [bathroom] = arabicOf(6, 1);

  it('is given whole when the model stops halfway, and once', () => {
    expect(quoteFromSources('بسم الله [1]', duas([bathroom!]), ASKED)).toBe(`${bathroom} [1]`);
    expect(quoteFromSources('الدعاء: بسم الله', duas([bathroom!]), 'ماذا أقول عند دخول الحمام؟')).toBe(`الدعاء: ${bathroom} [1]`);
    expect(quoteFromSources('**Arabic:** بسم الله [1]', duas([bathroom!]), ASKED)).toBe(`**Arabic:** ${bathroom} [1]`);
    expect(quoteFromSources('بسم الله\nاللهم إني أعوذ بك من الخبث والخبائث\nMeaning. [1]', duas([bathroom!]), ASKED)).toBe(`${bathroom} [1]\nMeaning. [1]`);
  });

  it('is not taken for another that has the same words', () => {
    const [leaving] = arabicOf(14, 1);
    const texts = duas([leaving!, bathroom!]);
    expect(quoteFromSources('بسم الله [2]', texts, ASKED)).toBe(`${bathroom} [2]`);
    expect(quoteFromSources('بسم الله', texts, ASKED)).toBe('بِسمِ الله');
  });

  it('has its pronunciation and meaning in the words of the source too, with its number', () => {
    const texts = duas([...said(13, 1, 'transliteration'), ...said(6, 1, 'translation')]);
    const dropped = said(6, 1, 'translation')[0]!.replace(/\([^)]*\)\s*|\[[^\]]*\]\s*/, '');
    const respelt = said(13, 1, 'transliteration')[0]!.replaceAll('`', 'ʿ').replace('Bismillāhi', 'Bismillah');
    expect(settleCopiedLines(`Pronunciation: ${respelt}\nMeaning: ${dropped} [2]`, texts)).toEqual({
      answer: `Pronunciation: ${said(13, 1, 'transliteration')[0]} [1]\nMeaning: ${said(6, 1, 'translation')[0]} [2]`, duas: 2,
    });
  });

  it('lends its number to no other sentence', () => {
    const texts = duas([...said(13, 1, 'translation'), ...said(27, 16, 'translation')]);
    for (const line of ['This dua protects from every harm.', 'Amen.', 'O Allah, open for me the doors of wealth.', 'It is said on entering. [1]', 'توكل']) {
      expect(settleCopiedLines(line, texts)).toEqual({ answer: line, duas: 0 });
    }
  });

  it('a passage of a hadith or a verse is cited, and not made longer', () => {
    const texts = passages(['Actions are judged by intentions, so each man will have what he intended.']);
    expect(settleCopiedLines('Actions are judged by intentions', texts)).toEqual({ answer: 'Actions are judged by intentions [1]', duas: 0 });
  });
});
