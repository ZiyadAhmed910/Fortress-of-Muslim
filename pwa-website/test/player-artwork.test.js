import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { artworkFor, drawNameCard } from '../js/player-artwork.js';

// The lock-screen picture behind the Quran player: a trial of three looks on three surahs.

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
  it('shows the designed picture for Al-Fatihah and Al-Baqarah', () => {
    for (const surah of [fatihah, baqarah]) {
      expect(artworkFor(surah)).toEqual([
        { src: 'icons/player-mushaf.jpg?v=build-dev', sizes: '512x512', type: 'image/jpeg' },
      ]);
    }
  });

  it('draws a name card for Aal-i-Imran', () => {
    const { doc, drawn } = fakeDocument();
    const [art] = artworkFor(imran, doc);
    expect(art.src).toMatch(/^data:image\/jpeg/);
    expect(art.sizes).toBe('512x512');
    expect(drawn).toEqual(['سورة', 'آل عمران']);
  });

  it('keeps the app icon for every other surah', () => {
    expect(artworkFor(ikhlas).map((art) => art.src)).toEqual([
      'icons/icon-192.png?v=build-dev',
      'icons/icon-512.png?v=build-dev',
    ]);
  });

  it('falls back to the app icon where a name card cannot be drawn', () => {
    expect(drawNameCard(imran, { createElement: () => ({ getContext: () => null }) })).toBeNull();
    expect(artworkFor({ number: 3 })[0].src).toBe('icons/icon-192.png?v=build-dev');
  });

  it('ships the picture and keeps it for offline use', () => {
    const root = resolve(__dirname, '..');
    expect(existsSync(resolve(root, 'icons/player-mushaf.jpg'))).toBe(true);
    const sw = readFileSync(resolve(root, 'sw.js'), 'utf8');
    expect(sw).toContain('./icons/player-mushaf.jpg?v=${APP_VERSION}');
    expect(sw).toContain('./js/player-artwork.js?v=${APP_VERSION}');
  });
});
