import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OTHERS, findOther, parseOthersPath } from '../js/others-registry.js';
import worker, { isAppRoute } from '../edge/worker.js';

// The Others menu grows by a feature at a time, and the app has to stay light while it does: a
// feature is fetched when it is opened, never at install and never on the first load. These hold
// that line, and hold every tile to leading somewhere.
const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const exists = (path) => existsSync(resolve(process.cwd(), path));
const HTML = read('index.html');
const SW = read('sw.js');
const FEATURE_FILE = /(?:js|css|data)\/others\//;

describe('the app stays light', () => {
  it('installs none of a feature with the app', () => {
    const list = SW.slice(SW.indexOf('const ASSETS = ['), SW.indexOf('// Audio elements ask for byte ranges'));
    expect(list.length).toBeGreaterThan(1000);
    expect(list).not.toMatch(FEATURE_FILE);
  });

  it('asks for none of a feature on the first load', () => {
    expect(HTML).not.toMatch(FEATURE_FILE);
    expect(read('styles.css')).not.toMatch(FEATURE_FILE);
  });

  it('imports no feature from the shell', () => {
    for (const file of readdirSync(resolve(process.cwd(), 'js')).filter((name) => name.endsWith('.js'))) {
      expect(read(`js/${file}`), file).not.toMatch(/from\s+['"]\.\/others\//);
    }
  });

  it('does install the menu, so it opens offline', () => {
    for (const file of ['js/others.js', 'js/others-registry.js', 'css/others.css']) expect(SW).toContain(`./${file}?v=`);
  });
});

describe('every feature in the registry', () => {
  it('has an id that is an address, a name, a summary and an icon', () => {
    expect(new Set(OTHERS.map((entry) => entry.id)).size).toBe(OTHERS.length);
    for (const entry of OTHERS) {
      expect(parseOthersPath(`/others/${entry.id}`)).toEqual({ id: entry.id, parts: [] });
      expect(entry.name.length, entry.id).toBeLessThanOrEqual(16);
      expect(entry.summary, entry.id).toBeTruthy();
      expect(entry.icon, entry.id).toMatch(/^<(path|rect|circle)/);
      expect(typeof entry.ready, entry.id).toBe('boolean');
      expect(typeof entry.online, entry.id).toBe('boolean');
      expect(Array.isArray(entry.files), entry.id).toBe(true);
    }
  });

  it('has its files in place before it is switched on', () => {
    for (const entry of OTHERS.filter((candidate) => candidate.ready)) {
      expect(exists(`js/others/${entry.id}.js`), `js/others/${entry.id}.js`).toBe(true);
      expect(read(`js/others/${entry.id}.js`)).toMatch(/export (?:async )?function mount\b/);
      if (entry.css) expect(exists(`css/others/${entry.id}.css`), `css/others/${entry.id}.css`).toBe(true);
      for (const file of entry.files) expect(exists(file), file).toBe(true);
    }
  });

  it('lists every module it imports, so an update does not leave half of it saved', () => {
    for (const entry of OTHERS.filter((candidate) => candidate.ready && !candidate.online)) {
      const seen = new Set();
      const walk = (path) => {
        if (seen.has(path)) return;
        seen.add(path);
        for (const [, sibling] of read(path).matchAll(/from\s+['"]\.\/([\w.-]+\.js)/g)) walk(`js/others/${sibling}`);
      };
      walk(`js/others/${entry.id}.js`);
      seen.delete(`js/others/${entry.id}.js`);
      for (const file of seen) expect(entry.files, `${entry.id} imports ${file}`).toContain(file);
    }
  });
});

describe('addresses', () => {
  it('are read the same way by the app, the Worker and .htaccess', () => {
    expect(parseOthersPath('/others')).toEqual({ id: null, parts: [] });
    expect(parseOthersPath('/others/quiz/live/AB12')).toEqual({ id: 'quiz', parts: ['live', 'AB12'] });
    const rule = /RewriteRule (\^others\S+) index\.html/.exec(read('.htaccess'))[1];
    const htaccess = new RegExp(rule);
    const yes = ['others', 'others/', 'others/99-names', 'others/quiz/live/AB12', 'others/quiz/a/b/c/d'];
    const no = ['othersx', 'others/Quiz', 'others/quiz/a/b/c/d/e', 'others/quiz/a.php', 'others//quiz'];
    for (const path of yes) {
      expect(parseOthersPath(`/${path}`), path).not.toBeNull();
      expect(isAppRoute(`/${path}`), path).toBe(true);
      expect(htaccess.test(path), path).toBe(true);
    }
    for (const path of no) {
      expect(parseOthersPath(`/${path}`), path).toBeNull();
      expect(htaccess.test(path), path).toBe(false);
    }
  });

  it('give the menu and each ready feature a page, and everything else a 404', async () => {
    const env = {
      ASSETS: {
        fetch: async (request) => (new URL(request.url).pathname === '/index.html'
          ? new Response(HTML, { headers: { 'content-type': 'text/html' } })
          : new Response('nothing', { status: 404 })),
      },
    };
    const get = async (path) => worker.fetch(new Request(`https://fortressofmuslim.org${path}`), env);
    const menu = await get('/others');
    expect(menu.status).toBe(200);
    expect(await menu.text()).toContain('<title>Others - Fortress of Muslim</title>');
    expect((await get('/others/no-such-thing')).status).toBe(404);
    for (const entry of OTHERS) {
      const response = await get(`/others/${entry.id}`);
      expect(response.status, entry.id).toBe(entry.ready ? 200 : 404);
      expect(Boolean(findOther(entry.id)), entry.id).toBe(entry.ready);
    }
  });
});

describe('the classroom address', () => {
  const ASSETS = { fetch: async () => new Response('nothing', { status: 404 }) };
  const CLASSROOM = { fetch: async (request) => new Response(`classroom ${request.method} ${new URL(request.url).pathname}`) };

  it('is handed to its own Worker, POSTs included', async () => {
    const post = new Request('https://fortressofmuslim.org/class/api/join', { method: 'POST', body: '{}' });
    expect(await (await worker.fetch(post, { ASSETS, CLASSROOM })).text()).toBe('classroom POST /class/api/join');
    expect(await (await worker.fetch(new Request('https://fortressofmuslim.org/class'), { ASSETS, CLASSROOM })).text()).toBe('classroom GET /class');
  });

  it('is nothing at all where that Worker is not connected, and takes nothing else with it', async () => {
    expect((await worker.fetch(new Request('https://fortressofmuslim.org/class'), { ASSETS })).status).toBe(404);
    expect((await worker.fetch(new Request('https://fortressofmuslim.org/classic'), { ASSETS, CLASSROOM })).status).toBe(404);
    const post = new Request('https://fortressofmuslim.org/', { method: 'POST', body: '' });
    expect((await worker.fetch(post, { ASSETS, CLASSROOM })).status).toBe(405);
  });

  it('is left alone by the service worker', () => {
    expect(SW).toContain('if (/^\\/class(\\/|$)/.test(url.pathname)) return;');
  });
});
