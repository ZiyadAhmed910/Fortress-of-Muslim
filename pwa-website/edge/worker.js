// Serves the PWA from Cloudflare (Workers static assets), in place of Bluehost + .htaccess.
//
// The files themselves are plain static assets (see tools/build-dist.mjs for what is published).
// This script runs in front of them for two things .htaccess used to do:
//
// 1. App routes. Only these URL shapes are the app, and each is answered with index.html:
//      /                          the home screen
//      /quran/<surah>/<ayah>      a verse
//      /hisn/chapter<n>           a dua
//      /<collection>/book<b>/<n>  a hadith
//      /others/<feature>/...      the Others menu and what it holds
//    A dua, surah or hadith address with .pdf after it is that page as a file (edge/pdf.js).
//    Anything else that is not a real file is a 404, not the app shell. A catch-all would answer
//    every URL ever guessed at with 200 and a page -- a soft 404 that search engines index as
//    empty duplicates of the site.
//
//    A dua or verse URL also gets its own title, description, canonical and text in the HTML
//    itself (edge/pages.js), and is a 404 when it names one that does not exist.
//
// 2. Cache headers, which the app's update model depends on:
//      sw.js                      never cached, so a new build is seen on the next launch
//      ?v=build-<sha> files       kept for a year: a new build is a new URL (tools/stamp_version.py)
//      other html/js/css/json     revalidated every time (answered 304 when unchanged)
//      other images               a day
//
// html_handling is "none" in wrangler.jsonc so paths are served exactly as asked: the default
// would redirect /reset.html to /reset, and the service worker recognises the reset page -- the
// escape hatch for a broken install -- by its .html name.

import { parseOthersPath } from '../js/others-registry.js';
import { applyPage, pageFor } from './pages.js';
import { isPdfRoute, pdfResponse } from './pdf.js';

// Parsed data files, kept for the life of the isolate: duas.json is read on every dua page, and
// these files only change with a deploy, which starts new isolates.
const jsonCache = new Map();
function loadJson(env, url, path) {
  if (!jsonCache.has(path)) {
    jsonCache.set(path, env.ASSETS.fetch(new Request(new URL(path, url)))
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      // A failed read is not remembered: the next request tries again.
      .then((data) => {
        if (!data) jsonCache.delete(path);
        return data;
      }));
  }
  return jsonCache.get(path);
}

// A page whose tags cannot be filled in is still served -- as the plain shell, which is what every
// route was before -- rather than failing the request. edge-pages.test.js holds index.html to having
// every tag, so this is for the day someone edits one without running the tests.
function withPage(html, page, url) {
  try {
    return applyPage(html, page);
  } catch (error) {
    console.error(JSON.stringify({ event: 'page_render_failed', path: url.pathname, message: String(error) }));
    return html;
  }
}

// The API the hadith pages read: production's for the production site, test's for everything else.
const apiOrigin = (url) => (url.hostname === INDEXED_HOST ? 'https://api.fortressofmuslim.org' : 'https://api-test.fortressofmuslim.org');

/**
 * One hadith from the API, cached at the edge for a day: hadith text changes only through an
 * editorial publication, and a crawler walking 14,000 pages should not become 14,000 API requests
 * twice over. Returns the hadith, null for a definite "no such hadith", undefined if the API could
 * not be asked (see edge/pages.js).
 */
async function fetchHadith(url, collection, book, number) {
  const query = new URLSearchParams({ collection, book, number });
  const api = `${apiOrigin(url)}/v1/hadith/resolve?${query}`;
  try {
    const cache = globalThis.caches?.default;
    let response = cache ? await cache.match(api) : undefined;
    if (!response) {
      response = await fetch(api, { headers: { accept: 'application/json' } });
      if (response.ok || response.status === 404) {
        const stored = new Response(response.clone().body, response);
        stored.headers.set('cache-control', response.ok ? 'public, max-age=86400' : 'public, max-age=3600');
        await cache?.put(api, stored);
      }
    }
    if (response.status === 404) return null;
    if (!response.ok) return undefined;
    return (await response.json())?.data ?? undefined;
  } catch {
    return undefined;
  }
}

const notFound = () => new Response('Not found', {
  status: 404,
  headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
});

const APP_ROUTES = [
  /^\/quran\/[0-9]{1,3}\/[0-9]{1,3}\/?$/,
  /^\/hisn\/chapter[0-9]{1,4}\/?$/,
  /^\/[a-z0-9-]+\/book[^/]+\/[^/]+\/?$/,
];

const STAMPED = /(?:^|&)v=build-[0-9a-f]+(?:&|$)/;

export function isAppRoute(pathname) {
  return pathname === '/' || parseOthersPath(pathname) !== null || APP_ROUTES.some((route) => route.test(pathname));
}

/**
 * Where a request should be sent instead, so each page exists at exactly one address -- or null.
 * Every one of these was a second copy of a page to a search engine:
 *   http://...                       -> https://
 *   www.fortressofmuslim.org         -> fortressofmuslim.org (attached to the production Worker for this)
 *   /hisn/chapter27/ (an app route)  -> /hisn/chapter27
 *   /quran/93                        -> /quran/93/1, the surah's page (its PDF is /quran/93.pdf, so people try it)
 *
 * /index.html is deliberately NOT redirected, though it is the home page under a second name: the
 * service worker precaches it as the offline shell (sw.js), and a redirected response stored there
 * is one Chrome refuses to serve for a navigation -- the installed app would fail to open. Its
 * canonical link already names /, and nothing links to it.
 */
export function canonicalRedirect(url) {
  const target = new URL(url);
  if (target.protocol === 'http:') target.protocol = 'https:';
  if (['/credits/', '/credits/index.html'].includes(target.pathname)) target.pathname = '/credits';
  if (target.hostname.startsWith('www.')) target.hostname = target.hostname.slice(4);
  if (target.pathname.length > 1 && target.pathname.endsWith('/')
    && (isAppRoute(target.pathname) || /^\/class\/+(about\/+)?$/.test(target.pathname))) {
    target.pathname = target.pathname.replace(/\/+$/, '');
  }
  if (/^\/quran\/(?:[1-9]\d?|10\d|11[0-4])\/?$/.test(target.pathname)) target.pathname = `${target.pathname.replace(/\/$/, '')}/1`;
  return target.href === url.href ? null : target.href;
}

// Only the production site belongs in search results. The test site and the workers.dev preview
// addresses serve the same pages; js/seo.js marked them noindex, but only once the app had run, so
// the HTML a crawler first read said "index". A header is read before anything else.
export const INDEXED_HOST = 'fortressofmuslim.org';

export function cacheControlFor(url) {
  const { pathname } = url;
  if (pathname === '/sw.js') return 'no-store, no-cache, must-revalidate';
  if (STAMPED.test(url.search.slice(1)) && /\.(?:js|css|svg|png|ico)$/.test(pathname)) {
    return 'public, max-age=31536000, immutable';
  }
  if (/\.(?:png|jpg|webp|svg|ico)$/.test(pathname)) return 'public, max-age=86400';
  return 'no-cache';
}

/** A page as a PDF (edge/pdf.js), kept at the edge under this version of the site. */
async function servePdf(request, env, url, context) {
  const cache = globalThis.caches?.default;
  const key = new Request(`${url.origin}${url.pathname}?version=${env.VERSION?.id ?? ''}`);
  let response = await cache?.match(key);
  if (!response) {
    try {
      response = await pdfResponse(url, {
        engine: env.PDF,
        load: (path) => loadJson(env, url, path),
        loadBytes: async (path) => {
          const file = await env.ASSETS.fetch(new Request(new URL(path, url)));
          return file.ok ? new Uint8Array(await file.arrayBuffer()) : null;
        },
        fetchHadith: (...parts) => fetchHadith(url, ...parts),
      });
    } catch (error) {
      console.error(JSON.stringify({ event: 'pdf_failed', path: url.pathname, message: String(error) }));
    }
    if (response === null) return notFound();
    if (!response) {
      return new Response('This PDF could not be made just now. Please try again in a minute.', {
        status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '60' },
      });
    }
    if (cache) {
      const stored = response.clone();
      stored.headers.set('cache-control', 'public, max-age=86400');
      const saved = cache.put(key, stored);
      if (context?.waitUntil) context.waitUntil(saved);
      else await saved;
    }
  }
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'public, max-age=3600');
  headers.set('x-content-type-options', 'nosniff');
  if (url.hostname !== INDEXED_HOST) headers.set('x-robots-tag', 'noindex, nofollow');
  return new Response(request.method === 'HEAD' ? null : response.body, { headers });
}

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    // The live classroom quiz is its own Worker, on this domain at /class. It takes POSTs and
    // sockets, so it is asked before the rule below that this site only answers GET and HEAD.
    // Without the binding, /class is an address this site does not have.
    const isClassroom = env.CLASSROOM && /^\/class(\/|$)/.test(url.pathname);
    if (!isClassroom && request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    // A broken % code, as in /bukhari/book1/%, names nothing and cannot be read further on.
    try { decodeURIComponent(url.pathname); } catch { return notFound(); }
    const canonical = canonicalRedirect(url);
    if (canonical) return Response.redirect(canonical, 301);
    if (isClassroom) return env.CLASSROOM.fetch(request);
    if (env.PDF && isPdfRoute(url.pathname)) return servePdf(request, env, url, context);
    const asset = url.pathname === '/credits' ? new Request(new URL('/credits/index.html', url), request) : request;
    let response = await env.ASSETS.fetch(asset);
    let body = response.body;
    if (response.status === 404 && isAppRoute(url.pathname)) {
      const shell = await env.ASSETS.fetch(new Request(new URL('/index.html', url), { method: 'GET' }));
      const page = await pageFor(url.pathname, (path) => loadJson(env, url, path), (...parts) => fetchHadith(url, ...parts))
        .catch((error) => {
          // A page whose data could not be read is served as the plain app, like the ones below.
          console.error(JSON.stringify({ event: 'page_failed', path: url.pathname, message: String(error) }));
          return undefined;
        });
      if (page === null) return notFound();
      response = shell;
      body = page ? withPage(await shell.text(), page, url) : shell.body;
    }
    const headers = new Headers(response.headers);
    headers.set('cache-control', cacheControlFor(url));
    headers.set('x-content-type-options', 'nosniff');
    if (url.hostname !== INDEXED_HOST) headers.set('x-robots-tag', 'noindex, nofollow');
    // The rewritten page is a different length from the file it came from.
    if (typeof body === 'string') {
      headers.delete('content-length');
      headers.delete('etag');
    }
    if (request.method === 'HEAD') body = null;
    return new Response(body, { status: response.status, statusText: response.statusText, headers });
  },
};
