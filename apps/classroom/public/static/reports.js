// The plain list of reports (OWN-QUIZZES.md). Its key comes after a # and stays in this browser.
import { ask } from './own-store.js';
import { esc } from './common.js';

const NAME = 'classReports';
const REASON = { rude: 'Rude or hurtful', wrong: 'Wrong about Islam', child: 'Names a child', other: 'Something else' };
const list = document.getElementById('list');
const found = /^#([a-z2-9]{20})$/.exec(location.hash)?.[1];
if (found) {
  try { localStorage.setItem(NAME, found); } catch { /* this page only */ }
  history.replaceState(null, '', location.pathname);
}
let key = found;
try { key ??= localStorage.getItem(NAME); } catch { /* nothing was kept */ }

const day = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
async function load(more = {}) {
  const answer = await ask('reports', { key: key ?? '', ...more });
  if (answer.error) {
    list.innerHTML = `<p>${answer.error === 'key' ? 'Open this page with the link you were given.' : 'The list could not be read. Check the connection and open the page again.'}</p>`;
    return;
  }
  list.innerHTML = answer.reports.map((r) => `<article>
    <h2 dir="auto">${esc(r.title)}</h2>
    <p>${r.n === 1 ? '1 report' : `${r.n} reports`}, the last on ${day(r.last)}: ${Object.entries(r.reasons).map(([name, n]) => `${esc(REASON[name] ?? name)}${n > 1 ? ` (${n})` : ''}`).join(', ')}</p>
    <p${r.now === 'paused' ? ' class="paused">The share link is paused.' : r.now === 'open' ? '>The share link works.' : '>It is not shared any more.'}</p>
    <div class="acts" data-share="${esc(r.share)}">
      ${r.now === 'open' ? `<a href="/class/quiz/${esc(r.share)}" target="_blank" rel="noopener">Look at it</a>` : ''}
      ${r.now === 'paused' ? '<button class="main" data-act="allow">Let it work again</button><button data-act="close">Keep it paused and clear this</button>'
        : `<button class="main" data-act="close">Clear this report</button>${r.now === 'open' ? '<button data-act="pause">Pause the link</button>' : ''}`}
    </div></article>`).join('') || '<p>Nothing has been reported.</p>';
}
list.addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (button) load({ share: button.parentElement.dataset.share, act: button.dataset.act });
});
load();
