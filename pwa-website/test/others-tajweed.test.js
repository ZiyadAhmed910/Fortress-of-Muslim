import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WRONG, askFind, askLength, askName, mixFor } from '../js/others/tajweed-practice.js';
import { findRules, readMarkup } from '../tools/tajweed/rules.mjs';

// The guide teaches how to recite the Quran, so a wrong example teaches a mistake. These hold every word of
// Quran in it to the text this app ships, every colour to the reader's own, and every question to one answer.
const file = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const guide = JSON.parse(file('data/others/tajweed/guide.json'));
const surahs = {};
const ayah = (key) => {
  const [s, a] = key.split(':').map(Number);
  surahs[s] ??= JSON.parse(file(`data/quran/surah-${s}.json`));
  return readMarkup(surahs[s].ayahs[a - 1].tj);
};

document.body.innerHTML = file('index.html')
  .replace(/[\s\S]*<body[^>]*>/, '').replace(/<\/body>[\s\S]*/, '').replace(/<script[\s\S]*?<\/script>/g, '');
const { markedHtml, mount } = await import('../js/others/tajweed.js');

// Always the same "random" numbers, so that a failure can be repeated.
const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

describe('the guide\'s Quran', () => {
  it('is what the build makes from data/quran, where both readings of the rules agree', () => {
    expect(execFileSync('node', ['tools/tajweed/build-tajweed.mjs', '--check'], { cwd: process.cwd(), encoding: 'utf8' })).toContain('up to date');
  });

  it('is copied letter for letter', () => {
    for (const example of guide.ex) {
      const { plain } = ayah(example.k);
      expect(` ${plain} `, example.k).toContain(` ${example.p.join('')} `);
      expect(findRules(plain).some((hit) => hit.rule === example.r && hit.word === example.w - 1), `${example.k} ${example.r}`).toBe(true);
    }
    for (const whole of [...guide.show, ...guide.find]) expect(whole.m.filter((_, i) => i % 2 === 0).join(''), whole.k).toBe(ayah(whole.k).plain);
  });

  it('shows each lesson with its own rule only', () => {
    for (const lesson of guide.lessons) {
      const used = [...lesson.ex, ...Object.values(lesson.letters?.by ?? {}), ...(lesson.pairs ?? [])];
      expect(lesson.ex.length, lesson.id).toBeGreaterThan(2);
      for (const n of used) expect(lesson.rules, `${lesson.id} ${guide.ex[n].k}`).toContain(guide.ex[n].r);
      for (const [letter, n] of Object.entries({ ...lesson.letters?.by, ...lesson.more?.by })) expect(guide.ex[n].l, `${lesson.id} ${letter}`).toBe(letter);
    }
  });
});

describe('the colours', () => {
  it('are the reader\'s, and written in one place', () => {
    const reader = file('css/online.css');
    for (const lesson of guide.lessons) for (const cls of lesson.cls) expect(reader, lesson.id).toMatch(new RegExp(`\\.tj-${cls}\\b[^}]*\\{ color: var\\(--tj-`));
    expect(file('css/others/tajweed.css')).not.toMatch(/--tj-(?:red|orange|amber|green|teal|blue|purple|pink|grey)\s*:/);
  });

  it('keeps every light-theme rule readable on white and off-white paper', () => {
    const luminance = (hex) => hex.match(/../g).map((pair) => parseInt(pair, 16) / 255)
      .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      .reduce((total, value, i) => total + value * [0.2126, 0.7152, 0.0722][i], 0);
    const colours = [...file('css/online.css').match(/:root\s*\{[^}]*--tj-red:[^}]*\}/)[0].matchAll(/--tj-(\w+): #([\da-f]{6});/g)];
    expect(colours).toHaveLength(9);
    for (const [, name, hex] of colours) {
      expect((luminance('f3f3f0') + 0.05) / (luminance(hex) + 0.05), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('cover every class in the Quran text', () => {
    const taught = new Set(guide.lessons.flatMap((lesson) => lesson.cls));
    const used = new Set([...file('css/online.css').matchAll(/\.tj-([a-z_]+)/g)].map((match) => match[1]));
    expect([...used].filter((cls) => !taught.has(cls))).toEqual([]);
  });
});

describe('practice', () => {
  const rounds = Array.from({ length: 12 }, (_, i) => seeded(i + 1));
  it('has one right answer to every question', () => {
    for (const random of rounds) {
      const questions = [...askName(guide, { random }), ...askLength(guide, { random }), ...guide.lessons.flatMap((lesson) => mixFor(guide, lesson, { random }))];
      for (const question of questions.filter((entry) => entry.options)) {
        const ids = question.options.map((option) => option.id);
        expect(new Set(ids).size, question.id).toBe(ids.length);
        expect(ids.filter((id) => id === question.answer), question.id).toHaveLength(1);
        expect(ids.length, question.id).toBeGreaterThan(2);
        expect(question.explain, question.id).toBeTruthy();
      }
    }
  });

  it('asks about the rule being practised, and offers it each time', () => {
    for (const lesson of guide.lessons) {
      expect(WRONG[lesson.id].length, lesson.id).toBeGreaterThan(2);
      const questions = mixFor(guide, lesson, { random: seeded(7) });
      expect(questions, lesson.id).toHaveLength(5);
      expect(questions.filter((question) => lesson.rules.includes(question.rule)).length, lesson.id).toBeGreaterThan(1);
      for (const question of questions.filter((entry) => entry.options)) expect(question.options.map((option) => option.id), lesson.id).toContain(lesson.id);
    }
  });

  it('never offers a wrong option that is also true of the marked letters', () => {
    // The ل of a sun letter and a connecting alif are written but not said; a meem into a meem is one doubled meem.
    const alsoTrue = [['sun-letters', 'silent-letters'], ['hamzat-wasl', 'silent-letters'], ['close-letters', 'silent-letters'], ['sun-letters', 'close-letters'], ['idgham-shafawi', 'ghunnah'], ['idgham-with-ghunnah', 'ghunnah']];
    for (const [rule, other] of alsoTrue) expect(WRONG[rule], rule).not.toContain(other);
    for (const [rule, ids] of Object.entries(WRONG)) for (const id of [rule, ...ids]) expect(guide.lessons.some((lesson) => lesson.id === id), id).toBe(true);
  });

  it('leaves out the words teachers count differently, like the first of 109:1, until one is asked', () => {
    const hits = findRules(ayah('109:1').plain);
    expect(hits.some((hit) => hit.rule === 'madd-joined')).toBe(true);
    for (const { k } of guide.find) expect(findRules(ayah(k).plain).some((hit) => hit.rule === 'madd-joined'), k).toBe(false);
    expect(guide.ex.some((example) => example.r === 'madd-joined')).toBe(false);
    // Inside a true single word nothing changes: the second long sound of haa'ulaa'i, and jaa'a.
    expect(findRules(ayah('2:31').plain).filter((hit) => hit.rule === 'madd-connected').length).toBeGreaterThan(0);
    expect(findRules(ayah('110:1').plain).some((hit) => hit.rule === 'madd-connected')).toBe(true);
  });

  it('only asks the reader to continue when the example spans two words in one ayah', () => {
    const questions = askLength(guide, { count: guide.ex.length });
    expect(questions.some(({ note }) => note.includes('read on'))).toBe(true);
    for (const { example, note } of questions) {
      if (example.z) expect(note, example.k).toContain('You stop');
      if (note.includes('read on')) {
        expect(example.w, example.k).toBeLessThan(ayah(example.k).plain.split(' ').length);
        expect(example.p.join(''), example.k).toContain(' ');
      }
    }
  });

  it('asks to find only what is there, all of it', () => {
    for (const { find } of askFind(guide, { count: 100 })) {
      const words = [...new Set(findRules(ayah(find.k).plain).filter((hit) => hit.rule === find.r).map((hit) => hit.word))];
      expect(find.f, `${find.k} ${find.r}`).toEqual(words);
    }
  });
});

describe('the screens', () => {
  let root;
  let instance;
  let clock = 0;
  const ctx = {
    route: { parts: [] },
    signal: new AbortController().signal,
    asset: async () => guide,
    online: () => true,
    setTitle: vi.fn(),
    navigate: vi.fn((path) => instance.onRoute({ parts: path ? path.split('/') : [] })),
  };
  beforeEach(async () => {
    window.scrollTo = vi.fn();
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    HTMLMediaElement.prototype.pause = vi.fn();
    HTMLMediaElement.prototype.load = vi.fn();
    HTMLMediaElement.prototype.play = vi.fn(async () => {});
    localStorage.clear();
    root = document.createElement('div');
    document.body.append(root);
    instance = await mount(root, ctx);
  });

  it('start with an ayah whose colours explain themselves, and a way into every rule', () => {
    expect(root.querySelector('.tjg-ayah').textContent).toBe(ayah(guide.show[0].k).plain);
    const first = root.querySelector('.tjg-said-text strong').textContent;
    root.querySelector('[data-step="1"]').click();
    expect(root.querySelector('.tjg-said-text strong').textContent).not.toBe(first);
    for (const lesson of guide.lessons) expect(root.querySelector(`.tjg-colours [data-go="${lesson.id}"]`), lesson.id).toBeTruthy();
  });

  it('open every lesson with its words, letters and sources', () => {
    for (const lesson of guide.lessons) {
      ctx.navigate(lesson.id);
      expect(root.querySelector('h2').textContent).toBe(lesson.name);
      expect(root.textContent).toContain(lesson.what);
      expect(root.querySelectorAll('.tjg-sources a').length, lesson.id).toBe(lesson.src.length);
      expect(root.innerHTML).not.toMatch(/undefined|NaN/);
    }
    ctx.navigate('qalqalah');
    root.querySelector('[data-letter="ط"]').click();
    expect(root.querySelector('.tjg-examples.is-one .tjg-word').textContent).toBe(guide.ex[guide.lessons.find((lesson) => lesson.id === 'qalqalah').letters.by['ط']].p.join(''));
  });

  it('play a reciter, the word when the rule is inside it and the ayah when it is not', () => {
    ctx.navigate('ikhfa');
    const [word, , whole] = root.querySelectorAll('.tjg-examples:not(.is-one) .tjg-play');
    word.click();
    expect(word.dataset.word).toBe('2');
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(whole.dataset.word).toBeUndefined();
  });

  it('go through a practice round to the end', () => {
    ctx.navigate('practice/iqlab');
    for (let i = 0; i < 5; i += 1) {
      const option = root.querySelector('[data-option]');
      if (option) {
        expect(root.querySelectorAll('.tjg-definition[hidden]')).toHaveLength(4);
        root.querySelector('.tjg-help').click();
        expect(root.querySelectorAll('[data-option] .tjg-definition:not([hidden])')).toHaveLength(4);
      }
      if (option) option.click();
      else { root.querySelector('[data-word-at]').click(); root.querySelector('.tjg-check').click(); }
      expect(root.querySelector('.tjg-sheet').hidden).toBe(false);
      // The second half of a double tap lands on Next, and must not skip the answer.
      root.querySelector('[data-next]').click();
      expect(root.querySelector('.tjg-sheet').hidden).toBe(false);
      clock += 1000;
      root.querySelector('[data-next]').click();
    }
    expect(root.querySelector('.tjg-score').textContent).toMatch(/^\d of 5$/);
  });

  it('say in words what a colour or a gold patch shows', () => {
    ctx.navigate('ghunnah');
    expect(root.querySelector('.tjg-stage .visually-hidden').textContent).toMatch(/^Marked: (noon|meem) with shaddah\.$/);
    for (const example of guide.ex) expect(markedHtml(example), `${example.k} ${example.r}`).toMatch(/Marked: [a-z, ]+\./);
    ctx.navigate('practice/name');
    expect(root.querySelector('.tjg-shown .visually-hidden').textContent).toMatch(/^Marked: /);
    ctx.navigate('practice/find');
    root.querySelector('[data-word-at]').click();
    root.querySelector('.tjg-check').click();
    for (const word of root.querySelectorAll('.tjg-search .is-right, .tjg-search .is-wrong')) {
      expect(word.querySelector('svg')).toBeTruthy();
      expect(word.querySelector('.visually-hidden').textContent).toMatch(/^(Right|You missed this one|Not this one)$/);
    }
  });

  it('mark the letter in the rules that have no colour', () => {
    ctx.navigate('izhar');
    expect(root.querySelector('.tjg-big .tjg-target').className).toContain('is-asked');
  });

  it('send an address that is not there back to the start', () => {
    ctx.navigate('no-such-rule');
    expect(ctx.navigate).toHaveBeenLastCalledWith('', { replace: true });
  });
});
