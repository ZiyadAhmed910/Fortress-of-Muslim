import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanSettings } from '../src/bank';
import { DAILY, Desk, FROM_ONE_PLACE } from '../src/desk';
import worker, { Shelf } from '../src/index';
import { MAX, TooLong, cleanQuestion, finished, lessonOf, lessonSettings, merge, sameAgain } from '../src/own';
import { hasSwearing, isRude } from '../src/rude';
import { namespace, written } from './workers.js';

const q = (id, more = {}) => ({ id: `${id}`.padEnd(8, 'a'), r: 1, kind: 'choice', ask: `${id}?`, ar: '', ref: '', right: 'yes', wrong: ['no', 'never', ''], unsure: null, note: '', long: false, from: '', twin: false, ...more });
const ids = (sheet) => sheet.qs.map((one) => one.id[0]).join('');
const sheet = (...qs) => ({ title: 'T', by: '', rev: 1, qs });
const send = (order, known, ...qs) => ({ order: [...order].map((c) => q(c).id), known: [...known].map((c) => q(c).id), qs });

describe('putting a save into a quiz', () => {
  it('changes, adds, moves and deletes', () => {
    const { sheet: now } = merge(sheet(q('b'), q('c'), q('d')), send('ecb', 'bcde', q('b', { note: 'new' }), q('e', { r: 0 })));
    expect(ids(now)).toBe('ecb');
    expect(now.qs.map((one) => one.r)).toEqual([2, 1, 2]);
  });
  it('keeps what another device added, where it was', () => {
    expect(ids(merge(sheet(q('b'), q('x'), q('c')), send('bc', 'bc')).sheet)).toBe('bxc');
    expect(ids(merge(sheet(q('x'), q('b')), send('b', 'b')).sheet)).toBe('xb');
  });
  it('does not delete a question that was changed since the sender looked', () => {
    const now = { ...sheet(q('b', { r: 5 }), q('c')), rev: 5 };
    expect(ids(merge(now, { ...send('c', 'bc'), rev: 4 }).sheet)).toBe('bc');
    expect(ids(merge(now, { ...send('c', 'bc'), rev: 5 }).sheet)).toBe('c');
  });
  it('keeps both versions of a question changed twice, the later one first', () => {
    const { sheet: now, twins } = merge({ ...sheet(q('b', { r: 5, note: 'first' })), rev: 5 }, send('b', 'b', q('b', { r: 3, note: 'second' })));
    expect(now.qs.map((one) => [one.note, one.twin, one.r])).toEqual([['second', false, 6], ['first', true, 6]]);
    expect(twins).toEqual([now.qs[1].id]);
  });
  it('makes no twin of the same words sent again', () => {
    expect(merge({ ...sheet(q('b', { r: 5 })), rev: 5 }, send('b', 'b', q('b', { r: 1 }))).twins).toEqual([]);
  });
  it('brings back a deleted question that is sent again', () => {
    expect(ids(merge(sheet(q('b')), send('bc', 'bc', q('c', { r: 0 }))).sheet)).toBe('bc');
  });
  it('refuses more than there may be, but still saves a quiz that has too many', () => {
    const many = Array.from({ length: MAX.questions }, (_, i) => q(`${String.fromCharCode(97 + (i % 26))}${2 + Math.floor(i / 26)}`));
    const order = many.map((one) => one.id);
    expect(merge(sheet(...many), { order: [...order, q('zz').id], known: order, qs: [q('zz', { r: 0 })] })).toBeNull();
    const over = sheet(...many, q('zz'));
    expect(merge(over, { order: [...order, q('zz').id], known: order, qs: [{ ...many[0], note: 'x' }] }).sheet.qs).toHaveLength(51);
  });
});

describe('a question', () => {
  it('is refused when it is too long, never cut', () => {
    expect(() => cleanQuestion(q('b', { ask: 'x'.repeat(151) }))).toThrow(TooLong);
    expect(cleanQuestion(q('b', { ask: 'x'.repeat(150) })).ask).toHaveLength(150);
    expect(() => cleanQuestion(q('b', { ar: 'ا'.repeat(500) }))).toThrow(TooLong);
    expect(cleanQuestion(q('b', { ar: 'ا'.repeat(500), ref: '2:255' })).ar).toHaveLength(500);
  });
  it('loses letters that turn the text around it', () => {
    expect(cleanQuestion(q('b', { ask: ' a\u202eb   c ' })).ask).toBe('ab c');
  });
  it('cannot pass its own words off as the site\'s', () => {
    const copy = cleanQuestion(q('b', { from: 'quran-001', ask: 'Made up?', right: 'Made up' }));
    expect([copy.ask, copy.right]).toEqual(['How many surahs are in the Quran?', '114']);
    expect(cleanQuestion(q('b', { from: 'not-one' })).from).toBe('');
  });
  it('keeps all five unfinished options and rejects a sixth without truncating', () => {
    const unsure = ['A', 'B', '', 'D', 'E'];
    const draft = cleanQuestion(q('b', { right: '', slot: -1, wrong: [], unsure }));
    expect(draft.unsure).toEqual(unsure);
    expect(finished(draft)).toBe(false);
    expect(() => cleanQuestion(q('b', { wrong: unsure }))).toThrow(TooLong);
    expect(() => cleanQuestion(q('b', { unsure: [...unsure, 'F'] }))).toThrow(TooLong);
  });

  it('is finished only with one right answer and one wrong', () => {
    expect(finished(q('b'))).toBe(true);
    expect(finished(q('b', { wrong: ['', '', ''] }))).toBe(false);
    expect(finished(q('b', { wrong: ['yes', '', ''] }))).toBe(false);
    expect(finished(q('b', { right: 'Co', wrong: ['CO', '', ''] }))).toBe(true);
    expect(finished(q('b', { unsure: ['a', 'b'] }))).toBe(false);
    expect(finished(q('b', { kind: 'tf', right: 'True', wrong: ['', '', ''] }))).toBe(true);
  });
});

describe('a lesson with a teacher\'s own quiz', () => {
  const settings = { ...cleanSettings({}), order: 'mine', extra: 0 };
  it('asks the finished questions as written, and knows the right answers', () => {
    for (let i = 0; i < 30; i += 1) {
      const lesson = lessonOf(sheet(q('b'), q('c', { right: '' }), q('d', { wrong: ['All of these', 'no', ''], long: true })), settings, []);
      expect(lesson.questions.map((one) => one.prompt)).toEqual(['b?', 'd?']);
      expect(lesson.questions.every((one) => one.own && one.options[one.answer] === 'yes')).toBe(true);
      expect(lesson.questions[1].options.at(-1)).toBe('All of these');
      expect([lesson.own, lesson.questions[1].long]).toEqual(['all', true]);
    }
  });
  it('adds ready questions after them, not marked as the teacher\'s and not twice', () => {
    const lesson = lessonOf(sheet(q('b'), cleanQuestion(q('c', { from: 'quran-001' }))), { ...settings, extra: 5, topics: ['quran'] }, []);
    expect(lesson.questions).toHaveLength(7);
    expect(lesson.own).toBe('some');
    expect(lesson.questions.map((one) => Boolean(one.own))).toEqual([true, ...Array(6).fill(false)]);
    expect(new Set(lesson.questions.map((one) => one.id)).size).toBe(7);
  });
  it('is not there without a finished question', () => { expect(lessonOf(sheet(q('b', { right: '' })), settings, [])).toBeNull(); });
  it('plays the same questions again', () => {
    const lesson = lessonOf(sheet(q('b'), q('c'), q('d'), q('e')), { ...settings, extra: 3 }, []);
    const own = { ...lesson, order: lesson.questions.map((one) => one.id) };
    expect(sameAgain([...lesson.questions].reverse(), own, settings)).toEqual(lesson.questions);
    const mixed = sameAgain(lesson.questions, own, { ...settings, order: 'mixed' });
    expect(mixed.slice(4)).toEqual(lesson.questions.slice(4));
    expect(mixed.map((one) => one.id).sort()).toEqual([...own.order].sort());
  });
  it('changes nothing about the choices of any other lesson', () => {
    const sent = { topics: ['quran'], secs: 0, solo: true, order: 'mixed', extra: 5 };
    expect(lessonSettings(sent, false, true)).toEqual(cleanSettings(sent));
    expect(lessonSettings({ secs: 30 }, true)).toEqual(cleanSettings({ secs: 30 }));
    expect(lessonSettings(sent, true, true)).toMatchObject({ secs: 0, solo: true, order: 'mixed', extra: 5 });
  });
});

describe('words before sharing', () => {
  it('lets a lesson on halal food through, though a nickname may not say it', () => {
    for (const text of ['Is pig meat halal?', 'خنزير', 'كلب', 'What do donkeys eat?', 'Moby Dick', 'assessment']) expect(hasSwearing(text)).toBe(false);
    expect(isRude('خنزير')).toBe(true);
    expect(hasSwearing('what the fuck')).toBe(true);
  });
});

// The whole Worker, with its Durable Objects in memory.
const setUp = (on = true) => {
  const env = { ASSETS: { fetch: async () => new Response('<p>__OWN__\n</p>') } };
  if (on) Object.assign(env, { OWN_QUIZZES: 'on', SHELVES: namespace(Shelf, env), DESK: namespace(Desk, env) });
  const from = (address) => async (path, body) => {
    const reply = await worker.fetch(new Request(`https://site.test/class${path}`, body === undefined ? {} : { method: 'POST', headers: { origin: 'https://site.test', 'cf-connecting-ip': address }, body: JSON.stringify(body) }), env);
    return { status: reply.status, ...(await reply.json().catch(() => ({}))) };
  };
  return { env, from, ask: from('1.1.1.1') };
};

describe('switched off, as on the live site', () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  it('is off there: no switch, no storage, no migration', () => {
    const { production, test } = config.env;
    expect(production.vars).toBeUndefined();
    expect(production.durable_objects.bindings.map((one) => one.name)).toEqual(['ROOMS', 'DIRECTORY']);
    expect(production.migrations).toEqual([{ tag: 'v1', new_sqlite_classes: ['Room', 'Directory'] }]);
    expect(test.vars.OWN_QUIZZES).toBe('on');
  });
  it('answers none of its addresses, and mentions it nowhere', async () => {
    const { ask, env } = setUp(false);
    for (const path of ['/my', '/quiz/aaaaabbbbbcccccddddd', '/reports', '/static/my.js', '/static/my-store.js', '/static/own-store.js', '/static/paste.js']) expect((await ask(path)).status).toBe(404);
    for (const path of ['my/start', 'my/open', 'shared', 'report', 'reports']) expect((await ask(`/api/${path}`, {})).status).toBe(405);
    expect((await ask('/api/catalogue')).own).toBeUndefined();
    expect(await (await worker.fetch(new Request('https://site.test/class/about'), env)).text()).toBe('<p></p>');
    const ready = await ask('/api/questions', { settings: { count: 5 }, own: { share: 'aaaaabbbbbcccccddddd' } });
    expect(ready.questions).toHaveLength(5);
  });
  it('stays off when only half of it is switched on', async () => {
    const { ask, env } = setUp();
    env.OWN_QUIZZES = 'no';
    expect((await ask('/my')).status).toBe(404);
  });
});

describe('a teacher\'s shelf', () => {
  let site;
  let mine;
  let quiz;
  const at = (days) => vi.setSystemTime(Date.UTC(2027, 0, 1, 9) + days * 86_400_000);
  const save = (note) => site.ask('/api/my/save', { ...mine, quiz: quiz.id, order: [q('b').id], known: [q('b').id], qs: [q('b', { r: 999, note })] });
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    at(0);
    site = setUp();
    ({ quiz, ...mine } = await site.ask('/api/my/start', { title: 'T', by: '' }));
    delete mine.status;
    return () => vi.useRealTimers();
  });

  it('preserves five choices and the marked position across devices, sharing and history', async () => {
    const question = q('b', { right: '5', wrong: ['1', '2', '3', '4'], slot: 4 });
    const request = { ...mine, quiz: quiz.id };
    const result = await site.ask('/api/my/save', { ...request, ...send('b', '', question) });
    expect(result.status).toBe(200);
    const second = await site.ask('/api/my/read', request);
    expect(second.quiz.qs[0]).toMatchObject({ slot: 4, right: '5', wrong: question.wrong });
    const { share } = await site.ask('/api/my/share', { ...request, on: true });
    expect((await site.ask('/api/shared', { share })).questions[0]).toMatchObject({ slot: 4, wrong: question.wrong });
    const [played] = (await site.ask('/api/questions', { own: { share } })).questions;
    expect(played.options).toHaveLength(5);
    expect(played.options[played.answer]).toBe('5');
    at(1);
    await save('replacement');
    const { versions } = await site.ask('/api/my/versions', request);
    const restored = await site.ask('/api/my/version', { ...request, at: versions[0].at });
    expect(restored.quiz.qs[0]).toMatchObject({ slot: 4, wrong: question.wrong });
  });

  it('keeps no key, only a hash of it', () => {
    const { ctx } = site.env.SHELVES.all.get(mine.shelf);
    expect(ctx.storage.sql.exec('SELECT json FROM meta').one().json).not.toContain(mine.key);
  });
  it('writes one row for a save, and its share of the budget now and then', async () => {
    written.rows = 0;
    for (let i = 0; i < 20; i += 1) await save(`${i}`);
    expect(written.rows).toBeLessThan(26);
    // The same again is not written at all.
    written.rows = 0;
    await save('19');
    expect(written.rows).toBe(0);
  });
  it('stops when the day\'s budget is used up, and goes on the next day', async () => {
    await save('one');
    const { share } = await site.ask('/api/my/share', { ...mine, quiz: quiz.id, on: true });
    // Everybody else, from more addresses than one.
    for (let i = 0; i < 6; i += 1) for (const n of [500, 1]) while (await site.env.DESK.getByName('desk').take(n, 0, `7.7.7.${i}`)) { /* busy */ }
    let last;
    for (let i = 0; i < 40; i += 1) last = await save(`${i}`);
    expect([last.status, last.error]).toEqual([503, 'full']);
    expect((await site.ask('/api/my/start', { title: 'T' })).error).toBe('full');
    expect((await site.ask('/api/my/lend', mine)).error).toBe('full');
    // A bad quiz can still be stopped.
    for (const address of ['2.2.2.2', '3.3.3.3', '4.4.4.4']) expect((await site.from(address)('/api/report', { share, reason: 'rude' })).status).toBe(200);
    expect((await site.ask('/api/shared', { share })).error).toBe('paused');
    // Reading and teaching go on.
    expect((await site.ask('/api/my/read', { ...mine, quiz: quiz.id })).status).toBe(200);
    expect((await site.ask('/api/questions', { own: { ...mine, quiz: quiz.id } })).questions).toHaveLength(1);
    at(1);
    expect((await save('tomorrow')).status).toBe(200);
    expect(DAILY.writes).toBeLessThanOrEqual(20_000);
  });
  it('lets no one teacher, and no one address, use up the budget', async () => {
    const big = Array.from({ length: 50 }, (_, i) => q(`${String.fromCharCode(97 + (i % 26))}${2 + Math.floor(i / 26)}`, { r: 9999, note: 'n'.repeat(240), ask: 'x'.repeat(145) }));
    const order = big.map((one) => one.id);
    let last;
    for (let i = 0; i < 400 && last?.error !== 'full'; i += 1) last = await site.ask('/api/my/save', { ...mine, quiz: quiz.id, order, known: order, qs: big.map((one) => ({ ...one, right: `${i}` })) });
    expect(last.error).toBe('full');
    expect((await site.ask('/api/my/start', { title: 'Next door' })).status).toBe(200);
    let made = 0;
    for (let round = 0; round < 12; round += 1) {
      vi.setSystemTime(Date.now() + 11 * 60_000);
      for (let i = 0; i < 20; i += 1) made += Number((await site.ask('/api/my/start', { title: 'Many' })).status === 200);
    }
    expect(made).toBeLessThanOrEqual(FROM_ONE_PLACE.shelves);
    expect((await site.from('8.8.8.8')('/api/my/start', { title: 'Another school' })).status).toBe(200);
  });
  it('keeps the last five days with changes, and goes back to one', async () => {
    for (let day = 0; day < 8; day += 1) { at(day); await save(`day ${day}`); await save(`day ${day}, later`); }
    const { versions } = await site.ask('/api/my/versions', { ...mine, quiz: quiz.id });
    expect(versions).toHaveLength(5);
    const back = await site.ask('/api/my/version', { ...mine, quiz: quiz.id, at: versions[0].at });
    expect(back.quiz.qs[0].note).toBe('day 6, later');
    const again = await site.ask('/api/my/versions', { ...mine, quiz: quiz.id });
    expect((await site.ask('/api/my/version', { ...mine, quiz: quiz.id, at: again.versions[0].at })).quiz.qs[0].note).toBe('day 7, later');
    // Looking at each of them loses none.
    for (const { at: when } of versions) expect((await site.ask('/api/my/version', { ...mine, quiz: quiz.id, at: when })).status).toBe(200);
  });
  it('lets a replaced link look for thirty days, then not at all', async () => {
    const { key } = await site.ask('/api/my/rekey', mine);
    expect((await site.ask('/api/my/open', mine)).role).toBe('old');
    const copy = await site.ask('/api/my/start', { title: '', copy: mine });
    expect(copy.quiz.title).toBe('T');
    at(31);
    expect((await site.ask('/api/my/open', mine)).error).toBe('key');
    expect((await site.ask('/api/my/open', { ...mine, key })).role).toBe('own');
  });
  it('is deleted after a year without use, and lets deleted quizzes go after thirty days', async () => {
    const shelf = site.env.SHELVES.all.get(mine.shelf);
    await site.ask('/api/my/delete', { ...mine, quiz: quiz.id });
    at(20); await shelf.alarm();
    expect((await site.ask('/api/my/open', mine)).quizzes).toHaveLength(1);
    at(40); await shelf.alarm();
    expect((await site.ask('/api/my/open', mine)).quizzes).toHaveLength(0);
    at(300); await shelf.alarm();
    expect((await site.ask('/api/my/open', mine)).status).toBe(200);
    at(300 + 366); await shelf.alarm();
    expect((await site.ask('/api/my/open', mine)).error).toBe('key');
  });
  it('pauses a shared quiz after three people in three places, and lets it go on', async () => {
    await save('a');
    const { share } = await site.ask('/api/my/share', { ...mine, quiz: quiz.id, on: true });
    const report = (address) => site.from(address)('/api/report', { share, reason: 'wrong' });
    for (let i = 0; i < 5; i += 1) await report('2.2.2.2');
    await report('3.3.3.3');
    expect((await site.ask('/api/shared', { share })).status).toBe(200);
    await report('4.4.4.4');
    expect((await site.ask('/api/shared', { share })).error).toBe('paused');
    expect((await site.ask('/api/my/read', { ...mine, quiz: quiz.id })).quiz.paused).toBe(true);
    expect((await site.ask('/api/questions', { own: { ...mine, quiz: quiz.id } })).questions).toHaveLength(1);
    expect((await site.ask('/api/questions', { own: { share } })).error).toBe('paused');

    // Deleting it and bringing it back is no way round a pause.
    for (const back of [false, true]) await site.ask('/api/my/delete', { ...mine, quiz: quiz.id, back });
    expect((await site.ask('/api/my/share', { ...mine, quiz: quiz.id, on: true })).error).toBe('paused');

    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('open sesame')));
    expect((await site.ask('/api/reports', { key: 'open sesame' })).error).toBe('key');
    site.env.REPORTS_HASH = [...hash].map((b) => b.toString(16).padStart(2, '0')).join('');
    expect((await site.ask('/api/reports', { key: 'open sesame' })).reports).toMatchObject([{ share, n: 3, reasons: { wrong: 3 }, now: 'paused' }]);
    expect((await site.ask('/api/reports', { key: 'open sesame', share, act: 'allow' })).reports).toEqual([]);
    expect((await site.ask('/api/shared', { share })).status).toBe(200);
  });
  it('asks before a rude word is shared', async () => {
    await save('oh shit');
    expect((await site.ask('/api/my/share', { ...mine, quiz: quiz.id, on: true })).error).toBe('rude');
    expect((await site.ask('/api/my/share', { ...mine, quiz: quiz.id, on: true, sure: true })).share).toHaveLength(20);
  });
  it('gives a code once, for ten minutes, and stops guessing', async () => {
    const { code } = await site.ask('/api/my/lend', mine);
    vi.setSystemTime(Date.now() + 11 * 60_000);
    expect((await site.ask('/api/my/claim', { code })).error).toBe('gone');
    for (let i = 0; i < 20; i += 1) await site.ask('/api/my/claim', { code: `apple ${1000 + i}` });
    expect((await site.ask('/api/my/claim', { code: 'apple 2000' })).error).toBe('slow');
    expect((await site.from('9.9.9.9')('/api/my/claim', { code: 'apple 2000' })).error).toBe('gone');
  });
});
