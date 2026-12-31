import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The full QR library this repository already ships in the portals, as the referee for our small one.
const source = readFileSync(resolve(process.cwd(), '../../packages/portal-ui/assets/qrcode.js'), 'utf8');
const library = new Function(`${source}; return qrcode;`)();

describe('the QR encoder', () => {
  it('draws the same code as the full library, for every size we use', async () => {
    const { qrCells } = await import('../public/static/qr.js');
    for (const text of ['a', 'https://fortressofmuslim.org/class/482913', 'https://test.fortressofmuslim.org/class/482913',
      `https://test.fortressofmuslim.org/class/teach#k=${'0123456789'.repeat(4)}`, 'x'.repeat(130), 'y'.repeat(200)]) {
      const full = library(0, 'M');
      full.addData(text);
      full.make();
      const size = full.getModuleCount();
      const want = Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => (full.isDark(r, c) ? '#' : '.')).join('')).join('\n');
      // The two may prefer different masks, all of which scan; ours must match under the same one.
      const ours = Array.from({ length: 8 }, (_, mask) => qrCells(text, mask).map((row) => row.map((on) => (on ? '#' : '.')).join('')).join('\n'));
      expect(ours, text).toContain(want);
      expect(ours).toContain(qrCells(text).map((row) => row.map((on) => (on ? '#' : '.')).join('')).join('\n'));
    }
  });
});
