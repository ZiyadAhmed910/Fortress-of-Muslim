import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

// A saved surah is always opened from its saved copy, so until this check existed a corrected ayah never
// reached anyone who had opened that surah before. This runs the real sw.js over a fake cache and server.
// What matters as much as fetching the correction: nothing else is fetched, and nothing saved is lost.

const SOURCE = readFileSync(resolve(process.cwd(), 'sw.js'), 'utf8');
const ORIGIN = 'https://fortressofmuslim.org';
const at = (file) => `${ORIGIN}/data/quran/${file}`;
const LIST = at('versions.json');
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);

let server; // what the site publishes: file -> text
let saved; // the Quran cache: address -> text
let hasCache;
let fetched;
let told;
let breaks; // file -> how its request fails

const publish = () => JSON.stringify(Object.fromEntries(Object.entries(server).map(([file, text]) => [file, hash(text)])));

function worker() {
  const listeners = {};
  const cache = {
    delete: async (key) => saved.delete(new URL(key, ORIGIN).href),
    keys: async () => [...saved.keys()].map((url) => ({ url })),
    match: async (key) => {
      const url = new URL(key, `${ORIGIN}/`).href;
      return saved.has(url) ? new Response(saved.get(url)) : undefined;
    },
    put: async (key, response) => {
      const url = new URL(key, `${ORIGIN}/`).href;
      const text = await response.text();
      if (breaks[url] === 'full') throw new DOMException('full', 'QuotaExceededError');
      saved.set(url, text);
    },
  };
  const fetch = async (request) => {
    const url = new URL(request.url, `${ORIGIN}/`).href;
    if (breaks.offline) throw new TypeError('offline');
    fetched.push(url.replace(at(''), ''));
    if (url === LIST) return new Response(publish());
    if (breaks[url] === 'lost') throw new TypeError('lost');
    if (breaks[url] === 'half') return new Response(server[url.replace(at(''), '')].slice(0, 5));
    return new Response(server[url.replace(at(''), '')]);
  };
  const self = {
    location: { href: `${ORIGIN}/sw.js`, origin: ORIGIN },
    addEventListener: (type, handler) => { listeners[type] = handler; },
    clients: { claim: () => {}, matchAll: async () => [{ postMessage: (message) => told.push(message) }] },
  };
  class FakeRequest { constructor(url) { this.url = new URL(url, `${ORIGIN}/`).href; } }
  new Function('self', 'caches', 'fetch', 'Request', 'crypto', SOURCE)(self, { has: async () => hasCache, open: async () => cache }, fetch, FakeRequest, webcrypto);
  return async () => {
    let done;
    listeners.message({ data: { type: 'CORRECT_SAVED_QURAN' }, waitUntil: (promise) => { done = promise; } });
    await done;
  };
}

beforeEach(() => {
  server = { 'surah-1.json': 'one', 'surah-32.json': 'the corrected ayah', 'words-32.json': 'words', 'surah-2.json': 'two' };
  saved = new Map([[at('surah-1.json'), 'one'], [at('surah-32.json'), 'the ayah with a stray sign'], [at('words-32.json'), 'words']]);
  hasCache = true;
  fetched = [];
  told = [];
  breaks = {};
});

describe('a saved Quran', () => {
  it('migrates an existing Amiri download only after a verified Naskh download', async () => {
    const old = at('amiri-quran-v1.woff2');
    const file = 'fortress-naskh-v1.woff2';
    const run = worker();
    saved.set(old, 'amiri');
    server[file] = 'naskh font';
    breaks[at(file)] = 'half';
    await run();
    expect(saved.get(old)).toBe('amiri');
    expect(saved.has(LIST)).toBe(false);
    delete breaks[at(file)];
    saved.set(LIST, publish()); // previous worker saw the new manifest
    await run();
    expect(saved.has(old)).toBe(false);
    expect(saved.get(at(file))).toBe('naskh font');
  });

  it('does not download the font just because an ayah was saved', async () => {
    server['fortress-naskh-v1.woff2'] = 'naskh font';
    await worker()();
    expect(fetched).toEqual(['versions.json', 'surah-32.json']);
  });

  it('has only its corrected surah fetched again, and the open page is told', async () => {
    await worker()();
    expect(saved.get(at('surah-32.json'))).toBe('the corrected ayah');
    expect(fetched).toEqual(['versions.json', 'surah-32.json']);
    expect(saved.has(at('surah-2.json'))).toBe(false); // never saved, so not downloaded either
    expect(told).toEqual([{ type: 'QURAN_CORRECTED', files: ['surah-32.json'] }]);
  });

  it('is left alone on the next launch, and corrected again after the next correction', async () => {
    const check = worker();
    await check();
    fetched = [];
    told = [];
    await check();
    expect(fetched).toEqual(['versions.json']);
    server['words-32.json'] = 'better words';
    await check();
    expect(fetched).toEqual(['versions.json', 'versions.json', 'words-32.json']);
    expect(saved.get(at('words-32.json'))).toBe('better words');
    expect(told).toHaveLength(1);
  });

  it('keeps every saved copy when the new one is lost, cut short or does not fit, and tries again', async () => {
    const check = worker();
    for (const how of ['lost', 'half', 'full']) {
      breaks = { [at('surah-32.json')]: how };
      await check();
      expect(saved.get(at('surah-32.json')), how).toBe('the ayah with a stray sign');
      expect(saved.has(LIST), how).toBe(false);
      expect([...saved.keys()], how).toHaveLength(3);
    }
    breaks = { offline: true };
    await check();
    expect(saved.get(at('surah-32.json'))).toBe('the ayah with a stray sign');
    breaks = {};
    await check();
    expect(saved.get(at('surah-32.json'))).toBe('the corrected ayah');
  });

  it('that does not exist costs nothing, not even the list', async () => {
    hasCache = false;
    await worker()();
    expect(fetched).toEqual([]);
  });
});
