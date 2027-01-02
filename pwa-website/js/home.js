import { state } from './state.js';
import { setScreen } from './seo.js';
import { els } from './dom.js';
import { escapeHtml } from './utils.js';
import { applyFilters, shouldUseFavouriteFilter } from './filters.js';
import { applySettings, updateAdvancedNavActive } from './settings.js';
import { CATEGORY_GROUPS, countByGroup, countByMood, DEFAULT_MOOD, filterEntryByGroup, MOOD_GROUPS, QUICK_FILTERS, groupLabel, findMatch, matchingPart, normalizeSearch } from './categories.js';

let openEntryHandler = () => {};

export function setOpenEntryHandler(handler) {
  openEntryHandler = handler;
}

export function filterList() {
  // The dua reader steps through the list it was opened from. Starring a dua in it, or importing a backup
  // over it, changes the list underneath and must not move the reader to another dua, or to none.
  const reading = els.app.classList.contains('is-reader') ? state.filtered : null;
  state.visibleCount = 36;
  applyFilters();
  renderList();
  renderAdvancedCardCounts();
  if (reading) state.filtered = reading;
}

/**
 * Puts a count on each Advanced-home card, so someone can see what is inside before tapping in --
 * the same reason the Simple-UI chips carry counts. Runs from filterList, which fires both when the
 * data first arrives and after every favourite toggle, so the Favourites card is never stale.
 */
export function renderAdvancedCardCounts() {
  if (!state.entries?.length) return;
  document.querySelectorAll('[data-card-count]').forEach((badge) => {
    const key = badge.dataset.cardCount;
    let text;
    if (key === 'favourites') {
      const saved = state.favourites.size;
      text = saved ? `${saved} saved` : 'None saved yet';
    } else if (key === 'moods') {
      // A mood card opens a picker rather than a list, so count the moods on offer, not the duas.
      const moods = Object.keys(MOOD_GROUPS).filter((mood) => countByMood(state.entries, mood) > 0).length;
      text = `${moods} moods`;
    } else {
      // Readings, not chapters. Counting chapters had the Evening card announce "1 dua" when that
      // one chapter is the complete evening adhkar -- 25 readings -- and Morning "2 duas" for 29.
      // A count that makes the fullest daily section look empty is worse than no count at all.
      const pool = key === 'all' ? state.entries : state.entries.filter((entry) => filterEntryByGroup(entry, key));
      const n = pool.reduce((total, entry) => total + (entry.parts?.length || 1), 0);
      text = `${n} ${n === 1 ? 'reading' : 'readings'}`;
    }
    badge.textContent = text;
    badge.hidden = false;
  });
}

export function renderList() {
  renderFilterControls();
  const label = shouldUseFavouriteFilter() ? 'favourite' : 'chapter';
  const listed = state.filtered;
  const readings = listed.reduce((n, entry) => n + (entry.parts?.length || 1), 0);
  const visibleEntries = listed.slice(0, state.visibleCount);
  els.resultCount.textContent = `${listed.length} ${label}${listed.length === 1 ? '' : 's'}${readings > listed.length ? ` · ${readings} readings` : ''}`;
  els.favouritesButton.classList.toggle('active', shouldUseFavouriteFilter());
  els.favouritesButton.querySelector('span:last-child').textContent = shouldUseFavouriteFilter() ? 'All duas' : 'Favourites';

  if (!state.filtered.length) {
    els.duaList.innerHTML = `<div class="empty-state">No duas found.</div>`;
    els.loadMoreButton.hidden = true;
    return;
  }

  els.duaList.innerHTML = visibleEntries.map((entry, index) => {
    const isFav = state.favourites.has(entry.uid);
    return `
      <div class="dua-row">
        <button class="row-main" data-open="${index}">
          <span class="row-title">${escapeHtml(entry.id)}. ${highlightMatch(entry.title)}</span>
          <span class="row-meta">${escapeHtml(rowMeta(entry))}</span>
        </button>
        <button class="row-star ${isFav ? 'active' : ''}" data-fav="${entry.uid}" aria-label="Toggle favourite">${isFav ? '&#9733;' : '&#9734;'}</button>
      </div>
    `;
  }).join('');
  els.loadMoreButton.hidden = state.visibleCount >= state.filtered.length;
  els.loadMoreButton.textContent = `Load more (${state.filtered.length - visibleEntries.length})`;

  els.duaList.querySelectorAll('[data-open]').forEach((button) => {
    button.addEventListener('click', () => {
      // Opening a dua by its address swaps state.filtered for all of them under this list.
      state.filtered = listed;
      const index = Number(button.dataset.open);
      openEntryHandler(index, matchingPart(listed[index], normalizeSearch(els.searchInput.value)));
    });
  });
  els.duaList.querySelectorAll('[data-fav]').forEach((button) => {
    button.addEventListener('click', () => toggleFavourite(button.dataset.fav));
  });
}

export function renderFilterControls() {
  els.categoryChips.innerHTML = [
    ...QUICK_FILTERS.map((key) => filterButton(key, CATEGORY_GROUPS[key].label, countByGroup(state.entries, key))),
    filterButton('moods', 'Moods', countByGroup(state.entries, 'moods')),
  ].join('');

  els.moodPanel.hidden = activeGroup() !== 'moods';
  els.moodChips.innerHTML = Object.entries(MOOD_GROUPS).map(([key, group]) => {
    const active = state.activeMood === key;
    const count = countByMood(state.entries, key);
    return `<button class="filter-chip ${active ? 'active' : ''}" data-mood-filter="${key}" type="button">${escapeHtml(group.label)} <span class="chip-count">${count}</span></button>`;
  }).join('');
  if (els.moodDescription) {
    els.moodDescription.textContent = state.activeMood ? MOOD_GROUPS[state.activeMood]?.description ?? '' : 'Choose a feeling to find related duas.';
  }

  els.categoryChips.querySelectorAll('[data-quick-filter]').forEach((button) => {
    button.addEventListener('click', () => setQuickFilter(button.dataset.quickFilter));
  });
  els.moodChips.querySelectorAll('[data-mood-filter]').forEach((button) => {
    button.addEventListener('click', () => setMoodFilter(button.dataset.moodFilter));
  });
}

export function setQuickFilter(filter) {
  if (filter === 'all') {
    showAdvancedDashboard();
    return;
  }
  openAdvancedFilter(filter);
}

export function setMoodFilter(mood) {
  state.activeMood = mood;
  filterList();
}

export function showMoreResults() {
  state.visibleCount += 36;
  applyFilters();
  renderList();
}

export function toggleFavourite(uid) {
  if (state.favourites.has(uid)) {
    state.favourites.delete(uid);
  } else {
    state.favourites.add(uid);
  }
  localStorage.setItem('favourites', JSON.stringify([...state.favourites]));
  filterList();
}

export function openAdvancedFilter(filter) {
  state.advancedListMode = true;
  state.advancedFilter = filter;
  state.showFavouritesOnly = filter === 'favourites';
  state.activeQuickFilter = 'all';
  state.activeMood = filter === 'moods' ? (state.activeMood || DEFAULT_MOOD) : '';
  els.searchInput.value = '';
  applySettings();
  filterList();
  applyAdvancedTitle();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function showAdvancedDashboard() {
  state.advancedListMode = false;
  state.advancedFilter = 'all';
  state.showFavouritesOnly = false;
  state.activeQuickFilter = 'all';
  state.activeMood = '';
  els.searchInput.value = '';
  applySettings();
  filterList();
  setScreen('Fortress of Muslim', 'Supplications and remembrances');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function applyAdvancedTitle() {
  setScreen(groupLabel(state.advancedFilter), subtitleForFilter(state.advancedFilter));
  updateAdvancedNavActive();
}

function activeGroup() {
  return state.advancedListMode ? state.advancedFilter : state.activeQuickFilter;
}

function filterButton(key, label, count) {
  const active = activeGroup() === key;
  const countLabel = typeof count === 'number' ? ` <span class="chip-count">${count}</span>` : '';
  return `<button class="filter-chip ${active ? 'active' : ''}" data-quick-filter="${key}" type="button">${escapeHtml(label)}${countLabel}</button>`;
}

function rowMeta(entry) {
  // In the Evening list, a dua for both morning and evening says Evening.
  const named = entry.categories.filter((key) => key !== 'all');
  const category = named.find((key) => key === activeGroup()) ?? named[0];
  const mood = entry.moods[0];
  const chips = [category ? groupLabel(category) : '', mood ? groupLabel(mood) : ''].filter(Boolean);
  const suffix = chips.length ? ` - ${chips.join(' / ')}` : '';
  return `${entry.parts.length} part${entry.parts.length === 1 ? '' : 's'}${suffix}`;
}

function highlightMatch(value) {
  const raw = String(value);
  const match = findMatch(raw, normalizeSearch(els.searchInput.value));
  if (!match) return escapeHtml(raw);

  const [start, end] = match;
  return [
    escapeHtml(raw.slice(0, start)),
    `<mark>${escapeHtml(raw.slice(start, end))}</mark>`,
    escapeHtml(raw.slice(end)),
  ].join('');
}

// The Advanced-home cards print this same subtitle under their title, so a card and the screen it
// opens always describe the destination in the same words. test/card-labels.test.js holds the
// markup and this function in step.
export function subtitleForFilter(filter) {
  if (filter === 'all') return 'Every supplication in the collection';
  // Previously fell through to the generic "Filtered supplications", which described the mechanism
  // rather than the content.
  if (filter === 'favourites') return 'The duas you have saved';
  if (filter === 'moods') return state.activeMood ? `${groupLabel(state.activeMood)} duas` : 'Duas by feeling';
  if (filter === 'ruqyah') return 'Protection and healing';
  return CATEGORY_GROUPS[filter]?.description || 'Filtered supplications';
}
