import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import worker from '../edge/worker.js';
import { BOOKS, FEATURES, FILE_PAGES, NOT_PAGES, OTHER_WORKERS, pagesOf, sitemapPages } from '../edge/feature-pages.js';
import { OTHERS, readyOthers } from '../js/others-registry.js';
import { isPublished } from '../tools/build-dist.mjs';
import { featureSitemap } from '../tools/sitemap-lib.mjs';

// The sitemap and the site have to agree in both directions: a page nobody lists is a page nobody
// finds, and an address that does not answer teaches a crawler to distrust the rest. How to add a
// page is at the top of edge/feature-pages.js.

const ROOT = process.cwd();
const ORIGIN = 'https://fortressofmuslim.org';
const load = async (path) => JSON.parse(readFileSync(resolve(ROOT, `.${path}`), 'utf8'));
const file = async (request) => {
  const { pathname } = new URL(request.url);
  // The books are made when the site is built; apps/pdf/test/books.test.js reads the files themselves.
  if (BOOKS.some(({ path }) => path === pathname)) return new Response('%PDF-1.7');
  const path = resolve(ROOT, `.${pathname}`);
  if (pathname === '/' || !path.startsWith(ROOT) || !isPublished(pathname.slice(1)) || !existsSync(path)) return new Response('Not found', { status: 404 });
  return new Response(readFileSync(path));
};
const env = {
  ASSETS: { fetch: file },
  CLASSROOM: {
    fetch: async (request) => {
      const page = OTHER_WORKERS.find(({ path }) => path === new URL(request.url).pathname);
      return page ? new Response(readFileSync(resolve(ROOT, page.file))) : new Response('Not found', { status: 404 });
    },
  },
};
const get = (path) => worker.fetch(new Request(`${ORIGIN}${path}`), env);
const tag = (html, pattern) => html.match(pattern)?.[1];
const listed = [...(await featureSitemap()).matchAll(/<loc>https:\/\/fortressofmuslim\.org([^<]+)<\/loc>/g)].map((match) => match[1]);
const pages = (await Promise.all(readyOthers().map((entry) => pagesOf(entry, load)))).flat();

describe('sitemap-features.xml', () => {
  it('lists every address once, and each of them answers', async () => {
    expect(new Set(listed).size).toBe(listed.length);
    for (const path of listed) expect((await get(path)).status, path).toBe(200);
  });

  it('is missing no page: every ready feature with all its pages, and every published page or PDF', () => {
    expect(listed).toContain('/others');
    for (const { path } of pages) expect(listed, path).toContain(path);
    for (const entry of readyOthers()) expect(listed, entry.id).toContain(`/others/${entry.id}`);
    const published = readdirSync(ROOT, { recursive: true }).map((name) => name.replaceAll('\\', '/'))
      .filter((name) => !name.startsWith('node_modules') && isPublished(name) && (/^[^/]+\.html$/.test(name) || name.endsWith('.pdf')));
    expect(published).toContain('privacy.html');
    for (const name of published) {
      if (NOT_PAGES.includes(`/${name}`)) continue;
      expect(FILE_PAGES, `${name} is published: add it to FILE_PAGES, or NOT_PAGES if it is not for readers`).toContain(`/${name}`);
    }
  });

  it('leaves out a feature that is not ready, which has no pages yet', async () => {
    for (const entry of OTHERS.filter((candidate) => !candidate.ready)) {
      expect(listed.filter((path) => path.startsWith(`/others/${entry.id}`))).toEqual([]);
      expect((await get(`/others/${entry.id}`)).status, entry.id).toBe(404);
    }
  });

  it('dates a page by its own files', async () => {
    for (const { path, files } of await sitemapPages(load)) {
      expect(files.length, path).toBeGreaterThan(0);
      for (const name of files) expect(existsSync(resolve(ROOT, name)), `${path} is dated by ${name}`).toBe(true);
    }
  });
});

describe('every page of a feature', () => {
  it('comes from edge/others/<id>.js once the feature is ready', () => {
    for (const entry of readyOthers()) expect(FEATURES[entry.id], `add edge/others/${entry.id}.js to FEATURES`).toBeTruthy();
  });

  it('has a title, a description, a canonical and text of its own in the first HTML', async () => {
    const seen = { title: new Set(), description: new Set() };
    for (const { path } of pages) {
      const html = await (await get(path)).text();
      const title = tag(html, /<title>([^<]*) - Fortress of Muslim<\/title>/);
      const description = tag(html, /<meta name="description" content="([^"]*)">/);
      const text = tag(html, /<article id="prerender" class="prerender">([\s\S]*?)<\/article>/).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
      expect(title.length, `${path}: "${title}"`).toBeGreaterThan(10);
      expect(title.length, `${path}: "${title}"`).toBeLessThanOrEqual(66);
      expect(description.length, `${path}: "${description}"`).toBeGreaterThan(50);
      expect(description.length, `${path}: "${description}"`).toBeLessThanOrEqual(170);
      expect(tag(html, /<link rel="canonical" href="([^"]*)">/)).toBe(`${ORIGIN}${path}`);
      expect(text.length, `${path} says too little to be worth finding`).toBeGreaterThan(200);
      expect(`${title}${description}${text}`, path).not.toMatch(/undefined|\[object [A-Z]|NaN/);
      for (const [key, value] of Object.entries({ title, description })) {
        expect(seen[key].has(value), `${path} repeats the ${key} "${value}"`).toBe(false);
        seen[key].add(value);
      }
    }
  });

  it('answers for the screens inside it, or says there is no such page', async () => {
    for (const entry of readyOthers()) {
      const response = await get(`/others/${entry.id}/no-such-page`);
      expect(response.status, entry.id).toBe(FEATURES[entry.id]?.exact ? 404 : 200);
      if (response.status === 200) expect(tag(await response.text(), /<link rel="canonical" href="([^"]*)">/)).toBe(`${ORIGIN}/others/${entry.id}`);
    }
  });
});

describe('a page that is a file', () => {
  it('names itself', async () => {
    for (const path of FILE_PAGES) {
      const body = await (await get(path)).text();
      if (path.endsWith('.pdf')) {
        // The document's own title is what a search result shows.
        expect(body.startsWith('%PDF-'), path).toBe(true);
        expect(body, `${path} has no title in its properties`).toMatch(/\/Title\s*[(<]|<dc:title>/);
        continue;
      }
      expect(tag(body, /<title>([^<]+)<\/title>/), path).toBeTruthy();
      expect(tag(body, /<meta name="description" content="([^"]+)">/), path).toBeTruthy();
      expect(tag(body, /<link rel="canonical" href="([^"]*)">/), path).toBe(`${ORIGIN}${path}`);
    }
    for (const { path, file: source } of OTHER_WORKERS) {
      const html = readFileSync(resolve(ROOT, source), 'utf8');
      expect(tag(html, /<title>([^<]+)<\/title>/), path).toBeTruthy();
      expect(tag(html, /<meta name="description" content="([^"]+)">/), path).toBeTruthy();
      expect(html, path).not.toMatch(/noindex/);
    }
  });
});

describe('when a feature\'s data cannot be read', () => {
  it('serves the app rather than an error', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const original = FEATURES.classroom;
    FEATURES.classroom = { pages: async () => { throw new Error('unreadable'); } };
    const response = await get('/others/classroom');
    FEATURES.classroom = original;
    quiet.mockRestore();
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain('id="prerender"');
  });
});

it('serves credits separately from the app and cross-links the privacy page', async () => {
  const html = await (await get('/credits')).text();
  expect(html).toContain('href="/privacy.html"');
  expect(html).toContain('href="https://fortressofmuslim.org/credits"');
  expect(html).not.toContain('<script');
  for (const [, path] of html.matchAll(/href="(\/data\/[^"]+)"/g)) {
    expect((await get(path)).status, path).toBe(200);
  }
  expect((await get('/credits/')).headers.get('location')).toBe(ORIGIN + '/credits');
  expect(await (await get('/privacy.html')).text()).toContain('href="/credits"');
  expect(readFileSync('index.html', 'utf8')).not.toMatch(/credits/i);
});
