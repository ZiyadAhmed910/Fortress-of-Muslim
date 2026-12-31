import { describe, expect, it } from 'vitest';
import { catalogue, cleanSettings, pick } from '../src/bank';
import type { Bank } from '../src/bank';
import { listed, policyFor, sameOrigin, whoIs } from '../src/http';
import { HOST_KEY, SHORT_KEY, newCode, newHostKey, roomIdOf, roomIdOfHost, viewKeyOf } from '../src/keys';
import { MAX_NAME, cleanName, friendlyName, nameKey } from '../src/names';
import { manifestFor } from '../src/powerpoint';

const question = (id: string, topic: string, ages: string[], extra = {}) => ({
  id, topic, ages, prompt: `${id}?`, options: [{ id: 'a', text: 'right' }, { id: 'b', text: 'x' }, { id: 'c', text: 'y' }], answer: 'a', explain: 'because', sources: [{ label: 'Source' }], ...extra,
});
const bank: Bank = {
  ages: [{ id: 'junior', label: '8 to 11', name: 'Juniors' }, { id: 'teen', label: '12 to 15', name: 'Teens' }],
  topics: [{ id: 'one', name: 'One' }, { id: 'two', name: 'Two' }],
  questions: [question('q1', 'one', ['junior']), question('q2', 'one', ['teen']), question('q3', 'two', ['junior', 'teen']),
    question('q4', 'two', ['teen'], { audio: { surah: 1, ayah: 1 } }),
    question('q5', 'two', ['junior'], { options: [{ id: 't', text: 'True' }, { id: 'f', text: 'False' }], answer: 'f' })],
};

describe('choosing questions', () => {
  it('keeps to the topic and age, and leaves out recitation clues', () => {
    const ids = (topics: string[], age: string) => pick({ topics, age, count: 20 }, [], Math.random, bank).map((q) => q.id).sort();
    expect(ids(['one'], 'junior')).toEqual(['q1']);
    expect(ids([], 'any')).toEqual(['q1', 'q2', 'q3', 'q5']);
  });
  it('still knows the right answer after shuffling, and leaves true and false in order', () => {
    for (let i = 0; i < 50; i += 1) {
      for (const q of pick({ topics: [], age: 'any', count: 20 }, [], Math.random, bank)) {
        expect(q.options[q.answer]).toBe(q.id === 'q5' ? 'False' : 'right');
        if (q.id === 'q5') expect(q.options).toEqual(['True', 'False']);
      }
    }
  });
  it('brings new questions before repeating any', () => {
    expect(pick({ topics: [], age: 'any', count: 2 }, ['q1', 'q3'], Math.random, bank).map((q) => q.id).sort()).toEqual(['q2', 'q5']);
  });
  it('mixes the topics evenly when one has far more questions', () => {
    const many: Bank = { ...bank, questions: [...Array.from({ length: 50 }, (_, i) => question(`big-${i}`, 'one', ['teen'])), question('s1', 'two', ['teen']), question('s2', 'two', ['teen'])] };
    expect(pick({ topics: [], age: 'any', count: 5 }, [], Math.random, many).filter((q) => q.topic === 'two')).toHaveLength(2);
  });
  it('does not ask one topic the same way over and over', () => {
    const alike: Bank = { ...bank, questions: [...Array.from({ length: 30 }, (_, i) => question(`ayah-${i}`, 'one', ['teen'], { prompt: 'Which surah is this ayah from?' })),
      ...['s1', 's2', 's3', 's4'].map((id) => question(id, 'one', ['teen']))] };
    expect(pick({ topics: ['one'], age: 'any', count: 5 }, [], Math.random, alike).filter((q) => q.prompt.startsWith('Which')).length).toBeLessThanOrEqual(2);
  });
  it('gives the youngest three choices, the right one among them', () => {
    const young: Bank = { ...bank, questions: [question('q6', 'one', ['little'], { options: ['a', 'b', 'c', 'd'].map((id) => ({ id, text: id === 'a' ? 'right' : id })) })] };
    for (let i = 0; i < 30; i += 1) {
      const [q] = pick({ topics: [], age: 'little', count: 1 }, [], Math.random, young);
      expect(q!.options).toHaveLength(3);
      expect(q!.options[q!.answer]).toBe('right');
    }
  });
  it('counts what a teacher can choose, and holds settings to what is offered', () => {
    expect(catalogue(bank).topics.find((t) => t.id === 'two')?.counts).toEqual({ any: 2, junior: 2, teen: 1 });
    expect(cleanSettings({ topics: ['one', 'made-up', 7], age: 'x', count: 9999, secs: 1, names: 'z' }, bank))
      .toEqual({ topics: ['one'], age: 'any', count: 10, secs: 20, speed: true, names: 'typed' });
    expect(cleanSettings(null, bank).count).toBe(10);
  });
  it('has a sound bank: every answer is one of its options', () => {
    const all = pick({ topics: [], age: 'any', count: 1e6 }, []);
    expect(all.length).toBeGreaterThan(9);
    for (const q of all) {
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0);
      expect(new Set(q.options).size, q.id).toBe(q.options.length);
    }
  });
});

describe('names', () => {
  it('tidies what a child types and refuses what is not a name', () => {
    expect(cleanName('  Umm   Kulthum ')).toBe('Umm Kulthum');
    expect(cleanName('عائشة')).toBe('عائشة');
    expect(cleanName('a\u202Eb\u200Bc\n')).toBe('abc');
    expect([...cleanName('x'.repeat(60))!]).toHaveLength(MAX_NAME);
    for (const bad of ['', '   ', '...', '\u200B', 7, null, 'x'.repeat(500)]) expect(cleanName(bad)).toBeNull();
  });
  it('hands out a different friendly name to a full room', () => {
    const taken = new Set<string>();
    for (let i = 0; i < 150; i += 1) {
      const name = friendlyName(taken);
      expect(taken.has(nameKey(name))).toBe(false);
      expect(cleanName(name)).toBe(name);
      taken.add(nameKey(name));
    }
  });
});

describe('keys', () => {
  it('go from teacher to screen to room and match the shapes the routes accept', async () => {
    const host = newHostKey();
    const view = await viewKeyOf(host);
    const room = await roomIdOf(view);
    expect(host).toMatch(HOST_KEY);
    expect(view).toMatch(SHORT_KEY);
    expect(room).toMatch(SHORT_KEY);
    expect(new Set([view, room]).size).toBe(2);
    expect(await roomIdOfHost(host)).toBe(room);
  });
  it('are worked out the same way in the browser', async () => {
    const shared = await import('../public/static/common.js' as string);
    const host = newHostKey();
    const view = await viewKeyOf(host);
    expect(await shared.viewFor(host)).toBe(view);
    expect(await shared.roomFor(view)).toBe(await roomIdOf(view));
  });
  it('codes are six digits', () => {
    for (let i = 0; i < 500; i += 1) expect(newCode()).toMatch(/^[1-9][0-9]{5}$/);
  });
});

describe('requests', () => {
  const ask = (headers: Record<string, string>) => new Request('https://test.fortressofmuslim.org/class/live/x', { headers });
  it('come only from our own pages', () => {
    expect(sameOrigin(ask({ origin: 'https://test.fortressofmuslim.org' }))).toBe(true);
    expect(sameOrigin(ask({ origin: 'https://evil.example' }))).toBe(false);
    expect(sameOrigin(ask({ origin: 'null' }))).toBe(false);
    expect(sameOrigin(ask({}))).toBe(false);
  });
  it('are counted by household on IPv6', () => {
    expect(whoIs(ask({ 'cf-connecting-ip': '2001:db8:1:2:aaaa::1' }))).toBe(whoIs(ask({ 'cf-connecting-ip': '2001:db8:1:2:bbbb::9' })));
    expect(whoIs(ask({ 'cf-connecting-ip': '203.0.113.7' }))).toBe('203.0.113.7');
  });
  it('let other sites frame only the big screen', () => {
    for (const page of ['student', 'teach'] as const) expect(policyFor(page, 'h', 'n')).toContain("frame-ancestors 'self'");
    for (const page of ['screen', 'powerpoint'] as const) expect(policyFor(page, 'h', 'n')).not.toContain('frame-ancestors');
  });
});

describe('the PowerPoint add-in file', () => {
  it('points at the site it came from, with an id of its own for each', () => {
    const live = manifestFor('https://fortressofmuslim.org');
    const test = manifestFor('https://test.fortressofmuslim.org');
    expect(live).toContain('<SourceLocation DefaultValue="https://fortressofmuslim.org/class/powerpoint"/>');
    expect(test).toContain('https://test.fortressofmuslim.org/class/powerpoint');
    expect(/<Id>(.*)<\/Id>/.exec(live)?.[1]).not.toBe(/<Id>(.*)<\/Id>/.exec(test)?.[1]);
  });
});

describe('search engines', () => {
  it('may list the page about the quiz and the page to join from, on the live site only', () => {
    const at = (address: string) => listed(new URL(address));
    expect(['/class', '/class/about'].map((path) => at(`https://fortressofmuslim.org${path}`))).toEqual([true, true]);
    for (const path of ['/class/123456', '/class/teach', '/class/try', '/class/powerpoint', '/class/screen/abcdefghjkmnpqrstuvw']) expect(at(`https://fortressofmuslim.org${path}`), path).toBe(false);
    expect(at('https://test.fortressofmuslim.org/class/about')).toBe(false);
  });
});
