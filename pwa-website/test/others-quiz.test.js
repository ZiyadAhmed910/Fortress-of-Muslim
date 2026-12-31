import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DAILY_COUNT, dailyQuestions, dayKey, dayNumber, displayOptions, kindOf, pairsFor, selectQuestions, shuffled, streakOf,
} from '../js/others/quiz-bank.js';
import { fitRect, keepInside } from '../js/others/shared-picture-viewer.js';

const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const bank = JSON.parse(read('data/others/quiz/questions.json'));
const AGE_IDS = bank.ages.map((age) => age.id);
const surah = (n) => JSON.parse(read(`data/quran/surah-${n}.json`));

describe('the question bank', () => {
  it('gives every question an id of its own, one right answer and a source', () => {
    expect(new Set(bank.questions.map((q) => q.id)).size).toBe(bank.questions.length);
    for (const q of bank.questions) {
      expect(bank.topics.some((topic) => topic.id === q.topic), q.id).toBe(true);
      expect(q.ages.length, q.id).toBeGreaterThan(0);
      for (const age of q.ages) expect(AGE_IDS, q.id).toContain(age);
      expect(q.options.filter((o) => o.id === q.answer), q.id).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(q.options.length);
      expect(q.explain, q.id).toBeTruthy();
      expect(q.sources.length, q.id).toBeGreaterThan(0);
      for (const s of q.sources) if (s.url) expect(s.url, q.id).toMatch(/^(\/quran\/\d+\/\d+|\/hisn\/chapter\d+|\/(bukhari|muslim|tirmidhi)\/book[^/]+\/\d+)$/);
    }
  });

  it('shows Arabic exactly as the Quran data has it', () => {
    const quoted = bank.questions.filter((q) => q.arabic);
    expect(quoted.length).toBeGreaterThan(0);
    for (const q of quoted) {
      const [s, a] = q.arabic.ref.split(':').map(Number);
      expect(q.arabic.text, q.id).toBe(surah(s).ayahs[a - 1].ar);
    }
  });

  it('only points at pictures that exist, and describes each one', () => {
    for (const q of bank.questions.filter((x) => x.image)) {
      expect(existsSync(resolve(process.cwd(), q.image.src.split('?')[0])), q.id).toBe(true);
      expect(existsSync(resolve(process.cwd(), q.image.full)), q.id).toBe(true);
      expect(q.image.alt, q.id).toBeTruthy();
    }
    for (const topic of bank.topics) expect(existsSync(resolve(process.cwd(), `assets/surah-art/${String(topic.picture).padStart(3, '0')}.jpg`))).toBe(true);
  });

  it('has something for every age in every topic', () => {
    for (const topic of bank.topics) {
      for (const age of AGE_IDS) expect(selectQuestions(bank, { topic: topic.id, age }).length, `${topic.id} for ${age}`).toBeGreaterThan(0);
    }
  });
});

describe('choosing questions', () => {
  it('gives the same set for the same seed', () => {
    const ids = (seed) => selectQuestions(bank, { age: 'teen', seed }).map((q) => q.id);
    expect(ids('a')).toEqual(ids('a'));
    expect(ids('a')).not.toEqual(ids('b'));
  });

  it('asks what is new first, then what was missed, then what is known', () => {
    const pool = bank.questions.filter((q) => q.topic === 'places' && q.ages.includes('adult'));
    const history = Object.fromEntries(pool.slice(2).map((q, i) => [q.id, { last: i % 2 }]));
    const picked = selectQuestions(bank, { topic: 'places', age: 'adult', count: 4, history });
    expect(picked.slice(0, 2).map((q) => q.id).sort()).toEqual(pool.slice(0, 2).map((q) => q.id).sort());
    expect(history[picked[2].id].last).toBe(0);
  });

  it('mixes the clues when practising surahs', () => {
    const kinds = new Set(selectQuestions(bank, { topic: 'surahs', age: 'adult', seed: 1, filter: (q) => !q.audio }).map(kindOf));
    expect(kinds.size).toBeGreaterThanOrEqual(3);
  });

  it('always keeps the right answer among the options, and shows little ones three', () => {
    for (const q of bank.questions) {
      const shown = displayOptions(q, { most: 3 });
      expect(shown.length).toBe(Math.min(3, q.options.length));
      expect(shown.some((o) => o.id === q.answer), q.id).toBe(true);
    }
  });

  it('leaves the bank as it was', () => {
    const list = [1, 2, 3, 4];
    shuffled(list, 'x');
    expect(list).toEqual([1, 2, 3, 4]);
  });
});

describe('today’s five', () => {
  it('are the same all day, differ the next day, and never need sound', () => {
    for (const age of AGE_IDS) {
      const today = dailyQuestions(bank, age, '2026-12-31');
      expect(today).toHaveLength(DAILY_COUNT);
      expect(dailyQuestions(bank, age, '2026-12-31')).toEqual(today);
      expect(dailyQuestions(bank, age, '2027-01-01')).not.toEqual(today);
      expect(today.some((q) => q.audio)).toBe(false);
    }
  });

  it('do not repeat a question within two weeks', () => {
    for (const age of AGE_IDS.filter((id) => id !== 'little')) {
      const seen = new Set();
      for (let day = 1; day <= 14; day += 1) {
        for (const q of dailyQuestions(bank, age, `2027-02-${String(day).padStart(2, '0')}`)) {
          expect(seen.has(q.id), `${age} ${q.id}`).toBe(false);
          seen.add(q.id);
        }
      }
    }
  });

  it('count the days in a row, and keep the streak until today is over', () => {
    const daily = { '2026-12-28': {}, '2026-12-29': {}, '2026-12-30': {} };
    expect(streakOf(daily, '2026-12-30')).toBe(3);
    expect(streakOf(daily, '2026-12-31')).toBe(3);
    expect(streakOf(daily, '2027-01-01')).toBe(0);
    expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1);
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('matching pairs', () => {
  it('never offers two tiles that say the same', () => {
    for (const age of AGE_IDS) {
      const pairs = pairsFor(bank, age, 15);
      expect(pairs.length, age).toBeGreaterThanOrEqual(8);
      expect(new Set(pairs.map((p) => p.right)).size).toBe(pairs.length);
      expect(new Set(pairs.map((p) => p.left)).size).toBe(pairs.length);
    }
  });
});

describe('the full-screen picture', () => {
  it('fits whole on any screen', () => {
    for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
      const box = fitRect(w, h, 1);
      expect(box.width).toBeLessThanOrEqual(w);
      expect(box.height).toBeLessThanOrEqual(h);
      expect(box.left).toBeCloseTo((w - box.width) / 2);
    }
  });

  it('cannot be dragged away when zoomed', () => {
    expect(keepInside(200, 1000, 400)).toBe(0);
    expect(keepInside(-900, 1000, 400)).toBe(-600);
    expect(keepInside(50, 300, 400)).toBe(50);
  });
});

describe('playing', () => {
  let root;
  let route;
  let instance;
  const makeContext = () => ({
    route: { parts: [] },
    signal: new AbortController().signal,
    asset: async () => bank,
    online: () => true,
    onConnection: () => {},
    setTitle: () => {},
    navigate: vi.fn((path) => { route = path; instance.onRoute({ parts: path ? path.split('/') : [] }); }),
  });
  // Several questions share their words ("Which surah is this ayah from?"), so by the
  // ayah and all the choices too.
  const right = () => {
    const shown = [...root.querySelectorAll('.qz-option-text')].map((o) => o.textContent);
    return bank.questions.find((q) => q.prompt === root.querySelector('.qz-prompt').textContent
      && (q.arabic?.text ?? '') === (root.querySelector('.qz-arabic')?.textContent ?? '')
      && shown.includes(q.options.find((x) => x.id === q.answer).text)
      && shown.every((text) => q.options.some((o) => o.text === text)));
  };
  const choose = (id) => root.querySelector(`[data-option="${id}"]`).click();

  beforeEach(async () => {
    localStorage.clear();
    globalThis.scrollTo = () => {};
    globalThis.matchMedia ??= () => ({ matches: false });
    document.body.innerHTML = '<div id="root"></div>';
    root = document.getElementById('root');
    const { mount } = await import('../js/others/quiz.js');
    instance = await mount(root, makeContext());
  });

  it('shows today’s five, every topic and an age to choose', () => {
    expect(root.querySelectorAll('.qz-topic')).toHaveLength(bank.topics.length);
    expect(root.querySelectorAll('[name="qz-age"]')).toHaveLength(4);
    root.querySelector('[data-go="daily"]').click();
    expect(route).toBe('daily');
  });

  it('plays the daily quiz to the end, keeps the score and does not let it be replayed', () => {
    root.querySelector('[data-go="daily"]').click();
    for (let i = 0; i < DAILY_COUNT; i += 1) {
      const question = right();
      const wrong = [...root.querySelectorAll('.qz-option')].find((b) => b.dataset.option !== question.answer).dataset.option;
      choose(i === 0 ? wrong : question.answer);
      expect(root.querySelector('.qz-sheet').hidden).toBe(false);
      expect(root.querySelector('.qz-sheet').textContent).toContain(question.explain);
      root.querySelector('.qz-next').click();
    }
    expect(root.querySelector('.qz-score').textContent).toContain('4 of 5');
    const saved = JSON.parse(localStorage.getItem('fortress_quiz_v1'));
    expect(saved.daily[dayKey()].score).toBe(4);
    instance.onRoute({ parts: ['daily'] });
    expect(root.querySelector('.qz-score').textContent).toContain('4 of 5');
    // The one that was missed waits under Try again.
    instance.onRoute({ parts: ['review'] });
    expect(root.querySelector('.qz-count').textContent).toBe('1 of 1');
  });

  it('counts an answer once, however often it is tapped', () => {
    instance.onRoute({ parts: ['topic', 'places'] });
    const question = right();
    choose(question.answer);
    choose(question.answer);
    expect(JSON.parse(localStorage.getItem('fortress_quiz_v1')).history[question.id]).toEqual({ right: 1, wrong: 0, last: 1 });
  });

  it('survives storage that holds nonsense', async () => {
    localStorage.setItem('fortress_quiz_v1', '{oops');
    const { mount } = await import('../js/others/quiz.js');
    await mount(root, makeContext());
    expect(root.querySelectorAll('.qz-topic').length).toBe(bank.topics.length);
  });
});

describe('the pages a search engine reads', () => {
  it('has the quiz and one page per topic, and gives away no answer', async () => {
    const { pages } = await import('../edge/others/quiz.js');
    const { readFileSync } = await import('node:fs');
    const bank = JSON.parse(readFileSync('data/others/quiz/questions.json', 'utf8'));
    const list = await pages(async () => bank);
    expect(list.map((page) => page.path)).toEqual(['', ...bank.topics.map((topic) => `topic/${topic.id}`)]);
    for (const page of list) {
      for (const question of bank.questions) expect(page.html, question.id).not.toContain(question.explain);
      expect(page.html.match(/\?<\/li>/g)?.length ?? 0, page.path).toBeLessThanOrEqual(page.path ? 5 : 0);
    }
  });
});
