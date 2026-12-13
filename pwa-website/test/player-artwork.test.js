import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { artworkFor, drawNameCard } from '../js/player-artwork.js';

// The lock-screen picture behind the Quran player: the surah's name card, for every surah.

const fatihah = { number: 1, nameArabic: 'الفاتحة' };
const baqarah = { number: 2, nameArabic: 'البقرة' };
const imran = { number: 3, nameArabic: 'آل عمران' };
const ikhlas = { number: 112, nameArabic: 'الإخلاص' };

// A canvas that records what was drawn, since happy-dom has none.
function fakeDocument() {
  const drawn = [];
  const ctx = new Proxy({
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    measureText: (text) => ({ width: text.length * 40 }),
    fillText: (text) => drawn.push(text),
  }, {
    get: (target, key) => (key in target ? target[key] : () => {}),
    set: (target, key, value) => { target[key] = value; return true; },
  });
  const canvas = { getContext: () => ctx, toDataURL: (type) => `data:${type};base64,AAAA` };
  return { drawn, doc: { createElement: () => canvas } };
}

describe('the lock-screen picture', () => {
  it('draws a name card for every surah', () => {
    for (const surah of [fatihah, baqarah, imran, ikhlas]) {
      const { doc, drawn } = fakeDocument();
      const [art] = artworkFor(surah, doc);
      expect(art.src).toMatch(/^data:image\/jpeg/);
      expect(art.sizes).toBe('512x512');
      expect(art.type).toBe('image/jpeg');
      expect(drawn).toEqual(['سورة', surah.nameArabic]);
    }
  });

  it('draws each card once and reuses it', () => {
    const { doc, drawn } = fakeDocument();
    const first = artworkFor({ number: 50, nameArabic: 'ق' }, doc);
    const again = artworkFor({ number: 50, nameArabic: 'ق' }, doc);
    expect(again).toEqual(first);
    expect(drawn).toEqual(['سورة', 'ق']);
  });

  it('shows the app icon where a name card cannot be drawn', () => {
    expect(drawNameCard(imran, { createElement: () => ({ getContext: () => null }) })).toBeNull();
    expect(artworkFor({ number: 60, nameArabic: 'الممتحنة' }, { createElement: () => ({ getContext: () => null }) })[0].src)
      .toBe('icons/icon-192.png?v=build-dev');
  });

  it('shows the app icon while the surah name is not known', () => {
    expect(artworkFor({ number: 7 }).map((art) => art.src)).toEqual([
      'icons/icon-192.png?v=build-dev',
      'icons/icon-512.png?v=build-dev',
    ]);
  });

  it('keeps the module for offline use', () => {
    const sw = readFileSync(resolve(__dirname, '..', 'sw.js'), 'utf8');
    expect(sw).toContain('./js/player-artwork.js?v=${APP_VERSION}');
  });
});
