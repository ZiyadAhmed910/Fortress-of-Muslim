import { BUILD_VERSION } from './constants.js';
import { toast } from './utils.js';

// The link to a page's PDF: the page's own address with .pdf after it. The server makes the file when
// it is asked for (edge/pdf.js), so nothing of it is in the app. The icon stands at the top of a dua, a
// surah or a hadith, beside the star where there is one; the reader's own is in index.html.
export const pdfIcon = (path, what) => `<a class="star-button pdf-button" href="${path}.pdf" target="_blank" rel="noopener" data-pdf="${what}" aria-label="PDF of this ${what}" title="PDF of this ${what}">`
  + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6m-2.5-2.5L12 17l2.5-2.5"/></svg></a>';

/**
 * In a browser the link opens the file. On Android it asks whether to save or share it, because the
 * share sheet there can keep a file only by "printing" it onto another paper size. The installed app on
 * an iPhone has no way back from a file, so there it goes to the share sheet, which can save it. Both
 * are in a module fetched on the first press.
 */
export function bindPdfLinks() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('[data-pdf]');
    if (!link) return undefined;
    // The second press of a double press would open a second tab.
    if (event.detail > 1) return event.preventDefault();
    const android = /Android/.test(navigator.userAgent);
    const installed = navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches;
    if (navigator.onLine && !((android || installed) && navigator.canShare?.({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] }))) return undefined;
    event.preventDefault();
    if (!navigator.onLine) return toast('PDFs need an internet connection.');
    return import(/* @vite-ignore */ `./others/pdf-share.js?v=${BUILD_VERSION}`)
      .then(({ choosePdf, sharePdf }) => (android ? choosePdf : sharePdf)(link, toast), () => window.open(link.href, '_blank', 'noopener'));
  });
}
