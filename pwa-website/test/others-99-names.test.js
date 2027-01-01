import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OTHERS } from '../js/others-registry.js';

// The 99 Names carry Quran and hadith text, so what matters most here is that the words are right:
// every Quran quote has to be found, letter for letter, in the Quran this app already ships.
const json = (path) => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const DATA = 'data/others/99-names';
const { names, verse } = json(`${DATA}/names.json`);
const { names: details, duas, about } = json(`${DATA}/details.json`);
const calligraphy = json(`${DATA}/calligraphy.json`);

const surahs = {};
const ayah = (ref) => {
  const [surah, number] = ref.split(':').map(Number);
  surahs[surah] ??= json(`data/quran/surah-${surah}.json`);
  return surahs[surah].ayahs[number - 1];
};

document.body.innerHTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')
  .replace(/[\s\S]*<body[^>]*>/, '').replace(/<\/body>[\s\S]*/, '').replace(/<script[\s\S]*?<\/script>/g, '');
const { PER_FILE, split } = await import('../tools/split-99-names.mjs');
const { foldForSearch, inFilter, markWords, matches, mount } = await import('../js/others/99-names.js');

describe('the names', () => {
  it('are ninety-nine, in order, each with a drawing and a page', () => {
    expect(names.map((name) => name.n)).toEqual(Array.from({ length: 99 }, (_, i) => i + 1));
    expect(new Set(names.map((name) => name.ar)).size).toBe(99);
    expect(new Set(names.map((name) => name.t)).size).toBe(99);
    expect(new Set(names.map((name) => name.s)).size).toBe(99);
    for (const name of names) expect(name.s).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(Object.keys(details)).toHaveLength(99);
    expect(calligraphy.n).toHaveLength(99);
    for (const name of names) {
      expect(name.t && name.m && name.ar, name.n).toBeTruthy();
      expect(['q', 'h', 'd'], name.t).toContain(name.ev);
      const [, , width, height, ...glyphs] = calligraphy.n[name.n - 1];
      expect(width > 0 && height > 0 && glyphs.length % 3 === 0, name.t).toBe(true);
      for (let i = 0; i < glyphs.length; i += 3) expect(calligraphy.g[glyphs[i]], name.t).toBeTypeOf('string');
    }
  });

  it('quote the Quran exactly as this app has it', () => {
    const quotes = [
      ['the opening verse', verse.ref, verse.ar],
      ...names.filter((name) => details[name.n].verse).map((name) => [name.t, details[name.n].verse.ref, details[name.n].verse.ar]),
      ...Object.values(duas).filter((dua) => dua.k === 'quran').map((dua) => [dua.en, dua.ref.label.replace('Quran ', ''), dua.ar]),
    ];
    expect(quotes.length).toBeGreaterThan(110);
    for (const [what, ref, arabic] of quotes) {
      const [first, last] = ref.replace(/^(\d+):(\d+)-(\d+)$/, '$1:$2 $1:$3').split(' ');
      const from = Number(first.split(':')[1]);
      const to = Number((last ?? first).split(':')[1]);
      let text = '';
      for (let n = from; n <= to; n += 1) text += ` ${ayah(`${first.split(':')[0]}:${n}`).ar}`;
      expect(text, `${what} (${ref})`).toContain(arabic);
    }
  });

  it('say where each one comes from, and own up when it is only from the list', () => {
    for (const name of names) {
      const info = details[name.n];
      expect(info.verse || info.hadith, name.t).toBeTruthy();
      if (name.ev === 'q') expect(info.verse, name.t).toBeTruthy();
      if (name.ev === 'h') expect(info.hadith?.ref.label, name.t).toBeTruthy();
      if (name.ev === 'd') expect(info.note, name.t).toBeTruthy();
      if (info.verse?.mark) {
        const [start, end] = info.verse.mark;
        expect(info.verse.ar.slice(start, end).trim(), name.t).not.toBe('');
      }
    }
  });

  it('have a dua with a source, and a suggestion that does not call on Allah by a name from the list alone', () => {
    for (const name of names) {
      const info = details[name.n];
      const dua = duas[info.dua];
      expect(dua?.ar && dua.en && dua.tr && dua.ref.label, name.t).toBeTruthy();
      expect(['name', 'meaning'], name.t).toContain(info.fit);
      expect(info.use && info.ask, name.t).toBeTruthy();
      if (name.ev === 'd') expect(info.ask, name.t).toMatch(/^O Allah/);
    }
    expect(Object.keys(duas).filter((key) => !names.some((name) => details[name.n].dua === key))).toEqual([]);
  });

  it('give the pairs that belong together to each other', () => {
    for (const [a, b] of [[21, 22], [23, 24], [25, 26], [71, 72], [91, 92]]) {
      expect(details[a].pair, names[a - 1].t).toBe(b);
      expect(details[b].pair, names[b - 1].t).toBe(a);
    }
    for (const n of [21, 91]) expect(details[n].care).toBeTruthy();
  });
});

describe('the files the app downloads', () => {
  it('say what details.json says: after changing it, run tools/split-99-names.mjs', () => {
    for (const [file, content] of Object.entries(split({ names: details, duas, about }))) expect(json(`${DATA}/${file}`), file).toEqual(content);
  });

  it('are the ones the menu keeps for offline, and details.json is not', () => {
    const entry = OTHERS.find(({ id }) => id === '99-names');
    const wanted = ['names.json', 'calligraphy.json', ...Object.keys(split({ names: details, duas, about }))].map((file) => `${DATA}/${file}`);
    expect([...entry.files].sort()).toEqual(wanted.sort());
  });

  it('open the wall, or one name, within the 40 KB a feature may take', () => {
    const size = (path) => gzipSync(readFileSync(resolve(process.cwd(), path))).length;
    const wall = ['js/others/99-names.js', 'css/others/99-names.css', `${DATA}/names.json`, `${DATA}/calligraphy.json`].reduce((sum, path) => sum + size(path), 0);
    for (let file = 1; file <= Math.ceil(99 / PER_FILE); file += 1) expect(wall + size(`${DATA}/details-${file}.json`)).toBeLessThan(40_000);
  });

  it('link each source to the page it names', () => {
    const refs = [...Object.values(duas).map((dua) => dua.ref), ...Object.values(details).flatMap((info) => (info.hadith ? [info.hadith.ref] : []))];
    for (const { label, href } of refs) {
      if (!href || /^Quran/.test(label)) continue;
      expect(href, label).toMatch(/^\/(?:bukhari|muslim|tirmidhi)\/book[^/]+\/\d+$/);
      expect(label, href).toContain(` ${href.split('/').at(-1)}`);
    }
  });
});

describe('finding a name', () => {
  const found = (query) => names.filter((name) => matches(name, query)).map((name) => name.n);

  it('finds every name as the screen writes it, without its marks, with Al- in place of Ar- or An-, and in Arabic', () => {
    for (const name of names) {
      const plain = name.t.normalize('NFD').replace(/[\u0300-\u036fʿʾ]/g, '');
      const bare = name.ar.normalize('NFD').replace(/[\u064b-\u065f\u0670]/g, '');
      for (const query of [name.t, plain, plain.replace(/^A\w+-/, 'Al-'), name.ar, bare, bare.replace(/^ال/, '')]) expect(found(query), query).toContain(name.n);
    }
  });

  it('forgives the ways people spell a sound', () => {
    for (const [query, n] of [['Ya Rahman', 2], ['raheem', 3], ['kareem', 43], ['noor', 93], ['ghafoor', 35], ['wadood', 48], ["Mu'min", 7], ['رحمان', 2], ['الرؤوف', 83], ['يا رحيم', 3]]) {
      expect(found(query).map((at) => names[at - 1].n), query).toEqual([n]);
    }
  });

  it('knows the spellings of Urdu keyboards and everyday English', () => {
    for (const [query, n] of [['کریم', 43], ['قہار', 16], ['حکیم', 47], ['Rehman', 2], ['Momin', 7], ['Musavvir', 14], ['Gaffar', 15], ['Gafoor', 35], ['Razzak', 18], ['Vadud', 48],
      ['Waris', 97], ['Zul Jalal', 85], ['Dhul Jalal wal Ikram', 85], ['Malik ul Mulk', 84], ['love', 48], ['patience', 99], ['wisdom', 47], ['Haq', 52]]) expect(found(query), query).toEqual([n]);
    expect(found('protector')).toContain(56);
    for (const name of names) expect(found(name.ar.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ه/g, 'ہ')), name.t).toContain(name.n);
  });

  it('finds a whole topic by its word', () => {
    expect(found('forgive')).toEqual(names.filter((name) => inFilter(name, 'forgiveness')).map((name) => name.n));
  });

  it('forgives accents, hyphens, spaces and vowel marks', () => {
    expect(foldForSearch('Ar-Raḥmān')).toBe('arrahman');
    for (const query of ['Ar-Raḥmān', 'ar rahman', 'RAHMAN', 'الرحمن', 'الرَّحْمَٰنُ']) expect(found(query), query).toContain(2);
    expect(found('99')).toEqual([99]);
    expect(found('provider')).toContain(18);
    expect(found('zzz')).toEqual([]);
    expect(found('  ')).toHaveLength(99);
  });

  it('has something behind every topic', () => {
    for (const topic of new Set(names.flatMap((name) => name.g))) expect(names.filter((name) => inFilter(name, topic)).length).toBeGreaterThan(4);
    expect(names.filter((name) => inFilter(name, 'all'))).toHaveLength(99);
  });

  it('marks the words of the verse without letting text become markup', () => {
    expect(markWords('a <b> c', [2, 5])).toBe('a <mark>&lt;b&gt;</mark> c');
  });
});

describe('the screens', () => {
  let root;
  let ctx;
  let instance;
  beforeEach(async () => {
    window.scrollTo = vi.fn();
    root = document.createElement('div');
    document.body.append(root);
    ctx = {
      route: { parts: [] },
      signal: new AbortController().signal,
      asset: async (path) => json(path),
      setTitle: vi.fn(),
      navigate: vi.fn((path) => {
        ctx.route = { parts: path ? [path] : [] };
        return instance.onRoute(ctx.route);
      }),
    };
    instance = await mount(root, ctx);
  });
  const page = () => root.querySelector('.n99-page');

  it('opens a name from the wall, turns to the next one, and comes back', async () => {
    expect(root.querySelectorAll('.n99-tile')).toHaveLength(99);
    root.querySelector('[data-n99-open="91"]').click();
    await vi.waitFor(() => expect(page().textContent).toContain('Never use this name by itself'));
    expect(ctx.navigate).toHaveBeenLastCalledWith('ad-darr', { replace: false });
    expect(root.querySelector('.n99-wall').hidden).toBe(true);
    expect(page().textContent).toContain('From the narrated list');
    expect(page().textContent).toContain('not a narrated dua');
    page().querySelector('[data-n99-step="next"]').click();
    await vi.waitFor(() => expect(page().querySelector('h2').textContent).toBe(names[91].t));
    expect(ctx.navigate).toHaveBeenLastCalledWith('an-nafi', { replace: true });
    instance.onRoute({ parts: [] });
    expect(page().hidden).toBe(true);
    expect(root.querySelector('.n99-wall').hidden).toBe(false);
  });

  it('draws every page without a gap', async () => {
    for (const name of names) {
      await instance.onRoute({ parts: [name.s] });
      expect(page().querySelector('h2').textContent).toBe(name.t);
      expect(page().innerHTML, name.t).not.toMatch(/undefined|\[object Object|NaN/);
    }
    await instance.onRoute({ parts: ['about'] });
    for (const part of about) expect(page().textContent).toContain(part.title);
  });

  it('shows the name at once, while its page is still on the way', async () => {
    const asset = ctx.asset;
    let arrive;
    ctx.asset = async (path) => { await new Promise((done) => { arrive = done; }); return asset(path); };
    const shown = instance.onRoute({ parts: [names[59].s] });
    expect(page().querySelector('h2').textContent).toBe(names[59].t);
    expect(page().querySelector('.others-loading')).not.toBeNull();
    arrive();
    await shown;
    expect(page().querySelector('.others-loading')).toBeNull();
    expect(page().textContent).toContain('What it means');
  });

  it('comes back from a verse to the wall as it was left', async () => {
    root.querySelector('[data-n99-filter="mercy"]').click();
    const link = root.querySelector('.n99-hero-source');
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    root.remove();
    root = document.createElement('div');
    document.body.append(root);
    await mount(root, ctx);
    expect(root.querySelector('[data-n99-filter="mercy"]').getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('.n99-count').textContent).toMatch(/^8 names$/);
    root.querySelector('[data-n99-filter="all"]').click();
  });

  it('moves focus to the heading of a page it opens', async () => {
    for (const part of [names[3].s, 'about']) {
      await instance.onRoute({ parts: [part] });
      expect(document.activeElement, part).toBe(page().querySelector('h2'));
    }
  });

  it('goes back to the wall for an address that is not a name', async () => {
    await instance.onRoute({ parts: ['al-nothing'] });
    expect(ctx.navigate).toHaveBeenLastCalledWith('', { replace: true });
    expect(page().hidden).toBe(true);
  });

  it('narrows the wall by topic and says so', () => {
    root.querySelector('[data-n99-filter="h"]').click();
    expect(root.querySelectorAll('[data-n99-tile]:not([hidden])')).toHaveLength(5);
    expect(root.querySelector('.n99-count').textContent).toBe('5 names');
  });
});
