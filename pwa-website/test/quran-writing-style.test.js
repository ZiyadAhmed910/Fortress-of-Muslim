import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPrefs } from '../js/quran.js';

// Settings > Quran > Writing style: Uthmani (the default) or IndoPak, which has its own text and font.
const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const json = (path) => JSON.parse(read(path));
const DIR = 'data/quran/indopak-v1/';
const KEY = 'fortress_quran';
const numbers = Array.from({ length: 114 }, (_, i) => i + 1);

describe('the IndoPak text', () => {
  const surahs = numbers.map((number) => json(`${DIR}${number}.json`));

  it('is its makers\' text, character for character', () => {
    // The digest of all 6,236 ayahs in order, one per line, taken from the published file itself.
    const all = surahs.flatMap((surah) => surah.ayahs);
    expect(all).toHaveLength(6236);
    expect(createHash('sha256').update(all.join('\n')).digest('hex')).toBe('9692a4c5eca25d763e2aaa70a2709d13676c571f052ec00a897bf81b6f40fd79');
    expect(createHash('sha256').update(readFileSync(resolve(process.cwd(), `${DIR}font.woff2`))).digest('hex'))
      .toBe('01f10434c0f0e30303647603e0018fb9fe08b81e3e7716804e00dfc37d2b5a7c');
  });

  it('has the same surahs and the same number of ayahs as the Uthmani text', () => {
    for (const { number, ayahCount } of json('data/quran/index.json').surahs) {
      expect(surahs[number - 1].number).toBe(number);
      expect(surahs[number - 1].ayahs, `surah ${number}`).toHaveLength(ayahCount);
    }
  });

  it('has the same consonants as the Uthmani text in every ayah', () => {
    // The two styles write alif, waw, ya and hamza differently, so those are left out. A few letters are
    // the font's own private characters, spelled out here only to compare them.
    const own = { '\uf664': 'نث', '\uf665': 'نث', '\uf667': 'ل', '\uf658': 'لتلطف', '\uf668': 'ف', '\uf666': 'ثلث', '\uf669': 'ك' };
    const consonants = (text) => text.replace(/[\ue000-\uf8ff]/g, (sign) => own[sign] ?? '')
      .replace(/[^\u0621-\u064a]|[اأإآءوؤيىئـ]/g, '');
    const different = [];
    for (const surah of surahs) {
      json(`data/quran/surah-${surah.number}.json`).ayahs.forEach((ayah, i) => {
        const uthmani = ayah.tj.replace(/<span class=end>.*?<\/span>|<[^>]+>/g, '');
        if (consonants(surah.ayahs[i]) !== consonants(uthmani)) different.push(`${surah.number}:${ayah.n}`);
      });
    }
    // 72:16 is written as two words (an law) in one style and joined in the other.
    expect(different).toEqual(['72:16']);
  }, 30_000);
});

describe('what the style costs people who do not use it', () => {
  it('is in neither the install nor the first load', () => {
    const assets = /const ASSETS = \[([\s\S]*?)\n\];/.exec(read('sw.js'))[1];
    expect(assets).not.toMatch(/indopak/);
    expect(read('index.html')).not.toMatch(/indopak-v1/);
    // Its code is asked for in only two places, both when someone has chosen it.
    expect(read('js/quran.js')).not.toMatch(/^import .*on-demand/m);
    expect(read('css/online.css') + read('css/settings.css')).not.toMatch(/indopak-v1/);
  });

  it('is kept across updates once it has been read', () => {
    expect(read('sw.js')).toMatch(/isQuranBody = [\s\S]*?includes\('\/data\/quran\/indopak-'\);/);
  });
});

describe('choosing the writing style', () => {
  let requested;
  let fontWorks;

  async function openReader() {
    vi.resetModules();
    document.body.innerHTML = /<body>([\s\S]*)<\/body>/.exec(read('index.html'))[1].replace(/<script[\s\S]*?<\/script>/g, '');
    const quran = await import('../js/quran.js');
    quran.initQuran();
    quran.initQuranSettings();
    return { quran, reader: document.getElementById('quranReader') };
  }
  const choose = async (value) => {
    const input = document.querySelector(`#quranScriptOptions input[value="${value}"]`);
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => expect(document.querySelectorAll('.ayah-arabic.is-indopak').length > 0).toBe(value === 'indopak' && fontWorks));
  };

  beforeEach(() => {
    window.happyDOM.setURL('http://localhost/');
    localStorage.clear();
    requested = [];
    fontWorks = true;
    vi.stubGlobal('scrollTo', () => {});
    vi.stubGlobal('fetch', async (url) => {
      requested.push(String(url));
      const body = read(String(url).replace(/^\.\//, ''));
      return { ok: true, status: 200, json: async () => JSON.parse(body) };
    });
    vi.stubGlobal('FontFace', class {
      constructor(family, source) { this.family = family; requested.push(source); }
      async load() { if (!fontWorks) throw new Error('offline'); return this; }
    });
    Object.defineProperty(document, 'fonts', { configurable: true, value: new Set() });
  });
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('stays Uthmani for everyone until they choose, and fetches nothing of the other style', async () => {
    expect(loadPrefs().script).toBe('uthmani');
    localStorage.setItem(KEY, JSON.stringify({ tajweed: true }));
    expect(loadPrefs().script).toBe('uthmani');
    const { quran, reader } = await openReader();
    await quran.openSurah(112);
    expect(reader.querySelector('.is-indopak')).toBeNull();
    expect(requested.join()).not.toMatch(/indopak/);
    expect(document.getElementById('quranScriptNote').hidden).toBe(true);
  });

  it('shows the makers\' text for every ayah, and goes back', async () => {
    const { quran, reader } = await openReader();
    await quran.openSurah(114);
    await choose('indopak');
    const source = json(`${DIR}114.json`);
    expect([...reader.querySelectorAll('.ayah-arabic.is-indopak')].map((line) => line.textContent)).toEqual(source.ayahs);
    expect(reader.querySelector('.surah-bismillah-text.is-indopak').textContent).toBe(source.bismillah);
    expect(reader.querySelector('.is-indopak .tj')).not.toBeNull();
    expect(document.getElementById('quranScriptNote').hidden).toBe(false);
    expect(loadPrefs().script).toBe('indopak');

    await choose('uthmani');
    expect(reader.querySelector('.tj')).not.toBeNull();
    expect(loadPrefs().script).toBe('uthmani');
  });

  it.each([['https://fortressofmuslim.org/', false], ['https://test.fortressofmuslim.org/', true]])(
    'keeps Settings, restored preferences and walkthrough step four in agreement at %s', async (url, enabled) => {
      window.happyDOM.setURL(url);
      localStorage.setItem(KEY, JSON.stringify({ script: 'indopak' }));
      const { quran } = await openReader();
      expect(quran.loadPrefs().script).toBe(enabled ? 'indopak' : 'uthmani');
      expect(document.getElementById('quranScriptOptions').hidden).toBe(!enabled);
      expect(document.getElementById('quranDownloadSize').textContent).toBe(enabled ? '10.6' : '9');
      const { openWalkthrough } = await import('../js/on-demand/walkthrough.js');
      openWalkthrough({});
      document.querySelector('[data-onboarding-dot="3"]').click();
      const step = document.getElementById('onboardingBody').textContent;
      expect(step).toContain('turn the translation off');
      expect(step.includes('IndoPak')).toBe(enabled);
      await quran.openSurah(112);
      expect(requested.join().includes('indopak')).toBe(enabled);
    },
  );

  it('gives screen readers the whole Uthmani text even for the private glyph in 18:19', async () => {
    localStorage.setItem(KEY, JSON.stringify({ script: 'indopak', translation: false }));
    const { quran, reader } = await openReader();
    await quran.openSurah(18);
    const row = reader.querySelector('#ayah-18-19');
    const spoken = row.querySelector('.visually-hidden[lang="ar"]');
    const expected = json('data/quran/surah-18.json').ayahs[18].tj.replace(/<span class=end>.*?<\/span>|<[^>]+>/g, '').trim();
    expect(spoken.textContent).toEqual(expected);
    expect(row.querySelector('.ayah-arabic[aria-hidden="true"]').textContent).toContain('\uf658');
  });

  it('indicates a pending switch, including a quick change back', async () => {
    const { quran } = await openReader();
    await quran.openSurah(112);
    const loading = document.getElementById('quranScriptLoading');
    const change = choose('indopak');
    expect(loading.hidden).toBe(false);
    await change;
    expect(loading.hidden).toBe(true);
    await choose('uthmani');
    expect(document.getElementById('quranDownloadSize').textContent).toBe('9');
  });

  it('never leaves a pause sign or an ayah number to begin a line', async () => {
    localStorage.setItem(KEY, JSON.stringify({ script: 'indopak' }));
    const { quran, reader } = await openReader();
    await quran.openSurah(2);
    for (const line of reader.querySelectorAll('.ayah-arabic.is-indopak')) {
      const loose = [...line.childNodes].filter((node) => !node.classList?.contains('with-sign')).map((node) => node.textContent).join('');
      expect(loose.split(/\s+/).filter((part) => part && !/[\u0621-\u064a\u0671-\u06d3]/.test(part))).toEqual([]);
    }
  });

  it('shows the Uthmani text, not empty boxes, when the font cannot be had', async () => {
    fontWorks = false;
    localStorage.setItem(KEY, JSON.stringify({ script: 'indopak' }));
    const { quran, reader } = await openReader();
    await quran.openSurah(112);
    expect(reader.querySelector('.is-indopak')).toBeNull();
    expect(reader.querySelectorAll('.ayah-arabic .tj').length).toBeGreaterThan(0);
    expect(document.getElementById('toast').textContent).toContain('font could not load');
  });

  it('says why the numbers differ in Al-Fatihah, the one surah where they do', async () => {
    // Every other ayah ends with the sign for its own number, or with one of the marked signs (sajdah,
    // a pause) that were looked at one by one.
    const shifted = json(`${DIR}1.json`).ayahs.map((text) => text.codePointAt(text.length - 1) - 0xf4ff);
    expect(shifted).toEqual([287, 1, 2, 3, 4, 5, 7]);
    localStorage.setItem(KEY, JSON.stringify({ script: 'indopak' }));
    const { quran, reader } = await openReader();
    await quran.openSurah(1);
    expect(reader.querySelector('.indopak-numbering')).not.toBeNull();
    await quran.openSurah(112);
    expect(reader.querySelector('.indopak-numbering')).toBeNull();
  });

  it('copies text that reads in any font', async () => {
    localStorage.setItem(KEY, JSON.stringify({ script: 'indopak' }));
    let copied = '';
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: async (text) => { copied = text; } } });
    const { quran, reader } = await openReader();
    await quran.openSurah(112);
    reader.querySelector('[data-copy-ayah="112:1"]').click();
    await vi.waitFor(() => expect(copied).toContain('Al-Ikhlas 112:1'));
    expect(copied).not.toMatch(/[\ue000-\uf8ff]/);
  });
});
