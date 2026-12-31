import { BUILD_VERSION } from './constants.js';
import { toast } from './utils.js';

// The link to a page's PDF: the page's own address with .pdf after it. The server makes the file when
// it is asked for (edge/pdf.js), so nothing of it is in the app.
//
// On Android the share sheet has no way to save a file but to "print" it, which puts it on another paper
// size, so there one button saves and another shares.
const android = /Android/.test(navigator.userAgent) && Boolean(navigator.canShare);
export const pdfLink = (path, what, label = `PDF of this ${what}`) => `<p class="pdf-links"><a class="pdf-link" href="${path}.pdf" data-pdf="${what}"${
  android ? ' download>Save PDF</a><button class="pdf-link" type="button" data-share-pdf>Share PDF</button>' : ` target="_blank" rel="noopener">${label}</a>`}</p>`;

/**
 * In a browser tab the link just opens. The installed app on an iPhone has no way back from a file, so
 * there it goes to the share sheet, which can save it. Sharing is a module fetched on the first press.
 */
export function bindPdfLinks() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('[data-pdf],[data-share-pdf]');
    if (!link) return undefined;
    const share = 'sharePdf' in link.dataset || (!android && navigator.canShare
      && (navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches));
    if (navigator.onLine && !share) return android && toast('Saving to your Downloads folder.');
    event.preventDefault();
    if (!navigator.onLine) return toast('PDFs need an internet connection.');
    const file = link.dataset.pdf ? link : link.previousElementSibling;
    return import(/* @vite-ignore */ `./others/pdf-share.js?v=${BUILD_VERSION}`)
      .then(({ sharePdf }) => sharePdf(file, link, toast), () => window.open(file.href, '_blank', 'noopener'));
  });
}
