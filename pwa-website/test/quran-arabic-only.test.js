import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPrefs, renderMushafPage } from '../js/quran.js';

// "Show translation" is on unless someone turns it off. Off, a surah is laid out as running Arabic,
// which is a second way of drawing the same text -- so what matters most here is that it is the same
// text, letter for letter, in every ayah.
const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const surah = (number) => JSON.parse(read(`data/quran/surah-${number}.json`));
const KEY = 'fortress_quran';

const squash = (text) => text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const visibleText = (html) => squash(html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' '));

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

describe('the Arabic-only page', () => {
  it('holds exactly the text of every ayah in the Quran', () => {
    let ayahs = 0;
    for (let number = 1; number <= 114; number += 1) {
      const data = surah(number);
      expect(visibleText(renderMushafPage(data, data.ayahs)), `surah ${number}`)
        .toBe(squash(data.ayahs.map((ayah) => visibleText(ayah.tj)).join(' ')));
      ayahs += data.ayahs.length;
    }
    expect(ayahs).toBe(6236);
  }, 30_000);

  it('gives every ayah the id the player and the reading position look for', () => {
    const data = surah(67);
    const ids = [...renderMushafPage(data, data.ayahs).matchAll(/id="(ayah-67-\d+)"/g)].map((match) => match[1]);
    expect(ids).toEqual(data.ayahs.map((ayah) => `ayah-67-${ayah.n}`));
  });

  it('is what a surah opens as, with each ayah\u2019s buttons a tap away', async () => {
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
    expect(reader.querySelectorAll('.mushaf-ayah')).toHaveLength(4);
    expect(reader.querySelector('.ayah-english')).toBeNull();
    expect(reader.querySelector('.ayah-bar')).toBeNull();

    reader.querySelector('#ayah-112-2').click();
    expect(reader.querySelector('.ayah-bar [data-play-ayah="112:2"]')).not.toBeNull();
    reader.querySelector('#ayah-112-3 .ayah-end').click();
    expect(reader.querySelectorAll('.ayah-bar')).toHaveLength(1);
    expect(reader.querySelector('.ayah-bar [data-copy-ayah="112:3"]')).not.toBeNull();
    reader.querySelector('[data-close-ayah-bar]').click();
    expect(reader.querySelector('.ayah-bar')).toBeNull();

    toggle.checked = true;
    toggle.dispatchEvent(new Event('change'));
    expect(reader.querySelector('.mushaf-page')).toBeNull();
    expect(reader.querySelectorAll('.ayah-english')).toHaveLength(4);
    expect(JSON.parse(localStorage.getItem(KEY)).translation).toBe(true);
  });
});
