import { toast } from './utils.js';

// When the first-run walkthrough is shown: once, on first run, and again from Settings for anyone who asks.
// The walkthrough itself is js/on-demand/walkthrough.js, fetched only then, because every later visit
// would otherwise download it for nothing.
const STORAGE_KEY = 'fortress_onboarding_seen';
// A version rather than a boolean, so a step added later can be shown to people who already ran the
// app once. Deliberately still 2 after the 0.50.2 rewrite: the tour had fallen behind the app (it
// still offered to hide tabs, a setting removed in 0.39.0, and knew nothing of dua recitation, the
// calendar or offline downloads), but the owner's call was that people who have already seen a tour
// need not be shown it again -- new installs get the new one, and anyone can replay it from Settings.
// test/guide-and-tasbih.test.js holds the tour to what the app actually has.
const VERSION = 2;

let nav = {};

export function initOnboarding(actions = {}) {
  nav = actions;
}

export function maybeShowOnboarding() {
  if (seenVersion() >= VERSION) return;
  // Not marked as seen until it has been, so a first run that cannot fetch it is offered it next time.
  open().catch(() => {});
}

/** Exposed so Settings can offer "show the walkthrough again". */
export function replayOnboarding() {
  open().catch(() => toast('The walkthrough did not load. Try again with a connection.'));
}

async function open() {
  const { openWalkthrough } = await import('./on-demand/walkthrough.js');
  openWalkthrough({ ...nav, onFinish: () => localStorage.setItem(STORAGE_KEY, String(VERSION)) });
}

function seenVersion() {
  const raw = Number(localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(raw) ? raw : 0;
}
