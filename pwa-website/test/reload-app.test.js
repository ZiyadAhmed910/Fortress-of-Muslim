import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// "This app didn't finish loading" has a Reload app button. It used to delete every cache at once, with or
// without a connection: a tester lost the whole saved Quran to it, and offline the app itself went too.
const read = (file) => readFileSync(resolve(process.cwd(), file), 'utf8');
const scriptOf = (html, has) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]).find((code) => code.includes(has));
const SHELL = 'fortress-of-muslim-build-old';
const SAVED = ['fortress-quran-v1', 'fortress-quran-audio-v1', 'fortress-dua-audio-v1', 'fortress-surah-art-v1'];
const settle = () => new Promise((done) => setTimeout(done, 20));

let names;
let files; // of the app's own cache
let unregister;
let replace;

function world(answer) {
  names = new Set([SHELL, ...SAVED]);
  files = new Set(['index.html', 'js/app.js', 'js/others.js', 'js/others/99-names.js', 'data/others/99-names/names.json', 'js/on-demand/quran-indopak.js']);
  unregister = vi.fn(async () => true);
  replace = vi.fn();
  const open = async (name) => {
    if (name !== SHELL) throw new Error(`${name} was opened`);
    return { keys: async () => [...files].map((file) => ({ url: `https://fortressofmuslim.org/${file}?v=build-old` })), delete: async ({ url }) => files.delete(url.slice(29, -12)) };
  };
  vi.stubGlobal('caches', { keys: async () => [...names], open, delete: async (name) => { throw new Error(`${name} was deleted`); } });
  window.caches = globalThis.caches;
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistrations: async () => [{ unregister }] } });
  return { fetch: vi.fn(async () => answer()), location: { pathname: '/quran/2/255', href: '', replace } };
}
// The page's scripts listen on the document for good; here each one's listeners go with its test.
let listening;
function run(code, { fetch, location }) {
  const page = new Proxy(document, {
    get: (target, key) => {
      if (key === 'addEventListener') {
        return (type, listener) => { listening.push([type, listener]); target.addEventListener(type, listener); };
      }
      const value = target[key];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  new Function('fetch', 'location', 'document', code)(fetch, location, page);
}
// All that stays of the app's own cache: what the next install reads to know which features to bring.
const OPENED = ['js/others/99-names.js', 'js/on-demand/quran-indopak.js'];
const theApp = () => new Response("const APP_VERSION = 'build-new';");

beforeEach(() => { listening = []; });
afterEach(() => {
  for (const [type, listener] of listening) document.removeEventListener(type, listener);
  vi.unstubAllGlobals();
  delete navigator.serviceWorker;
  delete window.caches;
});

describe('the Reload app button', () => {
  const html = read('index.html');
  beforeEach(() => {
    document.body.innerHTML = html.slice(html.indexOf('<div id="bootFallback"'), html.indexOf('<script>', html.indexOf('<div id="bootFallback"')));
  });
  const press = async (answer) => {
    const around = world(answer);
    run(scriptOf(html, 'bootFallbackReload'), around);
    document.getElementById('bootFallbackReload').click();
    await settle();
  };

  it('keeps every saved download, and takes away only the app\'s own files', async () => {
    await press(theApp);
    expect([...names]).toEqual([SHELL, ...SAVED]);
    expect([...files]).toEqual(OPENED);
    expect(unregister).toHaveBeenCalled();
    expect(replace.mock.calls[0][0]).toMatch(/^\/quran\/2\/255\?reset=\d+$/);
  });

  for (const [when, answer] of [
    ['there is no connection', () => { throw new TypeError('Failed to fetch'); }],
    ['the site is down', () => new Response('', { status: 503 })],
    ['a sign-in page answers instead', () => new Response('<h1>Welcome to the hotel</h1>')],
  ]) {
    it(`takes nothing away when ${when}, and says so`, async () => {
      await press(answer);
      expect(files.size).toBe(6);
      expect(unregister).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(document.getElementById('bootFallbackText').textContent).toContain('nothing was changed');
      expect(document.getElementById('bootFallbackReload').disabled).toBe(false);
    });
  }
});

describe('the reset page', () => {
  const page = async (answer) => {
    document.body.innerHTML = '<h1></h1><p></p>';
    run(scriptOf(read('reset.html'), 'unregister'), world(answer));
    await settle();
  };

  it('does the same', async () => {
    await page(theApp);
    expect([...files]).toEqual(OPENED);
    expect(replace).toHaveBeenCalledWith('index.html?v=4');
    await page(() => { throw new TypeError('Failed to fetch'); });
    expect(files.size).toBe(6);
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('the saved downloads', () => {
  it('are all in caches of their own, apart from the app\'s', async () => {
    const { CACHES } = await import('../js/storage.js');
    expect(CACHES.map((cache) => cache.name).filter((name) => name.startsWith('fortress-of-muslim-'))).toEqual([]);
    expect(read('sw.js')).toContain('const CACHE_NAME = `fortress-of-muslim-${APP_VERSION}`;');
  });
});
