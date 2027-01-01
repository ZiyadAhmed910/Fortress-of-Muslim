// Teachers' own quizzes: the calls under /class/api that OWN-QUIZZES.md lists. index.ts comes here only
// where they are switched on.

import type { Building } from './env';
import type { Settings } from './game';
import { sameOrigin, whoIs } from './http';
import { SHORT_KEY } from './keys';
import { TooLong, byOf, cleanQuestions, newId, titleOf } from './own';
import type { Lesson, Q, Sheet } from './own';
import { hasSwearing } from './rude';
import type { Shelf } from './shelf';

export const SHELF = /^[a-z2-9]{10}$/;
const STATUS: Record<string, number> = { key: 403, old: 403, paused: 403, origin: 403, gone: 404, slow: 429, full: 503, rude: 422, 'too many': 422, 'no questions': 422, 'too long': 413, 'not json': 400, method: 405 };
/** Fifty of the longest questions, in letters that take three bytes each, are less than this. */
const MOST = 400_000;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
export const refuse = (error: string) => json({ error }, STATUS[error] ?? 400);

type Body = Record<string, unknown>;
const word = (value: unknown) => (typeof value === 'string' ? value : '');
const words = (value: unknown, most: number) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && v.length <= 20).slice(0, most) : []);

const shelfOf = (env: Building, id: string) => env.SHELVES.getByName(id) as DurableObjectStub<Shelf>;
/** The shelf and the rest of a share link, or null. */
const split = (share: unknown) => (typeof share === 'string' && SHORT_KEY.test(share) ? { shelf: share.slice(0, 10), token: share.slice(10) } : null);
const holder = (body: Body) => (SHELF.test(word(body.shelf)) && SHORT_KEY.test(word(body.key)) ? { shelf: word(body.shelf), key: word(body.key) } : null);

/** The quizzes a new one or a new shelf begins with. */
async function begin(env: Building, body: Body): Promise<{ error: string } | Pick<Sheet, 'title' | 'by' | 'qs'>[]> {
  const copy = (typeof body.copy === 'object' && body.copy ? body.copy : null) as Body | null;
  const title = word(body.title);
  const blank = { title: titleOf(title), by: byOf(body.by), qs: [] as Q[] };
  if (!copy) return [blank];
  if (copy.share !== undefined) {
    const from = split(copy.share);
    const found = from ? await shelfOf(env, from.shelf).shared(from.token) : { error: 'gone' as const };
    return 'error' in found ? found : [{ ...blank, title: title.trim() ? blank.title : found.title, qs: found.qs }];
  }
  if (copy.quiz !== undefined) {
    const who = holder(body);
    const found = who ? await shelfOf(env, who.shelf).copy(who.key, word(copy.quiz)) : { error: 'key' as const };
    return 'error' in found ? found : [{ ...blank, title: title.trim() ? blank.title : found[0]!.title, qs: found[0]!.qs }];
  }
  const who = holder(copy);
  return who ? shelfOf(env, who.shelf).copy(who.key) : { error: 'key' };
}

async function start(env: Building, body: Body, address: string): Promise<Response> {
  const sheets = await begin(env, body);
  if ('error' in sheets) return refuse(sheets.error);
  const no = await env.DESK.getByName('desk').welcome(address);
  if (no) return refuse(no);
  const [shelf, key] = [newId(10), newId(20)];
  const place = shelfOf(env, shelf);
  if (!(await place.create(shelf, key))) return refuse('slow');
  const made = await place.add(key, sheets, address);
  if ('error' in made) {
    await place.forget(key);
    return refuse(made.error);
  }
  return json({ shelf, key, quiz: made.quiz });
}

async function my(call: string, env: Building, body: Body, address: string): Promise<Response> {
  const desk = env.DESK.getByName('desk');
  if (call === 'start') return start(env, body, address);
  if (call === 'claim') {
    const found = await desk.claim(word(body.code).toLowerCase().trim().replace(/[\s-]+/g, ' '), address);
    return typeof found === 'string' ? refuse(found) : json(found);
  }
  const who = holder(body);
  if (!who) return refuse('key');
  const { key } = who;
  const shelf = shelfOf(env, who.shelf);
  const quiz = word(body.quiz);
  const say = (answer: object | null) => (answer && 'error' in answer ? refuse(answer.error as string) : json(answer ?? {}));
  switch (call) {
    case 'open': return say(await shelf.open(key));
    case 'read': return say(await shelf.read(key, quiz));
    case 'versions': return say(await shelf.versions(key, quiz));
    case 'version': return say(await shelf.back(key, quiz, Number(body.at) || 0, address));
    case 'delete': return say(await shelf.bin(key, quiz, body.back === true, address));
    case 'add': {
      const sheets = await begin(env, body);
      return say('error' in sheets ? sheets : await shelf.add(key, sheets.slice(0, 1), address));
    }
    case 'save': {
      const patch = {
        ...(Number.isInteger(body.rev) ? { rev: body.rev as number } : {}),
        ...(body.title === undefined ? {} : { title: titleOf(body.title) }), ...(body.by === undefined ? {} : { by: byOf(body.by) }),
        order: words(body.order, 200), known: words(body.known, 5000), qs: cleanQuestions(body.qs),
      };
      return say(await shelf.save(key, quiz, patch, address));
    }
    case 'share': {
      const on = body.on === true;
      if (on && body.sure !== true) {
        const found = await shelf.read(key, quiz);
        if ('error' in found) return refuse(found.error);
        const all = [found.quiz.title, found.quiz.by, ...found.quiz.qs.filter((q) => !q.from).flatMap((q) => [q.ask, q.right, ...q.wrong, q.note, q.ref ? '' : q.ar])];
        if (all.some(hasSwearing)) return refuse('rude');
      }
      const done = await shelf.sharing(key, quiz, on, address);
      return say('error' in done ? done : { share: done.share });
    }
    case 'rekey': {
      const next = newId(20);
      const no = await shelf.rekey(key, next, address);
      if (no) return refuse(no.error);
      await desk.drop(who.shelf);
      return json({ key: next });
    }
    case 'lend': {
      const found = await shelf.open(key);
      if ('error' in found) return refuse(found.error);
      if (found.role === 'old') return refuse('old');
      const lent = await desk.lend(who.shelf, key, address);
      return typeof lent === 'string' ? refuse(lent) : json(lent);
    }
    case 'forget': {
      const no = await shelf.forget(key);
      if (!no) await desk.drop(who.shelf);
      return say(no);
    }
  }
  return refuse('gone');
}

/** Answers a call about teachers' own quizzes; null when the address is not one of them. */
export async function mine(path: string, request: Request, env: Building): Promise<Response | null> {
  const call = /^\/api\/(?:my\/([a-z]+)|(shared|report|reports))$/.exec(path);
  if (!call) return null;
  if (request.method !== 'POST') return refuse('method');
  if (!sameOrigin(request)) return refuse('origin');
  const text = await request.text();
  if (text.length > MOST) return refuse('too long');
  let body: Body;
  try {
    body = JSON.parse(text) as Body;
  } catch { return refuse('not json'); }
  if (!body || typeof body !== 'object') return refuse('not json');
  try {
    if (call[1]) return await my(call[1], env, body, whoIs(request));
    if (call[2] === 'reports') return await reports(env, body);
    const from = split(body.share);
    const found = from ? await shelfOf(env, from.shelf).shared(from.token) : { error: 'gone' };
    if (!from || 'error' in found) return refuse('error' in found ? found.error as string : 'gone');
    if (call[2] === 'shared') return json({ title: found.title, by: found.by, questions: found.qs });
    const pause = await env.DESK.getByName('desk').report(body.share as string, found.title, word(body.reason), whoIs(request));
    if (pause === 'slow') return refuse('slow');
    if (pause) await shelfOf(env, from.shelf).pause(from.token, true);
    return json({});
  } catch (error) {
    if (error instanceof TooLong) return refuse('too long');
    throw error;
  }
}

/** The list of reports, for whoever has its key. `allow` and `close` deal with one. */
async function reports(env: Building, body: Body): Promise<Response> {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(word(body.key))));
  if (!env.REPORTS_HASH || [...hash].map((b) => b.toString(16).padStart(2, '0')).join('') !== env.REPORTS_HASH) return refuse('key');
  const desk = env.DESK.getByName('desk');
  const about = split(body.share);
  if (about) {
    // Allowed again: the link works. Closed: the report is dealt with, and a paused link stays paused.
    if (body.act === 'allow') await shelfOf(env, about.shelf).pause(about.token, false);
    if (body.act === 'pause') await shelfOf(env, about.shelf).pause(about.token, true);
    if (body.act === 'allow' || body.act === 'close') await desk.close(body.share as string);
  }
  const list = await Promise.all((await desk.reports()).slice(0, 100).map(async (one) => {
    const at = split(one.share)!;
    const now = await shelfOf(env, at.shelf).shared(at.token);
    return { ...one, now: 'error' in now ? now.error : 'open' };
  }));
  return json({ reports: list });
}

/** The teacher's own quiz a lesson asks for; null when it asks for none. */
export async function lessonFrom(env: Building, own: unknown, settings: Settings, seen: string[], address: string): Promise<{ error: string } | Lesson | null> {
  if (typeof own !== 'object' || !own) return null;
  const body = own as Body;
  if (body.share !== undefined) {
    const from = split(body.share);
    return from ? shelfOf(env, from.shelf).lesson({ token: from.token }, settings, seen, address) : { error: 'gone' };
  }
  const who = holder(body);
  return who ? shelfOf(env, who.shelf).lesson({ key: who.key, quiz: word(body.quiz) }, settings, seen, address) : { error: 'key' };
}
