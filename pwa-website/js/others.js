import { BUILD_VERSION } from './constants.js';
import { els } from './dom.js';
import { OTHERS, findOther, parseOthersPath, readyOthers } from './others-registry.js';
import { setCanonical, setScreen } from './seo.js';
import { escapeHtml } from './utils.js';

// The Others tab: a menu of extra features, and the frame each one opens in. What the menu holds is
// js/others-registry.js. This file is in the app shell; the features are not, and are only fetched
// when they are opened.

// The tools behind the Prayer tab, within reach of the menu too. The icons are the ones index.html
// draws in the Prayer sub-bar, so a tool looks the same wherever it is found.
const TOOLS = [
  { mode: 'prayerTimes', name: 'Prayer times', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  { mode: 'qibla', name: 'Qibla', icon: '<path d="m12 2 2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2Z"/>' },
  { mode: 'tasbih', name: 'Tasbih', icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="4" r="1.6"/><circle cx="20" cy="12" r="1.6"/><circle cx="12" cy="20" r="1.6"/><circle cx="4" cy="12" r="1.6"/>' },
  { mode: 'calendar', name: 'Calendar', icon: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>' },
];

const OPENED_KEY = 'fortress_others_opened';
const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const stamped = (path) => `./${path}?v=${BUILD_VERSION}`;
const isOnline = () => navigator.onLine !== false;

let goTo = () => {};
// The open feature: { entry, route, controller, instance }. A new object per opening, so work that
// finishes after the person has moved on can tell that it is no longer wanted.
let current = null;

export function initOthers({ goTo: openMode } = {}) {
  if (openMode) goTo = openMode;
  els.othersMenu.addEventListener('click', (event) => {
    const feature = event.target.closest('[data-other]');
    if (feature) {
      history.pushState({ others: true }, '', `/others/${feature.dataset.other}`);
      openOther(feature.dataset.other);
      return;
    }
    const tool = event.target.closest('[data-tool]');
    if (tool) goTo(tool.dataset.tool);
  });
  // A link to a feature from somewhere else in the app, such as Settings: shown once that feature is ready.
  document.querySelectorAll('[data-open-other]').forEach((link) => {
    link.hidden = !findOther(link.dataset.openOther);
    link.addEventListener('click', (event) => {
      event.preventDefault();
      link.closest('dialog')?.close();
      history.pushState({ others: true }, '', link.getAttribute('href'));
      goTo('others');
      openOther(link.dataset.openOther);
    });
  });
  refreshSavedFeatures();
}

export const isOtherOpen = () => Boolean(current);

// ---- The menu ----

function renderMenu() {
  const features = readyOthers();
  els.othersMenu.innerHTML = `
    ${features.length ? `
    <h2 class="others-heading">Learn</h2>
    <ul class="others-grid">
      ${features.map((entry) => `
      <li>
        <button class="others-tile" type="button" data-other="${entry.id}" data-tint="${entry.tint}">
          <span class="others-tile-icon">${svg(entry.icon)}</span>
          <span class="others-tile-text">
            <strong>${escapeHtml(entry.name)}</strong>
            <small>${escapeHtml(entry.summary)}</small>
          </span>
          ${entry.online ? '<span class="others-tile-online">Online</span>' : ''}
        </button>
      </li>`).join('')}
    </ul>` : ''}
    <h2 class="others-heading">Quick tools</h2>
    <ul class="others-tools">
      ${TOOLS.map((tool) => `
      <li>
        <button class="others-tool" type="button" data-tool="${tool.mode}">
          <span class="others-tool-icon">${svg(tool.icon)}</span>
          <span>${tool.name}</span>
        </button>
      </li>`).join('')}
    </ul>`;
}

/** Shows the menu. Called by setContentMode, so the tab, an address and a closing feature all land here. */
export function activateOthers() {
  const left = current?.entry.id;
  closeCurrent();
  // Only when arriving from another tab: on Back, or on a link to /others, the address is already right.
  if (!parseOthersPath(location.pathname)) history.pushState({ others: true }, '', '/others');
  renderMenu();
  els.othersMenu.hidden = false;
  els.othersFeature.hidden = true;
  setScreen('Others', 'More to learn, and quick tools');
  setCanonical('/others');
  if (left) keepFocus(els.othersMenu.querySelector(`[data-other="${left}"]`));
}

// Opening, leaving and trying again take away the button that was pressed, and focus with it.
function keepFocus(target) {
  const at = document.activeElement;
  if (!at || at === document.body || at === els.backButton || els.othersHome.contains(at)) target?.focus({ preventScroll: true });
}

/** Leaves the tab for another one: the feature stops, and the address stops naming it. */
export function deactivateOthers() {
  closeCurrent();
  if (parseOthersPath(location.pathname)) {
    history.pushState(null, '', '/');
    setCanonical('/');
  }
}

// ---- One feature ----

function closeCurrent() {
  if (!current) return;
  const { controller, instance } = current;
  current = null;
  controller.abort();
  try {
    instance?.unmount?.();
  } catch (error) {
    console.error(error);
  }
  els.app.classList.remove('is-feature', 'is-fullscreen');
  els.othersFeature.innerHTML = '';
}

/**
 * Opens the feature the address names, or moves inside it when it is already open. The tab must
 * already be Others (js/routes.js and the menu both see to that).
 */
export async function openOther(id, { parts = [], query = new URLSearchParams(location.search) } = {}) {
  const entry = findOther(id);
  if (!entry) {
    history.replaceState(null, '', '/others');
    activateOthers();
    return;
  }
  const route = { parts, query };
  if (current?.entry === entry && current.instance) {
    setCanonical();
    current.ctx.route = route;
    current.instance.onRoute?.(route);
    return;
  }

  closeCurrent();
  const mine = { entry, route, controller: new AbortController(), instance: null };
  current = mine;
  els.app.classList.add('is-feature');
  els.othersMenu.hidden = true;
  els.othersFeature.hidden = false;
  setScreen(entry.name, entry.summary);
  setCanonical();
  window.scrollTo({ top: 0, behavior: 'instant' });
  keepFocus(els.screenTitle);

  if (entry.online && !isOnline()) return showOffline(mine);

  els.othersFeature.innerHTML = '<div class="others-loading" role="status"><span class="visually-hidden">Loading</span></div>';
  try {
    const [module] = await Promise.all([loadModule(entry), entry.css ? loadStyles(entry) : null]);
    if (current !== mine) return;
    const root = document.createElement('div');
    root.className = 'others-feature';
    root.dataset.feature = entry.id;
    els.othersFeature.replaceChildren(root);
    mine.ctx = createContext(mine);
    const instance = (await module.mount(root, mine.ctx)) ?? {};
    // Left while it was still starting: whatever it began has to be stopped here, because
    // closeCurrent() ran before there was anything to stop.
    if (current !== mine) return instance.unmount?.();
    const moved = mine.ctx.route !== route;
    mine.instance = instance;
    if (moved) instance.onRoute?.(mine.ctx.route);
    rememberOpened(entry);
  } catch (error) {
    if (current !== mine) return;
    console.error(error);
    if (isOnline()) showProblem(mine, 'This could not open', 'Something went wrong while loading it.');
    else if (entry.online) showOffline(mine);
    else showProblem(mine, 'Not saved on this device yet', 'Open this once with a connection. After that it works offline.');
  }
}

const failed = new Set();

function loadModule(entry) {
  // A browser may remember that a module failed to load and never ask for it again, so a second try
  // uses an address it has not seen.
  const retry = failed.has(entry.id) ? `&retry=${Date.now()}` : '';
  return import(/* @vite-ignore */ `./others/${entry.id}.js?v=${BUILD_VERSION}${retry}`).then((module) => {
    failed.delete(entry.id);
    return module;
  }, (error) => {
    failed.add(entry.id);
    throw error;
  });
}

function loadStyles(entry) {
  const id = `others-css-${entry.id}`;
  if (document.getElementById(id)) return null;
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = stamped(`css/others/${entry.id}.css`);
    link.addEventListener('load', () => resolve());
    link.addEventListener('error', () => {
      link.remove();
      reject(new Error(`The styles for ${entry.id} did not load`));
    });
    document.head.append(link);
  });
}

function createContext(mine) {
  const { entry, controller } = mine;
  const { signal } = controller;
  return {
    entry,
    route: mine.route,
    signal,
    url: stamped,
    async asset(path) {
      const response = await fetch(stamped(path), { signal });
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      return response.json();
    },
    online: isOnline,
    onConnection(listener) {
      for (const type of ['online', 'offline']) window.addEventListener(type, () => listener(isOnline()), { signal });
    },
    navigate(path = '', { replace = false } = {}) {
      if (current !== mine) return;
      const address = `/others/${entry.id}${path ? `/${String(path).replace(/^\/+/, '')}` : ''}`;
      const url = new URL(address, location.origin);
      history[replace ? 'replaceState' : 'pushState'](replace ? history.state : { others: true }, '', url.pathname + url.search);
      setCanonical();
      const parsed = parseOthersPath(url.pathname);
      window.scrollTo({ top: 0, behavior: 'instant' });
      mine.ctx.route = { parts: parsed?.parts ?? [], query: url.searchParams };
      mine.instance?.onRoute?.(mine.ctx.route);
    },
    setTitle(title, subtitle = '') {
      if (current === mine) setScreen(title || entry.name, subtitle);
    },
    fullscreen(on = true) {
      if (current === mine) els.app.classList.toggle('is-fullscreen', Boolean(on));
    },
    close() {
      if (current !== mine) return;
      history.pushState({ others: true }, '', '/others');
      activateOthers();
    },
  };
}

/**
 * The header's Back button while a feature is open. Goes where the browser's own Back would when
 * the person got here by moving through the app, and one level up when they arrived on a link, since
 * Back would then leave the site.
 */
export function backFromOther() {
  if (history.state?.others) return history.back();
  const parsed = parseOthersPath(location.pathname);
  if (parsed?.parts.length) {
    history.replaceState(null, '', `/others/${parsed.id}`);
    return openOther(parsed.id, { query: new URLSearchParams() });
  }
  history.replaceState(null, '', '/others');
  return activateOthers();
}

// ---- When it cannot open ----

function showProblem(mine, title, message, { retryWhenOnline = false } = {}) {
  els.othersFeature.innerHTML = `
    <div class="others-problem" role="status">
      <span class="others-problem-icon">${svg('<path d="M3 3l18 18"/><path d="M8.5 15.5a5 5 0 0 1 7 0"/><path d="M5 12a10 10 0 0 1 4.2-2.5M14 9.3A10 10 0 0 1 19 12"/><path d="M2 8.7A15 15 0 0 1 6 6.1M10.6 5A15 15 0 0 1 22 8.7"/><path d="M12 19h.01"/>')}</span>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
      <button class="o-button" type="button" data-others-retry>Try again</button>
    </div>`;
  const { signal } = mine.controller;
  const retry = () => {
    if (current !== mine) return;
    const { entry, route } = mine;
    closeCurrent();
    openOther(entry.id, route);
  };
  els.othersFeature.querySelector('[data-others-retry]').addEventListener('click', retry, { signal });
  if (retryWhenOnline) window.addEventListener('online', retry, { signal });
}

const showOffline = (mine) => showProblem(mine, 'You’re offline', `${mine.entry.name} needs a connection. It opens by itself when you’re back online.`, { retryWhenOnline: true });

// ---- Keeping a feature offline once someone uses it ----
//
// Features are not in the install list, so the service worker holds one only after it has been
// opened, and an app update starts a new cache without it. Someone who used the 99 Names yesterday
// should still find them on a plane tomorrow, so after an update the features this person has opened,
// and only those, are fetched again in the background.

function openedIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(OPENED_KEY) || '[]');
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

function rememberOpened(entry) {
  if (entry.online) return;
  const ids = openedIds();
  if (!ids.includes(entry.id)) localStorage.setItem(OPENED_KEY, JSON.stringify([...ids, entry.id]));
  saveFeature(entry);
}

export function featureFiles(entry) {
  return [`js/others/${entry.id}.js`, ...(entry.css ? [`css/others/${entry.id}.css`] : []), ...entry.files];
}

async function saveFeature(entry) {
  if (!navigator.serviceWorker?.controller || typeof caches === 'undefined') return;
  for (const file of featureFiles(entry)) {
    const url = new URL(stamped(file), document.baseURI).href;
    try {
      // The service worker stores what passes through it, so asking is enough.
      if (!(await caches.match(url))) await fetch(url);
    } catch {
      return; // no connection: the next launch tries again
    }
  }
}

function refreshSavedFeatures() {
  const entries = OTHERS.filter((entry) => entry.ready && !entry.online && openedIds().includes(entry.id));
  if (!entries.length || navigator.connection?.saveData) return;
  const later = window.requestIdleCallback ?? ((run) => setTimeout(run, 4000));
  later(async () => {
    for (const entry of entries) await saveFeature(entry);
  }, { timeout: 15000 });
}
