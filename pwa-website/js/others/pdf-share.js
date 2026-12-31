// Hands a page's PDF to the phone: saved, or shared with another app. Fetched the first time it is needed
// (js/pdf.js).

// The last file asked for. A phone lets a page share only within a few seconds of a press, so when a big
// one takes longer, the next press shares it at once.
let ready = {};

export async function sharePdf(link, toast, button = link) {
  if (button.ariaBusy === 'true') return false;
  button.ariaBusy = 'true';
  const slow = setTimeout(() => toast('Getting the PDF ready…'), 1200);
  try {
    if (ready.href !== link.href) {
      const response = await fetch(link.href);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const name = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? link.href.split('/').pop();
      ready = { href: link.href, file: new File([await response.blob()], name, { type: 'application/pdf' }) };
    }
    clearTimeout(slow);
    await navigator.share({ files: [ready.file] });
    return true;
  } catch (error) {
    if (error.name === 'NotAllowedError') toast('The PDF is ready. Press again to share it.');
    else if (error.name !== 'AbortError') toast('This PDF could not be made just now. Please try again.');
    return false;
  } finally {
    clearTimeout(slow);
    button.ariaBusy = 'false';
  }
}

/** Asks whether to save the file on the phone or share it. */
export function choosePdf(link, toast) {
  const dialog = document.createElement('dialog');
  dialog.className = 'settings-dialog pdf-dialog';
  dialog.setAttribute('aria-label', 'PDF');
  dialog.innerHTML = `
    <form method="dialog">
      <div class="dialog-head">
        <h2>PDF of this ${link.dataset.pdf}</h2>
        <button class="icon-button" value="close" aria-label="Close">×</button>
      </div>
      <div class="pdf-dialog-choices">
        <a class="small-action-button" href="${link.getAttribute('href')}" download>Save on this phone</a>
        <button class="small-action-button secondary" type="button">Share</button>
      </div>
    </form>`;
  dialog.querySelector('a').addEventListener('click', () => {
    toast('Saving to your Downloads folder.');
    setTimeout(() => dialog.close());
  });
  const share = dialog.querySelector('[type="button"]');
  share.addEventListener('click', async () => { if (await sharePdf(link, toast, share)) dialog.close(); });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}
