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
});
