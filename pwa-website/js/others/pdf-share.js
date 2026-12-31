// Hands a page's PDF to the phone's share sheet, which can also save or print it. Used only by the
// installed app (js/pdf.js), and fetched the first time a PDF button is pressed there.
export async function sharePdf(link, toast) {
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
    // The phone may decide the press was too long ago to share from; opening the file still works.
    if (error.name === 'NotAllowedError') window.open(link.href, '_blank', 'noopener');
    else if (error.name !== 'AbortError') toast('This PDF could not be made just now. Please try again.');
  } finally {
    link.ariaBusy = 'false';
  }
}
