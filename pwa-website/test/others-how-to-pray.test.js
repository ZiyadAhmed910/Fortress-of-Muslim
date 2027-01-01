import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { duaWords, prayerPlan, prayerWalk, surahReading } from '../js/others/how-to-pray-words.js';
import { mount } from '../js/others/how-to-pray.js';
import { findOther } from '../js/others-registry.js';

// A guide to the prayer has to be right, so most of this checks that what it says is said from
// somewhere: every step has a source, every dua it names exists, and every picture is there offline.
const read = (path) => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const guide = read('data/others/how-to-pray/guide.json');
const duas = read('data/duas.json').entries;
const steps = [...guide.wudu, ...guide.prayer];
const picture = (name) => `data/others/how-to-pray/pictures/${name}.svg`;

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

  it('gives a reading with several pieces one by one, each with its own count', () => {
    const { pieces } = duaWords(duas, 'dua-025', 1);
    expect(pieces.map(({ label, times, transliteration }) => [label, times, transliteration.slice(0, 14)])).toEqual([
      ['', 'Say it 3 times', 'Astaghfirullāh'], ['Then say:', undefined, 'Allāhumma anta'],
    ]);
  });

  it('shows how to read the short surahs the app has in Latin letters, ayah by ayah', () => {
    for (const number of [112, 113, 114]) {
      const { ayahs } = read(`data/quran/surah-${number}.json`);
      expect(surahReading(duas, number, ayahs.length), number).toHaveLength(ayahs.length + 1);
    }
    expect(surahReading(duas, 112, 4).slice(0, 2)).toEqual(['Bismillāhir-Raḥmānir-Raḥīm.', 'Qul huwallāhu aḥad.']);
    expect(surahReading(duas, 1, 7)).toBeNull();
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

  it('is one walk from the intention to the words after the salam, each step in its rak‘ah', () => {
    const walk = (id) => prayerWalk(guide, guide.prayers.find((prayer) => prayer.id === id));
    const at = (id, rakah) => walk(id).filter((step) => step.rakah === rakah && !step.isAfter);
    expect(at('dhuhr', 3).map((step) => step.id)).toEqual(['third', 'fatihah', 'ruku', 'rise', 'sujud', 'between', 'sujud2']);
    expect(at('fajr', 2).map((step) => step.id).slice(-4)).toEqual(['sujud2', 'last', 'refuge', 'salam']);
    expect(at('isha', 4)[0]).toMatchObject({ title: 'Stand for the fourth rak‘ah', address: 'times/isha/4/third' });
    expect(walk('maghrib').at(-1)).toMatchObject({ id: 'after', isAfter: true });
    const recitation = (id) => walk(id).filter((step) => step.id === 'fatihah').map((step) => /aloud/.test(step.note));
    expect(recitation('maghrib')).toEqual([true, true, false]);
    expect(recitation('asr')).toEqual([false, false, false, false]);
    // What is said to someone reading the steps on their own would contradict the button here.
    for (const { id } of guide.prayers) expect(JSON.stringify(walk(id))).not.toMatch(/go on to the next step|more rak‘ah|two more|only two|last sitting below/);
    for (const { id } of guide.prayers) expect(new Set(walk(id).map((step) => step.address)).size).toBe(walk(id).length);
  });

  it('uses only steps the guide has', () => {
    const ids = guide.prayer.map((step) => step.id);
    for (const id of flat(4).flat()) expect(ids).toContain(id);
  });
});

describe('the screens', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function open(parts = []) {
    vi.stubGlobal('fetch', vi.fn(async (path) => ({ ok: true, json: async () => read(String(path).replace(/^\.\//, '').replace(/\?.*$/, '')) })));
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
        ctx.route = { parts: path.split('/').filter(Boolean) };
        instance?.onRoute(ctx.route);
      },
    };
    // As js/others.js does it: a move made while mounting is passed on afterwards.
    const first = ctx.route;
    instance = await mount(root, ctx);
    if (ctx.route !== first) instance.onRoute(ctx.route);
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

  it('follow a prayer opened from its plan through every rak‘ah, and come back to the plan', async () => {
    const { root, visited, close } = await open(['times', 'dhuhr']);
    root.querySelectorAll('.pray-rakah')[2].querySelectorAll('.pray-thumb')[1].click();
    expect(visited.at(-1)).toEqual(['times/dhuhr/3/fatihah', false]);
    const seen = [];
    while (root.querySelector('.pray-step') && seen.length < 60) {
      seen.push(`${root.querySelector('.pray-place').textContent}: ${root.querySelector('h2').textContent}`);
      root.querySelector('.pray-bar button:last-child').click();
    }
    expect(seen.slice(0, 2)).toEqual(['Dhuhr, rak‘ah 3 of 4: Recite Al-Fatihah', 'Dhuhr, rak‘ah 3 of 4: Bow in ruku']);
    expect(seen).toContain('Dhuhr, rak‘ah 4 of 4: Stand for the fourth rak‘ah');
    expect(seen.join()).not.toContain('Recite another surah');
    expect(seen.at(-1)).toBe('Dhuhr, after the prayer: Remember Allah after the prayer');
    expect(root.querySelector('.pray-plan')).not.toBeNull();
    close();
  });

  it('never tell someone in a longer prayer that the sitting after two rak‘ahs is the last', async () => {
    const { root, close } = await open(['times', 'dhuhr', '2', 'tashahhud']);
    expect(root.querySelector('h2').textContent).toBe('Sit for the tashahhud');
    expect(root.textContent).not.toContain('last sitting');
    close();
  });

  it('leave an address with nothing at it for the nearest one that has something', async () => {
    for (const [parts, to, screen] of [
      [['wudu', 'nothing'], 'wudu', '.pray-step'], [['times', 'anything'], '', '.pray-home'], [['times'], '', '.pray-home'],
      [['times', 'fajr', '3', 'ruku'], 'times/fajr', '.pray-plan'], [['nothing'], '', '.pray-home'],
    ]) {
      const { root, visited, close } = await open(parts);
      expect(visited, parts.join('/')).toEqual([[to, true]]);
      expect(root.querySelector(screen), parts.join('/')).not.toBeNull();
      close();
    }
  });

  it('keep the words of every step on the first page of wudu', async () => {
    const { root, close } = await open(['wudu']);
    for (const step of guide.wudu) for (const line of step.do) expect(root.textContent).toContain(line);
    close();
  });

  it('leave the arrow keys to an open dialog', async () => {
    const { visited, close } = await open(['prayer']);
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(visited).toEqual([]);
    dialog.remove();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(visited).toHaveLength(1);
    close();
  });

  it('keep the screen on while a step is open, and only then', async () => {
    const release = vi.fn(async () => {});
    const request = vi.fn(async () => ({ release, addEventListener() {} }));
    vi.stubGlobal('navigator', Object.create(navigator, { wakeLock: { value: { request } } }));
    const { root, close } = await open();
    expect(request).not.toHaveBeenCalled();
    root.querySelector('[data-go="prayer"]').click();
    root.querySelector('.pray-bar button:last-child').click();
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    close();
    await vi.waitFor(() => expect(release).toHaveBeenCalledTimes(1));
  });

  it('fetch every surah they offer, so that each is there offline', async () => {
    const { close } = await open();
    for (const number of [1, ...guide.prayer.find((step) => step.id === 'surah').say[0].surahs]) {
      expect(fetch).toHaveBeenCalledWith(`./data/quran/surah-${number}.json`);
    }
    close();
  });
});
