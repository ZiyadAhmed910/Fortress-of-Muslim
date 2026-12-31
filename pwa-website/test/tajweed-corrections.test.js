import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CORRECTIONS, RULES, correct } from '../tools/tajweed/corrections.mjs';

const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const markup = (at) => { const [s, a] = at.split(':'); return JSON.parse(read(`data/quran/surah-${s}.json`)).ayahs[a - 1].tj; };
const words = (text) => text.replace(/<[^>]*>/g, '');

describe('corrected tajweed colours', () => {
  it('are in the Quran text the app ships', () => {
    for (const { at, from, to } of CORRECTIONS) {
      expect(markup(at), at).toContain(to);
      expect(markup(at), at).not.toContain(from);
    }
  });

  it('change colours and never a letter, vowel, sign or space', () => {
    for (const { at, from, to } of CORRECTIONS) expect(words(to), at).toBe(words(from));
  });

  it('go into a fresh download, and only into the text they were written for', () => {
    for (const { at, from, to } of CORRECTIONS) {
      const now = markup(at);
      expect(correct(at, now.replaceAll(to, from)), at).toBe(now);
      expect(correct(at, now), at).toBe(now);
      expect(() => correct(at, 'x'), at).toThrow(at);
    }
  });

  it('each give a reason and a source', () => {
    for (const { at, rule } of CORRECTIONS) expect(RULES[rule]?.why && RULES[rule].source, at).toBeTruthy();
  });
});

// A saved surah is never fetched again, so without this someone who saved the Quran would keep the old colours.
