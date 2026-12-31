import { BUILD_VERSION } from './constants.js';
import { toast } from './utils.js';

// The link to a page's PDF: the page's own address with .pdf after it. The server makes the file when
// it is asked for (edge/pdf.js), so nothing of it is in the app.
export const pdfLink = (path, what) => `<a class="pdf-link" href="${path}.pdf" target="_blank" rel="noopener" data-pdf="${what}">PDF of this ${what}</a>`;

/**
 * In a browser tab the link just opens. The installed app has no tabs and, on an iPhone, no way back
 * from a file, so there the file goes to the share sheet, by a module fetched on the first press.
 */
export function bindPdfLinks() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[data-pdf]');
    if (!link) return undefined;
    const installed = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
    if (navigator.onLine && !(installed && navigator.canShare)) return undefined;
    event.preventDefault();
    if (!navigator.onLine) return toast('PDFs need an internet connection.');
    return import(/* @vite-ignore */ `./others/pdf-share.js?v=${BUILD_VERSION}`)
      .then(({ sharePdf }) => sharePdf(link, toast), () => window.open(link.href, '_blank', 'noopener'));
  });
}
