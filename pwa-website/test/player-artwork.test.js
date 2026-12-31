import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  artworkFor, drawNameCard, loadSurahPicture, saveSurahPicture, SURAH_ART_CACHE, surahPictureUrl,
} from '../js/player-artwork.js';

// The lock-screen picture behind the Quran player: each surah's own picture once it is saved, and
// its name card until then.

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
  // Without a Cache API, as here, no picture can be had, which is when the card is drawn.
  const noPicture = (surah) => loadSurahPicture(surah.number);

  it('draws a name card for a surah whose picture cannot be had', async () => {
    for (const surah of [fatihah, baqarah, imran, ikhlas]) {
      const { doc, drawn } = fakeDocument();
      expect(artworkFor(surah, doc)[0].src).toBe('icons/icon-192.png?v=build-dev');
      expect(drawn).toEqual([]);
      await noPicture(surah);
      const [art] = artworkFor(surah, doc);
      expect(art.src).toMatch(/^data:image\/jpeg/);
      expect(art.sizes).toBe('512x512');
      expect(art.type).toBe('image/jpeg');
      expect(drawn).toEqual(['سورة', surah.nameArabic]);
    }
  });

  it('draws each card once and reuses it', async () => {
    const { doc, drawn } = fakeDocument();
    await noPicture({ number: 50 });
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

  it('ships one picture for each of the 114 surahs, and keeps them out of the install', () => {
    const files = readdirSync(resolve(__dirname, '..', 'assets', 'surah-art')).filter((f) => f.endsWith('.jpg'));
    expect(files).toHaveLength(114);
    expect(files).toContain('001.jpg');
    expect(files).toContain('114.jpg');
    const sw = readFileSync(resolve(__dirname, '..', 'sw.js'), 'utf8');
    expect(sw).not.toMatch(/surah-art\/\d{3}\.jpg/);
    expect(sw).toContain(`const SURAH_ART_CACHE = '${SURAH_ART_CACHE}'`);
  });
});

// A Cache API and a network, in memory.
function fakeStorage({ online = true } = {}) {
  const stored = new Map();
  const fetched = [];
  const cache = {
    match: async (url) => stored.get(url)?.clone() ?? undefined,
    put: async (url, response) => { stored.set(url, response); },
  };
  vi.stubGlobal('caches', { open: async (name) => { expect(name).toBe(SURAH_ART_CACHE); return cache; } });
  vi.stubGlobal('fetch', async (url) => {
    fetched.push(url);
    if (!online) throw new TypeError('Failed to fetch');
    return new Response(new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' }), {
      headers: { 'content-type': 'image/jpeg' },
    });
  });
  return { stored, fetched };
}

describe('each surah\'s own picture', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('names the picture by the surah\'s number', () => {
    expect(surahPictureUrl(1)).toBe('assets/surah-art/001.jpg?v=1');
    expect(surahPictureUrl(114)).toBe('assets/surah-art/114.jpg?v=1');
  });

  it('shows the app icon first, then the picture once it has arrived', async () => {
    const { stored } = fakeStorage();
    const { doc, drawn } = fakeDocument();
    const ready = vi.fn();
    const [first] = artworkFor({ number: 113, nameArabic: 'الفلق' }, doc, ready);
    // Drawing the name takes a phone's whole attention just as the recitation is starting, so it waits.
    expect(first.src).toBe('icons/icon-192.png?v=build-dev');
    expect(drawn).toEqual([]);
    await vi.waitFor(() => expect(ready).toHaveBeenCalledWith(113));
    const [picture] = artworkFor({ number: 113, nameArabic: 'الفلق' }, doc, ready);
    expect(picture.src).toMatch(/^data:image\/jpeg;base64,/);
    expect(picture.src).not.toBe(first.src);
    expect(picture.sizes).toBe('512x512');
    expect([...stored.keys()]).toEqual(['assets/surah-art/113.jpg?v=1']);
  });

  it('says so when the picture cannot be fetched, so that the name card takes its place', async () => {
    fakeStorage({ online: false });
    const { doc } = fakeDocument();
    const over = vi.fn();
    artworkFor({ number: 98, nameArabic: 'البينة' }, doc, over);
    await vi.waitFor(() => expect(over).toHaveBeenCalledWith(98));
    expect(artworkFor({ number: 98, nameArabic: 'البينة' }, doc, over)[0].src).toBe('data:image/jpeg;base64,AAAA');
  });

  it('keeps the name card when the picture cannot be fetched, and does not ask again at every ayah', async () => {
    const { fetched } = fakeStorage({ online: false });
    const { doc } = fakeDocument();
    expect(await loadSurahPicture(97)).toBe(false);
    for (let i = 0; i < 5; i += 1) {
      expect(artworkFor({ number: 97, nameArabic: 'القدر' }, doc)[0].src).toBe('data:image/jpeg;base64,AAAA');
    }
    await Promise.resolve();
    expect(fetched).toEqual(['assets/surah-art/097.jpg?v=1']);
  });

  it('uses a saved picture without going to the network', async () => {
    const { fetched } = fakeStorage();
    await saveSurahPicture(36);
    expect(fetched).toHaveLength(1);
    vi.stubGlobal('fetch', async () => { throw new TypeError('offline'); });
    expect(await loadSurahPicture(36)).toBe(true);
  });

  it('saves nothing for a number that is not a surah', async () => {
    const { fetched } = fakeStorage();
    expect(await saveSurahPicture(0)).toBeNull();
    expect(await saveSurahPicture(115)).toBeNull();
    expect(fetched).toEqual([]);
  });
});
