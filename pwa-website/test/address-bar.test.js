import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyPage, pageFor } from '../edge/pages.js';

// The address bar names what is open, so a copied link opens the same thing, and the phone's Back
// closes it. This runs the whole app over the real index.html and data files. Before this, only a
// hadith changed the address: a link copied while reading Al-Kahf was a link to the home page.

const ROOT = process.cwd();
const HTML = readFileSync(resolve(ROOT, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<link rel="(?:stylesheet|preload|modulepreload)"[^>]*>/g, '');
const readJson = (path) => JSON.parse(readFileSync(resolve(ROOT, `.${path}`), 'utf8'));

const HADITH = {
  id: 'h1', title: 'Sahih al-Bukhari 1', displayNumber: '1', canonicalUrl: 'https://fortressofmuslim.org/bukhari/book1/1',
  collection: { slug: 'bukhari', title: 'Sahih al-Bukhari' }, book: { number: '1', title: 'Revelation' }, chapter: null,
  narrator: null, grade: null, verificationStatus: 'verified', segments: [{ kind: 'translation', text: 'Deeds depend upon intentions.' }],
};

async function answer(input) {
  const { pathname } = new URL(String(input?.url ?? input), 'https://fortressofmuslim.org/');
  if (pathname === '/v1/hadith') return Response.json({ data: [HADITH], pagination: { nextCursor: null }, meta: { total: 1 } });
  if (pathname === '/v1/collections') return Response.json({ data: [] });
  if (pathname === '/v1/hadith/h1' || pathname === '/v1/hadith/resolve') return Response.json({ data: HADITH });
  const file = resolve(ROOT, `.${pathname}`);
  if (pathname.endsWith('.json') && existsSync(file)) return new Response(readFileSync(file));
  return new Response('', { status: 404 });
}

// happy-dom keeps the current entry but cannot go back through pushed ones, so the stack is kept here.
let stack;
let popListeners;
const settle = async () => { for (let i = 0; i < 12; i += 1) await new Promise((done) => setTimeout(done, 5)); };
const path = () => location.pathname;
const screenIs = (name) => document.querySelector('.app-shell, #app')?.classList.contains(name);

async function boot(address = '/', { served = true } = {}) {
  vi.resetModules();
  window.happyDOM.setURL(`https://fortressofmuslim.org${address}`);
  history.replaceState(null, '', address);
  const page = served ? await pageFor(address, async (file) => readJson(file)) : null;
  const html = page ? applyPage(HTML, page) : HTML;
  document.documentElement.innerHTML = html.slice(html.indexOf('<head'), html.indexOf('</html>'));
  localStorage.setItem('fortress_onboarding_seen', '999');
  const real = { push: history.pushState, replace: history.replaceState };
  stack = { entries: [{ url: address, state: null }], at: 0 };
  const go = (method, entry, url) => {
    const next = { state: entry, url: url || location.pathname };
    if (method === 'push') stack.entries.splice(stack.at += 1, Infinity, next);
    else stack.entries[stack.at] = next;
    real.replace.call(history, entry, '', next.url);
  };
  vi.spyOn(history, 'pushState').mockImplementation((entry, _, url) => go('push', entry, url));
  vi.spyOn(history, 'replaceState').mockImplementation((entry, _, url) => go('replace', entry, url));
  const travel = (delta) => {
    const next = stack.entries[stack.at + delta];
    if (!next) throw new Error('left the site');
    stack.at += delta;
    real.replace.call(history, next.state, '', next.url);
    window.dispatchEvent(Object.assign(new Event('popstate'), { state: next.state }));
  };
  vi.spyOn(history, 'back').mockImplementation(() => setTimeout(() => travel(-1)));
  stack.travel = async (delta) => { travel(delta); await settle(); };
  await import('../js/app.js');
  await settle();
}

const click = async (selector) => {
  const target = document.querySelector(selector);
  if (!target) throw new Error(`nothing matches ${selector}`);
  target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await settle();
};
const tab = (mode) => click(`[data-content-mode="${mode}"]`);

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(answer));
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  popListeners = [];
  // Each boot is a new app in the same window, so the last one's listeners have to go with it.
  const add = window.addEventListener.bind(window);
  vi.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
    popListeners.push([type, listener]);
    add(type, listener, options);
  });
});
afterEach(() => {
  for (const [type, listener] of popListeners) window.removeEventListener(type, listener);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('a surah', () => {
  it('puts its address in the bar when tapped, and Back returns to the list', async () => {
    await boot();
    await tab('quran');
    expect(path()).toBe('/');
    await click('[data-surah="18"]');
    expect(path()).toBe('/quran/18/1');
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://fortressofmuslim.org/quran/18/1');
    await stack.travel(-1);
    expect(path()).toBe('/');
    expect(document.getElementById('quranBrowse').hidden).toBe(false);
    await stack.travel(1);
    expect(path()).toBe('/quran/18/1');
    expect(document.getElementById('quranReader').hidden).toBe(false);
  });

  it('keeps Back one press from the list however many surahs are read through', async () => {
    await boot();
    await tab('quran');
    await click('[data-surah="18"]');
    await click('[data-goto-surah="19"]');
    await click('[data-goto-surah="20"]');
    expect(path()).toBe('/quran/20/1');
    expect(stack.entries).toHaveLength(2);
    await click('#backButton');
    expect(path()).toBe('/');
    expect(document.getElementById('quranBrowse').hidden).toBe(false);
  });

  it('opened from a link, closes to the list rather than leaving the site', async () => {
    await boot('/quran/2/255');
    expect(path()).toBe('/quran/2/255');
    expect(stack.entries).toHaveLength(1);
    await click('#backButton');
    expect(path()).toBe('/');
    expect(document.getElementById('quranBrowse').hidden).toBe(false);
    expect(document.title).not.toContain('Baqarah');
  });

  it('follows the reader by hand, not the scrolling that opening it does', async () => {
    await boot('/quran/2/1');
    const at = (n) => ({ top: n * 1000, bottom: n * 1000 + 500 });
    let offset = 0;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      const n = Number(this.id?.split('-')[2] ?? 0);
      return { top: at(n).top - offset, bottom: at(n).bottom - offset };
    });
    const scrollTo = async (n) => {
      offset = at(n).top - 100;
      window.dispatchEvent(new Event('scroll'));
      await new Promise((done) => setTimeout(done, 200));
    };
    await scrollTo(9);
    expect(path()).toBe('/quran/2/1');
    window.dispatchEvent(new Event('touchmove'));
    await scrollTo(12);
    expect(path()).toBe('/quran/2/12');
    expect(stack.entries).toHaveLength(1);
  });

  it('is still there after a visit to another tab, and Back from that tab returns to it', async () => {
    await boot();
    await tab('quran');
    await click('[data-surah="36"]');
    await tab('tasbih');
    expect(path()).toBe('/');
    await stack.travel(-1);
    expect(path()).toBe('/quran/36/1');
    expect(document.getElementById('quranReader').hidden).toBe(false);
    await tab('tasbih');
    await tab('quran');
    expect(path()).toBe('/quran/36/1');
    // The entry underneath is the Tasbih tab, so the app's own Back must not simply go back.
    await click('#backButton');
    expect(path()).toBe('/');
    expect(document.getElementById('quranHome').hidden).toBe(false);
    expect(document.getElementById('quranBrowse').hidden).toBe(false);
  });

  it('leaves the Others tab its own addresses', async () => {
    await boot();
    await tab('quran');
    await click('[data-surah="1"]');
    await tab('others');
    expect(path()).toBe('/others');
    await stack.travel(-1);
    expect(path()).toBe('/quran/1/1');
    await stack.travel(-1);
    expect(path()).toBe('/');
    expect(document.getElementById('quranHome').hidden).toBe(false);
  });
});

describe('a dua', () => {
  it('puts its address in the bar, and moving to the next one rewrites it', async () => {
    await boot();
    await click('[data-advanced-filter="all"]');
    await click('[data-open="4"]');
    expect(path()).toBe('/hisn/chapter5');
    await click('#nextButton');
    expect(path()).toBe('/hisn/chapter6');
    expect(stack.entries).toHaveLength(2);
    await stack.travel(-1);
    expect(path()).toBe('/');
    expect(document.getElementById('app').classList.contains('is-reader')).toBe(false);
    expect(document.querySelectorAll('[data-open]').length).toBeGreaterThan(10);
  });

  it('opens the row that was pressed after Forward reopened one from a filtered list', async () => {
    await boot();
    await click('[data-advanced-filter="travel"]');
    const row = document.querySelector('[data-open="1"] .row-title').textContent;
    await click('[data-open="0"]');
    await stack.travel(-1);
    await stack.travel(1);
    await stack.travel(-1);
    await click('[data-open="1"]');
    expect(document.getElementById('duaTitle').textContent).toBe(row);
  });
});

describe('a link inside a dua', () => {
  it('leads back to the part it was on, from the phone\'s Back and from the app\'s own', async () => {
    await boot('/hisn/chapter28');
    const part = () => document.getElementById('partCount').textContent;
    // Past the first part, to a later one that has a link.
    do {
      document.getElementById('nextButton').click();
      await settle();
    } while (!document.querySelector('#duaContent a.link[href^="/quran/"]') && !part().startsWith('13/'));
    const left = part();
    expect(left).not.toMatch(/^1\//);
    for (const back of [() => history.back(), () => document.getElementById('backButton').click()]) {
      document.querySelector('#duaContent a.link[href^="/quran/"]').click();
      await settle();
      expect(path()).toMatch(/^\/quran\//);
      back();
      await settle();
      expect([path(), part()]).toEqual(['/hisn/chapter28', left]);
    }
  });

  it('starts a dua opened from the list at its first part', async () => {
    await boot('/hisn/chapter28');
    document.getElementById('nextButton').click();
    await settle();
    document.getElementById('backButton').click();
    await settle();
    document.querySelector('[data-open="27"]').click();
    await settle();
    expect(document.getElementById('partCount').textContent).toMatch(/^1\//);
  });
});

describe('a hadith', () => {
  it('opens and closes the same way', async () => {
    await boot();
    await tab('hadith');
    await click('[data-hadith-id="h1"]');
    expect(path()).toBe('/bukhari/book1/1');
    await stack.travel(-1);
    expect(path()).toBe('/');
    expect(document.getElementById('hadithDetail').hidden).toBe(true);
    await click('[data-hadith-id="h1"]');
    await click('[data-close-hadith]');
    expect(path()).toBe('/');
    expect(document.getElementById('hadithBrowse').hidden).toBe(false);
  });
});

describe('a shared link', () => {
  it('keeps its ayah when the surah list finishes loading after the surah', async () => {
    let lists = 0;
    vi.stubGlobal('fetch', vi.fn(async (input) => {
      // The Quran tab asks for the list first. It is held back until the ayah has opened.
      if (String(input).includes('quran/index.json') && (lists += 1) === 1) await new Promise((done) => setTimeout(done, 30));
      return answer(input);
    }));
    await boot('/quran/18/50');
    expect(lists).toBe(2);
    expect(path()).toBe('/quran/18/50');
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://fortressofmuslim.org/quran/18/50');
    expect(JSON.parse(localStorage.getItem('fortress_quran')).lastRead).toEqual({ surah: 18, ayah: 50 });
    expect(document.getElementById('ayah-18-50')).not.toBeNull();
  });

  it('comes back to the ayah it was left at from another tab', async () => {
    await boot('/quran/18/50');
    await tab('hadith');
    expect(path()).toBe('/');
    await tab('quran');
    expect(path()).toBe('/quran/18/50');
  });

  it('to a hadith is kept when its text cannot load, so reloading asks again', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input) => (String(input).includes('/v1/hadith/resolve')
      ? new Response('', { status: 503 }) : answer(input))));
    await boot('/bukhari/book49/2541');
    expect(document.getElementById('hadithDetail').hidden).toBe(false);
    expect(path()).toBe('/bukhari/book49/2541');
    await click('[data-close-hadith]');
    expect(path()).toBe('/');
  });
});

describe('another tab', () => {
  it('keeps its own name when it is opened before a shared surah has loaded', async () => {
    const waiting = [];
    vi.stubGlobal('fetch', async (input) => {
      if (String(input?.url ?? input).includes('/quran/index.json')) await new Promise((done) => { waiting.push(done); });
      return answer(input);
    });
    await boot('/quran/18/50', { served: false });
    await click('[data-content-mode="duas"]');
    waiting.splice(0).forEach((done) => done());
    await settle();
    expect(document.getElementById('app').classList.contains('is-surah')).toBe(false);
    expect(document.getElementById('screenTitle').textContent).toBe('Fortress of Muslim');
    await tab('quran');
    expect(path()).toBe('/quran/18/50');
  });

  it('leaves an open list of duas as it was', async () => {
    await boot();
    const title = () => document.getElementById('screenTitle').textContent;
    await click('[data-advanced-filter="morning"]');
    const list = title();
    expect(list).not.toBe('Fortress of Muslim');
    await tab('quran');
    expect(title()).toBe('Quran');
    await tab('duas');
    expect(title()).toBe(list);
  });
});

describe('the star in the dua reader', () => {
  const star = () => document.getElementById('readerFavouriteButton').textContent;
  const title = () => document.getElementById('duaTitle').textContent;

  it('works on a dua reopened with Forward, and Next goes on through the same list', async () => {
    await boot();
    await click('[data-advanced-filter="morning"]');
    const rows = [...document.querySelectorAll('#duaList .row-title')].map((row) => row.textContent);
    await click('#duaList [data-open="0"]');
    expect(title()).toBe(rows[0]);
    await stack.travel(-1);
    await stack.travel(1);
    expect(title()).toBe(rows[0]);
    await click('#readerFavouriteButton');
    expect(star()).toBe('★');
    expect(title()).toBe(rows[0]);
    const parts = Number(document.getElementById('partCount').textContent.split('/')[1]);
    for (let i = 0; i < parts; i += 1) await click('#nextButton');
    expect(title()).toBe(rows[1] ?? rows[0]);
  });

  it('can be taken off the last favourite without losing the page', async () => {
    await boot('/hisn/chapter27');
    await click('#readerFavouriteButton');
    await click('#backButton');
    await click('[data-advanced-filter="favourites"]');
    await click('#duaList [data-open="0"]');
    expect(star()).toBe('★');
    await click('#readerFavouriteButton');
    expect(star()).toBe('☆');
    expect(title()).toMatch(/^27\. /);
    await click('#backButton');
    expect(document.querySelectorAll('#duaList [data-open]')).toHaveLength(0);
  });
});

describe('Back', () => {
  it('leaves a surah that is still loading', async () => {
    const waiting = [];
    vi.stubGlobal('fetch', vi.fn(async (input) => {
      if (String(input).includes('surah-2.json')) await new Promise((done) => { waiting.push(done); });
      return answer(input);
    }));
    await boot('/quran/2/255');
    history.back = () => {};
    history.replaceState(null, '', '/');
    window.dispatchEvent(Object.assign(new Event('popstate'), { state: null }));
    await settle();
    waiting.splice(0).forEach((done) => done());
    await settle();
    expect(path()).toBe('/');
    expect(document.getElementById('quranReader').hidden).toBe(true);
  });

  it('works at once on something opened straight after going back', async () => {
    await boot();
    await tab('quran');
    await click('[data-surah="112"]');
    await click('#backButton');
    await click('[data-surah="113"]');
    await click('#backButton');
    expect(path()).toBe('/');
    expect(document.getElementById('quranBrowse').hidden).toBe(false);
  });
});

describe('the keyboard', () => {
  const press = async (target, key) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await settle();
  };

  it('opens a surah with Enter or Space, and leaves the star in the row to itself', async () => {
    await boot();
    await tab('quran');
    await press(document.querySelector('[data-fav-surah="112"]'), 'Enter');
    expect(path()).toBe('/');
    await press(document.querySelector('.surah-row[data-surah="112"]'), 'Enter');
    expect(path()).toBe('/quran/112/1');
    await click('#backButton');
    await press(document.querySelector('.surah-row[data-surah="113"]'), ' ');
    expect(path()).toBe('/quran/113/1');
  });

  it('closes Settings with Escape and not the dua behind it', async () => {
    await boot('/hisn/chapter27');
    const settings = document.getElementById('settingsDialog');
    settings.setAttribute('open', '');
    await press(document.body, 'Escape');
    expect(path()).toBe('/hisn/chapter27');
    settings.removeAttribute('open');
    await press(document.body, 'Escape');
    expect(path()).toBe('/');
  });

  it('goes on from the feature that opened, and from its tile on the way back', async () => {
    await boot();
    await tab('others');
    document.querySelector('[data-other="99-names"]').focus();
    await click('[data-other="99-names"]');
    expect(document.activeElement.id).toBe('screenTitle');
    document.getElementById('backButton').focus();
    await stack.travel(-1);
    expect(document.activeElement.dataset.other).toBe('99-names');
  });

  it('says Others when its tab is pressed inside one of its features, and Back returns to the feature', async () => {
    await boot();
    await tab('others');
    await click('[data-other="99-names"]');
    expect(path()).toBe('/others/99-names');
    await tab('others');
    expect(path()).toBe('/others');
    expect(document.getElementById('othersMenu').hidden).toBe(false);
    await stack.travel(-1);
    expect(path()).toBe('/others/99-names');
  });

  it('answers a Hadith search pressed before the tab was ready', async () => {
    const asked = [];
    vi.stubGlobal('fetch', vi.fn(async (input) => { asked.push(String(input?.url ?? input)); return answer(input); }));
    await boot();
    document.querySelector('[data-content-mode="hadith"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.getElementById('hadithSearchInput').value = ' patience ';
    document.getElementById('hadithSearchForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await settle();
    expect(asked.filter((url) => url.includes('/v1/hadith'))).toEqual([expect.stringMatching(/\/v1\/hadith\/search\?.*q=patience/)]);
  });

  it('names a dua for both times by the list it is in', async () => {
    await boot();
    for (const [list, name] of [['evening', 'Evening'], ['morning', 'Morning']]) {
      await click(`.advanced-card[data-advanced-filter="${list}"]`);
      const row = [...document.querySelectorAll('#duaList > *')].find((item) => item.textContent.includes('In the morning and evening'));
      expect(row.textContent).toContain(`25 parts - ${name}`);
      await click('#backButton');
    }
  });

  it('is told which tab is open', async () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (found, refused) => refused() } });
    await boot();
    await tab('quran');
    const current = () => [...document.querySelectorAll('.content-mode-switch [aria-current="page"]')].map((button) => button.textContent.trim());
    expect(current()).toEqual(['Quran']);
    await click('[data-content-group="worship"]');
    expect(current()).toEqual(['Prayer']);
    expect(document.querySelector('#worshipSubnav [aria-current="page"]').textContent.trim()).toBe('Times');
    await settle();
    delete navigator.geolocation;
  });
});

describe('sharing', () => {
  it('sends the link with the words of a dua and of an ayah', async () => {
    const sent = [];
    navigator.share = async (data) => { sent.push(data.text); };
    await boot('/hisn/chapter27');
    await click('#shareButton');
    expect(sent.pop()).toMatch(/\nhttps:\/\/fortressofmuslim\.org\/hisn\/chapter27$/);
    await tab('quran');
    await click('[data-surah="112"]');
    await click('[data-share-ayah="112:2"]');
    expect(sent.pop()).toMatch(/Al-Ikhlas 112:2\nhttps:\/\/fortressofmuslim\.org\/quran\/112\/2$/);
    delete navigator.share;
  });
});

describe('an imported backup', () => {
  it('shows its translation choice at once, and saved ayahs keep to it', async () => {
    await boot();
    await tab('quran');
    const { writeQuranStorage } = await import('../js/quran.js');
    writeQuranStorage({ translation: false, favouriteAyahs: [{ k: '112:1', p: 'Say, He is Allah, One' }] });
    expect(document.getElementById('quranTranslationToggle').checked).toBe(false);
    expect(document.getElementById('screenSubtitle').textContent).toContain('Arabic only');
    await click('#quranFavFilter');
    expect(document.querySelector('.saved-ayah').textContent).toContain('112:1');
    expect(document.querySelector('.saved-ayah-text')).toBeNull();
  });
});

describe('the translation setting', () => {
  it('leaves the name of another tab alone', async () => {
    await boot();
    await tab('quran');
    await tab('hadith');
    const toggle = document.getElementById('quranTranslationToggle');
    toggle.checked = false;
    toggle.dispatchEvent(new Event('change'));
    expect(document.getElementById('screenTitle').textContent).toBe('Hadith Library');
    await tab('quran');
    expect(document.getElementById('screenSubtitle').textContent).toContain('Arabic only');
  });
});

describe('the title a search engine reads', () => {
  it('stays the one the server sent while that page is open', async () => {
    await boot('/hisn/chapter41');
    expect(document.getElementById('prerender')).toBeNull();
    expect(document.title).toBe('Dua for settling a debt (Allahumma ikfini) - Fortress of Muslim');
    expect(document.querySelector('meta[name="description"]').content).toContain('O Allah, suffice me');
    // On screen the chapter keeps the name the book gives it.
    expect(document.getElementById('screenTitle').textContent).toBe('41. Settling a debt');
    await click('#nextButton');
    await click('#nextButton');
    expect(path()).toBe('/hisn/chapter42');
    expect(document.title).toBe('42. For one afflicted by whisperings in prayer or recitation - Fortress of Muslim');
  });

  it('and the canonical stay as sent for a feature in Others too', async () => {
    await boot('/others/classroom');
    expect(document.title).toBe('Live Islamic quiz for the classroom, joined with a code - Fortress of Muslim');
    expect(document.querySelector('link[rel="canonical"]').href).toBe('https://fortressofmuslim.org/others/classroom');
  });

  it('is the chapter\'s own name in an installed app, which opens from its saved shell', async () => {
    await boot('/hisn/chapter41', { served: false });
    expect(document.title).toBe('41. Settling a debt - Fortress of Muslim');
  });
});
