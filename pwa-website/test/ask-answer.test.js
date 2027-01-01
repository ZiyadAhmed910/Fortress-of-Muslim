import { describe, expect, it } from 'vitest';
import { formatAnswer } from '../js/assistant.js';

// An answer once set "(بِسْمِ الله) اللّهُمَّ" from the left, so the first words of the dua stood last.
describe('an answer in Ask', () => {
  it('sets each line in the direction of its own script', () => {
    const html = formatAnswer('(بِسْمِ الله) اللّهُمَّ [1]\nIn the Name of Allah. [1]\n\nSaid before entering.');
    expect(html).toBe('<span class="assistant-line" dir="rtl" lang="ar">(بِسْمِ الله) اللّهُمَّ [1]</span>'
      + '<span class="assistant-line">In the Name of Allah. [1]</span>'
      + '<span class="assistant-line"><br></span>'
      + '<span class="assistant-line">Said before entering.</span>');
  });

  it('lets no markup through', () => {
    expect(formatAnswer('<img src=x onerror=1>')).not.toContain('<img');
  });
});
