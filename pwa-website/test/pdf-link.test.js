import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The PDF button: a plain link in a browser tab, the phone's share sheet in the installed app.
let click;
let shared;
let opened;
let standalone;
let fetched;

const link = () => ({ href: 'https://fortressofmuslim.org/hisn/chapter41.pdf', dataset: { pdf: 'dua' }, ariaBusy: null });
const press = async (target) => {
  const event = { target: { closest: () => target }, preventDefault: vi.fn() };
  await click(event);
  return event;
};

beforeEach(async () => {
  vi.resetModules();
  shared = [];
  opened = [];
  standalone = false;
  fetched = async () => new Response('%PDF-', { headers: { 'content-disposition': 'inline; filename="Dua 41 - Settling a debt.pdf"' } });
  vi.stubGlobal('document', { addEventListener: (type, handler) => { click = handler; }, querySelector: () => null, getElementById: () => null });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: standalone }), open: (...args) => opened.push(args[0]) });
  vi.stubGlobal('navigator', { onLine: true, canShare: () => true, share: async (data) => { shared.push(data); } });
  vi.stubGlobal('fetch', (...args) => fetched(...args));
  vi.doMock('../js/utils.js', () => ({ toast: vi.fn() }));
  (await import('../js/pdf.js')).bindPdfLinks();
});
afterEach(() => { vi.unstubAllGlobals(); vi.doUnmock('../js/utils.js'); });
const toasts = async () => (await import('../js/utils.js')).toast.mock.calls.flat();

describe('the PDF button', () => {
  it('leaves the share step out of the first load', () => {
    for (const file of ['sw.js', 'index.html']) expect(readFileSync(file, 'utf8')).not.toContain('pdf-share');
  });

  it('is a link to the page with .pdf after it', async () => {
    const { pdfLink } = await import('../js/pdf.js');
    expect(pdfLink('/quran/93', 'surah')).toMatch(/^<a class="pdf-link" href="\/quran\/93\.pdf" target="_blank" rel="noopener"/);
    expect(pdfLink('/quran/93', 'surah')).toContain('PDF of this surah');
  });

  it('is left to the browser in a tab', async () => {
    expect((await press(link())).preventDefault).not.toHaveBeenCalled();
    expect(shared).toEqual([]);
  });

  it('goes to the share sheet in the installed app, under its own name', async () => {
    standalone = true;
    const target = link();
    expect((await press(target)).preventDefault).toHaveBeenCalled();
    expect(shared[0].files[0].name).toBe('Dua 41 - Settling a debt.pdf');
    expect(shared[0].files[0].type).toBe('application/pdf');
    expect(target.ariaBusy).toBe('false');
  });

  it('opens the file when the phone will not share it any more', async () => {
    standalone = true;
    navigator.share = async () => { throw Object.assign(new Error('late'), { name: 'NotAllowedError' }); };
    await press(link());
    expect(opened).toEqual(['https://fortressofmuslim.org/hisn/chapter41.pdf']);
  });

  it('says nothing when sharing is closed, and says so when the file cannot be made', async () => {
    standalone = true;
    navigator.share = async () => { throw Object.assign(new Error('closed'), { name: 'AbortError' }); };
    await press(link());
    expect(await toasts()).toEqual([]);
    fetched = async () => new Response('no', { status: 503 });
    await press(link());
    expect(await toasts()).toEqual(['This PDF could not be made just now. Please try again.']);
  });

  it('says it needs a connection when offline', async () => {
    navigator.onLine = false;
    expect((await press(link())).preventDefault).toHaveBeenCalled();
    expect(await toasts()).toEqual(['PDFs need an internet connection.']);
  });
});
