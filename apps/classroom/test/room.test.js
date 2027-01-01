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

async function lesson() {
  const ctx = { storage: storage(), setWebSocketAutoResponse() {}, getWebSockets: () => [] };
  const room = new Room(ctx, { DIRECTORY: { getByName: () => ({ release() {} }) } });
  const key = newHostKey();
  const id = await roomIdOfHost(key);
  const door = { code: '123456', pass: 'test-pass' };
  const open = () => room.open(id, door.code, door.pass, cleanSettings({ secs: 45 }), []);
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
