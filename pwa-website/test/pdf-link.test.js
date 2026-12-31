import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The PDF button: a plain link in a browser tab, the share sheet in the installed app on an iPhone, and on
// Android a choice between saving and sharing.
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; SM-S931B) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36';
let click;
let shared;
let opened;
let standalone;
let asked;
let answer;
let pdf;

async function start(userAgent = 'Mozilla/5.0 (iPhone)') {
  vi.resetModules();
  vi.stubGlobal('navigator', { userAgent, onLine: true, canShare: () => true, share: async (data) => { shared.push(data); } });
  pdf = await import('../js/pdf.js');
  pdf.bindPdfLinks();
}
const link = (href = 'https://fortressofmuslim.org/hisn/chapter41.pdf') => ({ href, dataset: { pdf: 'dua' }, ariaBusy: null });
const press = async (target) => {
  const event = { target: { closest: () => target }, preventDefault: vi.fn() };
  await click(event);
  return event;
};
const toasts = async () => (await import('../js/utils.js')).toast.mock.calls.flat();
const refuse = (name) => async () => { throw Object.assign(new Error(name), { name }); };

beforeEach(async () => {
  shared = [];
  opened = [];
  asked = 0;
  standalone = false;
  answer = () => new Response('%PDF-', { headers: { 'content-disposition': 'inline; filename="Dua 41 - Settling a debt.pdf"' } });
  vi.stubGlobal('document', { addEventListener: (type, handler) => { click = handler; }, querySelector: () => null, getElementById: () => null });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: standalone }), open: (...args) => opened.push(args[0]) });
  vi.stubGlobal('fetch', async () => { asked += 1; return answer(); });
  vi.doMock('../js/utils.js', () => ({ toast: vi.fn() }));
  await start();
});
afterEach(() => { vi.unstubAllGlobals(); vi.doUnmock('../js/utils.js'); });

describe('the PDF button', () => {
  it('leaves the share step out of the first load', () => {
    for (const file of ['sw.js', 'index.html']) expect(readFileSync(file, 'utf8')).not.toContain('pdf-share');
  });

  it('is an icon at the top of a surah, a hadith and a dua, that says what it is', () => {
    expect(pdf.pdfIcon('/quran/93', 'surah')).toMatch(/^<a class="star-button pdf-button" href="\/quran\/93\.pdf" target="_blank" rel="noopener" data-pdf="surah" aria-label="PDF of this surah"/);
    const [quran, hadith, html] = ['js/quran.js', 'js/on-demand/hadith-library.js', 'index.html'].map((file) => readFileSync(file, 'utf8'));
    expect(quran.slice(quran.indexOf('<header class="surah-header">'), quran.indexOf('<ol class="ayah-list'))).toContain('pdfIcon(');
    expect(hadith.slice(hadith.indexOf('<header>'), hadith.indexOf('<dl class="hadith-metadata">'))).toContain('pdfIcon(');
    expect(html).toMatch(/id="readerFavouriteButton"[^\n]*\n\s*<a class="star-button pdf-button" id="readerPdfButton"[^>]*aria-label="PDF of this dua"/);
  });

  it('is left to the browser in a tab', async () => {
    expect((await press(link())).preventDefault).not.toHaveBeenCalled();
    expect(shared).toEqual([]);
  });

  it('opens once for a double press, and in a tab where files cannot be shared', async () => {
    const event = { detail: 2, target: { closest: () => link() }, preventDefault: vi.fn() };
    await click(event);
    expect(event.preventDefault).toHaveBeenCalled();
    standalone = true;
    navigator.canShare = () => false;
    expect((await press(link())).preventDefault).not.toHaveBeenCalled();
    expect(asked).toBe(0);
  });

  it('says it is working on a file that takes a while', async () => {
    standalone = true;
    const quick = answer;
    answer = () => new Promise((resolve) => { setTimeout(() => resolve(quick()), 1400); });
    await press(link());
    expect(await toasts()).toEqual(['Getting the PDF ready…']);
    expect(shared).toHaveLength(1);
  });

  it('goes to the share sheet in the installed app on an iPhone, under its own name', async () => {
    standalone = true;
    const target = link();
    expect((await press(target)).preventDefault).toHaveBeenCalled();
    expect(shared[0].files[0].name).toBe('Dua 41 - Settling a debt.pdf');
    expect(shared[0].files[0].type).toBe('application/pdf');
    expect(target.ariaBusy).toBe('false');
  });

  it('says nothing when sharing is closed, and says so when the file cannot be made', async () => {
    standalone = true;
    navigator.share = refuse('AbortError');
    await press(link());
    expect(await toasts()).toEqual([]);
    answer = () => new Response('no', { status: 503 });
    await press(link('https://fortressofmuslim.org/hisn/chapter2.pdf'));
    expect(await toasts()).toEqual(['This PDF could not be made just now. Please try again.']);
  });

  it('says it needs a connection when offline', async () => {
    navigator.onLine = false;
    expect((await press(link())).preventDefault).toHaveBeenCalled();
    expect(await toasts()).toEqual(['PDFs need an internet connection.']);
  });
});

describe('the PDF button on Android', () => {
  let dialog;
  beforeEach(async () => {
    await start(ANDROID);
    const { Window } = await import('happy-dom');
    const page = new Window().document;
    document.createElement = (name) => {
      dialog = page.createElement(name);
      Object.assign(dialog, { showModal: vi.fn(), close: vi.fn() });
      return dialog;
    };
    document.body = { append: vi.fn() };
  });
  const target = () => ({ ...link(), getAttribute: () => '/hisn/chapter41.pdf' });

  it('asks whether to save or share, so nobody has to print a file to keep it', async () => {
    for (standalone of [false, true]) expect((await press(target())).preventDefault).toHaveBeenCalled();
    expect(dialog.showModal).toHaveBeenCalled();
    expect(dialog.querySelector('h2').textContent).toBe('PDF of this dua');
    expect(dialog.querySelector('a[download]').getAttribute('href')).toBe('/hisn/chapter41.pdf');
    expect(asked).toBe(0);
    dialog.querySelector('a[download]').click();
    expect(await toasts()).toEqual(['Saving to your Downloads folder.']);
  });

  it('keeps a file that took too long, and shares it on the next press', async () => {
    const { share } = navigator;
    navigator.share = refuse('NotAllowedError');
    await press(target());
    const button = dialog.querySelector('[type="button"]');
    button.click();
    await vi.waitFor(async () => expect(await toasts()).toEqual(['The PDF is ready. Press again to share it.']));
    expect(dialog.close).not.toHaveBeenCalled();
    navigator.share = share;
    await vi.waitFor(() => expect(button.ariaBusy).toBe('false'));
    button.click();
    await vi.waitFor(() => expect(dialog.close).toHaveBeenCalled());
    expect(shared[0].files[0].name).toBe('Dua 41 - Settling a debt.pdf');
    expect(asked).toBe(1);
  });
});

describe('a surah address without an ayah, like its PDF without .pdf', () => {
  it('opens the surah at its first ayah, not the home page', async () => {
    vi.resetModules();
    const openSurah = vi.fn();
    vi.doMock('../js/quran.js', () => ({ openSurah }));
    for (const file of ['reader', 'modes', 'others']) vi.doMock(`../js/${file}.js`, () => ({ openEntry: vi.fn(), setContentMode: vi.fn(), openOther: vi.fn() }));
    vi.doMock('../js/hadith.js', () => ({ activateHadith: vi.fn(), openCanonicalHadith: vi.fn() }));
    vi.doMock('../js/seo.js', () => ({ arriveAt: vi.fn(), setCanonical: vi.fn(), whileRouting: (_path, open) => open() }));
    const { openCanonicalRoute } = await import('../js/routes.js');
    expect(await openCanonicalRoute('/quran/93')).toBe(true);
    expect(openSurah).toHaveBeenCalledWith(93, 1);
    await openCanonicalRoute('/quran/93/4');
    expect(openSurah).toHaveBeenLastCalledWith(93, 4);
    vi.doUnmock('../js/quran.js');
  });
});
