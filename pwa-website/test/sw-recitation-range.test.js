import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

// Audio elements ask for byte ranges, and Safari will not play a file answered with a plain 200 to a
// ranged request. Copies found under the other source's address were already cut to the range; a
// copy found under the very address asked for was returned whole. This runs the real sw.js handler.
const SOURCE = readFileSync(resolve(process.cwd(), 'sw.js'), 'utf8');
const ORIGIN = 'https://fortressofmuslim.org';
const AYAH = 'https://everyayah.com/data/Alafasy_128kbps/001001.mp3';
const BODY = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));

function loadWorker(cachedUrl) {
  const listeners = {};
  const cache = {
    match: async (request) => {
      const key = typeof request === 'string' ? request : request.url;
      return key === cachedUrl ? new Response(BODY, { headers: { 'content-type': 'audio/mpeg' } }) : undefined;
    },
    put: async () => {},
  };
  const network = vi.fn(async () => new Response('from network'));
  const self = {
    location: { href: `${ORIGIN}/sw.js`, origin: ORIGIN },
    addEventListener: (type, handler) => { listeners[type] = handler; },
    clients: { claim: () => {} },
  };
  const caches = { open: async () => cache, match: cache.match, keys: async () => [] };
  new Function('self', 'caches', 'fetch', SOURCE)(self, caches, network);
  const request = async (url, range) => {
    let responded;
    listeners.fetch({
      request: { method: 'GET', mode: 'no-cors', url, headers: new Headers(range ? { range } : {}) },
      respondWith: (promise) => { responded = promise; },
    });
    return responded;
  };
  return { request, network };
}

describe('a downloaded ayah played from the address it was saved under', () => {
  it('answers a ranged request with 206 and just that range', async () => {
    const worker = loadWorker(AYAH);
    const response = await worker.request(AYAH, 'bytes=10-19');
    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 10-19/100');
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual(Array.from({ length: 10 }, (_, i) => i + 10));
    expect(worker.network).not.toHaveBeenCalled();
  });

  it('still answers a plain request with the whole file', async () => {
    const worker = loadWorker(AYAH);
    const response = await worker.request(AYAH);
    expect(response.status).toBe(200);
    expect((await response.arrayBuffer()).byteLength).toBe(100);
  });

  it('goes to the network when the ayah is not saved', async () => {
    const worker = loadWorker('https://example.invalid/none.mp3');
    expect(await (await worker.request(AYAH, 'bytes=0-')).text()).toBe('from network');
  });
});

describe('a saved dua that was also fetched ahead of a press', () => {
  const DUA = 'https://media.fortressofmuslim.org/duas/v1/dua-028/1.mp3';

  // The player goes on asking for the address the first part came from, and the connection may be gone.
  it('plays on from the saved copy', async () => {
    const worker = loadWorker(DUA);
    const response = await worker.request(`${DUA}?intent=ahead`, 'bytes=50-');
    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 50-99/100');
    expect(worker.network).not.toHaveBeenCalled();
  });

  it('leaves the count and the download to the network', async () => {
    const worker = loadWorker(DUA);
    for (const intent of ['play', 'download']) expect(await worker.request(`${DUA}?intent=${intent}`)).toBeUndefined();
  });
});
