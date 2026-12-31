import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPrefs } from '../js/quran.js';

// "Show translation" is on unless someone turns it off. Off, only the English goes: every ayah keeps its
// own row, its star and its buttons.
const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const surah = (number) => JSON.parse(read(`data/quran/surah-${number}.json`));
const KEY = 'fortress_quran';

beforeEach(() => localStorage.clear());
afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('the translation setting', () => {
  it('is on for a new install, and for everyone who was here before it existed', () => {
    expect(loadPrefs().translation).toBe(true);
    localStorage.setItem(KEY, JSON.stringify({ tajweed: false, lastRead: { surah: 2, ayah: 5 } }));
    expect(loadPrefs().translation).toBe(true);
  });

  it('stays off for someone who turned it off', () => {
    localStorage.setItem(KEY, JSON.stringify({ translation: false }));
    expect(loadPrefs().translation).toBe(false);
  });
});

describe('the tajweed markup', () => {
  it('has no broken tag in any ayah, which would show as a stray sign in the text', () => {
    // 32:3 had one: an opening tag lost upstream, leaving ">" in the middle of a word.
    for (let number = 1; number <= 114; number += 1) {
      for (const ayah of surah(number).ayahs) {
const opened = ayah.tj.match(/<tajweed class=[a-z_]+>/g)?.length ?? 0;
        const closed = ayah.tj.match(/<\/tajweed>/g)?.length ?? 0;
        expect(closed, `${number}:${ayah.n}`).toBe(opened);
        expect(ayah.tj.replace(/<\/?tajweed(?: class=[a-z_]+)?>|<\/?span(?: class=end)?>/g, ''), `${number}:${ayah.n}`).not.toMatch(/[<>]/);
      }
    }
  }, 30_000);
});

describe('a surah with the translation hidden', () => {
  it('keeps one row per ayah, with its star and buttons, and only the English gone', async () => {
    vi.resetModules();
    localStorage.setItem(KEY, JSON.stringify({ translation: false }));
    document.body.innerHTML = /<body>([\s\S]*)<\/body>/.exec(read('index.html'))[1].replace(/<script[\s\S]*?<\/script>/g, '');
    vi.stubGlobal('scrollTo', () => {});
    vi.stubGlobal('fetch', async (url) => {
      const body = read(String(url).replace(/^\.\//, ''));
      return { ok: true, status: 200, json: async () => JSON.parse(body) };
    });
    const quran = await import('../js/quran.js');
    quran.initQuran();
    quran.initQuranSettings();
    const reader = document.getElementById('quranReader');
    const toggle = document.getElementById('quranTranslationToggle');
    expect(toggle.checked).toBe(false);

    await quran.openSurah(112);
    const rows = [...reader.querySelectorAll('.ayah-list.is-arabic-only > .ayah')];
    expect(rows.map((row) => row.id)).toEqual(['ayah-112-1', 'ayah-112-2', 'ayah-112-3', 'ayah-112-4']);
    expect(reader.querySelector('.ayah-english')).toBeNull();
    for (const row of rows) {
      expect(row.querySelector('.ayah-arabic').textContent.trim()).toBeTruthy();
      for (const action of ['play', 'fav', 'copy', 'share']) expect(row.querySelector(`[data-${action}-ayah]`), action).not.toBeNull();
    }

    // Saving works from here, and the saved ayah is still saved once the translation is back.
    reader.querySelector('[data-fav-ayah="112:2"]').click();
    expect(reader.querySelector('#ayah-112-2').classList.contains('is-favourite')).toBe(true);

    toggle.checked = true;
    toggle.dispatchEvent(new Event('change'));
    expect(reader.querySelector('.is-arabic-only')).toBeNull();
    expect(reader.querySelector('#ayah-112-2').classList.contains('is-favourite')).toBe(true);
    expect(reader.querySelectorAll('.ayah-english')).toHaveLength(4);
    expect(JSON.parse(localStorage.getItem(KEY)).translation).toBe(true);
  });
});
