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
const ofRule = {
  // A bare alif, the lam before a sun letter, a letter with no vowel of its own.
  ham_wasl: ({ piece }) => /^[ا\uf61f]$/.test(piece),
  laam_shamsiyah: ({ piece, next }) => piece === 'ل' && 'تثدذرزسشصضطظلن'.includes(next[0]) && next[1] === SHADDA,
  slnt: ({ piece }) => /^[اویىئؤ]$/.test(piece),
  madda_normal: ({ piece }) => /^[\u0670\u0656\u0657\u06e7ایو]/.test(piece) && !/[\u0653\u06e4]/.test(piece),
  madda_permissible: ({ piece }) => /^[اویى\u0670\u0657\u0656]\u0652?$/.test(piece),
  madda_obligatory: ({ piece }) => /[\u0653\u06e4]$/.test(piece),
  madda_necessary: ({ piece }) => /[\u0653\u06e4]$/.test(piece),
  ghunnah: ({ piece }) => /^[نم]\u0651$/.test(piece),
  qalaqah: ({ piece, rest }) => /^[قطبجد]\u0652?$/.test(piece) && (piece.length === 2 || !/[ء-يٹ-ۓ]/.test(rest)),
  idgham_mutajanisayn: ({ piece, next }) => /^[دتطذثب]\u0652?$/.test(piece) && next.includes(SHADDA),
  idgham_mutaqaribayn: ({ piece, next }) => /^[لق]\u0652?$/.test(piece) && next.includes(SHADDA),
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

describe('the tajweed colours of the IndoPak text', () => {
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
          places.push({ rule: RULES[flat[i + 2]], piece: text.slice(start, at), next: text.slice(at, at + 3), rest: text.slice(at) });
        }
        const say = (place, why) => wrong.push(`${number}:${index + 1} ${place.rule} "${place.piece}" ${why}`);
        for (let i = 0; i < places.length; i += 1) {
          const place = places[i];
          count += 1;
          if (/\s/.test(place.piece) || !place.piece) say(place, 'crosses a space');
          if (ofRule[place.rule]) {
            if (!ofRule[place.rule](place)) say(place, `before ${place.next}`);
            continue;
          }
          const inside = /^[نم][\u0652\u06e2\ue000-\uf8ff]*([ء-يٹ-ۓ])\u0651?$/.exec(place.piece);
          if (inside) {
            if (!meets[place.rule].includes(inside[1])) say(place, `meets ${inside[1]}`);
            continue;
          }
          const starts = /shafawi/.test(place.rule) ? /^م\u0652?$/ : /^ن[\u0652\u06e2\ue000-\uf8ff]*$|[\u064b\u064c\u064d]/;
          if (!starts.test(place.piece)) { say(place, 'is no noon, tanween or meem'); continue; }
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
    expect([...draw(1).querySelectorAll('.tj')].map((mark) => [mark.className, mark.textContent])).toEqual([['tj tj-ham_wasl', 'ا'], ['tj tj-qalaqah', 'د']]);
  });

  it('still shows the ayahs, plain, when the colours cannot be had', async () => {
    const { draw } = await load(112, { coloursFail: true });
    expect(draw(1).textContent.length).toBeGreaterThan(5);
    expect(draw(1).querySelector('.tj')).toBeNull();
  });
});
