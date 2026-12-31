// The 99 Names of Allah: a wall of names to browse, and a page for each one with its meaning, where
// it is found, a dua from the Quran or the Sunnah, and a suggestion in our own words.
//
// Three data files, so that opening the feature stays light:
//   names.json        what the wall needs
//   calligraphy.json  the names as drawn outlines (see drawName), so no web font is downloaded and
//                     every device shows the same letters
//   details.json      what a name's own page needs, fetched right after the wall is up
// They are generated, and test/others-99-names.test.js holds every Quran quote to data/quran.
import { escapeHtml, toast } from '../utils.js';

const DATA = 'data/others/99-names';
const TOTAL = 99;

const EVIDENCE = {
  q: { chip: 'In the Quran', label: 'Named in the Quran' },
  h: { chip: 'In hadith', label: 'Named in an authentic hadith' },
  d: { chip: 'From the list', label: 'From the narrated list' },
};

const FILTERS = [
  ['all', 'All 99'],
  ['forgiveness', 'Forgiveness'],
  ['mercy', 'Mercy'],
  ['provision', 'Provision'],
  ['safety', 'Safety'],
  ['guidance', 'Guidance'],
  ['hardship', 'Hardship'],
  ['justice', 'Justice'],
  ['greatness', 'Greatness'],
  ...Object.entries(EVIDENCE).map(([key, value]) => [key, value.chip]),
];

// A rosette of straight lines: sixteen points, each joined to the sixth one on. One for the page.
const ROSETTE = (() => {
  const point = (i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)].map((v) => (v * 98).toFixed(1)).join(' ');
  const star = (step) => Array.from({ length: 16 }, (_, i) => `M${point(i)}L${point(i + step)}`).join('');
  return `<svg class="n99-rosette" viewBox="-100 -100 200 200" aria-hidden="true"><path d="${star(6)}${star(5)}"/><circle r="98"/></svg>`;
})();

const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  share: '<path d="M12 15V3.5"/><path d="m7.8 7.5 4.2-4 4.2 4"/><path d="M5 12v7.5h14V12"/>',
  previous: '<path d="m14.5 5-7 7 7 7"/>',
  next: '<path d="m9.5 5 7 7-7 7"/>',
};
const icon = (name) => `<svg class="n99-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/** What a search compares: no accents, no Arabic vowel marks, no hyphens, one kind of alif. */
export function foldForSearch(text) {
  return String(text).normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .replace(/\s+/g, ' ').trim();
}

export function matches(name, query) {
  const wanted = foldForSearch(query);
  if (!wanted) return true;
  if (/^\d+$/.test(wanted)) return String(name.n) === wanted;
  const joined = wanted.replace(/ /g, '');
  return foldForSearch(name.k).replace(/ /g, '').includes(joined)
    || foldForSearch(name.ar).replace(/ /g, '').includes(joined)
    || foldForSearch(name.m).includes(wanted);
}

export const inFilter = (name, filter) => filter === 'all' || name.ev === filter || name.g.includes(filter);

/** The words of a verse that the name comes from, set apart from the rest. */
export function markWords(text, range) {
  if (!range) return escapeHtml(text);
  const [start, end] = range;
  return `${escapeHtml(text.slice(0, start))}<mark>${escapeHtml(text.slice(start, end))}</mark>${escapeHtml(text.slice(end))}`;
}

export async function mount(root, ctx) {
  const [{ names, verse }, calligraphy] = await Promise.all([
    ctx.asset(`${DATA}/names.json`),
    ctx.asset(`${DATA}/calligraphy.json`),
  ]);
  let detailsRequest = null;
  const loadDetails = () => {
    detailsRequest ??= ctx.asset(`${DATA}/details.json`).catch((error) => {
      detailsRequest = null;
      throw error;
    });
    return detailsRequest;
  };

  // A name is a handful of glyph outlines, each moved into place. 500 units are one em.
  const drawName = (n, label = '') => {
    const [x, y, width, height, ...glyphs] = calligraphy.n[n - 1];
    let paths = '';
    for (let i = 0; i < glyphs.length; i += 3) {
      paths += `<path transform="translate(${glyphs[i + 1]} ${glyphs[i + 2]})" d="${calligraphy.g[glyphs[i]]}"/>`;
    }
    const role = label ? `role="img" lang="ar" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"';
    return `<svg class="n99-name" viewBox="${x} ${y} ${width} ${height}" style="width:${(width / 500).toFixed(2)}em" ${role}>${paths}</svg>`;
  };

  const counts = { q: 0, h: 0, d: 0 };
  for (const name of names) counts[name.ev] += 1;

  root.innerHTML = `
    <div class="n99-wall">
      <section class="n99-hero">
        ${ROSETTE}
        <p class="n99-hero-verse" lang="ar" dir="rtl">${escapeHtml(verse.ar)}</p>
        <p class="n99-hero-meaning">${escapeHtml(verse.en)}</p>
        <a class="n99-hero-source" href="/quran/7/180">Quran ${escapeHtml(verse.ref)}</a>
      </section>
      <p class="n99-intro">${counts.q} of these names are in the Quran and ${counts.h} in authentic hadith. The other ${counts.d} come from a narrated list that scholars discuss.
        <button class="n99-link" type="button" data-n99-about>About this list</button></p>
      <label class="n99-search">
        ${icon('search')}
        <span class="visually-hidden">Search the names</span>
        <input type="search" placeholder="Search a name or a meaning" autocomplete="off" spellcheck="false" enterkeyhint="search">
      </label>
      <div class="n99-chips" role="group" aria-label="Show names about">
        ${FILTERS.map(([key, label]) => `<button class="o-chip" type="button" data-n99-filter="${key}" aria-pressed="false">${label}</button>`).join('')}
      </div>
      <p class="n99-count" role="status"></p>
      <ol class="n99-grid">
        ${names.map((name) => `
        <li data-n99-tile="${name.n}">
          <button class="n99-tile" type="button" data-n99-open="${name.n}">
            <span class="n99-number"><span>${name.n}</span></span>
            <span class="n99-art">${drawName(name.n)}</span>
            <strong>${escapeHtml(name.t)}</strong>
            <small>${escapeHtml(name.m)}</small>
          </button>
        </li>`).join('')}
      </ol>
    </div>
    <div class="n99-page" hidden></div>`;

  const wall = root.querySelector('.n99-wall');
  const page = root.querySelector('.n99-page');
  const search = root.querySelector('input');
  const count = root.querySelector('.n99-count');
  const tiles = [...root.querySelectorAll('[data-n99-tile]')];
  let filter = 'all';
  let open = null; // the number of the open name, 'about', or null for the wall
  let wallScroll = 0;

  function applyFilter() {
    let shown = 0;
    tiles.forEach((tile, i) => {
      tile.hidden = !(inFilter(names[i], filter) && matches(names[i], search.value));
      if (!tile.hidden) shown += 1;
    });
    for (const chip of root.querySelectorAll('[data-n99-filter]')) {
      const active = chip.dataset.n99Filter === filter;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    }
    const narrowed = filter !== 'all' || search.value.trim();
    count.textContent = !shown ? 'No name matches. Try another spelling, or a word from the meaning.'
      : narrowed ? `${shown} ${shown === 1 ? 'name' : 'names'}` : '';
  }

  // ---- A name's own page ----

  const source = (ref) => {
    const label = `${escapeHtml(ref.label)}${ref.grade ? `, graded ${escapeHtml(ref.grade)}` : ''}`;
    const link = ref.href ? `<a href="${escapeHtml(ref.href)}">${label}</a>` : label;
    return ref.hisn && !/hisn/i.test(ref.label) ? `${link}. Also in Hisn al-Muslim, chapter ${Number(ref.hisn)}` : link;
  };

  const nameLink = (n) => {
    const name = names[n - 1];
    return `<button class="n99-related" type="button" data-n99-open="${n}" data-n99-replace>
      <span class="n99-related-art">${drawName(n)}</span><span>${escapeHtml(name.t)}<small>${escapeHtml(name.m)}</small></span></button>`;
  };

  function namePage(name, details) {
    const info = details.names[name.n];
    const dua = details.duas[info.dua];
    const quranHref = info.verse && `/quran/${info.verse.ref.replace(':', '/')}`;
    const related = [...(info.pair ? [info.pair] : []), ...(info.also ?? [])];
    return `
      <article class="n99-detail">
        <header class="n99-stage">
          ${ROSETTE}
          <span class="n99-stage-count">${name.n} of ${TOTAL}</span>
          <button class="n99-share" type="button" data-n99-share aria-label="Share this name">${icon('share')}</button>
          <div class="n99-stage-art">${drawName(name.n, name.ar)}</div>
          <h2 tabindex="-1">${escapeHtml(name.t)}</h2>
          <p>${escapeHtml(name.m)}</p>
          <span class="n99-evidence" data-ev="${name.ev}">${EVIDENCE[name.ev].label}</span>
        </header>
        <div class="n99-body">
          <section>
            <h3>What it means</h3>
            <p class="n99-about">${escapeHtml(info.about)}</p>
            ${info.care ? `<p class="n99-care">${escapeHtml(info.care)}</p>` : ''}
          </section>
          ${related.length ? `<section class="n99-relations"><h3>${info.pair ? 'Named together with' : 'Close in meaning'}</h3><div>${related.map(nameLink).join('')}</div></section>` : ''}
          <section>
            <h3>Where it is found</h3>
            ${info.verse ? `
            <figure class="n99-quote">
              <p class="o-arabic" lang="ar" dir="rtl">${markWords(info.verse.ar, info.verse.mark)}</p>
              <p>${escapeHtml(info.verse.en)}</p>
              <figcaption><a href="${quranHref}">Quran ${escapeHtml(info.verse.ref)}</a>${info.verse.part ? ', part of the verse' : ''}</figcaption>
            </figure>` : ''}
            ${info.hadith ? `
            <figure class="n99-quote">
              <p class="o-arabic" lang="ar" dir="rtl">${escapeHtml(info.hadith.ar)}</p>
              <p>${escapeHtml(info.hadith.en)}</p>
              <figcaption>${source(info.hadith.ref)}</figcaption>
            </figure>` : ''}
            ${info.note ? `<p class="o-note">${escapeHtml(info.note)}</p>` : ''}
          </section>
          <section>
            <h3>How to use it in your dua</h3>
            <p class="n99-about">${escapeHtml(info.use)}</p>
            <div class="n99-dua">
              <div class="n99-dua-head"><strong>${dua.k === 'quran' ? 'A dua from the Quran' : 'A dua from the Sunnah'}</strong><span>${info.fit === 'name' ? 'Uses this name' : 'On the same meaning'}</span></div>
              <p class="o-arabic" lang="ar" dir="rtl">${escapeHtml(dua.ar)}</p>
              <p class="n99-translit" lang="ar-Latn">${escapeHtml(dua.tr)}</p>
              <p>${escapeHtml(dua.en)}</p>
              <p class="n99-source">${source(dua.ref)}</p>
            </div>
            <div class="n99-own">
              <strong>In your own words</strong>
              <p>“${escapeHtml(info.ask)}”</p>
              <small>This is our suggestion, not a narrated dua. Say it in any language, in your own way.</small>
            </div>
          </section>
          <nav class="n99-steps" aria-label="Other names">
            ${step(name.n - 1, 'previous')}
            ${step(name.n + 1, 'next')}
          </nav>
        </div>
      </article>`;
  }

  function step(n, direction) {
    const name = names[n - 1];
    if (!name) return '<span></span>';
    const words = `<span><small>${direction === 'next' ? 'Next' : 'Previous'}</small>${escapeHtml(name.t)}</span>`;
    return `<button type="button" data-n99-open="${n}" data-n99-replace data-n99-step="${direction}">${direction === 'next' ? words + icon('next') : icon('previous') + words}</button>`;
  }

  const aboutPage = (details) => `
    <article class="n99-body n99-about-page">
      ${details.about.map((part) => `
      <section><h2>${escapeHtml(part.title)}</h2>${part.text.map((text) => `<p>${escapeHtml(text)}</p>`).join('')}</section>`).join('')}
    </article>`;

  async function show(route) {
    const [part] = route.parts;
    const number = /^\d{1,2}$/.test(part ?? '') ? Number(part) : 0;
    const target = part === 'about' ? 'about' : names[number - 1] ? number : null;
    if (part && !target) {
      ctx.navigate('', { replace: true });
      return;
    }
    const previous = open;
    open = target;
    wall.hidden = Boolean(target);
    page.hidden = !target;

    if (!target) {
      ctx.setTitle('99 Names', 'Their meanings and a dua for each');
      page.innerHTML = '';
      if (previous) {
        window.scrollTo({ top: wallScroll, behavior: 'instant' });
        const from = previous === 'about' ? root.querySelector('[data-n99-about]') : tiles[previous - 1].querySelector('button');
        from.focus({ preventScroll: true });
      }
      return;
    }

    const name = names[number - 1];
    if (name) ctx.setTitle(name.t, name.m);
    else ctx.setTitle('About this list', '99 Names');
    try {
      const details = await loadDetails();
      if (open !== target) return;
      page.innerHTML = name ? namePage(name, details) : aboutPage(details);
      page.querySelector('.n99-detail h2')?.focus({ preventScroll: true });
    } catch (error) {
      if (open !== target || ctx.signal.aborted) return;
      console.error(error);
      page.innerHTML = `<div class="others-problem" role="status"><h2>This page is not saved yet</h2>
        <p>Open it once with a connection. After that it works offline.</p>
        <button class="o-button" type="button" data-n99-retry>Try again</button></div>`;
    }
  }

  const openName = (n, replace = false) => {
    if (!open) wallScroll = window.scrollY;
    ctx.navigate(String(n), { replace });
  };

  async function shareName() {
    const name = names[open - 1];
    const text = `${name.ar}\n${name.t}: ${name.m}`;
    const url = `${location.origin}/others/99-names/${name.n}`;
    try {
      if (navigator.share) await navigator.share({ title: name.t, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        toast('Copied');
      }
    } catch (error) {
      if (error?.name !== 'AbortError') toast('This could not be shared');
    }
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { dataset } = button;
    if (dataset.n99Open) openName(dataset.n99Open, 'n99Replace' in dataset);
    else if ('n99About' in dataset) openName('about');
    else if ('n99Share' in dataset) shareName();
    else if ('n99Retry' in dataset) show(ctx.route);
    else if (dataset.n99Filter) {
      filter = dataset.n99Filter;
      applyFilter();
    }
  }, { signal: ctx.signal });
  search.addEventListener('input', applyFilter, { signal: ctx.signal });

  // Arrow keys and a sideways swipe turn the page, like a book. A swipe that starts at the very
  // edge is left to the phone, which uses it for Back.
  const turn = (by) => {
    if (typeof open === 'number' && names[open - 1 + by]) openName(open + by, true);
  };
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, textarea, select')) return;
    if (event.key === 'ArrowRight') turn(1);
    if (event.key === 'ArrowLeft') turn(-1);
  }, { signal: ctx.signal });
  let touch = null;
  page.addEventListener('touchstart', ({ touches }) => {
    const { clientX: x, clientY: y } = touches[0];
    touch = touches.length === 1 && x > 28 && x < window.innerWidth - 28 ? { x, y } : null;
  }, { signal: ctx.signal, passive: true });
  page.addEventListener('touchend', ({ changedTouches }) => {
    if (!touch) return;
    const dx = changedTouches[0].clientX - touch.x;
    const dy = changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) turn(dx < 0 ? 1 : -1);
  }, { signal: ctx.signal, passive: true });

  applyFilter();
  show(ctx.route);
  loadDetails().catch(() => {}); // tried again when a name is opened
  return { onRoute: show, unmount() {} };
}
