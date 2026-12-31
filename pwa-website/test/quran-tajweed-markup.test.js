import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const surah = (number) => JSON.parse(readFileSync(resolve(process.cwd(), `data/quran/surah-${number}.json`), 'utf8'));

describe('the tajweed markup', () => {
  it('has no broken tag in any ayah, which would show as a stray sign in the text', () => {
    // 32:3 had one: an opening tag lost upstream, leaving ">" in the middle of a word.
    for (let number = 1; number <= 114; number += 1) {
      for (const ayah of surah(number).ayahs) {
        const opened = ayah.tj.match(/<tajweed class=[a-z_]+>/g)?.length ?? 0;
        const closed = ayah.tj.match(/<\/tajweed>/g)?.length ?? 0;
        expect(closed, `${number}:${ayah.n}`).toBe(opened);
        expect(ayah.tj.replace(/<\/?tajweed(?: class=[a-z_]+)?>|<\/?span(?: class=end)?>/g, ''), `${number}:${ayah.n}`).not.toMatch(/[<>]/);
      }
    }
  }, 30_000);
});
