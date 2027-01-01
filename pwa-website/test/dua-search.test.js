import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { enrichEntry, findMatch, matchesSearch, matchingPart, normalizeSearch } from '../js/categories.js';

const entries = JSON.parse(readFileSync(resolve(process.cwd(), 'data/duas.json'), 'utf8')).entries.map(enrichEntry);
const find = (query) => entries.filter((entry) => matchesSearch(entry, normalizeSearch(query))).map((entry) => entry.id);

// Nobody types vowel marks, and the data has them on nearly every letter: typed plainly, these found nothing.
describe('searching the duas in Arabic', () => {
  it.each([
    ['أستخيرك', 26], ['آمنت بالله', 40], ['رب اغفر لي', 20], ['الملك القدوس', 33],
    ['لا حول ولا قوة إلا بالله', 10], ['سبحان الله', 130], ['اللهم إني أعوذ بك', 27],
  ])('finds %s without its vowel marks', (query, chapter) => {
    expect(find(query)).toContain(chapter);
  });

  it('takes one alif, hamza, ya or ta marbuta for another', () => {
    for (const [typed, written] of [['استخيرك', 'أستخيرك'], ['امنت بالله', 'آمنت بالله'], ['علي كل شيء قدير', 'على كل شئ قدير'], ['رحمه الله', 'رحمة الله']]) {
      expect(find(typed).length, typed).toBeGreaterThan(0);
      expect(find(typed), typed).toEqual(find(written));
    }
  });

  it('finds a passage of the Quran typed without the numbers of its verses', () => {
    for (const passage of ['قل هو الله احد الله الصمد', 'قل اعوذ برب الفلق من شر ما خلق', 'له ما في السماوات وما في الارض', 'له ما في السموات وما في الارض']) {
      for (const id of [25, 27, 28]) expect(find(passage), passage).toContain(id);
    }
  });

  it('does not mind a comma between two words, or a phrase copied with every mark', () => {
    const [arabic] = entries.find((entry) => entry.id === 26).parts[0].filter((segment) => segment.kind === 'arabic');
    expect(find(arabic.text)).toEqual([26]);
    expect(normalizeSearch('لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ')).toBe('له الملك وله الحمد');
  });
});

describe('searching the duas in English', () => {
  it.each([['istikhara', 26], ['wudu', 8], ['adhan', 15], ['Janazah', 55], ['sujud', 19], ['iftar', 68], ['talbiyah', 115], ['qunut', 32], ['sayyidul istighfar', 27]])('knows %s', (name, id) => {
    expect(find(name)).toContain(id);
  });

  it('finds a pronunciation without its accents and signs', () => {
    expect(find('audhu billah')).toContain(40);
    expect(find("a'udhu billah")).toEqual(find('audhu billah'));
  });

  it('finds words that people join or split, and passes over ﷺ', () => {
    expect(find('alhamdulillah')).toEqual(find('alhamdu lillah'));
    expect(find('subhan allah')).toEqual(find('subhanallah'));
    expect(find('prophet after the')).toContain(23);
  });

  it('finds a count in figures or in words', () => {
    for (const id of [16, 17, 19, 33, 37, 124]) expect(find('three times')).toContain(id);
    for (const id of find('3 times')) expect(find('three times')).toContain(id);
  });

  it('finds everything for nothing typed, and nothing for nonsense', () => {
    expect(find('')).toHaveLength(entries.length);
    expect(find('zzqx')).toEqual([]);
  });
});

describe('marking what was found in a title', () => {
  const marked = (text, query) => {
    const match = findMatch(text, normalizeSearch(query));
    return match && text.slice(...match);
  };

  it('opens a dua at the part that has the words, and at its start when the title has them', () => {
    const part = (id, query) => matchingPart(entries.find((entry) => entry.id === id), normalizeSearch(query)) + 1;
    expect(part(28, 'سبحان الله')).toBe(8);
    expect(part(28, 'before sleeping')).toBe(1);
    expect(part(28, '')).toBe(1);
    for (const entry of entries) expect(matchingPart(entry, normalizeSearch('allah'))).toBeLessThan(entry.parts.length);
  });

  it('marks the words as they are written', () => {
    expect(marked('Before sleeping', 'SLEEP')).toBe('sleep');
    expect(marked("Qur'an recitation", 'recit')).toBe('recit');
    expect(marked('Dua (after takbeer) here', 'takbeer here')).toBe('takbeer) here');
    expect(marked('دُعَاءُ الِاسْتِخَارَةِ', 'الاستخاره')).toContain('الِاسْتِخَارَةِ'.slice(0, 5));
    expect(marked('Before sleeping', 'waking')).toBeNull();
  });
});
