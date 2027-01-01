import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
      for (const s of q.sources) {
        if (s.kind === 'hadith' && !s.url) expect(s.label, q.id).toBe('Sahih Muslim 612d');
        if (s.url?.startsWith('https:')) {
          const [book, number] = s.label.startsWith('Sahih Muslim ')
            ? ['muslim', s.label.slice('Sahih Muslim '.length)]
            : ['abudawud', s.label.slice('Sunan Abi Dawud '.length)];
          expect(s.url, q.id).toBe(`https://sunnah.com/${book}:${number}`);
          expect(s.url, q.id).toMatch(/^https:\/\/sunnah\.com\/(muslim:(8|54|162|1218)a|abudawud:2356)$/);
        } else if (s.url) expect(s.url, q.id).toMatch(/^(\/quran\/\d+\/\d+|\/hisn\/chapter\d+|\/(bukhari|muslim|tirmidhi)\/book[^/]+\/\d+)$/);
      }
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

describe('what the app opens', () => {
  const play = JSON.parse(read('data/others/quiz/play.json'));

  it('is the same bank in two parts', () => {
    const whole = play.questions.map((q) => {
      const { explain, sources } = JSON.parse(read(`data/others/quiz/answers/${q.topic}.json`))[q.id];
      return { ...q, explain, sources, checked: bank.questions.find((x) => x.id === q.id).checked };
    });
    expect(whole).toEqual(bank.questions);
    expect(play.topics).toEqual(bank.topics);
    expect(play.checked).toBe(bank.questions.every((q) => q.checked));
  });

  it('opens within the 40 KB a feature may weigh', () => {
    const files = ['js/others/quiz.js', 'js/others/quiz-bank.js', 'css/others/quiz.css', 'data/others/quiz/play.json'];
    expect(files.reduce((sum, file) => sum + gzipSync(read(file), { level: 9 }).length, 0)).toBeLessThan(40_000);
  });
});

describe('the words', () => {
  it('never name a source twice, or explain a name with itself', () => {
    for (const q of bank.questions) {
      expect(new Set(q.sources.map((s) => s.label)).size, q.id).toBe(q.sources.length);
      const [, name, meaning] = q.explain.match(/^(.+?) means (.+?)\./) ?? [];
      if (name) expect(name.replace(/\W/g, ''), q.id).not.toBe(meaning.replace(/\W/g, ''));
    }
  });

  it('spell Quran and Ad-Duhaa one way', () => {
    const words = JSON.stringify(bank);
    expect(words).not.toMatch(/Qur['’]an/);
    expect(words).not.toMatch(/Ad-Duha\b/);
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

  it('come from five different topics, every day', () => {
    for (const age of AGE_IDS) {
      for (let day = 1; day <= 365; day += 1) {
        const key = dayKey(new Date(2027, 0, day));
        expect(new Set(dailyQuestions(bank, age, key).map((q) => q.topic)).size, `${age} ${key}`).toBe(DAILY_COUNT);
      }
    }
  });

  it('do not repeat a question within two weeks', () => {
    for (const age of AGE_IDS) {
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
    asset: async (path) => JSON.parse(read(path)),
    online: () => true,
    onConnection: () => {},
    setTitle: () => {},
    navigate: vi.fn((path) => { route = path; instance.onRoute({ parts: path ? path.split('/') : [] }); }),
  });
  const stored = () => JSON.parse(localStorage.getItem('fortress_quiz_v1'));
  const open = async () => {
    const { mount } = await import('../js/others/quiz.js');
    instance = await mount(root, makeContext());
  };
  const go = async (...parts) => {
    instance.onRoute({ parts });
    // Long enough for the explanations to arrive.
    await new Promise((done) => { setTimeout(done, 0); });
  };
  const next = () => root.querySelector('.qz-next').click();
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
    await open();
  });
  afterEach(() => { instance?.unmount(); vi.useRealTimers(); });

  it('shows today’s five, every topic and an age to choose', () => {
    expect(root.querySelectorAll('.qz-topic')).toHaveLength(bank.topics.length);
    expect(root.querySelectorAll('[name="qz-age"]')).toHaveLength(4);
    root.querySelector('[data-go="daily"]').click();
    expect(route).toBe('daily');
  });

  it('plays the daily quiz to the end, keeps the score and does not let it be replayed', async () => {
    await go('daily');
    for (let i = 0; i < DAILY_COUNT; i += 1) {
      const question = right();
      const wrong = [...root.querySelectorAll('.qz-option')].find((b) => b.dataset.option !== question.answer).dataset.option;
      choose(i === 0 ? wrong : question.answer);
      expect(root.querySelector('.qz-sheet').hidden).toBe(false);
      expect(root.querySelector('.qz-sheet').textContent).toContain(question.explain);
      root.querySelector('.qz-next').click();
    }
    expect(root.querySelector('.qz-score').textContent).toContain('4 of 5');
    expect(stored().daily[dayKey()].adult.score).toBe(4);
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

  const playToTheEnd = (pick = (q) => q.answer) => {
    while (root.querySelector('.qz-prompt')) {
      choose(pick(right()));
      next();
    }
  };
  const wrongOf = (question) => [...root.querySelectorAll('.qz-option')].find((b) => b.dataset.option !== question.answer).dataset.option;
  const setAge = (age) => {
    instance.onRoute({ parts: [] });
    const input = root.querySelector(`[name="qz-age"][value="${age}"]`);
    input.checked = true;
    input.dispatchEvent(new Event('change'));
  };

  it('counts a five that runs past midnight for the day it was begun', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 5, 23, 58) });
    await go('daily');
    choose(right().answer);
    next();
    vi.setSystemTime(new Date(2027, 0, 6, 0, 3));
    playToTheEnd();
    expect(Object.keys(stored().daily)).toEqual(['2027-01-05']);
    expect(streakOf(stored().daily, '2027-01-06')).toBe(1);
    await go('daily');
    expect(root.querySelector('.qz-count').textContent).toBe('1 of 5');
  });

  it('gives each age its own five', async () => {
    await go('daily');
    playToTheEnd();
    setAge('little');
    expect(root.querySelector('.qz-start').textContent).toBe('Start');
    await go('daily');
    expect(right().ages).toContain('little');
    expect(right().id).toBe(dailyQuestions(bank, 'little')[0].id);
    setAge('adult');
    expect(root.querySelector('.qz-today').textContent).toContain('You got 5 of 5');
  });

  it('keeps the half-done five of one age while another plays its own', async () => {
    await go('daily');
    choose(right().answer);
    setAge('little');
    await go('daily');
    choose(right().answer);
    setAge('adult');
    expect(root.querySelector('.qz-start').textContent).toBe('Carry on');
    await go('daily');
    expect(root.querySelector('.qz-count').textContent).toBe('2 of 5');
  });

  it('counts the day with its last answer, also when the results are never opened', async () => {
    await go('daily');
    for (let i = 0; i < DAILY_COUNT; i += 1) {
      if (i) next();
      choose(right().answer);
    }
    expect(stored().daily[dayKey()].adult.score).toBe(5);
    await open();
    expect(root.querySelector('.qz-today').textContent).toContain('You got 5 of 5');
  });

  it('still knows a five from before each age had its own', async () => {
    const ids = dailyQuestions(bank, 'teen').map((q) => q.id);
    localStorage.setItem('fortress_quiz_v1', JSON.stringify({ age: 'teen', daily: { [dayKey()]: { score: 3, ids, picks: ['a', 'a', 'a', 'b', 'b'] } } }));
    await open();
    expect(root.querySelector('.qz-today').textContent).toContain('You got 3 of 5');
  });

  it('takes no notice of the second half of a double tap', async () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    await go('topic', 'places');
    const tap = (button) => button.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
    vi.advanceTimersByTime(700);
    tap(root.querySelector('.qz-option'));
    tap(root.querySelector('.qz-next'));
    expect(root.querySelector('.qz-sheet').hidden).toBe(false);
    expect(root.querySelector('.qz-count').textContent).toBe('1 of 10');
    vi.advanceTimersByTime(700);
    tap(root.querySelector('.qz-next'));
    tap(root.querySelector('.qz-option'));
    expect(root.querySelector('.qz-count').textContent).toBe('2 of 10');
    expect(root.querySelector('.qz-sheet').hidden).toBe(true);
    vi.advanceTimersByTime(700);
    tap(root.querySelector('.qz-option'));
    expect(root.querySelector('.qz-sheet').hidden).toBe(false);
  });

  it('goes on where a set was left, also after a reload', async () => {
    await go('topic', 'places');
    choose(wrongOf(right()));
    next();
    const second = right().id;
    await go();
    await open();
    await go('topic', 'places');
    expect(root.querySelector('.qz-count').textContent).toBe('2 of 10');
    expect(right().id).toBe(second);
    playToTheEnd();
    expect(root.querySelector('.qz-score').textContent).toContain('9 of 10');
    await go('topic', 'places');
    expect(root.querySelector('.qz-count').textContent).toBe('1 of 10');
  });

  it('tells right from missed in words, and brings back the clue', async () => {
    await go('listen');
    choose(wrongOf(right()));
    next();
    playToTheEnd();
    await vi.waitFor(() => expect(root.querySelectorAll('.qz-recap')).toHaveLength(6));
    expect([...root.querySelectorAll('.qz-recap summary .qz-sr')].map((x) => x.textContent)).toEqual(['Missed:', ...Array(5).fill('Right:')]);
    expect(root.querySelectorAll('.qz-recap .qz-play')).toHaveLength(6);
  });

  it('asks again only what was missed at this age', async () => {
    const adultOnly = bank.questions.find((q) => !q.ages.includes('little')).id;
    const forLittle = bank.questions.find((q) => q.ages.includes('little') && !q.audio).id;
    localStorage.setItem('fortress_quiz_v1', JSON.stringify({ age: 'little', history: { [adultOnly]: { wrong: 1, last: 0 }, [forLittle]: { wrong: 1, last: 0 } } }));
    await open();
    expect(root.querySelector('[data-go="review"]').textContent).toContain('1 question');
    await go('review');
    expect(right().id).toBe(forLittle);
    expect(root.querySelector('.qz-count').textContent).toBe('1 of 1');
  });

  it('does not tell someone to try the daily five again', async () => {
    await go('daily');
    playToTheEnd(wrongOf);
    expect(root.querySelector('.qz-result').textContent).not.toContain('try once more');
    expect(root.querySelector('.qz-result').textContent).toContain('tomorrow');
  });

  it('says how the clock is going, moves focus along, and has words for a round with no answers', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', (run) => setTimeout(run, 16));
    vi.stubGlobal('cancelAnimationFrame', clearTimeout);
    instance.onRoute({ parts: ['clock'] });
    choose(right().answer);
    expect(root.querySelector('.qz-clock-says').textContent).toBe('Right');
    vi.advanceTimersByTime(500);
    expect(document.activeElement).toBe(root.querySelector('.qz-prompt'));
    vi.advanceTimersByTime(70_000);
    expect(root.querySelector('.qz-score').textContent).toContain('1 of 1');
    instance.onRoute({ parts: ['clock'] });
    vi.advanceTimersByTime(70_000);
    expect(root.querySelector('.qz-empty').textContent).toContain('Time’s up');
    expect(root.querySelector('[data-act="again"]')).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it('keeps keyboard focus through match pairs', async () => {
    instance.onRoute({ parts: ['match'] });
    const pair = (id) => root.querySelectorAll(`.qz-tile[data-id="${id}"]`);
    const [first] = [...root.querySelectorAll('.qz-tile[data-side="left"]')].map((tile) => tile.dataset.id);
    pair(first).forEach((tile) => { tile.focus(); tile.click(); });
    expect(document.activeElement.matches('.qz-tile[data-side="left"]:not(:disabled)')).toBe(true);
  });

  it('shows what a backup has just brought back', async () => {
    localStorage.setItem('fortress_quiz_v1', JSON.stringify({ age: 'teen', best: { 'clock-teen': 12 } }));
    window.dispatchEvent(new Event('fortress-data-restored'));
    expect(root.textContent).toContain('Your best is 12');
  });

  it('survives storage that holds nonsense', async () => {
    for (const nonsense of ['{oops', '7', '{"age":4,"daily":[],"history":"x","open":{"daily":null}}']) {
      localStorage.setItem('fortress_quiz_v1', nonsense);
      await open();
      expect(root.querySelectorAll('.qz-topic').length, nonsense).toBe(bank.topics.length);
    }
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
