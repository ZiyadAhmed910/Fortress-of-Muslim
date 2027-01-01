import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

// After an update the app opens from what the new service worker saved. One module missing from that
// list and, without a connection, nothing starts: a header, the tabs and "Loading..." for ever.
const read = (file) => readFileSync(resolve(process.cwd(), file), 'utf8');
const assets = new Set([.../const ASSETS = \[([\s\S]*?)\n\];/.exec(read('sw.js'))[1].matchAll(/^\s*[`']\.\/([^`'?]*)/gm)].map((match) => match[1]));

function reached(start) {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = read(file).replace(/^\s*\/\/.*$/gm, '');
    for (const [, target] of source.matchAll(/^\s*(?:import|export)\b[^'"();]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)) {
      visit(posix.join(posix.dirname(file), target));
    }
  };
  start.forEach(visit);
  return [...seen];
}

describe('what an update saves', () => {
  it('has every module the app imports to start', () => {
    const modules = reached(['js/app.js']);
    expect(modules).toContain('js/seo.js');
    expect(modules.length).toBeGreaterThan(30);
    expect(modules.filter((file) => !assets.has(file))).toEqual([]);
  });

  it('has the duas once, at the address the app asks for', () => {
    const version = /DATA_VERSION = '([^']+)'/.exec(read('js/constants.js'))[1];
    expect(read('sw.js').match(/'\.\/data\/duas\.json[^']*'/g)).toEqual([`'./data/duas.json?v=${version}'`]);
  });

  it('has every script and stylesheet the page itself names', () => {
    const page = read('index.html').replace(/<!--[\s\S]*?-->/g, '');
    const named = [...page.matchAll(/(?:src|href)="((?:js|css|styles)[^"?]*\.(?:js|css))/g)].map((match) => match[1]);
    const imported = [...read('styles.css').matchAll(/@import url\("([^"?]+)/g)].map((match) => match[1]);
    expect(named).toContain('js/splash.js');
    expect(imported).toContain('css/base.css');
    expect([...named, ...imported].filter((file) => !assets.has(file))).toEqual([]);
  });
});

describe('the page when a service worker takes over', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'serviceWorker', original);
    else delete navigator.serviceWorker;
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  async function open(controller) {
    const worker = Object.assign(new EventTarget(), {
      controller,
      register: () => new Promise(() => {}),
      getRegistrations: async () => [],
    });
    Object.defineProperty(navigator, 'serviceWorker', { value: worker, configurable: true });
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    vi.doMock('../js/dom.js', () => ({ els: {} }));
    vi.doMock('../js/utils.js', () => ({ isLocalPreview: () => false, toast: () => {} }));
    vi.doMock('../js/state.js', () => ({ state: {} }));
    const { setupServiceWorker } = await import('../js/pwa.js');
    window.location.reload = reload;
    setupServiceWorker();
    return { reload, takeOver: () => worker.dispatchEvent(new Event('controllerchange')) };
  }

  it('leaves a first visit alone, and still reloads into a later update', async () => {
    const { reload, takeOver } = await open(null);
    takeOver();
    expect(reload).not.toHaveBeenCalled();
    takeOver();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads into an update of a version already running', async () => {
    const { reload, takeOver } = await open({});
    takeOver();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
