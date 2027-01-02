import { indopakEnabled } from '../utils.js';
import { els } from '../dom.js';
import { readyOthers } from '../others-registry.js';

// The first-run walkthrough. js/onboarding.js decides when it is shown. It exists because the most useful
// things here are invisible on arrival: what works offline, that duas can be heard, what Settings holds.
// Each step shows the real control it describes, and offers to go there, so nobody has to look for it later.

// Traced from the real markup. Not cloned from the page, where the layout config may have hidden a tab.
const ICONS = {
  duas: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5Z"/>',
  quran: '<path d="M12 6.5S9.5 4 6 4a2 2 0 0 0-2 2v11a2 2 0 0 1 2-2c3.5 0 6 2.5 6 2.5"/><path d="M12 6.5S14.5 4 18 4a2 2 0 0 1 2 2v11a2 2 0 0 0-2-2c-3.5 0-6 2.5-6 2.5"/><path d="M12 6.5V17"/>',
  hadith: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  ask: '<path d="M12 3a7 7 0 0 0-4 12.7V20l4-2 4 2v-4.3A7 7 0 0 0 12 3Z"/><path d="M9.5 10a2.5 2.5 0 1 1 4.2 1.8c-.9.7-1.7 1.1-1.7 2.2M12 16h.01"/>',
  prayer: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5l3 2"/>',
  others: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><circle cx="16.75" cy="16.75" r="3.25"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  offline: '<path d="M3 15a4 4 0 0 1 3.6-4 6 6 0 0 1 11.6 1.2A3.5 3.5 0 0 1 17.5 19H7a4 4 0 0 1-4-4Z"/><path d="m9 12 2 2 4-4"/>',
  // The Calendar tab's own icon (index.html), so the tour shows the button it is talking about.
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  listen: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  shortcut: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4"/><path d="M9 8.5h6M9 11.5h6"/>',
};

const icon = (name, className = '') => `<svg class="onboarding-glyph ${className}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

// A miniature of the real tab bar, with one tab lit.
const navStrip = (active) => `
  <div class="onboarding-nav" aria-hidden="true">
    ${[['duas', 'Duas'], ['quran', 'Quran'], ['hadith', 'Hadith'], ['ask', 'Ask'], ['prayer', 'Prayer'], ['others', 'Others']]
      .map(([key, label]) => `
        <span class="onboarding-tab${key === active ? ' is-active' : ''}">
          ${icon(key)}<small>${label}</small>
        </span>
      `).join('')}
  </div>
`;

// Settings is a text glyph in a round button, so the tour shows that glyph and not a drawing of a gear.
const settingsControl = () => `
  <div class="onboarding-hero">
    <span class="icon-button onboarding-control" aria-hidden="true">⚙</span>
  </div>
`;

// The Others tiles as the menu draws them (js/others.js), read from the same list, so a feature that is not
// ready is never shown here. Their names are the content of that step, so a screen reader hears them too.
const othersTiles = () => `
  <ul class="onboarding-tiles">
    ${readyOthers().map((entry) => `
      <li><button type="button" class="others-tile" data-tour-feature="${entry.id}" data-tint="${entry.tint}">
        <svg viewBox="0 0 24 24" aria-hidden="true">${entry.icon}</svg>
        <span>${entry.name}</span>
      </button></li>
    `).join('')}
  </ul>
`;

const STEPS = [
  {
    title: 'Where would you like to start?',
    body: 'Opening a tile ends the tour. Find these in Others later. Replay the tour in Settings under About.',
    visual: othersTiles,
    spoken: true,
    action: { label: 'Open Others', mode: 'others' },
  },
  {
    title: 'Find your way around',
    body: 'Use Prayer for prayer times, qibla, the tasbih counter and the Islamic calendar. To learn how to pray, choose Others.',
    visual: () => navStrip('prayer'),
  },
  {
    title: 'Read and listen to the duas',
    body: 'Hisn al-Muslim, with Arabic, transliteration and translation. Most have a recitation: tap Listen to hear it. Star the ones you return to, or share one. Every dua, surah and hadith can also be opened as a PDF.',
    visual: () => `<div class="onboarding-hero">${icon('duas', 'is-large')}<span class="onboarding-plus">+</span>${icon('listen', 'is-large')}</div>`,
    action: { label: 'Open the duas', mode: 'duas' },
  },
  {
    title: 'Read and listen to the Quran',
    body: 'All 114 surahs with English translation and tajweed colouring. Tap play on any ayah and the recitation carries on through the surah. In Settings you can turn the translation off to read only the Arabic.' + (indopakEnabled() ? ' You can also choose the Uthmani or IndoPak writing style.' : ''),
    visual: () => `<div class="onboarding-hero">${icon('quran', 'is-large')}<span class="onboarding-plus">+</span>${icon('play', 'is-large')}</div>`,
    action: { label: 'Open the Quran', mode: 'quran' },
  },
  {
    title: 'Prayer times, qibla and the calendar',
    body: 'Worked out from your location, which never leaves your device, or from coordinates you type in. The Islamic calendar follows the moon-sighting practice where you are, and you can move it a day to match your local announcement.',
    visual: () => `<div class="onboarding-hero">${icon('prayer', 'is-large')}<span class="onboarding-plus">+</span>${icon('calendar', 'is-large')}</div>`,
    action: { label: 'Show prayer times', mode: 'prayerTimes' },
  },
  {
    title: 'Works without a connection',
    body: 'Duas and the Prayer tools work offline. Each surah is kept once you open it, and Settings can save the whole Quran. Hadith, Ask, PDFs and anything marked Online need the internet.',
    visual: () => `<div class="onboarding-hero">${icon('offline', 'is-large')}</div>`,
  },
  {
    title: 'Make it yours',
    body: 'Settings is behind this icon, at the top right. Choose a reciter, turn on word-by-word meanings, and under Data save the dua recitations for offline listening and see what is stored on your phone.',
    visual: () => settingsControl(),
    action: { label: 'Open Settings', settings: true },
  },
  {
    title: 'Add it to your home screen',
    body: 'Install the app from Settings, or your browser menu. On Android, press and hold its icon to jump straight to Prayer Times, Qibla, Tasbih or the Quran.',
    visual: () => `<div class="onboarding-hero">${icon('shortcut', 'is-large')}</div>`,
  },
];

let step = 0;
let nav = null;
let focusedBefore = null;

/** Opens it at the first step. goTo(mode) and openSettings() take someone to what a step describes. */
export function openWalkthrough({ goTo, canGoTo = () => true, openSettings, onFinish }) {
  if (!nav) listen();
  nav = { goTo, canGoTo, openSettings, onFinish };
  step = 0;
  focusedBefore = document.activeElement;
  render();
  els.onboarding.hidden = false;
  // Focus moves into the dialog so the tour is operable by keyboard and announced by a screen
  // reader, rather than leaving focus on whatever was behind it. A tall step still opens at its top.
  els.onboardingNext.focus({ preventScroll: true });
}

function listen() {
  els.onboarding.addEventListener('click', onClick);
  // Heard before the page is, so that an arrow key never also turns a dua or a lesson behind the card.
  window.addEventListener('keydown', (event) => {
    if (els.onboarding.hidden) return;
    const act = { Escape: finish, ArrowRight: () => go(1), ArrowLeft: () => go(-1), Tab: () => keepTabInside(event) }[event.key];
    if (!act) return;
    event.stopPropagation();
    act();
  }, true);
}

/** Tab goes round the card's own buttons and never to the page behind it. */
function keepTabInside(event) {
  const buttons = [...els.onboarding.querySelectorAll('button')].filter((button) => !button.hidden);
  const at = buttons.indexOf(document.activeElement);
  const end = event.shiftKey ? 0 : buttons.length - 1;
  if (at !== -1 && at !== end) return;
  event.preventDefault();
  buttons[event.shiftKey ? buttons.length - 1 : 0].focus();
}

function onClick(event) {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.tourFeature) {
    finish();
    nav.goTo?.('others');
    els.othersMenu.querySelector(`[data-other="${button.dataset.tourFeature}"]`)?.click();
    return;
  }
  if (button.dataset.onboardingSkip !== undefined) return finish();
  if (button.dataset.onboardingNext !== undefined) return go(1);
  if (button.dataset.onboardingBack !== undefined) return go(-1);
  if (button.dataset.onboardingAction !== undefined) return runAction();
  if (button.dataset.onboardingDot !== undefined) {
    step = Number(button.dataset.onboardingDot);
    render();
    els.onboardingProgress.children[step].focus({ preventScroll: true }); // The dots were just drawn again.
  }
}

// Taking the offer ends the tour rather than resuming it afterwards: you asked to go somewhere, so
// go there. The tour is replayable from Settings if it was cut short by mistake.
function runAction() {
  const { action } = STEPS[step];
  if (!action) return;
  finish();
  if (action.settings) nav.openSettings?.();
  else if (action.mode) nav.goTo?.(action.mode);
}

function go(delta) {
  const next = step + delta;
  if (next < 0) return;
  if (next >= STEPS.length) return finish();
  step = next;
  render();
  // The button that was pressed may be gone from this step.
  const active = document.activeElement;
  if (active.hidden || !els.onboarding.contains(active)) els.onboardingNext.focus({ preventScroll: true });
}

function finish() {
  nav.onFinish?.();
  els.onboarding.hidden = true;
  focusedBefore?.focus?.({ preventScroll: true });
}

function render() {
  const current = STEPS[step];
  const last = step === STEPS.length - 1;
  els.onboardingVisual.innerHTML = current.visual();
  if (current.visual === othersTiles && !nav.canGoTo('others')) els.onboardingVisual.replaceChildren();
  // The other steps' pictures only repeat their words.
  els.onboardingVisual.setAttribute('aria-hidden', String(!current.spoken));
  els.onboarding.firstElementChild.scrollTop = 0;
  els.onboardingTitle.textContent = current.title;
  els.onboardingBody.textContent = current.body;
  els.onboardingBack.hidden = step === 0;
  els.onboardingNext.textContent = last ? 'Done' : 'Next';

  // The offer is withheld for a tab the layout config has hidden -- pointing someone at a screen
  // they have switched off would be worse than saying nothing.
  const reachable = current.action
    && (current.action.settings || nav.canGoTo(current.action.mode));
  els.onboardingAction.hidden = !reachable;
  if (reachable) els.onboardingAction.textContent = current.action.label;

  els.onboardingProgress.innerHTML = STEPS.map((item, i) => `
    <button type="button" class="onboarding-dot${i === step ? ' is-current' : ''}"
      data-onboarding-dot="${i}" aria-label="Step ${i + 1}: ${item.title}"
      ${i === step ? 'aria-current="step"' : ''}></button>
  `).join('');
}
