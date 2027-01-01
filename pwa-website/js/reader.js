import { state } from './state.js';
import { keepPart, recordLink, setScreen, syncAddress } from './seo.js';
import { els } from './dom.js';
import { partHtml, partText } from './dua-layout.js';
import { toast } from './utils.js';
import { applyAdvancedTitle, filterList, showAdvancedDashboard } from './home.js';
import { renderDuaAudio, stopDuaAudio } from './dua-audio.js';

export function openEntry(index, part = 0) {
  state.currentIndex = index;
  state.currentPart = Math.min(part, currentEntry().parts.length - 1);
  els.app.classList.add('is-reader');
  renderReader();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function showHome() {
  if (els.app.classList.contains('is-reader')) {
    els.app.classList.remove('is-reader');
    stopDuaAudio();
    if (state.advancedListMode) {
      applyAdvancedTitle();
    } else {
      setScreen('Fortress of Muslim', 'Supplications and remembrances');
    }
    return;
  }

  if (state.advancedListMode) {
    showAdvancedDashboard();
    filterList();
    return;
  }

  setScreen('Fortress of Muslim', 'Supplications and remembrances');
}

export function renderReader() {
  const entry = currentEntry();
  const part = entry.parts[state.currentPart];
  setScreen(`${entry.id}. ${entry.title}`, `${state.currentPart + 1} of ${entry.parts.length}`, { inTitle: false });
  els.duaTitle.textContent = `${entry.id}. ${entry.title}`;
  els.partCount.textContent = `${state.currentPart + 1}/${entry.parts.length}`;
  els.readerFavouriteButton.textContent = state.favourites.has(entry.uid) ? '★' : '☆';
  els.readerFavouriteButton.classList.toggle('active', state.favourites.has(entry.uid));
  els.readerPdfButton.href = `/hisn/chapter${Number(entry.sequence ?? entry.id)}.pdf`;
  els.previousButton.disabled = state.currentIndex === 0 && state.currentPart === 0;
  els.nextButton.disabled = state.currentIndex === state.filtered.length - 1 && state.currentPart === entry.parts.length - 1;
  const role = entry.partRoles?.[state.currentPart] || 'supplication';
  const note = ROLE_NOTES[role];
  renderDuaAudio(entry, state.currentPart);
  els.duaContent.dataset.role = role;
  els.duaContent.innerHTML = (note
    ? `<div class="segment ${role === 'virtue' ? 'virtue' : 'context'}"><span class="segment-label">${note.label}</span><p>${(role === 'instruction' && part.some((piece) => piece.kind === 'link') && note.linked) || note.detail}</p></div>`
    : '')
    + partHtml(part, role);
  syncAddress();
  keepPart(state.currentPart);
}

/** The two kinds of reading with no words to recite say so first (js/dua-layout.js lays out the rest). */
const ROLE_NOTES = {
  instruction: { label: 'Guidance', detail: 'What to do here. There are no set words to recite.', linked: 'What to do here. The link below opens the words.' },
  virtue: { label: 'Hadith', detail: 'Something the Prophet (ﷺ) taught, not words to recite.' },
};

export function currentEntry() {
  return state.filtered[state.currentIndex];
}

export function previousPart() {
  if (state.currentPart > 0) {
    state.currentPart -= 1;
  } else if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    state.currentPart = currentEntry().parts.length - 1;
  }
  renderReader();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function nextPart() {
  const entry = currentEntry();
  if (state.currentPart < entry.parts.length - 1) {
    state.currentPart += 1;
  } else if (state.currentIndex < state.filtered.length - 1) {
    state.currentIndex += 1;
    state.currentPart = 0;
  }
  renderReader();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function entryText(entry) {
  const body = entry.parts.map((part, index) => {
    const lines = partText(part, entry.partRoles?.[index]);
    return entry.parts.length > 1 ? `Part ${index + 1}/${entry.parts.length}\n${lines}` : lines;
  }).join('\n\n');
  return `${entry.id}. ${entry.title}\n\n${body}`;
}

export async function shareCurrentEntry() {
  const entry = currentEntry();
  const text = `${entryText(entry)}\n\n${recordLink()}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: entry.title, text });
      return;
    } catch {
      return;
    }
  }
  await navigator.clipboard.writeText(text);
  toast('Copied full dua for sharing.');
}

export async function copyCurrentEntry() {
  await navigator.clipboard.writeText(entryText(currentEntry()));
  toast('Copied full dua.');
}

/** A reading may name a surah or another chapter. Opening it is the same as following its address. */
export function bindDuaLinks(openPath) {
  els.duaContent.addEventListener('click', (event) => {
    const link = event.target.closest('a.link');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    openPath(link.pathname);
  });
}

export function bindSwipe() {
  let startX = 0;
  let startY = 0;
  els.readerCard.addEventListener('touchstart', (event) => {
    startX = event.changedTouches[0].clientX;
    startY = event.changedTouches[0].clientY;
  }, { passive: true });
  els.readerCard.addEventListener('touchend', (event) => {
    const endX = event.changedTouches[0].clientX;
    const endY = event.changedTouches[0].clientY;
    const dx = endX - startX;
    const dy = endY - startY;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      dx < 0 ? nextPart() : previousPart();
    }
  }, { passive: true });
}
