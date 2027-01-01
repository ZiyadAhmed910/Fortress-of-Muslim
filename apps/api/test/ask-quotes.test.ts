import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARABIC_IN_SOURCE, citeCopiedLines, createQuoter, quoteFromSources } from '../src/rag-quotes';

// Ask once showed the evening dua with morning endings: the model had the right words in front of it
// and wrote others. What it writes in Arabic is now replaced by the source's own words.

type Piece = { kind: string; text: string };
const { entries } = JSON.parse(readFileSync(resolve(__dirname, '../../../pwa-website/data/duas.json'), 'utf8')) as {
  entries: Array<{ id: number; parts: Piece[][] }>;
};
const arabicOf = (chapter: number, part: number) => entries[chapter - 1]!.parts[part - 1]!
  .filter((piece) => piece.kind === 'arabic').map((piece) => piece.text);
const bare = (text: string) => text.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
const ASKED = 'What do I say?';

describe('the Arabic of an answer', () => {
  it('is the source\'s, mark for mark, whatever marks the model wrote', () => {
    const [source] = arabicOf(13, 1);
    const answer = `On entering the mosque:\n${bare(source!)} [1]\nI seek refuge in Allah. [1]`;
    const quoted = quoteFromSources(answer, [source!], ASKED);
    expect(quoted).toBe(`On entering the mosque:\n${source!.trim()} [1]\nI seek refuge in Allah. [1]`);
  });

  it('is found again for every dua, from its letters alone', () => {
    for (const entry of entries) {
      entry.parts.forEach((part, index) => {
        for (const text of arabicOf(entry.id, index + 1)) {
          for (const line of text.split('\n').filter((item) => /[\u0621-\u064A]{2}/.test(item))) {
            const quoted = quoteFromSources(bare(line), [text], ASKED);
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
    expect(quoteFromSources(`${mixed} [1]`, [morning!, evening!], ASKED)).toBe(`${ARABIC_IN_SOURCE} [1]`);
    expect(quoteFromSources(bare(evening!), [morning!, evening!], ASKED)).toBe(evening!.trim());
  });

  it('may leave out a clause, but not change one or its order', () => {
    const source = 'بِسْمِ اللهِ، وَالصَّلاَةُ وَالسَّلاَمُ عَلَى رَسُولِ اللهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ';
    expect(quoteFromSources('بسم الله، اللهم افتح لي أبواب رحمتك', [source], ASKED))
      .toBe('بِسْمِ اللهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ');
    expect(quoteFromSources('اللهم افتح لي أبواب رحمتك، بسم الله', [source], ASKED)).toBe(ARABIC_IN_SOURCE);
    expect(quoteFromSources('اللهم افتح لي أبواب فضلك', [source], ASKED)).toBe(ARABIC_IN_SOURCE);
  });

  it('leaves names, English and an answer written in Arabic alone', () => {
    const plain = 'The word توكل (tawakkul) means reliance. [1]\nThe Prophet (ﷺ) taught it. [2]';
    expect(quoteFromSources(plain, [], ASKED)).toBe(plain);
    const arabic = 'يقول المسلم هذا الدعاء عند دخول المسجد [1]';
    expect(quoteFromSources(arabic, [], 'ماذا أقول عند دخول المسجد؟')).toBe(arabic);
  });

  it('comes out the same when it arrives in pieces, and no wrong word is shown on the way', () => {
    const [source] = arabicOf(13, 1);
    const answer = `Say:\n${bare(source!).replace('رحمتك', 'فضلك')} [1]\nIt is said on entering. [1]`;
    const quoter = createQuoter([source!], ASKED);
    let shown = '';
    for (let at = 0; at < answer.length; at += 7) {
      shown += quoter.push(answer.slice(at, at + 7));
      expect(shown).not.toContain('فضلك');
    }
    shown += quoter.end();
    expect(shown).toBe(quoteFromSources(answer, [source!], ASKED));
  });
});

describe('a line copied from a source', () => {
  const words = (chapter: number, part: number, kind: string) => entries[chapter - 1]!.parts[part - 1]!
    .filter((piece) => piece.kind === kind).map((piece) => piece.text);
  const texts = [[13, 1], [27, 16]].map(([chapter, part]) => [...words(chapter!, part!, 'transliteration'), ...words(chapter!, part!, 'translation')].join('\n'));

  it('is given the number of that source', () => {
    const [, evening] = words(27, 16, 'transliteration');
    const [meaning] = words(13, 1, 'translation');
    expect(citeCopiedLines(`${evening}\nMeaning: ${meaning}`, texts)).toBe(`${evening} [2]\nMeaning: ${meaning} [1]`);
  });

  it('is the only kind that is', () => {
    for (const line of ['This dua protects from every harm.', 'Amen.', 'O Allah, open for me the doors of wealth.', 'It is said on entering. [1]', 'توكل']) {
      expect(citeCopiedLines(line, texts)).toBe(line);
    }
  });
});
