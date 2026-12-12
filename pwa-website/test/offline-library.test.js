import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  completeSurahs,
  deleteSurahAudio,
  estimateDownloadBytes,
  keepDownloads,
  parseAyahAudioUrl,
  recitersWithSurah,
  savedRecitation,
} from '../js/offline-library.js';

// Settings > Data lists saved recitation surah by surah, with a Remove for each, read from the audio
// cache itself. These run against a fake cache holding files under both addresses the app uses.
const OWN = 'https://media.fortressofmuslim.org/quran';
const EXTERNAL = 'https://everyayah.com/data';
const file = (base, reciter, surah, ayah) => `${base}/${reciter}/${String(surah).padStart(3, '0')}${String(ayah).padStart(3, '0')}.mp3`;
let store;

const audio = (bytes) => new Response('x', { headers: { 'content-length': String(bytes) } });

beforeEach(() => {
  store = new Map();
  globalThis.caches = {
    has: async (name) => name === 'fortress-quran-audio-v1' && store.size > 0,
    open: async () => ({
      keys: async () => [...store.keys()].map((url) => new Request(url)),
      match: async (request) => store.get(typeof request === 'string' ? request : request.url),
      delete: async (request) => store.delete(typeof request === 'string' ? request : request.url),
    }),
  };
});

afterEach(() => {
  delete globalThis.caches;
});

describe('reading an audio address', () => {
  it('finds the reciter, surah and ayah on either source', () => {
    expect(parseAyahAudioUrl(file(OWN, 'Alafasy_128kbps', 2, 255))).toEqual({ reciter: 'Alafasy_128kbps', surah: 2, ayah: 255 });
    expect(parseAyahAudioUrl(file(EXTERNAL, 'Husary_128kbps', 114, 6))).toEqual({ reciter: 'Husary_128kbps', surah: 114, ayah: 6 });
  });

  it('ignores word audio and anything else', () => {
    expect(parseAyahAudioUrl(`${OWN}/wbw/001_001_001.mp3`)).toBeNull();
    expect(parseAyahAudioUrl('https://audio.qurancdn.com/wbw/001_001_001.mp3')).toBeNull();
    expect(parseAyahAudioUrl('https://example.org/data/quran/surah-1.json')).toBeNull();
    expect(parseAyahAudioUrl('not a url')).toBeNull();
  });
});

describe('the saved recitation list', () => {
  beforeEach(() => {
    for (let ayah = 1; ayah <= 7; ayah += 1) store.set(file(OWN, 'Alafasy_128kbps', 1, ayah), audio(100));
    // The same surah also stored under the old address: one copy as far as ayahs go, both count as space.
    store.set(file(EXTERNAL, 'Alafasy_128kbps', 1, 1), audio(100));
    for (let ayah = 1; ayah <= 3; ayah += 1) store.set(file(EXTERNAL, 'Husary_128kbps', 2, ayah), audio(50));
    store.set(`${OWN}/wbw/001_001_001.mp3`, audio(10));
  });

  it('groups by reciter and surah, with sizes', async () => {
    expect(await savedRecitation()).toEqual([
      { reciter: 'Alafasy_128kbps', surahs: [{ surah: 1, ayahs: 7, bytes: 800 }] },
      { reciter: 'Husary_128kbps', surahs: [{ surah: 2, ayahs: 3, bytes: 150 }] },
    ]);
  });

  it('tells a whole surah from a partly saved one', async () => {
    const library = await savedRecitation();
    const ayahCountOf = (surah) => ({ 1: 7, 2: 286 }[surah]);
    expect([...completeSurahs(library, 'Alafasy_128kbps', ayahCountOf)]).toEqual([1]);
    expect([...completeSurahs(library, 'Husary_128kbps', ayahCountOf)]).toEqual([]);
    expect(recitersWithSurah(library, 1, 7)).toEqual(['Alafasy_128kbps']);
    expect(recitersWithSurah(library, 2, 286)).toEqual([]);
  });

  it('removes one surah of one reciter, under both addresses, and nothing else', async () => {
    expect(await deleteSurahAudio('Alafasy_128kbps', 1)).toBe(8);
    expect(await savedRecitation()).toEqual([
      { reciter: 'Husary_128kbps', surahs: [{ surah: 2, ayahs: 3, bytes: 150 }] },
    ]);
    expect(store.has(`${OWN}/wbw/001_001_001.mp3`)).toBe(true);
  });

  it('is empty when nothing was ever downloaded', async () => {
    store.clear();
    expect(await savedRecitation()).toEqual([]);
    expect(await deleteSurahAudio('Alafasy_128kbps', 1)).toBe(0);
  });
});

describe('estimating a download', () => {
  it('waits for a few files before guessing', () => {
    expect(estimateDownloadBytes({ done: 2, total: 286, bytes: 300000 })).toBeNull();
    expect(estimateDownloadBytes({ done: 10, total: 100, bytes: 1000000 })).toBe(10000000);
  });

  it('reports the real total once finished, and handles tiny surahs', () => {
    expect(estimateDownloadBytes({ done: 3, total: 3, bytes: 900 })).toBe(900);
    expect(estimateDownloadBytes({ done: 0, total: 0, bytes: 0 })).toBeNull();
  });
});

describe('asking the browser to keep downloads', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'storage');
  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'storage', original);
    else delete navigator.storage;
  });
  const setStorage = (value) => Object.defineProperty(navigator, 'storage', { value, configurable: true });

  it('asks only when not already kept', async () => {
    let asked = 0;
    setStorage({ persisted: async () => false, persist: async () => { asked += 1; return true; } });
    expect(await keepDownloads()).toBe(true);
    expect(asked).toBe(1);
    setStorage({ persisted: async () => true, persist: async () => { asked += 1; return true; } });
    expect(await keepDownloads()).toBe(true);
    expect(asked).toBe(1);
  });

  it('says it cannot tell where the browser has no such thing', async () => {
    setStorage({});
    expect(await keepDownloads()).toBeNull();
  });
});
