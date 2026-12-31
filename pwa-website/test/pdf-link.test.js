import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The PDF button: a plain link in a browser tab, the share sheet in the installed app on an iPhone, and on
// Android one button that saves and one that shares.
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
const shareButton = (file) => ({ dataset: { sharePdf: '' }, previousElementSibling: file, ariaBusy: null });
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

  it('is a link to the page with .pdf after it', () => {
    expect(pdf.pdfLink('/quran/93', 'surah')).toContain('href="/quran/93.pdf"');
    expect(pdf.pdfLink('/quran/93', 'surah')).toContain('target="_blank" rel="noopener">PDF of this surah</a>');
    expect(pdf.pdfLink('/quran/93', 'surah')).not.toContain('Share PDF');
  });

  it('is left to the browser in a tab', async () => {
    expect((await press(link())).preventDefault).not.toHaveBeenCalled();
    expect(shared).toEqual([]);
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

describe('the PDF buttons on Android', () => {
  beforeEach(() => start(ANDROID));

  it('saves the file itself, so nobody has to print it to keep it', async () => {
    expect(pdf.pdfLink('/hisn/chapter41', 'dua')).toMatch(/<a [^>]*href="\/hisn\/chapter41\.pdf"[^>]* download>Save PDF<\/a><button [^>]*data-share-pdf>Share PDF<\/button>/);
    for (standalone of [false, true]) expect((await press(link())).preventDefault).not.toHaveBeenCalled();
    expect(shared).toEqual([]);
    expect((await toasts())[0]).toBe('Saving to your Downloads folder.');
  });

  it('shares the file from the button beside it', async () => {
    const button = shareButton(link());
    await press(button);
    expect(shared[0].files[0].name).toBe('Dua 41 - Settling a debt.pdf');
    expect(button.ariaBusy).toBe('false');
  });

  it('keeps a file that took too long, and shares it on the next press', async () => {
    const share = navigator.share;
    navigator.share = refuse('NotAllowedError');
    const button = shareButton(link());
    await press(button);
    expect(await toasts()).toEqual(['The PDF is ready. Press again to share it.']);
    navigator.share = share;
    await press(button);
    expect(shared).toHaveLength(1);
    expect(asked).toBe(1);
  });
});
