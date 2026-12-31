import { toast } from './utils.js';

// The link to a page's PDF: the page's own address with .pdf after it. The file is made by the server
// when it is asked for (edge/pdf.js), so nothing of it is in the app.

export const pdfLink = (path, what) => `<a class="pdf-link" href="${path}.pdf" target="_blank" rel="noopener" data-pdf="${what}">`
  + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 11v6m-2.5-2.5L12 17l2.5-2.5"/></svg>'
  + `<span>PDF of this ${what}</span></a>`;

const installed = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

/**
 * In a browser tab the link just opens. The installed app has no tabs and, on an iPhone, no way back
 * from a file, so there the file goes to the phone's share sheet, which can also save or print it.
 */
export function bindPdfLinks() {
  document.addEventListener('click', async (event) => {
    const link = event.target.closest?.('a[data-pdf]');
    if (!link) return;
    if (!navigator.onLine) {
      event.preventDefault();
      toast('PDFs need an internet connection.');
      return;
    }
    if (!installed() || !navigator.canShare) return;
    event.preventDefault();
    if (link.ariaBusy === 'true') return;
    link.ariaBusy = 'true';
    try {
      const response = await fetch(link.href);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const name = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? `${link.dataset.pdf}.pdf`;
      const file = new File([await response.blob()], name, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else window.open(link.href, '_blank', 'noopener');
    } catch (error) {
      if (error.name === 'NotAllowedError') window.open(link.href, '_blank', 'noopener');
      else if (error.name !== 'AbortError') toast('This PDF could not be made just now. Please try again.');
    } finally {
      link.ariaBusy = 'false';
    }
  });
}
