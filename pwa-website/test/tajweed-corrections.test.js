import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CORRECTIONS, RULES, correct } from '../tools/tajweed/corrections.mjs';

const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const markup = (at) => { const [s, a] = at.split(':'); return JSON.parse(read(`data/quran/surah-${s}.json`)).ayahs[a - 1].tj; };
const words = (text) => text.replace(/<[^>]*>/g, '');

describe('corrected tajweed colours', () => {
  it('are in the Quran text the app ships', () => {
    for (const { at, from, to } of CORRECTIONS) {
      expect(markup(at), at).toContain(to);
      expect(markup(at), at).not.toContain(from);
    }
  });

  it('change colours and never a letter, vowel, sign or space', () => {
    for (const { at, from, to } of CORRECTIONS) expect(words(to), at).toBe(words(from));
  });

  it('go into a fresh download, and only into the text they were written for', () => {
    for (const { at, from, to } of CORRECTIONS) {
      const now = markup(at);
      expect(correct(at, now.replaceAll(to, from)), at).toBe(now);
      expect(correct(at, now), at).toBe(now);
      expect(() => correct(at, 'x'), at).toThrow(at);
    }
  });

  it('each give a reason and a source', () => {
    for (const { at, rule } of CORRECTIONS) expect(RULES[rule]?.why && RULES[rule].source, at).toBeTruthy();
  });
});

// A saved surah is never fetched again, so without this someone who saved the Quran would keep the old colours.
describe('surahs saved before the correction', () => {
  const ORIGIN = 'https://fortressofmuslim.org';
  function worker(saved, network) {
    const listeners = {};
    const store = new Map(saved.map((n) => [`${ORIGIN}/data/quran/surah-${n}.json`, 'old']));
    const href = (request) => new URL(typeof request === 'string' ? request : request.url, `${ORIGIN}/`).href;
    const cache = {
      match: async (request) => (store.has(href(request)) ? new Response(store.get(href(request))) : undefined),
      put: async (request, response) => { store.set(href(request), await response.text()); },
    };
    const fetched = [];
    const self = { location: { href: `${ORIGIN}/sw.js`, origin: ORIGIN }, addEventListener: (type, run) => { listeners[type] = run; }, clients: {} };
    const Req = class { constructor(url) { this.url = new URL(url, `${ORIGIN}/`).href; } };
    new Function('self', 'caches', 'fetch', 'Request', read('sw.js'))(
      self, { open: async () => cache, match: cache.match, keys: async () => [] },
      async (request) => { fetched.push(href(request)); return network(); }, Req,
    );
    const open = async (n) => {
      const waits = [];
      let answer;
      listeners.fetch({
        request: { method: 'GET', mode: 'cors', url: `${ORIGIN}/data/quran/surah-${n}.json`, headers: new Headers() },
        respondWith: (value) => { answer = value; }, waitUntil: (value) => waits.push(value),
      });
      const text = await (await answer).text();
      await Promise.all(waits);
      return text;
    };
    return { open, fetched, text: (n) => store.get(`${ORIGIN}/data/quran/surah-${n}.json`) };
  }

  it('lists every corrected surah', () => {
    const listed = JSON.parse(/RECOLOURED = (\[[^\]]*\])/.exec(read('sw.js'))[1]);
    expect(listed).toEqual([...new Set(CORRECTIONS.map(({ at }) => Number(at.split(':')[0])))].sort((a, b) => a - b));
  });

  it('are fetched once more, and only the ones that changed', async () => {
    const sw = worker([1, 3, 75], async () => new Response('new'));
    expect(await sw.open(1)).toBe('old');
    expect([sw.text(1), sw.text(3), sw.text(75)]).toEqual(['old', 'new', 'new']);
    expect(sw.fetched).toHaveLength(2);
    await sw.open(1);
    expect(sw.fetched).toHaveLength(2);
  });

  it('stay as they are offline, and are tried again', async () => {
    let online = false;
    const sw = worker([3], async () => { if (!online) throw new TypeError('offline'); return new Response('new'); });
    expect(await sw.open(3)).toBe('old');
    expect(sw.text(3)).toBe('old');
    online = true;
    await sw.open(3);
    expect(sw.text(3)).toBe('new');
  });
});
