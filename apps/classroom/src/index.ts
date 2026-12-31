// The live classroom quiz: a teacher opens a room, students join with a code on their phones, and a
// big screen shows the question, the answers coming in and the leaders.
//
// Reached at /class on the main site, through the PWA Worker's service binding. Nothing here is part
// of the app's own download: the student's page is a single small file.
//
//   /class                        join (also /class/123456, which is what the QR code opens)
//   /class/about                  what it is, for teachers; the one page here meant for search engines
//   /class/teach                  the teacher's page: setting up, the lobby, running the quiz
//   /class/board                  the smart board only: questions and answers, nobody joins
//   /class/try                    all three side by side, with a pretend class
//   /class/screen/<view key>      the big screen; /class/screen alone asks for the code instead
//   /class/powerpoint             the big screen as a PowerPoint add-in, and /class/powerpoint.xml
//   /class/api/...                opening a room, looking up a code, questions for the smart board
//   /class/sizes                  a page at the widths of real phones, on the test site only
//   /class/live/<room id>         the WebSocket, and /poll under it for networks that block sockets

import { catalogue, cleanSettings, pick } from './bank';
import type { Env } from './env';
import { MAX_PLAYERS } from './game';
import { listed, policyFor, sameOrigin, whoIs } from './http';
import type { Page } from './http';
import { HOST_KEY, SHORT_KEY, newHostKey, roomIdOf, viewKeyOf } from './keys';
import { powerpointManifest } from './powerpoint';

export { Directory } from './directory';
export { Room } from './room';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

async function page(request: Request, env: Env, name: Page): Promise<Response> {
  const url = new URL(request.url);
  const file = await env.ASSETS.fetch(new Request(new URL(`/${name}.html`, url)));
  if (!file.ok) return new Response('Not found', { status: 404 });
  const nonce = crypto.randomUUID().replaceAll('-', '');
  let html = await file.text();
  if (name === 'student') {
    // Its connection code is the same file the other pages load, written in so that nothing else has
    // to be fetched. A function, because a plain replacement would read "$'" in the code as a command.
    const pipe = await (await env.ASSETS.fetch(new Request(new URL('/static/pipe.js', url)))).text();
    html = html.replaceAll('__NONCE__', nonce).replace('__PIPE__', () => pipe.replace(/^\/\/.*\n/gm, '').replace('export function', 'function'));
  }
  if (name === 'about') {
    const topics = catalogue().topics.map((topic) => `<li>${topic.name.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</li>`).join('');
    html = html.replace('__TOPICS__', () => topics).replace('__MAX__', String(MAX_PLAYERS));
  }
  return new Response(request.method === 'HEAD' ? null : html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': policyFor(name, url.host, nonce),
      // The big screen's address is its key: it is not passed on to any link followed from it.
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      ...(listed(url) ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
    },
  });
}

const ids = (list: unknown) => (Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : []);

async function openRoom(request: Request, env: Env): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
  const text = await request.text();
  if (text.length > 20000) return json({ error: 'too long' }, 413);
  let body: { key?: unknown; settings?: unknown; seen?: unknown };
  try {
    body = JSON.parse(text) as typeof body;
  } catch { return json({ error: 'not json' }, 400); }
  const key = typeof body?.key === 'string' && HOST_KEY.test(body.key) ? body.key : newHostKey();
  const view = await viewKeyOf(key);
  const room = await roomIdOf(view);
  const directory = env.DIRECTORY.getByName('codes');
  const door = await directory.reserve(room, whoIs(request));
  if (!door) return json({ error: 'slow' }, 429);
  const { code, pass } = door;
  const opened = await env.ROOMS.getByName(room).open(room, code, pass, body?.settings, ids(body?.seen));
  if (!opened.ok) {
    await directory.release(code, room);
    return json({ error: 'no questions' }, 422);
  }
  return json({ key, view, room, code, pass });
}

// Questions with their answers, for a teacher who shows them to the room. Nothing is kept: the browser
// says which ones this class has had. They are the topic quiz's questions, which anyone can read.
async function questionsFor(request: Request): Promise<Response> {
  const text = await request.text();
  if (text.length > 20000) return json({ error: 'too long' }, 413);
  try {
    const body = JSON.parse(text) as { settings?: unknown; seen?: unknown };
    // Arabic goes out as its text alone, as it does in a live class: the board reads both.
    return json({ questions: pick(cleanSettings(body?.settings), ids(body?.seen)).map((q) => ({ ...q, arabic: q.arabic?.text })) });
  } catch { return json({ error: 'not json' }, 400); }
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/class/, '').replace(/\/+$/, '');
    if (path === '/api/rooms') return request.method === 'POST' ? openRoom(request, env) : json({ error: 'method' }, 405);
    if (path === '/api/questions') return request.method === 'POST' ? questionsFor(request) : json({ error: 'method' }, 405);
    // The same conversation as the socket, for networks that block those (public/static/pipe.js).
    const asking = /^\/live\/([a-z2-9]{20})\/poll$/.exec(path)?.[1];
    if (asking) {
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
      return env.ROOMS.getByName(asking).fetch(request);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

    const live = /^\/live\/([a-z2-9]{20})$/.exec(path)?.[1];
    if (live) {
      if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });
      return env.ROOMS.getByName(live).fetch(request);
    }
    const code = /^\/api\/code\/([0-9]{6})$/.exec(path)?.[1];
    if (code) {
      const found = await env.DIRECTORY.getByName('codes').find(code, whoIs(request));
      return 'room' in found ? json(found) : json(found, found.error === 'slow' ? 429 : 404);
    }
    if (path === '/api/catalogue') return json(catalogue());
    if (path === '' || /^\/[0-9]{6}$/.test(path)) return page(request, env, 'student');
    if (path === '/about') return page(request, env, 'about');
    if (path === '/try') return page(request, env, 'try');
    if (path === '/teach') return page(request, env, 'teach');
    if (path === '/board') return page(request, env, 'board');
    if (path === '/screen') return page(request, env, 'screen');
    if (path === '/sizes' && url.hostname !== 'fortressofmuslim.org') return page(request, env, 'sizes');
    if (path === '/powerpoint') return page(request, env, 'powerpoint');
    if (path === '/powerpoint.xml') return powerpointManifest(url.origin);
    if (path.startsWith('/screen/') && SHORT_KEY.test(path.slice(8))) return page(request, env, 'screen');
    if (/^\/static\/[a-z0-9.-]+$/.test(path)) {
      const file = await env.ASSETS.fetch(new Request(new URL(path, url), request));
      const headers = new Headers(file.headers);
      headers.set('cache-control', 'no-cache');
      headers.set('x-content-type-options', 'nosniff');
      return new Response(file.body, { status: file.status, headers });
    }
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
} satisfies ExportedHandler<Env>;
