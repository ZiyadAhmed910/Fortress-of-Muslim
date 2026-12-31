import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { spell } from '../tools/tajweed/spelling.mjs';

// The coloured text once spelled the small alif as U+0672, which Android's Arabic font draws as an alif with a
// hamza (1,561 places), and the long a after a lam as a short one (277). It is the Quran, so it is held to the
// standard spelling, word by word.
const json = (path) => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const numbers = Array.from({ length: 114 }, (_, i) => i + 1);
const each = (check) => numbers.forEach((n) => {
  const words = json(`data/quran/words-${n}.json`).ayahs;
  json(`data/quran/surah-${n}.json`).ayahs.forEach((ayah, i) => check(`${n}:${ayah.n}`, ayah.tj, words[i]));
});

describe('the spelling of the coloured Quran text', () => {
  it('is the standard one, in every ayah', () => {
    each((at, tj, words) => {
      expect(tj, at).not.toContain('\u0672');
      expect(spell(at, tj, words), at).toBe(tj);
    });
  }, 30_000);

  it('keeps the colour of a small alif, on the letter that carries it', () => {
    const [, , , , , sirat] = json('data/quran/surah-1.json').ayahs;
    expect(sirat.tj).toContain('<tajweed class=madda_normal>رَٰ</tajweed>طَ');
    // A colour round a sign alone doesn't show: browsers draw a letter and its signs in one colour.
    each((at, tj) => expect(tj, at).not.toMatch(/<tajweed class=\w+>[\u064b-\u0655\u0670]+<\/tajweed>/));
  }, 30_000);

  it('goes into a fresh download, and never changes a word to something the second copy doesn\'t say', () => {
    const old = 'ٱلصِّر<tajweed class=madda_normal>َٲ</tajweed>طَ وَبِٱلْأَخِرَةِ لِأَهْلِ';
    const second = [['ٱلصِّرَٰطَ'], ['وَبِٱلْـَٔاخِرَةِ'], ['لِأَهْلِ']];
    expect(spell('x', old, second)).toBe('ٱلصِّ<tajweed class=madda_normal>رَٰ</tajweed>طَ وَبِٱلْـَٔاخِرَةِ لِأَهْلِ');
    expect(() => spell('9:9', old, [['ٱلصِّرَاطَ'], ...second.slice(1)])).toThrow('9:9');
  });
});
