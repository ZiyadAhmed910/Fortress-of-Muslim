import { describe, expect, it } from 'vitest';
import { pick } from '../src/bank';

describe('the quiz as a PowerPoint file', () => {
  const questions = pick({ topics: ['surahs'], age: 'any', count: 20 }, []).map((q) => ({ ...q, arabic: q.arabic?.text }));
  const picture = Uint8Array.of(0xff, 0xd8, 0xff);
  const make = async (list = questions) => {
    const { parts } = await import('../public/static/slides.js');
    const pictures = new Map(list.filter((q) => q.image).map((q) => [q.image.src, picture.buffer]));
    return parts(list, ['Places & more'], pictures);
  };

  it('asks on one slide and answers on the next, never earlier', async () => {
    const files = await make();
    expect(Object.keys(files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))).toHaveLength(2 * questions.length + 2);
    questions.forEach((q, i) => {
      const words = (n) => [...String(files[`ppt/slides/slide${n}.xml`]).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]);
      const [asked, answered] = [words(2 * i + 2), words(2 * i + 3)];
      expect(answered.length).toBeGreaterThan(asked.length);
      expect(answered.slice(0, asked.length)).toEqual(asked);
      // The answer's own outline is what marks it, and the question's slide has none.
      expect(files[`ppt/slides/slide${2 * i + 2}.xml`]).not.toContain('<a:ln w=');
      expect(files[`ppt/slides/slide${2 * i + 3}.xml`]).toContain('<a:ln w=');
      if (q.arabic) expect(asked).toContain(q.arabic);
      expect(asked).toHaveLength(2 + (q.arabic ? 1 : 0) + 2 * q.options.length);
    });
  });
  it('points only at parts that are there', async () => {
    const files = await make();
    for (const [name, text] of Object.entries(files).filter(([n]) => n.endsWith('.rels'))) {
      const from = name.replace('_rels/', '').split('/').slice(0, -1);
      for (const [, target] of String(text).matchAll(/Target="([^"]+)"/g)) {
        const path = [...from];
        for (const step of target.split('/')) if (step === '..') path.pop(); else path.push(step);
        expect(Object.keys(files), `${name} -> ${target}`).toContain(path.join('/'));
      }
    }
    for (const [, part] of String(files['[Content_Types].xml']).matchAll(/PartName="\/([^"]+)"/g)) expect(files).toHaveProperty([part]);
  });
  it('survives awkward text', async () => {
    const odd = [{ ...questions[0], image: undefined, arabic: undefined, prompt: 'A & B < C "quoted"\u0007', options: ['<x>', 'y'], answer: 0 }];
    const files = await make(odd);
    expect(String(files['ppt/slides/slide2.xml'])).toContain('A &amp; B &lt; C &quot;quoted&quot;</a:t>');
  });

  const written = { id: 'own', own: true, prompt: 'What comes first?', options: ['Wudu', '\u0646\u0645\u0627\u0632'], answer: 0, explain: '' };
  const say = (files, n) => [...String(files[`ppt/slides/slide${n}.xml`]).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]);
  it("says whose questions a teacher's quiz holds", async () => {
    const { parts } = await import('../public/static/slides.js');
    const ready = { ...questions.find((q) => !q.image), explain: 'Because.' };
    const all = parts([written], [], new Map(), 'Class 5 & <friends>');
    expect(say(all, 1)).toEqual(['Class 5 &amp; &lt;friends&gt;', 'Questions written by the teacher', '1 question']);
    const some = parts([written, ready], [], new Map(), 'Mine');
    expect(say(some, 1)).toEqual(['Mine', 'Some questions written by the teacher', '2 questions']);
    for (const n of [2, 3]) expect(say(some, n)).toContain('Written by the teacher');
    for (const n of [4, 5]) expect(say(some, n)).not.toContain('Written by the teacher');
    expect(say(parts([ready], ['Places'], new Map()), 1)[0]).toBe('Class quiz');
  });
  it('fits E below A to D and highlights it only on the answer slide', async () => {
    const files = await make([{ ...written, options: ['one', 'two', 'three', 'four', 'five'], answer: 4, explain: 'A note' }]);
    for (const n of [2, 3]) {
      const xml = files[`ppt/slides/slide${n}.xml`];
      const answers = xml.split('<p:sp>').filter((part) => part.includes('name="Answer '));
      expect(answers).toHaveLength(5);
      expect(answers[4]).toContain('name="Answer E"');
      expect(answers[4].includes('<a:ln w=')).toBe(n === 3);
      expect(say(files, n)).toContain('E');
      const box = (part) => part.match(/<a:off x="\d+" y="(\d+)"\/><a:ext cx="\d+" cy="(\d+)"/).slice(1).map(Number);
      const [top, height] = box(answers[2]);
      const [last, h] = box(answers[4]);
      expect(last).toBeGreaterThan(top + height);
      if (n === 3) expect(last + h).toBeLessThan(box(xml.split('name="Good to know"')[1])[0]);
    }
  });
  it('has no empty note under a question without one', async () => {
    const { parts } = await import('../public/static/slides.js');
    const files = parts([written, { ...written, explain: 'So.' }], [], new Map(), 'Mine');
    expect(String(files['ppt/slides/slide3.xml'])).not.toContain('Good to know');
    expect(String(files['ppt/slides/slide5.xml'])).toContain('Good to know');
    // Urdu and Arabic start from the right, wherever a teacher writes them.
    expect(String(files['ppt/slides/slide2.xml']).match(/rtl="1"/g)).toHaveLength(1);
  });
  it('names the file with letters every computer takes', async () => {
    const { fileName } = await import('../public/static/slides.js');
    expect(fileName([], 'Wudu: 1/2 <\u202e"easy"?>')).toBe('Class quiz - Wudu 1 2 easy.pptx');
    expect(fileName([], '\u0627\u0644\u0635\u0644\u0627\u0629')).toBe('Class quiz - \u0627\u0644\u0635\u0644\u0627\u0629.pptx');
    expect(fileName([], '../..')).toBe('Class quiz.pptx');
    expect(fileName(['Places'])).toBe('Class quiz - Places.pptx');
  });
});

it('previews five choices including an unmarked paste, with an accessible E badge', async () => {
  const { face } = await import('../public/static/my-board.js');
  const q = { id: 'aaaabbbb', ask: '2 + 3?', right: '5', wrong: ['1', '2', '3', '4'] };
  for (const unsure of [null, ['1', '2', '3', '4', '5']]) {
    const html = face({ ...q, unsure }, 1, 1, { live: true });
    expect(html.match(/data-choose=/g)).toHaveLength(5);
    expect(html).toContain('<b class="sr">E.</b>');
    expect(html).not.toContain('undefined');
    const answer = face({ ...q, unsure }, 1, 1, { answered: true });
    expect(answer.includes('opt yes')).toBe(!unsure);
  }
});
