import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { downloadFullQuran, savedSurahNumbers } from '../js/on-demand/quran-offline.js';
import { writeQuranStorage } from '../js/quran.js';

// "Download the full Quran" used to fetch every surah and rely on the service worker to store each
// one on the way past. With no worker in control -- a hard reload, or the first visit before it took
// over -- every surah was fetched, "Saved" was shown, and nothing was kept. These run with no worker
// at all, so the only way a surah ends up stored is the download writing it itself.
const SURAHS = 114;
let stores;
let requested;
let failing;

const index = { surahs: Array.from({ length: SURAHS }, (_, i) => ({ number: i + 1, nameSimple: `S${i + 1}`, ayahCount: 3 })) };

beforeEach(() => {
  stores = new Map();
  requested = [];
  failing = new Set();
  globalThis.caches = {
    has: async (name) => stores.has(name),
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        keys: async () => [...store.keys()].map((url) => new Request(url)),
        match: async (url) => store.get(typeof url === 'string' ? url : url.url),
        put: async (url, response) => { store.set(typeof url === 'string' ? url : url.url, response); },
      };
    },
  };
  globalThis.fetch = async (url) => {
    const href = String(url);
    requested.push(href);
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (href.endsWith('/index.json')) return new Response(JSON.stringify(index));
    const number = Number(/surah-(\d+)\.json$/.exec(href)?.[1]);
    if (failing.has(number)) return new Response('', { status: 503 });
    return new Response(JSON.stringify({ number }));
  };
});

afterEach(() => {
  delete globalThis.caches;
  delete globalThis.fetch;
});

const surahRequests = () => requested.filter((url) => /surah-\d+\.json$/.test(url));

describe('downloading the whole Quran for offline reading', () => {
  it('stores every surah itself, with no service worker involved', async () => {
    const result = await downloadFullQuran();
    expect(result).toMatchObject({ total: SURAHS, failed: 0, skipped: 0 });
    expect((await savedSurahNumbers()).size).toBe(SURAHS);
    expect(stores.has('fortress-quran-v1')).toBe(true);
  });

  it('keeps the shared Uthmani font with the text, once across repeated downloads', async () => {
    await downloadFullQuran();
    await downloadFullQuran();
    const font = new URL('./data/quran/fortress-naskh-v1.woff2', document.baseURI).href;
    expect(requested.filter((url) => url === font)).toHaveLength(1);
    expect(stores.get('fortress-quran-v1').has(font)).toBe(true);
  });

  it('stores them under absolute addresses, the same ones the worker looks up', async () => {
    await downloadFullQuran();
    const keys = [...stores.get('fortress-quran-v1').keys()];
    expect(keys.every((key) => /^https?:\/\//.test(key))).toBe(true);
  });

  it('picks up where it left off instead of starting again', async () => {
    failing = new Set([5, 50, 100]);
    const first = await downloadFullQuran();
    expect(first.failed).toBe(3);
    failing = new Set();
    requested = [];
    const second = await downloadFullQuran();
    expect(second).toMatchObject({ failed: 0, skipped: SURAHS - 3 });
    expect(surahRequests().map((url) => Number(/surah-(\d+)/.exec(url)[1])).sort((a, b) => a - b)).toEqual([5, 50, 100]);
    expect((await savedSurahNumbers()).size).toBe(SURAHS);
  });

  it('fetches nothing once everything is saved', async () => {
    await downloadFullQuran();
    requested = [];
    const again = await downloadFullQuran();
    expect(again.skipped).toBe(SURAHS);
    expect(surahRequests()).toEqual([]);
  });

  it('counts progress from what is already saved and ends at the total', async () => {
    failing = new Set([7]);
    await downloadFullQuran();
    failing = new Set();
    const progress = [];
    await downloadFullQuran((done, total) => progress.push([done, total]));
    expect(progress[0]).toEqual([SURAHS - 1, SURAHS]);
    expect(progress[progress.length - 1]).toEqual([SURAHS, SURAHS]);
  });

  it('saves the word-by-word files too, so word mode works offline', async () => {
    await downloadFullQuran();
    const keys = [...stores.get('fortress-quran-v1').keys()];
    expect(keys.filter((key) => /words-\d+\.json$/.test(key))).toHaveLength(SURAHS);
    expect((await savedSurahNumbers({ withWords: true })).size).toBe(SURAHS);
  });

  it('only fetches the word file for a surah whose text was saved before', async () => {
    const cache = await caches.open('fortress-quran-v1');
    for (let number = 1; number <= SURAHS; number += 1) {
      await cache.put(new URL(`./data/quran/surah-${number}.json`, document.baseURI).href, new Response('{}'));
    }
    requested = [];
    const result = await downloadFullQuran();
    expect(result).toMatchObject({ failed: 0, skipped: 0 });
    expect(surahRequests()).toEqual([]);
    expect(requested.filter((url) => /words-\d+\.json$/.test(url))).toHaveLength(SURAHS);
  });

  it('saves the IndoPak text and its font too, when that is the writing style chosen', async () => {
    await downloadFullQuran();
    expect([...stores.get('fortress-quran-v1').keys()].join()).not.toMatch(/indopak/);
    writeQuranStorage({ script: 'indopak' });
    requested = [];
    expect(await downloadFullQuran()).toMatchObject({ failed: 0, skipped: 0 });
    expect(surahRequests()).toEqual([]);
    const keys = [...stores.get('fortress-quran-v1').keys()];
    expect(keys.filter((key) => /indopak-v1\/\d+\.json$/.test(key))).toHaveLength(SURAHS);
    expect(requested.filter((url) => /indopak-v1\/font\.woff2$/.test(url))).toHaveLength(1);
    expect((await downloadFullQuran()).skipped).toBe(SURAHS);
    writeQuranStorage({ script: 'uthmani' });
  });

  it('reports nothing saved when the cache does not exist, without creating it', async () => {
    expect((await savedSurahNumbers()).size).toBe(0);
    expect(stores.has('fortress-quran-v1')).toBe(false);
  });
});
