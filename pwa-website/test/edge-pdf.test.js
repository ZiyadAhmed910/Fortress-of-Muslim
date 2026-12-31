import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../edge/worker.js';

const ROOT = process.cwd();
const assets = {
  fetch: async (request) => {
    const file = resolve(ROOT, `.${new URL(request.url).pathname}`);
    return existsSync(file) ? new Response(readFileSync(file)) : new Response('Not found', { status: 404 });
  },
};
const made = [];
const engine = Object.fromEntries(['dua', 'surah', 'hadith'].map((kind) => [kind, async (record, options) => {
  made.push({ kind, record, options });
  return new Uint8Array([37, 80, 68, 70]);
}]));
const get = (path, host = 'fortressofmuslim.org', env = {}) => worker.fetch(new Request(`https://${host}${path}`), { ASSETS: assets, PDF: engine, ...env });
afterEach(() => { made.length = 0; vi.unstubAllGlobals(); });

describe('a page as a PDF', () => {
  it('is the dua at its own address, and names the page as the one to list', async () => {
    const response = await get('/hisn/chapter41.pdf');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('link')).toBe('<https://fortressofmuslim.org/hisn/chapter41>; rel="canonical"');
    expect(response.headers.get('content-disposition')).toBe('inline; filename="Dua 41 - Settling a debt.pdf"');
    expect(made[0].record.id).toBe(41);
    expect(made[0].options.hasAudio).toBe(true);
  });

  it('is a surah with its English under each ayah, or in Arabic only', async () => {
    const source = JSON.parse(readFileSync(resolve(ROOT, 'data/quran/surah-93.json'), 'utf8'));
    const response = await get('/quran/93.pdf');
    expect(response.headers.get('link')).toBe('<https://fortressofmuslim.org/quran/93/1>; rel="canonical"');
    expect(made[0].record.nameSimple).toBe('Ad-Duhaa');
    expect(made[0].options.ayahs.map((ayah) => ayah.translation)).toEqual(source.ayahs.map((ayah) => ayah.en));
    expect(made[0].options.credits).toContain('Saheeh International');
    const arabic = await get('/quran/93-arabic.pdf');
    expect(arabic.headers.get('content-disposition')).toContain('Ad-Duhaa (Arabic).pdf');
    expect(arabic.headers.get('link')).toBe('<https://fortressofmuslim.org/quran/93/1>; rel="canonical"');
    expect(made[1].options.ayahs).toHaveLength(11);
    expect(made[1].options.ayahs.some((ayah) => ayah.translation)).toBe(false);
  });

  it('is a hadith from the API', async () => {
    const hadith = JSON.parse(readFileSync(resolve(ROOT, '../apps/pdf/test/fixtures/bukhari-1.json'), 'utf8'));
    vi.stubGlobal('fetch', async () => Response.json({ data: hadith }));
    const response = await get('/bukhari/book1/1.pdf');
    expect(response.status).toBe(200);
    expect(response.headers.get('link')).toBe('<https://fortressofmuslim.org/bukhari/book1/1>; rel="canonical"');
  });

  it('is a 404 for a page that does not exist, and try again when it cannot be made', async () => {
    for (const path of ['/hisn/chapter999.pdf', '/quran/115.pdf', '/quran/0.pdf', '/nothing.pdf']) expect((await get(path)).status).toBe(404);
    vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await get('/bukhari/book1/1.pdf')).status).toBe(503);
    const broken = { dua: async () => { throw new Error('no'); } };
    const response = await get('/hisn/chapter1.pdf', undefined, { PDF: broken });
    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('stays out of search results on the test site', async () => {
    expect((await get('/hisn/chapter1.pdf', 'test.fortressofmuslim.org')).headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect((await get('/hisn/chapter1.pdf')).headers.get('x-robots-tag')).toBe(null);
  });

  it('adds nothing to the app: the service worker leaves it alone', () => {
    const sw = readFileSync(resolve(ROOT, 'sw.js'), 'utf8');
    expect(sw).toContain("if (url.pathname.endsWith('.pdf')) return;");
    expect(sw).not.toMatch(/fonts\/|\.pdf['"],/);
  });

  it('is deployed before the site that calls it', () => {
    for (const [file, name] of [['deploy-dev.yml', 'test'], ['deploy-main.yml', 'production']]) {
      const flow = readFileSync(resolve(ROOT, '../.github/workflows', file), 'utf8');
      expect(flow).toContain(`npm run deploy:${name} --workspace @fortress/pdf`);
      expect(flow.indexOf('@fortress/pdf')).toBeLessThan(flow.indexOf('name: Deploy PWA to Cloudflare'));
    }
  });
});
