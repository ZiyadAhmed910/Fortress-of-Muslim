import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOOKS } from '../edge/feature-pages.js';
import { mount } from '../js/others/pdf-books.js';

const ctx = { setTitle() {}, signal: undefined };
const settle = () => new Promise((done) => { setTimeout(done); });
afterEach(() => vi.unstubAllGlobals());

describe('the PDF books page', () => {
  it('has a button for each book the site is built with, and says how big it is', async () => {
    const root = document.createElement('div');
    vi.stubGlobal('fetch', async () => Response.json({ 'quran-arabic.pdf': 6669851, 'quran-arabic-english.pdf': 9437184, 'hisn-al-muslim.pdf': 1981496 }));
    await mount(root, ctx);
    await settle();
    const save = root.querySelector("a[download]");
    save.addEventListener("click", (event) => event.preventDefault());
    save.click();
    expect(root.querySelectorAll("[role=status]:not([hidden])")).toHaveLength(1);
    expect([...root.querySelectorAll('a.o-button[data-pdf]')].map((link) => link.getAttribute('href'))).toEqual(BOOKS.map(({ path }) => path));
    expect([...root.querySelectorAll('.pdf-book-size')].map((size) => size.textContent)).toEqual(['6.4 MB', '9.0 MB', '1.9 MB']);
  });

  it('works without the sizes', async () => {
    const root = document.createElement('div');
    vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
    await mount(root, ctx);
    await settle();
    const save = root.querySelector("a[download]");
    save.addEventListener("click", (event) => event.preventDefault());
    save.click();
    expect(root.querySelectorAll("[role=status]:not([hidden])")).toHaveLength(1);
    expect(root.querySelectorAll('a.o-button[data-pdf]')).toHaveLength(BOOKS.length);
    expect([...root.querySelectorAll('a[download]')].map((link) => link.getAttribute('href'))).toEqual(BOOKS.map(({ path }) => path));
  });
});
