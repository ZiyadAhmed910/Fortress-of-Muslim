import { describe, expect, it } from 'vitest';
import { GRACE_MS, hostView, pointsFor, screenView, standings, studentView } from '../src/game';
import type { Answer, Game, Phase, Player, Table } from '../src/game';

const settings = { topics: [], age: 'any', count: 2, secs: 20, speed: true, names: 'typed' as const };
const questions = [
  { id: 'a', topic: 't', prompt: 'First?', options: ['no', 'YES-RIGHT', 'nope'], answer: 1, explain: 'SECRET-WHY', source: 'S' },
  { id: 'b', topic: 't', prompt: 'Second?', options: ['yes', 'no'], answer: 0, explain: 'why two' },
];
const players: Player[] = [{ id: 1, name: 'Amina', token: 'tok-1' }, { id: 2, name: 'Bilal', token: 'tok-2' }, { id: 3, name: 'Zayd', token: 'tok-3' }];
const table = (phase: Phase, answers: Answer[] = [], index = 0): Table => ({
  game: { room: 'r', code: '123456', pass: 'p', removed: [], phase, index, phaseAt: 0, endsAt: 0, locked: false, settings, questions, used: [], createdAt: 0, expiresAt: 0 } satisfies Game,
  players, answers, online: new Set([1, 2]), now: 1000,
});
const ok = (player: number, ms: number, q = 0): Answer => ({ q, player, choice: questions[q]!.answer, ms, points: pointsFor(true, ms, settings) });

describe('points', () => {
  it('gives more for a faster right answer, nothing for a wrong one', () => {
    expect(pointsFor(true, 0, settings)).toBe(100);
    expect(pointsFor(true, 10_000, settings)).toBe(80);
    expect(pointsFor(true, 20_000 + GRACE_MS, settings)).toBe(60);
    expect(pointsFor(false, 0, settings)).toBe(0);
  });
  it('is the same for everyone when speed is off', () => {
    expect(pointsFor(true, 19_000, { ...settings, speed: false })).toBe(100);
  });
});

describe('ranking', () => {
  it('puts the faster of two right answers first, even on equal points', () => {
    const list = standings(players, [ok(2, 1000), ok(1, 1010)], questions, 0, true);
    expect(list.map((p) => [p.name, p.rank])).toEqual([['Bilal', 1], ['Amina', 2], ['Zayd', 3]]);
  });
  it('shares a place when speed does not count', () => {
    const flat = (player: number, ms: number) => ({ ...ok(player, ms), points: 100 });
    expect(standings(players, [flat(2, 1000), flat(1, 9000)], questions, 0, false).map((p) => p.rank)).toEqual([1, 1, 3]);
  });
});

describe('what each screen is told', () => {
  const both = (t: Table) => [JSON.stringify(screenView(t)), JSON.stringify(studentView(t, players[0]!))];

  it('shows no answers while the question is being read', () => {
    for (const view of both(table('ready'))) expect(view).not.toContain('YES-RIGHT');
  });

  it('never sends the right answer, its reason or any score before the round closes', () => {
    const t = table('open', [ok(1, 500), ok(2, 900)]);
    for (const text of both(t)) {
      const view = JSON.parse(text);
      expect(view.q.answer).toBeUndefined();
      expect(view.q.explain).toBeUndefined();
      expect(view.points).toBeUndefined();
      expect(view.score).toBeUndefined();
      expect(view.counts).toBeUndefined();
      expect(view.fastest).toBeUndefined();
      expect(text).not.toContain('SECRET-WHY');
    }
  });

  it("keeps this round's points off the teacher's list until it closes, as that list may be on show", () => {
    const list = (hostView(table('open', [ok(1, 500)])) as { players: { score: number; done: boolean }[] }).players;
    expect(list.every((p) => p.score === 0)).toBe(true);
    expect(list.filter((p) => p.done)).toHaveLength(1);
  });

  it('tells a student nothing about the others but how many there are', () => {
    for (const phase of ['lobby', 'ready', 'open', 'closed', 'board', 'final'] as Phase[]) {
      expect(JSON.stringify(studentView(table(phase, [ok(1, 500), ok(2, 900)]), players[0]!))).not.toMatch(/Bilal|Zayd|tok-/);
    }
  });

  it('never puts a seat token on the wall or the teacher page', () => {
    for (const phase of ['lobby', 'open', 'closed', 'board', 'final'] as Phase[]) {
      expect(JSON.stringify([screenView(table(phase)), hostView(table(phase))])).not.toContain('tok-');
    }
  });

  it('names only students who have scored on the wall', () => {
    const view = screenView(table('board', [ok(2, 500)])) as { top: { name: string }[] };
    expect(view.top.map((p) => p.name)).toEqual(['Bilal']);
  });

  it('leaves nobody off without saying so when places are shared', () => {
    const crowd: Player[] = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `P${i + 1}`, token: '' }));
    const flat = (count: number, phase: Phase) => {
      const t = table(phase, crowd.slice(0, count).map((p) => ({ ...ok(p.id, 900 * p.id), points: 100 })));
      return screenView({ ...t, players: crowd, game: { ...t.game, settings: { ...settings, speed: false } } }) as { top: unknown[]; more?: { n: number; rank: number }; tied?: string[] };
    };
    expect(flat(10, 'final')).toMatchObject({ more: { n: 7, rank: 1 } });
    expect(flat(10, 'final').tied).toHaveLength(10);
    expect(flat(10, 'board').more).toEqual({ n: 5, rank: 1 });
    expect(flat(3, 'final').more).toBeUndefined();
    expect(flat(3, 'final').tied).toBeUndefined();
  });
});
