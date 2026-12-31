// Hands a page's PDF to the phone's share sheet. Fetched the first time it is needed (js/pdf.js).

// The last file asked for. A phone lets a page share only within a few seconds of a press, so when a big
// one takes longer, the next press shares it at once.
let ready = {};

/** `link` is the link to the file, `button` what was pressed. */
export async function sharePdf(link, button, toast) {
  if (button.ariaBusy === 'true') return;
  button.ariaBusy = 'true';
  try {
    if (ready.href !== link.href) {
      const response = await fetch(link.href);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const name = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1]
        ?? (link.dataset.pdf === 'book' ? link.href.split('/').pop() : `${link.dataset.pdf}.pdf`);
      ready = { href: link.href, file: new File([await response.blob()], name, { type: 'application/pdf' }) };
    }
    const files = { files: [ready.file] };
    if (navigator.canShare(files)) await navigator.share(files);
    else window.open(link.href, '_blank', 'noopener');
  } catch (error) {
    if (error.name === 'NotAllowedError') toast('The PDF is ready. Press again to share it.');
    else if (error.name !== 'AbortError') toast('This PDF could not be made just now. Please try again.');
  } finally {
    button.ariaBusy = 'false';
  }
}
