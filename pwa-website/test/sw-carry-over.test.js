import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { featureFiles } from '../js/others.js';
import { OTHERS } from '../js/others-registry.js';

// What someone has opened is kept in the cache of the build it belongs to, and that cache goes with the
// next update. An update that was only downloaded took 99 Names, How to pray and the IndoPak style away
// until the next connection. This installs the real sw.js over the real list of features, beside an old
// build's cache.

const SOURCE = readFileSync(resolve(process.cwd(), 'sw.js'), 'utf8');
const ORIGIN = 'https://fortressofmuslim.org';
const OLD = 'fortress-of-muslim-build-old';
const NEW = 'fortress-of-muslim-build-dev';
const feature = (id) => OTHERS.find((entry) => entry.id === id);

let stores; // cache name -> address -> text
let lost; // the file whose request finds no connection

const opened = (...files) => files.forEach((file) => stores.get(OLD).set(`${ORIGIN}/${file}?v=build-old`, 'old'));
const savedFiles = () => [...stores.get(NEW).keys()].map((url) => url.replace(`${ORIGIN}/`, ''));
const optional = () => savedFiles().filter((file) => /^(?:js|css|data)\/(?:others|on-demand)\//.test(file)).sort();

async function run(type) {
  const listeners = {};
  const address = (key) => new URL(key.url ?? key, `${ORIGIN}/`).href;
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      keys: async () => [...store.keys()].map((url) => ({ url })),
      match: async (key) => (store.has(address(key)) ? new Response(store.get(address(key))) : undefined),
      put: async (key, response) => { store.set(address(key), await response.text()); },
    };
  };
  const fetch = async ({ url }) => {
    const file = new URL(url).pathname.slice(1);
    if (file === lost) throw new TypeError('no connection');
    if (file && !existsSync(resolve(process.cwd(), file))) return new Response('', { status: 404 });
    return new Response(file === 'js/others-registry.js' ? readFileSync(resolve(process.cwd(), file), 'utf8') : 'new');
  };
  const self = { location: { href: `${ORIGIN}/sw.js`, origin: ORIGIN }, addEventListener: (name, handler) => { listeners[name] = handler; }, clients: { claim() {} } };
  class FakeRequest { constructor(url) { this.url = address(url); } }
  new Function('self', 'caches', 'fetch', 'Request', SOURCE)(self, { open, keys: async () => [...stores.keys()], delete: async (name) => stores.delete(name) }, fetch, FakeRequest);
  let done;
  listeners[type]({ waitUntil: (promise) => { done = promise; } });
  await done;
}

beforeEach(() => {
  stores = new Map([[OLD, new Map()], ['fortress-quran-v1', new Map([[`${ORIGIN}/data/quran/surah-2.json`, 'saved']])]]);
  lost = null;
});

describe('an update', () => {
  it('brings every file of the features that were opened, for each one that works offline', async () => {
    for (const entry of OTHERS.filter(({ online }) => !online)) {
      stores.set(OLD, new Map());
      stores.delete(NEW);
      opened(`js/others/${entry.id}.js`);
      await run('install');
      expect(optional(), entry.id).toEqual(featureFiles(entry).map((file) => `${file}?v=build-dev`).sort());
    }
  });

  it('still has them once the old build is gone, and the saved Quran too', async () => {
    opened(...featureFiles(feature('99-names')), 'js/on-demand/quran-indopak.js');
    await run('install');
    await run('activate');
    expect([...stores.keys()].sort()).toEqual([NEW, 'fortress-quran-v1']);
    expect(optional()).toContain('js/others/99-names.js?v=build-dev');
    expect(optional()).toContain('js/on-demand/quran-indopak.js?v=build-dev');
  });

  it('fetches nothing extra for someone who has opened none, nor what only works online', async () => {
    await run('install');
    expect(optional()).toEqual([]);
    stores.delete(NEW);
    opened('js/others/quiz.js', 'css/others/quiz.css', 'data/others/quiz/play.json');
    await run('install');
    expect(optional()).toEqual([]);
  });

  it('brings them after Reload app too, which leaves only their names, also for the same build', async () => {
    stores.set(NEW, new Map([[`${ORIGIN}/js/others/tajweed.js?v=build-dev`, 'perhaps broken']]));
    await run('install');
    expect(optional()).toEqual(featureFiles(feature('tajweed')).map((file) => `${file}?v=build-dev`).sort());
    expect(stores.get(NEW).get(`${ORIGIN}/js/others/tajweed.js?v=build-dev`)).toBe('new');
  });

  it('passes over a file the new build no longer has', async () => {
    opened('js/on-demand/long-gone.js', 'js/on-demand/sound.js');
    await run('install');
    expect(optional()).toEqual(['js/on-demand/sound.js?v=build-dev']);
  });

  it('waits for the next try when the connection is lost on the way, with the old build untouched', async () => {
    opened('js/others/tajweed.js');
    lost = 'data/others/tajweed/guide.json';
    await expect(run('install')).rejects.toThrow('no connection');
    expect(stores.get(OLD).size).toBe(1);
  });
});
