import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// --accent-strong is dark blue in the light theme and pale blue in the dark one, which is the default.
// White on it was 1.4 to 1 there: the open tab, Next, Save and Continue reading could hardly be read.
const CSS = resolve(process.cwd(), 'css');
const files = readdirSync(CSS).filter((name) => name.endsWith('.css'));
const read = (name) => readFileSync(join(CSS, name), 'utf8');

const luminance = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
  .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

describe('text on the accent colour', () => {
  it('can be read in both themes', () => {
    const base = read('base.css');
    for (const theme of [/:root \{([^}]*)\}/, /:root\.dark \{([^}]*)\}/]) {
      const block = theme.exec(base)[1];
      const token = (name) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(block)[1];
      expect(contrast(token('on-accent'), token('accent-strong'))).toBeGreaterThan(4.5);
    }
  });

  it('and a star that is on can be seen, and read where it is a word', () => {
    const base = read('base.css');
    for (const theme of [/:root \{([^}]*)\}/, /:root\.dark \{([^}]*)\}/]) {
      const block = theme.exec(base)[1];
      const token = (name) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(block)[1];
      for (const under of ['bg', 'paper', 'paper-strong']) expect(contrast(token('star'), token(under))).toBeGreaterThan(4.5);
    }
  });

  it('is never a fixed white', () => {
    for (const name of files) {
      for (const [rule, selector, body] of read(name).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
        if (!/background: (?:linear-gradient\(135deg, )?var\(--accent(?:-strong)?\)/.test(rule)) continue;
        expect(body, `${name}: ${selector.trim()}`).not.toMatch(/(?:^|[;\s])color: (?:white|#fff)/);
      }
    }
  });
});
