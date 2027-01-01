import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The tajweed colours of the IndoPak writing style. tools/indopak-tajweed/ keeps one only where two sources
// agree. This is the third check: every coloured place must stand on letters its rule can apply to, read
// from the makers' text alone.
const json = (path) => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const numbers = Array.from({ length: 114 }, (_, i) => i + 1);
const RULES = eval(/const RULES = (\[[\s\S]*?\]);/.exec(read('js/on-demand/quran-indopak.js'))[1]);

const SHADDA = '\u0651';
const LETTER = '[ء-ؿف-يٹ-ۓ\uf61f]';
// A piece is whole letters: each with the signs on it, and lam with the alif joined to it.
const lettersIn = (piece) => piece.replace(/ـ/g, '').match(new RegExp(`${LETTER}|[^\\s]`, 'g')).filter((char) => new RegExp(LETTER).test(char)).join('');
const MADD_SIGN = /[\u0653\u06e4]/;
const SMALL_VOWEL = /[\u0670\u0656\u0657\u06e7]/;
const ofRule = {
  // An alif with no vowel, the lam before a sun letter, a letter with no vowel of its own.
  ham_wasl: ({ piece }) => /^[ا\uf61f]$/.test(piece),
  laam_shamsiyah: ({ piece, next }) => piece === 'ل' && 'تثدذرزسشصضطظلن'.includes(next[0]) && next[1] === SHADDA,
  slnt: ({ piece }) => /^[اویىئؤ][^\u064b-\u0652]*$/.test(piece),
  // A long letter, or a letter with a small standing vowel on it.
  madda_normal: ({ piece }) => (SMALL_VOWEL.test(piece) || /^(لَ)?[ایو]/.test(piece)) && !MADD_SIGN.test(piece),
  madda_permissible: ({ piece }) => /^(ل\u0651?َ)?[ایوى]\u0652?$/.test(piece) || SMALL_VOWEL.test(piece),
  madda_obligatory: ({ piece }) => MADD_SIGN.test(piece),
  madda_necessary: ({ piece }) => MADD_SIGN.test(piece),
  ghunnah: ({ piece }) => /^[نم]\u0651/.test(piece),
  qalaqah: ({ piece, rest }) => /^[قطبجد]\u0652/.test(piece) || (/^[قطبجد]/.test(piece) && !new RegExp(LETTER).test(rest)),
  idgham_mutajanisayn: ({ piece, next }) => /^[دتطذثب]\u0652?/.test(piece) && next.includes(SHADDA),
  idgham_mutaqaribayn: ({ piece, next }) => /^[لق]\u0652?/.test(piece) && next.includes(SHADDA),
};
// A noon, tanween or meem and the letter it meets, in one piece inside a word or two across words.
const meets = {
  ikhafa: 'تثجدذزسشصضطظفقكک',
  idgham_ghunnah: 'ینمو',
  idgham_wo_ghunnah: 'لر',
  iqlab: 'ب',
  ikhafa_shafawi: 'ب',
  idgham_shafawi: 'م',
};
const TANWEEN = /[\u064b\u064c\u064d]/;

describe('the tajweed colours of the IndoPak text', () => {
  it('carries every Uthmani standing alif colour over to its carrier before a silent waw', () => {
    let matched = 0;
    for (const number of numbers) {
      const { ayahs } = json(`data/quran/indopak-v1/${number}.json`);
      const uthmani = json(`data/quran/surah-${number}.json`).ayahs;
      const colours = json(`data/quran/indopak-tajweed-v1/${number}.json`);
      ayahs.forEach((text, index) => {
        const marks = new Map();
        const flat = colours[index];
        for (let i = 0, at = 0; i < flat.length; i += 3) {
          const start = at + flat[i];
          at = start + flat[i + 1];
          marks.set(start, { end: at, rule: RULES[flat[i + 2]] });
        }
        const sources = [...uthmani[index].tj.matchAll(/<tajweed class=(madda_normal)>وٰ<\/tajweed>/g)];
        const waws = [...text.matchAll(/ٰو/g)].map((hit) => hit.index + 1).filter((at) => marks.get(at)?.rule === 'slnt');
        if (sources.length || waws.length) {
          expect(waws, `${number}:${index + 1}`).toHaveLength(sources.length);
          waws.forEach((at, i) => {
            expect(marks.get(at - 2), `${number}:${index + 1}`).toEqual({ end: at, rule: sources[i][1] });
            matched += 1;
          });
        }
      });
    }
    expect(matched).toBe(182);
  });

  it('stand on letters their rule applies to, all of them', () => {
    const wrong = [];
    let count = 0;
    for (const number of numbers) {
      const { ayahs } = json(`data/quran/indopak-v1/${number}.json`);
      const colours = json(`data/quran/indopak-tajweed-v1/${number}.json`);
      expect(colours).toHaveLength(ayahs.length);
      ayahs.forEach((text, index) => {
        const flat = colours[index];
        const places = [];
        for (let i = 0, at = 0; i < flat.length; i += 3) {
          const start = at + flat[i];
          at = start + flat[i + 1];
          places.push({ touches: flat[i] === 0, rule: RULES[flat[i + 2]], piece: text.slice(start, at), next: text.slice(at, at + 3), rest: text.slice(at) });
        }
        const say = (place, why) => wrong.push(`${number}:${index + 1} ${place.rule} "${place.piece}" ${why}`);
        for (let i = 0; i < places.length; i += 1) {
          const place = places[i];
          count += 1;
          if (/\s/.test(place.piece) || !place.piece) say(place, 'crosses a space');
          if (!new RegExp(`^(ـ|${LETTER})`).test(place.piece)) say(place, 'begins with a sign, not a letter');
          if (!new RegExp(`^(\\s|ـ|[\uf658\uf664-\uf669]|${LETTER}|$)`).test(place.rest.slice(0, 1))) say(place, 'leaves out a sign of its last letter');
          if (/ل[\u064b-\u0652]*$/.test(place.piece) && /^ا/.test(place.rest)) say(place, 'cuts lam from its alif');
          if (ofRule[place.rule]) {
            if (!ofRule[place.rule](place)) say(place, `before ${place.next}`);
            continue;
          }
          const letters = lettersIn(place.piece);
          if (/^ن/.test(letters) && letters.length > 1 && meets[place.rule].includes(letters[1])) continue;
          // The tanween may stand on a letter that already shows its own rule. The alif or ya it is written on
          // then shows this one.
          const seat = /^[ای][^\u064b-\u0652]*$/.test(place.piece) && place.touches && TANWEEN.test(places[i - 1]?.piece);
          if (!seat && meets[place.rule].includes(letters[0]) && TANWEEN.test(places[i - 1]?.piece)) continue;
          const starts = /shafawi/.test(place.rule) ? /^م/ : /^ن\u0652?|[\u064b\u064c\u064d]/;
          if (!seat && !starts.test(place.piece)) { say(place, 'is no noon, tanween or meem'); continue; }
          const other = places[i + 1];
          i += 1;
          count += 1;
          if (other?.rule !== place.rule || !meets[place.rule].includes(other.piece[0])) say(place, `then "${other?.piece}"`);
        }
      });
    }
    expect(wrong.slice(0, 40)).toEqual([]);
    expect(count).toBeGreaterThan(57_000);
  }, 30_000);
});

describe('drawing them', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function load(number, { coloursFail = false } = {}) {
    vi.resetModules();
    vi.stubGlobal('fetch', async (url) => {
      if (coloursFail && url.includes('tajweed')) return { ok: false, status: 503 };
      return { ok: true, json: async () => json(url.replace(/^\.\//, '')) };
    });
    vi.stubGlobal('FontFace', class { async load() { return this; } });
    Object.defineProperty(document, 'fonts', { configurable: true, value: new Set() });
    const style = await import('../js/on-demand/quran-indopak.js');
    await style.loadSurah(number);
    const line = document.createElement('p');
    return { style, draw: (ayah, tajweed = true) => { line.innerHTML = style.ayahHtml(number, ayah, { tajweed }); return line; } };
  }

  it('changes no letter, whichever way the setting is', async () => {
    for (const number of [1, 2, 18, 53, 72, 112]) {
      const { ayahs } = json(`data/quran/indopak-v1/${number}.json`);
      const { draw } = await load(number);
      ayahs.forEach((text, i) => {
        expect(draw(i + 1).textContent).toBe(text);
        expect(draw(i + 1, false).textContent).toBe(text);
        expect(draw(i + 1, false).querySelector('.tj')).toBeNull();
      });
    }
  });

  it('uses the class names, and so the colours, of the Uthmani text', async () => {
    const css = read('css/online.css');
    for (const rule of RULES) expect(css).toContain(`.tj-${rule}`);
    const { draw } = await load(112);
    expect([...draw(1).querySelectorAll('.tj')].map((mark) => [mark.className, mark.textContent])).toEqual([['tj tj-ham_wasl', 'ا'], ['tj tj-qalaqah', 'دٌ']]);
  });

  it('still shows the ayahs, plain, when the colours cannot be had', async () => {
    const { draw } = await load(112, { coloursFail: true });
    expect(draw(1).textContent.length).toBeGreaterThan(5);
    expect(draw(1).querySelector('.tj')).toBeNull();
  });
});
