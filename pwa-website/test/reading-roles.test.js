import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { orderedPieces, partHtml, partText } from '../js/dua-layout.js';

// Hisn al-Muslim holds four kinds of reading. Before these were modelled, everything that was not a
// plain supplication was forced into the supplication's shape: 57 of 266 readings had "--" or English
// prose where a transliteration belongs, and two translations stopped mid-sentence. These hold the
// restructure in place. See tools/apply-reading-roles.mjs for how each reading was judged, and
// js/dua-layout.js for the pieces a reading is made of.
const data = JSON.parse(readFileSync(resolve(process.cwd(), 'data/duas.json'), 'utf8'));
const ROLES = ['supplication', 'framed', 'instruction', 'virtue'];
const MACRON = /[āīūḥṣḍṭẓĀĪŪḤṢ`]/;
const ENGLISH_WORD = /\b(said|the|you|and|when|then|whoever|with|his|from|there|if|say|recite|would|used|is|are)\b/i;

const readings = data.entries.flatMap((entry) => entry.parts.map((part, i) => ({
  key: `${entry.id}:${i + 1}`,
  role: entry.partRoles?.[i],
  part,
  text: (kind) => part.filter((s) => s.kind === kind).map((s) => s.text).join(' '),
})));

describe('reading roles', () => {
  it('gives every reading exactly one role', () => {
    for (const entry of data.entries) {
      expect(entry.partRoles, `entry ${entry.id}`).toHaveLength(entry.parts.length);
    }
    for (const r of readings) expect(ROLES, r.key).toContain(r.role);
  });

  it('keeps supplications the overwhelming majority, as the book is', () => {
    const count = (role) => readings.filter((r) => r.role === role).length;
    expect(count('supplication')).toBeGreaterThan(readings.length * 0.7);
    expect(count('framed') + count('instruction') + count('virtue')).toBeGreaterThan(0);
  });

  it('never shows "--" where a transliteration belongs', () => {
    for (const r of readings) {
      expect(r.text('transliteration'), r.key).not.toMatch(/^[-–—\s.]+$/);
    }
  });

  it('never holds English prose in the transliteration slot', () => {
    for (const r of readings) {
      const tr = r.text('transliteration');
      if (!tr) continue;
      // A real transliteration carries macrons and dots; English carries neither. Bracketed notes
      // like "[Recite three times]" sit inside real transliterations and are fine.
      expect(!MACRON.test(tr) && ENGLISH_WORD.test(tr), `${r.key}: "${tr.slice(0, 50)}"`).toBe(false);
    }
  });

  it('gives guidance and virtue readings no transliteration, since there is nothing to recite', () => {
    for (const r of readings.filter((x) => x.role === 'instruction' || x.role === 'virtue')) {
      expect(r.text('transliteration'), r.key).toBe('');
      expect(r.text('translation'), `${r.key} must still say what it means`).not.toBe('');
    }
  });

  it('shows the pieces of every reading in one order: how to say it, the words, then the source', () => {
    const KINDS = ['context', 'heading', 'arabic', 'count', 'transliteration', 'translation', 'note', 'virtue', 'link', 'reference'];
    for (const r of readings) {
      const kinds = r.part.map((s) => s.kind);
      for (const kind of kinds) expect(KINDS, r.key).toContain(kind);
      expect(kinds.filter((kind) => kind === 'reference'), r.key).toHaveLength(1);
      expect(kinds.at(-1), r.key).toBe('reference');
      // The words come before their count, pronunciation and meaning, in every block of the reading.
      kinds.forEach((kind, i) => {
        if (kind === 'count') expect(kinds[i - 1], r.key).toBe('arabic');
        if (kind === 'transliteration') expect(['arabic', 'count'], r.key).toContain(kinds[i - 1]);
        if (kind === 'translation') expect(['arabic', 'count', 'transliteration'], r.key).toContain(kinds[i - 1]);
        if (kind === 'virtue' || kind === 'link') expect(kinds.slice(i), r.key).not.toContain('arabic');
      });
    }
  });

  it('gives every piece the words that say it, and every count its number', () => {
    for (const r of readings) {
      for (const s of r.part) {
        expect(s.text.trim(), `${r.key} ${s.kind}`).not.toBe('');
        if (s.kind === 'count') expect(s.times, r.key).toBeGreaterThan(1);
        if (s.kind === 'link') expect(Boolean(s.dua) !== Boolean(s.surah), r.key).toBe(true);
      }
    }
  });

  it('never leaves how or how often to say a dua inside its words or their meaning', () => {
    for (const r of readings.filter((x) => x.role === 'supplication' || x.role === 'framed')) {
      // 18:3 praises Allah with "the truest thing a slave has said", which is part of the dua, and
      // 26:1 gives its second wording in brackets, as the book does.
      expect(r.text('arabic').replace('ما قالَ العَبْـد', '').replaceAll('(أو قال', ''), r.key).not.toMatch(/قال|مرات|مرَّات|مَرّات|يقول|فليقل/);
      expect(r.text('translation'), r.key).not.toMatch(/[([](recite|say|repeat|three times|to be said)/i);
      expect(r.text('transliteration').replace(/\[[^\]]*\]/g, ''), r.key).not.toMatch(/\b(recite|times|then|say|when)\b/i);
    }
  });

  it('leaves no footnote number of the printed book in the text', () => {
    for (const r of readings) expect(r.text('translation'), r.key).not.toMatch(/[a-z][.,]?\d(\s|$)|\.\d\s/i);
  });

  it('translates every block that is to be recited', () => {
    for (const r of readings.filter((x) => x.role === 'supplication' || x.role === 'framed')) {
      const count = (kind) => r.part.filter((s) => s.kind === kind).length;
      expect(count('translation'), r.key).toBe(count('arabic'));
      expect(count('transliteration'), r.key).toBe(count('arabic'));
    }
  });

  it('still has Arabic for every reading', () => {
    for (const r of readings) expect(r.text('arabic').trim(), r.key).not.toBe('');
  });
});

describe('the reader and Share', () => {
  const chapter = (id) => data.entries.find((entry) => entry.id === id);

  it('marks which words are recited and which only explain them', () => {
    const html = partHtml(chapter(26).parts[0], chapter(26).partRoles[0]);
    expect(html).toMatch(/^<div class="segment context">.*two Rak&#39;ahs/);
    expect(html.match(/class="segment arabic"/g)).toHaveLength(1);
    expect(html).toContain('href="/quran/3/159"');
  });

  it('puts the meaning first where there is nothing to recite', () => {
    const [, , , , part] = chapter(15).parts;
    expect(orderedPieces(part, 'instruction').map((s) => s.kind)).toEqual(['translation', 'arabic', 'reference']);
    expect(partHtml(part, 'instruction')).toContain('segment arabic quiet');
  });

  it('says how many times in what is shared', () => {
    expect(partText(chapter(27).parts[8])).toContain('(Say it 3 times)');
    expect(partText(chapter(27).parts[4])).toMatch(/Morning[\s\S]+Evening/);
  });
});

describe('specific repairs', () => {
  const find = (key) => readings.find((r) => r.key === key);

  it('restores the adhan and adhkar readings of chapter 45 as guidance', () => {
    const e45 = data.entries.find((e) => e.id === 45);
    expect(e45.partRoles).toEqual(['supplication', 'instruction', 'instruction']);
    expect(find('45:2').text('arabic')).toBe('الْأَذَانُ');
    expect(find('45:3').text('arabic')).toBe('الْأَذْكَارُ وَقِرَاءَةُ الْقُرْآنِ');
  });

  it('keeps the corrected Arabic of the seeking-refuge reading', () => {
    expect(find('45:1').text('arabic')).toBe('أَعُوذُ بِاللَّهِ مِنَ الشَّيطَانِ الرَّجِيمِ');
  });

  it('finishes the two translations that had been cut off mid-sentence', () => {
    // 108:2 stopped at "...has completed his faith:" and 131:1 at "Abdullah bin 'Amr said:".
    expect(find('108:2').text('translation')).toMatch(/to be just with oneself, to spread greetings/);
    expect(find('131:1').text('translation')).toMatch(/counting the glorification of his Lord on his right hand/);
  });

  it('keeps the narration of 48 and 51:2 as context rather than losing it', () => {
    expect(find('48:1').text('context')).toMatch(/seek Allah's protection for Al-Hasan and Al-Husain/);
    expect(find('51:2').text('context')).toMatch(/dipped his hands in water/);
  });

  it('keeps every transliteration, the evening one of 27:5 included', () => {
    expect(find('27:5').text('transliteration')).toMatch(/^Allāhumma bika aṣbaḥnā[\s\S]+Allāhumma bika amsaynā/);
    expect(find('33:1').text('transliteration')).toMatch(/Subḥāna/);
    expect(find('56:1').text('transliteration')).toMatch(/a`idh’hu/);
  });
});

describe('the morning and evening remembrances', () => {
  const chapter = JSON.parse(readFileSync(resolve(process.cwd(), 'data/duas.json'), 'utf8')).entries[26];

  it('say of every part when it is for', () => {
    for (const [index, part] of chapter.parts.entries()) {
      const first = part.find((segment) => segment.kind === 'context');
      expect(first?.text, `27:${index + 1}`).toMatch(/in the (morning|evening)|during the day/i);
    }
  });

  it('name the lines of the evening as well as those of the morning', () => {
    const chapter = data.entries.find((entry) => entry.id === 27);
    const html = partHtml(chapter.parts[4], 'supplication');
    expect(html.match(/>Pronunciation</g)).toHaveLength(2);
    expect(html.match(/>Meaning</g)).toHaveLength(2);
  });

  it('print both in full where the words change', () => {
    for (const number of [4, 5, 7, 8, 16, 17]) {
      const kinds = chapter.parts[number - 1];
      const morning = kinds.findIndex((segment) => segment.text === 'Morning');
      const evening = kinds.findIndex((segment) => segment.text === 'Evening');
      expect(morning, `27:${number}`).toBeGreaterThanOrEqual(0);
      for (const block of [kinds.slice(morning, evening), kinds.slice(evening)]) {
        for (const kind of ['arabic', 'transliteration', 'translation']) {
          expect(block.filter((segment) => segment.kind === kind), `27:${number} ${kind}`).toHaveLength(1);
        }
      }
    }
  });
});
