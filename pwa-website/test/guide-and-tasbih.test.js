import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findOther, readyOthers } from '../js/others-registry.js';

// Two things a reader can see but a unit test usually cannot: the first-run guide pointing at a
// control that does not look like the real one, and a confirmation dialog standing between someone
// and a counter they reset constantly. Both were reported from the phone, so both get held here.
const read = (file) => readFileSync(resolve(process.cwd(), file), 'utf8');
const html = read('index.html');
const onboarding = read('js/on-demand/walkthrough.js');
const tasbih = read('js/tasbih.js');

describe('first-run guide', () => {
  it('shows the same Settings glyph the header shows', () => {
    // The header's control is a text glyph, so the guide uses that glyph rather than a drawn gear.
    const headerGlyph = html.match(/<button class="icon-button" id="settingsButton"[\s\S]*?<span aria-hidden="true">([^<]+)<\/span>/)[1];
    expect(onboarding).toContain(`>${headerGlyph}</span>`);
  });

  it('does not draw its own gear lookalike', () => {
    expect(onboarding).not.toMatch(/settings:\s*'<circle/);
  });

  it('still offers to open Settings from that step', () => {
    expect(onboarding).toMatch(/action:\s*\{\s*label:\s*'Open Settings',\s*settings:\s*true\s*\}/);
  });
});

// The tour fell behind the app once: it kept offering to hide tabs for a year after that setting
// was removed (0.39.0), and knew nothing of dua recitation, the calendar or offline downloads.
// These hold its claims to what the app actually has.
describe('first-run guide, against the app it describes', () => {
  const steps = onboarding.slice(onboarding.indexOf('const STEPS = ['), onboarding.indexOf('];', onboarding.indexOf('const STEPS = [')));
  const bodies = [...steps.matchAll(/body: '([^']*)'/g)].map((match) => match[1]).join(' ');
  const modes = read('js/modes.js').match(/const MODES = \[([^\]]+)\]/)[1];
  const worship = read('js/layout.js').match(/export const WORSHIP_TABS = \[([^\]]+)\]/)[1];

  it('offers only screens the app has', () => {
    for (const [, mode] of steps.matchAll(/mode: '([a-zA-Z]+)'/g)) expect(modes, mode).toContain(`'${mode}'`);
  });

  it('never offers to hide tabs, a setting removed in 0.39.0', () => {
    expect(bodies).not.toMatch(/\bhide\b/i);
  });

  it('names every tool behind the Prayer button', () => {
    // WORSHIP_TABS is what the Prayer button actually holds.
    for (const [tab, words] of [['prayerTimes', 'prayer times'], ['qibla', 'qibla'], ['tasbih', 'tasbih'], ['calendar', 'calendar']]) {
      expect(worship, tab).toContain(`'${tab}'`);
      expect(bodies.toLowerCase(), words).toContain(words);
    }
  });

  it('tells people the duas can be heard and the recitation saved offline', () => {
    expect(bodies).toMatch(/Listen/);
    // Settings > Data saves the duas only; a surah's recitation is saved from the surah.
    expect(bodies).toMatch(/under Data save the dua recitations for offline listening/);
    // Not every reading has a recording, so the guide must not promise one on each.
    const recorded = Object.values(JSON.parse(read('data/dua-audio.json')).readings).flatMap((parts) => Object.keys(parts)).length;
    const readings = JSON.parse(read('data/duas.json'));
    const total = (readings.entries ?? readings).reduce((sum, entry) => sum + entry.parts.length, 0);
    expect(recorded).toBeLessThan(total);
    expect(recorded).toBeGreaterThan(total / 2);
    expect(bodies).toMatch(/Most have a recitation: tap Listen/);
  });

  it('says only what is true about working without a connection', () => {
    const first = steps.match(/Works without a connection',\s*body: '([^']*)'/)[1];
    // A surah is saved when it is opened, not with the app, so the whole Quran is not there from the start.
    expect(read('sw.js')).not.toContain("'./data/quran/surah-");
    expect(first).toMatch(/Each surah is kept once you open it/);
    expect(first).toMatch(/Hadith, Ask, PDFs and anything marked Online need the internet/);
  });

  it('shows the Others menu from its own list, so nothing unfinished appears', () => {
    expect(onboarding).toContain('readyOthers().map(');
    expect(steps).toMatch(/visual: othersTiles,[\s\S]*?mode: 'others'/);
    // What the step says in words has to be ready as well.
    for (const id of ['99-names', 'how-to-pray', 'quiz', 'classroom', 'pdf-books']) expect(findOther(id), id).toBeTruthy();
  });

  it('names the Quran and PDF choices the app really has', () => {
    expect(bodies).toMatch(/turn the translation off/);
    expect(html).toContain('id="quranTranslationToggle"');
    for (const [style, words] of [['uthmani', 'Uthmani'], ['indopak', 'IndoPak']]) {
      expect(html).toContain(`name="quranScript" value="${style}"`);
      expect(steps).toContain(words);
    }
    for (const [file, what] of [['js/quran.js', 'surah'], ['js/on-demand/hadith-library.js', 'hadith']]) {
      expect(read(file), what).toMatch(new RegExp(`pdfIcon\\(.*'${what}'\\)`));
    }
    expect(html).toContain('data-pdf="dua"');
  });

  it('promises shortcuts only where they exist', () => {
    expect(read('manifest.json')).toContain('"shortcuts"');
    expect(bodies).toMatch(/On Android, press and hold/);
  });

  it('is not forced again on people who have already seen a tour', () => {
    // The owner's decision for the 0.50.2 rewrite: new installs see it; anyone else can replay it.
    expect(Number(read('js/onboarding.js').match(/const VERSION = (\d+);/)[1])).toBe(2);
    expect(read('index.html')).toContain('id="replayOnboardingButton"');
  });
});

describe('first-run guide, when it is shown', () => {
  const SEEN = 'fortress_onboarding_seen';
  const at = (id) => document.getElementById(id);
  const settle = () => vi.waitFor(() => expect(at('onboarding').hidden).toBe(false));
  let goTo;
  let guide;

  beforeEach(async () => {
    vi.resetModules();
    localStorage.clear();
    document.documentElement.innerHTML = html.slice(html.indexOf('<head'), html.indexOf('</html>')).replace(/<script[\s\S]*?<\/script>/g, '');
    goTo = vi.fn();
    guide = await import('../js/onboarding.js');
    guide.initOnboarding({ goTo });
    return () => { at('onboarding').hidden = true; }; // Its keys are heard on the window, which outlives the test.
  });

  it('is fetched only when it is shown, and is not part of the app every visitor downloads', () => {
    expect(read('js/onboarding.js')).not.toMatch(/^import .*on-demand/m);
    expect(html).not.toContain('walkthrough.js');
    expect(read('sw.js')).not.toContain('walkthrough.js');
  });

  it('opens on a first run and counts as seen once it is closed', async () => {
    guide.maybeShowOnboarding();
    await settle();
    expect(localStorage.getItem(SEEN)).toBeNull();
    document.querySelector('[data-onboarding-skip]').click();
    expect(at('onboarding').hidden).toBe(true);
    expect(localStorage.getItem(SEEN)).toBe('2');
  });

  it('stays closed for someone who has seen it, until they ask for it', async () => {
    localStorage.setItem(SEEN, '2');
    guide.maybeShowOnboarding();
    await new Promise((done) => setTimeout(done, 20));
    expect(at('onboarding').hidden).toBe(true);
    guide.replayOnboarding();
    await settle();
  });

  it('lets a pupil go straight to class from the first step', async () => {
    guide.replayOnboarding();
    await settle();
    const tile = document.createElement('button');
    tile.dataset.other = 'classroom';
    const open = vi.fn();
    tile.onclick = open;
    at('othersMenu').append(tile);
    document.querySelector('[data-tour-feature="classroom"]').click();
    expect(goTo).toHaveBeenCalledWith('others');
    expect(open).toHaveBeenCalledOnce();
    expect(at('onboarding').hidden).toBe(true);
  });

  it('shows every ready Others tile, says their names, and opens the menu', async () => {
    guide.replayOnboarding();
    await settle();
    expect(at('onboardingAction').textContent).toBe('Open Others');
    const names = [...document.querySelectorAll('.onboarding-tiles li')].map((tile) => tile.textContent.trim());
    expect(names).toEqual(readyOthers().map((entry) => entry.name));
    expect(at('onboardingVisual').getAttribute('aria-hidden')).toBe('false');
    at('onboardingAction').click();
    expect(goTo).toHaveBeenCalledWith('others');
    expect(at('onboarding').hidden).toBe(true);
  });
});

describe('first-run guide, with a keyboard', () => {
  const at = (id) => document.getElementById(id);
  const press = (key, options = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
    document.activeElement.dispatchEvent(event);
    return event;
  };
  const behind = vi.fn();

  beforeEach(async () => {
    vi.resetModules();
    localStorage.clear();
    behind.mockClear();
    document.documentElement.innerHTML = html.slice(html.indexOf('<head'), html.indexOf('</html>')).replace(/<script[\s\S]*?<\/script>/g, '');
    document.addEventListener('keydown', behind);
    const guide = await import('../js/onboarding.js');
    guide.initOnboarding({});
    at('settingsButton').focus();
    guide.replayOnboarding();
    await vi.waitFor(() => expect(at('onboarding').hidden).toBe(false));
    return () => {
      at('onboarding').hidden = true; // Its listener is on the window, which outlives the test.
      document.removeEventListener('keydown', behind);
    };
  });

  it('keeps Tab inside the card, both ways', () => {
    expect(document.activeElement).toBe(at('onboardingNext'));
    expect(press('Tab').defaultPrevented).toBe(true); // Next is the last button
    expect(at('onboarding').contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(at('onboardingNext'));
    expect(press('Tab').defaultPrevented).toBe(false); // in the middle the browser does it
    press('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(at('onboardingNext'));
  });

  it('keeps the arrow keys from the page behind it', () => {
    press('ArrowRight');
    expect(at('onboardingTitle').textContent).toBe('Find your way around');
    press('ArrowLeft');
    expect(at('onboardingTitle').textContent).toBe('Where would you like to start?');
    expect(behind).not.toHaveBeenCalled();
  });

  it('keeps focus on a dot that was pressed, and gives it back at the end', () => {
    at('onboardingProgress').children[2].click();
    expect(document.activeElement).toBe(at('onboardingProgress').children[2]);
    press('Escape');
    expect(at('onboarding').hidden).toBe(true);
    expect(document.activeElement).toBe(at('settingsButton'));
  });

  it('has each new step read out', () => {
    for (const id of ['onboardingTitle', 'onboardingBody', 'onboardingVisual']) expect(at(id).getAttribute('aria-live')).toBe('polite');
  });
});

describe('tasbih reset', () => {
  const resetHandler = tasbih.match(/tasbihResetButton\.addEventListener\('click',[\s\S]*?\n  \}\);/)[0];

  it('resets on the tap, with no dialog in the way', () => {
    expect(resetHandler).toContain('activePreset().count = 0');
    expect(resetHandler).not.toContain('showModal');
  });

  it('persists the reset rather than only repainting it', () => {
    expect(resetHandler).toContain('persist()');
    expect(resetHandler).toContain('renderCount()');
  });

  it('leaves the lifetime total alone', () => {
    expect(resetHandler).not.toContain('totalLifetimeCount');
  });
});

describe('deleting a phrase, which cannot be undone, still asks', () => {
  it('opens the confirmation dialog', () => {
    const deleteHandler = tasbih.match(/tasbihDeletePresetButton\.addEventListener\('click',[\s\S]*?\n  \}\);/)[0];
    expect(deleteHandler).toContain('tasbihDeleteConfirmDialog');
    expect(deleteHandler).toContain('showModal()');
  });

  it('labels its confirm button Delete, not Reset', () => {
    // The dialog used to be shared with reset, so deleting a phrase offered a button reading "Reset".
    const dialog = html.match(/<dialog[^>]*id="tasbihDeleteConfirmDialog"[\s\S]*?<\/dialog>/)[0];
    expect(dialog).toMatch(/value="confirm"[^>]*>Delete</);
    expect(dialog).not.toMatch(/>Reset</);
  });
});
