import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, expect, it, vi } from 'vitest';

let data;
beforeAll(async () => {
  document.documentElement.innerHTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
  data = await import('../js/on-demand/backup.js');
});

it('a backup carries the quiz: stars, history and bests, and brings them back', async () => {
  const quiz = { age: 'teen', daily: { '2027-01-02': { teen: { score: 4, ids: ['x'], picks: ['a'] } } }, history: { x: { right: 1, wrong: 0, last: 1 } }, best: { 'clock-teen': 9 }, open: {} };
  localStorage.setItem('fortress_quiz_v1', JSON.stringify(quiz));
  let saved;
  URL.createObjectURL = (blob) => { saved = blob; return 'blob:x'; };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  data.exportUserData();
  localStorage.removeItem('fortress_quiz_v1');
  const restored = vi.fn();
  window.addEventListener('fortress-data-restored', restored);
  const legacy = JSON.parse(await saved.text());
  const obsolete = ['remindersEnabled', 'prayerAdhanEnabled', 'morningAdhkarEnabled', 'eveningAdhkarEnabled'];
  for (const key of obsolete) {
    expect(legacy.settings).not.toHaveProperty(key);
    legacy.settings[key] = true;
  }
  data.importUserDataFile(new Blob([JSON.stringify(legacy)]));
  await vi.waitFor(() => expect(restored).toHaveBeenCalled());
  for (const key of obsolete) expect(localStorage.getItem(key)).toBeNull();
  expect(JSON.parse(localStorage.getItem('fortress_quiz_v1'))).toEqual(quiz);
});
