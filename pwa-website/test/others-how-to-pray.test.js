import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { duaWords, prayerPlan } from '../js/others/how-to-pray-words.js';
import { mount } from '../js/others/how-to-pray.js';
import { findOther } from '../js/others-registry.js';

// A guide to the prayer has to be right, so most of this checks that what it says is said from
// somewhere: every step has a source, every dua it names exists, and every picture is there offline.
const read = (path) => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const guide = read('data/others/how-to-pray/guide.json');
const duas = read('data/duas.json').entries;
const steps = [...guide.wudu, ...guide.prayer];
const picture = (name) => `data/others/how-to-pray/pictures/${name}.webp`;

describe('the guide', () => {
  it('gives every step a source that has a name and an address', () => {
    const record = read('../docs/how-to-pray-sources.json');
    const keys = [
      ...guide.wudu.map((step) => record.wudu[step.id]?.sources),
      ...guide.prayer.map((step) => record.prayer[step.id]?.sources),
      ...guide.before.map((section) => record.before[section.title]?.sources),
      ...Object.keys(guide.phrases).map((name) => [record.phrases[name]]),
      record.prayers.sources,
    ];
    for (const list of keys) expect(list?.length).toBeGreaterThan(0);
    for (const key of keys.flat()) {
      expect(record.sources[key]?.[0], key).toBeTruthy();
      expect(record.sources[key][1] ?? '/quran/', key).toMatch(/^(https:\/\/|\/quran\/|\/(bukhari|muslim|tirmidhi)\/book\d+\/\d+a?$)/);
    }
  });

  it('says one way to do each step, and leaves the schools and the sources to the record', () => {
    expect(JSON.stringify(guide)).not.toMatch(/school|scholar|hanafi|maliki|shafi|hanbali|"(sources?|differ|women)"/i);
  });

  it('takes its duas from the app, with the words, the reading and the meaning of each', () => {
    const said = steps.flatMap((step) => step.say ?? []).filter((item) => item.dua);
    expect(said.length).toBeGreaterThan(10);
    for (const item of said) {
      const words = duaWords(duas, item.dua, item.part);
      expect(words, `${item.dua} ${item.part}`).not.toBeNull();
      expect(words.arabic).toMatch(/[\u0621-\u064a]/);
      expect(words.transliteration).toBeTruthy();
      expect(words.meaning).toBeTruthy();
    }
    expect(duaWords(duas, 'dua-017', 1).arabic).not.toContain('(');
    expect(duaWords(duas, 'dua-017', 1).meaning).toBe('Glory to my Lord the Exalted.');
    expect(duaWords(duas, 'dua-019', 1).meaning).toBe('Glory is to my Lord, the Most High.');
    expect(duaWords(duas, 'dua-025', 1).meaning).toMatch(/^I seek the forgiveness of Allah\. \(Say it 3 times\)\nThen say:\nO Allah/);
    expect(duaWords(duas, 'no-such-dua', 1)).toBeNull();
  });

  it('names one step once in each part', () => {
    for (const flow of [guide.wudu, guide.prayer]) expect(new Set(flow.map((step) => step.id)).size).toBe(flow.length);
  });

  it('keeps every picture it shows for offline use', () => {
    const { files } = findOther('how-to-pray');
    for (const name of steps.flatMap((step) => [step.picture, step.picture2]).filter(Boolean)) {
      expect(existsSync(resolve(process.cwd(), picture(name))), name).toBe(true);
      expect(files).toContain(picture(name));
    }
  });
});

describe('a whole prayer', () => {
  const flat = (rakahs) => prayerPlan(rakahs).map(({ steps: list }) => list);
  it('has the right number of rak‘ahs, and two sujuds in each', () => {
    expect(guide.prayers.map((prayer) => [prayer.id, prayer.rakahs, prayer.aloud])).toEqual([
      ['fajr', 2, 2], ['dhuhr', 4, 0], ['asr', 4, 0], ['maghrib', 3, 2], ['isha', 4, 2],
    ]);
    for (const { rakahs } of guide.prayers) {
      expect(flat(rakahs)).toHaveLength(rakahs);
      for (const list of flat(rakahs)) {
        expect(list.filter((id) => id === 'ruku')).toHaveLength(1);
        expect(list.filter((id) => id.startsWith('sujud'))).toHaveLength(2);
        expect(list).toContain('fatihah');
      }
    }
  });

  it('adds a surah in the first two rak‘ahs only, and a middle sitting only when more follow', () => {
    expect(flat(4).map((list) => list.includes('surah'))).toEqual([true, true, false, false]);
    expect(flat(4).map((list) => list.includes('tashahhud'))).toEqual([false, true, false, false]);
    expect(flat(3).map((list) => list.includes('tashahhud'))).toEqual([false, true, false]);
    expect(flat(2).some((list) => list.includes('tashahhud'))).toBe(false);
    for (const { rakahs } of guide.prayers) expect(flat(rakahs).at(-1).slice(-3)).toEqual(['last', 'refuge', 'salam']);
  });

  it('uses only steps the guide has', () => {
    const ids = guide.prayer.map((step) => step.id);
    for (const id of flat(4).flat()) expect(ids).toContain(id);
  });
});

describe('the screens', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function open(parts = []) {
    vi.stubGlobal('fetch', async (path) => ({ ok: true, json: async () => read(String(path).replace(/^\.\//, '').replace(/\?.*$/, '')) }));
    const root = document.createElement('div');
    document.body.replaceChildren(root);
    const controller = new AbortController();
    const visited = [];
    let instance = null;
    const ctx = {
      route: { parts, query: new URLSearchParams() },
      signal: controller.signal,
      url: (path) => `./${path}`,
      asset: async (path) => read(path),
      setTitle() {},
      navigate(path, options) {
        visited.push([path, Boolean(options?.replace)]);
        instance.onRoute({ parts: path.split('/').filter(Boolean) });
      },
    };
    instance = await mount(root, ctx);
    return { root, visited, close: () => { controller.abort(); instance.unmount(); } };
  }

  it('open on wudu, the prayer and the five prayers', async () => {
    const { root, close } = await open();
    expect(root.querySelectorAll('[data-go^="times/"]')).toHaveLength(5);
    expect(root.querySelector('[data-go="wudu"]')).not.toBeNull();
    expect(root.querySelector('[data-go="prayer"]')).not.toBeNull();
    close();
  });

  it('go through every step in order, without filling the history', async () => {
    const { root, visited, close } = await open(['prayer']);
    const seen = [];
    for (let count = 0; count < guide.prayer.length; count += 1) {
      seen.push(root.querySelector('h2').textContent);
      root.querySelector('.pray-bar button:last-child').click();
    }
    expect(seen).toEqual(guide.prayer.map((step) => step.title));
    expect(visited.every(([, replaced]) => replaced)).toBe(true);
    expect(root.querySelector('.pray-home')).not.toBeNull();
    close();
  });

  it('offer to play only what has a recording', async () => {
    const { root, close } = await open(['prayer', 'ruku']);
    expect(root.querySelectorAll('.pray-words')).toHaveLength(2);
    expect(root.querySelectorAll('[data-sound]')).toHaveLength(1);
    close();
  });

  it('go to the first step for an address that names none', async () => {
    const { root, close } = await open(['wudu', 'nothing']);
    expect(root.querySelector('h2').textContent).toBe(guide.wudu[0].title);
    close();
  });
});
