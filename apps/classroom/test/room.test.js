import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanSettings } from '../src/bank';
import { AWAY_MS, GRACE_MS } from '../src/game';
import { newHostKey, roomIdOfHost } from '../src/keys';
import { Room } from '../src/room';
import { storage } from './workers.js';

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('WebSocketRequestResponsePair', class {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function lesson(own) {
  const ctx = { storage: storage(), setWebSocketAutoResponse() {}, getWebSockets: () => [] };
  const room = new Room(ctx, { DIRECTORY: { getByName: () => ({ release() {} }) } });
  const key = newHostKey();
  const id = await roomIdOfHost(key);
  const door = { code: '123456', pass: 'test-pass' };
  const open = () => room.open(id, door.code, door.pass, cleanSettings({ secs: 45 }), [], own);
  await open();
  const post = async (body) => (await room.fetch(new Request(`https://class.test/class/live/${id}/poll`, {
    method: 'POST', body: JSON.stringify(body),
  }))).json();
  async function connect(hello) {
    const { sid } = await post({ open: true });
    const say = (message) => post({ sid, say: JSON.stringify(message) });
    await say(hello);
    return { say, hear: async () => (await post({ sid })).hear.map((text) => JSON.parse(text)), bye: () => post({ sid, bye: true }) };
  }
  const host = await connect({ t: 'host', key });
  const join = (name) => connect({ t: 'join', ...door, name });
  const next = async () => {
    await host.say({ t: 'next', from: 'lobby:0' });
    vi.setSystemTime(await ctx.storage.getAlarm());
    await room.alarm();
  };
  return { room, open, connect, host, join, next, alarm: ctx.storage.getAlarm };
}

it('sets a future alarm when the last disconnected student has used the grace period', async () => {
  const { room, join, next, alarm } = await lesson();
  const student = await join('Ishita');
  await next();
  const end = await alarm();
  await student.bye();
  expect(await alarm()).toBe(Date.now() + AWAY_MS);
  vi.setSystemTime(await alarm());
  await room.alarm();
  expect(await alarm()).toBe(end);
  expect(end).toBeGreaterThan(Date.now() + GRACE_MS);
});

it('stops waiting for a polling tab that left after the other student answered', async () => {
  const { room, host, join, next, alarm } = await lesson();
  const first = await join('Fatimah');
  const second = await join('Harshith');
  await next();
  await first.say({ t: 'answer', choice: 0, n: 1 });
  await second.bye();
  expect((await host.hear()).at(-1).phase).toBe('open');
  vi.setSystemTime(await alarm());
  await room.alarm();
  expect((await host.hear()).at(-1).phase).toBe('closed');
});

it('rejects a cancelled ticket, a second scan and a remote from a previous lesson', async () => {
  const { host, connect, open } = await lesson();
  const ticket = 'abcdefghijkmnpqrstuv';
  await host.say({ t: 'offer', ticket });
  const rejected = await connect({ t: 'borrow', ticket });
  await host.say({ t: 'lend', ticket });
  expect((await rejected.hear()).at(-1).why).toBe('used');
  const next = ticket.split('').reverse().join('');
  await host.say({ t: 'offer', ticket: next });
  const first = await connect({ t: 'borrow', ticket: next });
  const other = await connect({ t: 'borrow', ticket: next });
  const [{ number }] = await first.hear();
  expect(number).toMatch(/^\d{6}$/);
  expect((await other.hear())[0].why).toBe('used');
  await host.say({ t: 'lend', ticket: next, number });
  const [{ token }] = await first.hear();
  expect(token).toBeTruthy();
  await open();
  const stale = await connect({ t: 'remote', token });
  expect((await stale.hear())[0].why).toBe('used');
});

it('scores E, rejects a sixth choice and reports the result to the screen and paired phone', async () => {
  const options = ['1', '2', '3', '4', '5'];
  const questions = [{ id: 'sum', prompt: '2 + 3?', own: true, options, answer: 4, explain: '' }];
  const { host, connect, join, next } = await lesson({ title: 'Sums', own: 'all', extra: 0, questions });
  const ticket = 'abcdefghijkmnpqrstuv';
  await host.say({ t: 'offer', ticket });
  const phone = await connect({ t: 'borrow', ticket });
  const [{ number }] = await phone.hear();
  await host.say({ t: 'lend', ticket, number });
  const screen = await connect({ t: 'screen', code: '123456', pass: 'test-pass' });
  const pupil = await join('Amina');
  await next();
  for (const client of [pupil, screen]) {
    const open = (await client.hear()).at(-1);
    expect(open.q.options).toEqual(options);
    expect(open.q).not.toHaveProperty('answer');
  }
  expect((await phone.hear()).at(-1).q).toMatchObject({ options, answer: 4 });
  await pupil.say({ t: 'answer', n: 1, choice: 5 });
  await pupil.say({ t: 'answer', n: 1, choice: 4 });
  expect((await pupil.hear()).at(-1)).toMatchObject({ phase: 'closed', choice: 4, correct: 1, points: 100 });
  for (const client of [host, phone, screen]) {
    expect((await client.hear()).at(-1)).toMatchObject({ counts: [0, 0, 0, 0, 1], q: { answer: 4 } });
  }
  vi.setSystemTime(Date.now() + 1000);
  await phone.say({ t: 'next', from: 'closed:0' });
  expect((await host.hear()).at(-1)).toMatchObject({ phase: 'final', share: 100, review: [{ answer: '5', right: 1 }] });
});

it('lets the teacher move past a result without showing ranks or skipping a question twice', async () => {
  const { host, join, next } = await lesson();
  const pupil = await join('Sam');
  await next();
  await pupil.say({ t: 'answer', n: 1, choice: 0 });
  expect((await host.hear()).at(-1).phase).toBe('closed');
  vi.setSystemTime(Date.now() + 1000);
  const direct = { t: 'next', from: 'closed:0', skipBoard: true };
  await host.say(direct);
  expect((await pupil.hear()).at(-1)).toMatchObject({ n: 2, phase: 'ready' });
  vi.setSystemTime(Date.now() + 1000);
  await host.say(direct);
  expect((await host.hear()).at(-1)).toMatchObject({ n: 2, phase: 'ready' });
});
