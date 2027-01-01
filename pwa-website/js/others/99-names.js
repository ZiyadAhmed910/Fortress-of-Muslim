// The 99 Names of Allah: a wall of names to browse, and a page for each one with its meaning, where
// it is found, a dua from the Quran or the Sunnah, and a suggestion in our own words.
//
// The data is in parts, so that opening the feature stays light:
//   names.json        what the wall needs
//   calligraphy.json  the names as drawn outlines (see drawName), so no web font is downloaded and
//                     every device shows the same letters
//   details-N.json    what ten names' own pages need, fetched when one of them is opened
//   about.json        the page about the list
// They are generated, and test/others-99-names.test.js holds every Quran quote to data/quran.
import { escapeHtml, toast } from '../utils.js';

const DATA = 'data/others/99-names';
const TOTAL = 99;
const PER_FILE = 10; // tools/split-99-names.mjs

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

/** What a search compares: no accents, no Arabic vowel marks, no hyphens, no ʿ or ʾ, one kind of alif. */
export function foldForSearch(text) {
  return String(text).normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .toLowerCase()
    // The last of each is the letter an Urdu or Persian keyboard types.
    .replace(/ٱ/g, 'ا').replace(/[ىےی]/g, 'ي').replace(/[ةھہ]/g, 'ه').replace(/ک/g, 'ك')
    .replace(/[^\p{L}\p{N} ]|\p{Lm}/gu, '')
    .replace(/\s+/g, ' ').trim();
}

// People write a name many ways: Ar-Rahman or Al-Rahman, Raheem or Rahim, Noor or Nur, رحمان or الرحمن.
// Both the name and the search are brought down to what those share. "Yā" and the article go, long vowels
// and doubled letters become single, and in Arabic the alifs and hamzas, which are written or left out by
// habit, go too. Letters that English spellings swap become one: Rehman, Momin, Musavvir, Gafoor, Razzak.
const ARTICLE = /^(?:ya\s+)?(?:a(?:l|r|s|sh|t|th|d|dh|z|n|dz)[\s-]+)?(?=.{2})/;
function sound(text) {
  const plain = String(text).normalize('NFD').replace(/[\u0300-\u036f]|\p{Lm}/gu, '').toLowerCase().trim();
  if (/[\u0600-\u06ff]/.test(plain)) {
    return foldForSearch(plain.replace(/^يا\s+/, '').replace(/^[اٱ]ل/, '')).replace(/[اء ]/g, '').replace(/(.)\1+/g, '$1');
  }
  return foldForSearch(plain.replace(ARTICLE, '')).replace(/ /g, '')
    .replace(/ee/g, 'i').replace(/oo|ou/g, 'u').replace(/e/g, 'a').replace(/o/g, 'u').replace(/v/g, 'w').replace(/q/g, 'k')
    .replace(/gh/g, 'g').replace(/dh/g, 'z').replace(/th/g, 's').replace(/ay/g, 'ai').replace(/iwal/g, 'wal').replace(/ulmulk/g, 'almulk')
    .replace(/(.)\1+/g, '$1');
}

// Words people look for that the meanings say in another form.
const SAME_WORD = {
  love: 'loving', patience: 'patient', wisdom: 'wise', protector: 'protect', protection: 'protect', knowledge: 'knowing',
  strength: 'strong', power: 'able', powerful: 'able', generosity: 'generous', kindness: 'kind', honor: 'honour', glory: 'glorious',
};

const TOPICS = Object.fromEntries(FILTERS.slice(1, 9).map(([key, label]) => [key, label.toLowerCase()]));

export function matches(name, query) {
  const wanted = foldForSearch(query);
  if (!wanted || wanted === 'ya' || wanted === 'يا') return true; // the start of "Ya Rahman"
  if (/^\d+$/.test(wanted)) return String(name.n) === wanted;
  const joined = wanted.replace(/ /g, '');
  const heard = sound(query);
  return foldForSearch(name.k).replace(/ /g, '').includes(joined)
    || foldForSearch(name.ar).replace(/ /g, '').includes(joined)
    || (heard.length > 3 ? [name.k, name.ar].some((written) => sound(written).includes(heard))
      : heard.length > 1 && [name.k, name.ar].some((written) => sound(written) === heard)) // so few letters are part of many
    || foldForSearch(name.m).includes(SAME_WORD[wanted] ?? wanted)
    // "forgive" finds every name under Forgiveness, not only the one whose meaning has the word.
    || (wanted.length > 3 && name.g.some((topic) => TOPICS[topic]?.startsWith(wanted)));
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
  // A file that did not arrive is asked for again the next time.
  const requests = new Map();
  const load = (file) => {
    if (!requests.has(file)) {
      requests.set(file, ctx.asset(`${DATA}/${file}.json`).catch((error) => {
        requests.delete(file);
        throw error;
      }));
    }
    return requests.get(file);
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
    return ref.hisn ? `${link}. Also in <a href="/hisn/chapter${Number(ref.hisn)}">Hisn al-Muslim, chapter ${Number(ref.hisn)}</a>` : link;
  };

  const nameLink = (n) => {
    const name = names[n - 1];
    return `<button class="n99-related" type="button" data-n99-open="${n}" data-n99-replace>
      <span class="n99-related-art">${drawName(n)}</span><span>${escapeHtml(name.t)}<small>${escapeHtml(name.m)}</small></span></button>`;
  };

  // The top of the page is known from the wall's own data, so it is there at once, with or without the rest.
  const stage = (name) => `
        <header class="n99-stage">
          ${ROSETTE}
          <span class="n99-stage-count">${name.n} of ${TOTAL}</span>
          <button class="n99-share" type="button" data-n99-share aria-label="Share this name">${icon('share')}</button>
          <div class="n99-stage-art">${drawName(name.n, name.ar)}</div>
          <h2 tabindex="-1">${escapeHtml(name.t)}</h2>
          <p>${escapeHtml(name.m)}</p>
          <span class="n99-evidence" data-ev="${name.ev}">${EVIDENCE[name.ev].label}</span>
        </header>`;
  const LOADING = '<div class="n99-body"><div class="others-loading" role="status"><span class="visually-hidden">Loading</span></div></div>';

  function nameBody(name, details) {
    const info = details.names[name.n];
    const dua = details.duas[info.dua];
    const quranHref = info.verse && `/quran/${info.verse.ref.replace(':', '/')}`;
    const related = [...(info.pair ? [info.pair] : []), ...(info.also ?? [])];
    return `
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
        </div>`;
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
      <section><h2 tabindex="-1">${escapeHtml(part.title)}</h2>${part.text.map((text) => `<p>${escapeHtml(text)}</p>`).join('')}</section>`).join('')}
    </article>`;

  async function show(route) {
    const [part] = route.parts;
    const name = names.find((candidate) => candidate.s === part);
    const target = part === 'about' ? 'about' : name?.n ?? null;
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
      recallWall();
      if (previous || wallScroll) window.scrollTo({ top: wallScroll, behavior: 'instant' });
      if (previous) {
        const from = previous === 'about' ? root.querySelector('[data-n99-about]') : tiles[previous - 1].querySelector('button');
        from.focus({ preventScroll: true });
      }
      return;
    }

    if (name) ctx.setTitle(name.t, name.m);
    else ctx.setTitle('About this list', '99 Names');
    page.innerHTML = name ? `<article class="n99-detail">${stage(name)}${LOADING}</article>` : LOADING;
    const focusHeading = () => page.querySelector('h2')?.focus({ preventScroll: true });
    if (name) focusHeading();
    try {
      const details = await load(name ? `details-${Math.ceil(name.n / PER_FILE)}` : 'about');
      if (open !== target) return;
      if (name) page.querySelector('.n99-body').outerHTML = nameBody(name, details);
      else {
        page.innerHTML = aboutPage(details);
        focusHeading();
      }
    } catch (error) {
      if (open !== target || ctx.signal.aborted) return;
      console.error(error);
      page.querySelector('.n99-body').innerHTML = `<div class="others-problem" role="status"><h2>This page is not saved yet</h2>
        <p>Open it once with a connection. After that it works offline.</p>
        <button class="o-button" type="button" data-n99-retry>Try again</button></div>`;
    }
  }

  // The topic, the search and the place on the wall belong to this step in the browser's history. A link out
  // of the feature, such as a verse, closes it, and Back then opens it as it was left.
  function rememberWall() {
    if (open) return;
    wallScroll = window.scrollY;
    history.replaceState({ ...history.state, n99: { filter, query: search.value, top: wallScroll } }, '');
  }

  function recallWall() {
    const left = history.state?.n99;
    if (!left) return;
    filter = FILTERS.some(([key]) => key === left.filter) ? left.filter : 'all';
    search.value = left.query ?? '';
    wallScroll = left.top ?? 0;
    applyFilter();
  }

  const openName = (n, replace = false) => {
    rememberWall();
    ctx.navigate(names[n - 1]?.s ?? n, { replace });
  };

  async function shareName() {
    const name = names[open - 1];
    const text = `${name.ar}\n${name.t}: ${name.m}`;
    const url = `${location.origin}/others/99-names/${name.s}`;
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
    if (event.target.closest('a')) rememberWall();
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
      rememberWall();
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
  return { onRoute: show, unmount() {} };
}
