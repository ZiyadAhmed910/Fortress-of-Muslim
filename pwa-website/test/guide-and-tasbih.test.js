import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findOther } from '../js/others-registry.js';

// Two things a reader can see but a unit test usually cannot: the first-run guide pointing at a
// control that does not look like the real one, and a confirmation dialog standing between someone
// and a counter they reset constantly. Both were reported from the phone, so both get held here.
const read = (file) => readFileSync(resolve(process.cwd(), file), 'utf8');
const html = read('index.html');
const onboarding = read('js/onboarding.js');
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
    expect(bodies).toMatch(/offline listening/);
  });

  it('says only what is true about working without a connection', () => {
    const first = steps.match(/body: '([^']*)'/)[1];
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
      expect(bodies).toContain(words);
    }
    for (const [file, what] of [['js/reader.js', 'dua'], ['js/quran.js', 'surah'], ['js/hadith.js', 'hadith']]) {
      expect(read(file), what).toMatch(new RegExp(`pdfLink\\(.*'${what}'\\)`));
    }
  });

  it('promises shortcuts only where they exist', () => {
    expect(read('manifest.json')).toContain('"shortcuts"');
    expect(bodies).toMatch(/On Android, press and hold/);
  });

  it('is not forced again on people who have already seen a tour', () => {
    // The owner's decision for the 0.50.2 rewrite: new installs see it; anyone else can replay it.
    expect(Number(onboarding.match(/const VERSION = (\d+);/)[1])).toBe(2);
    expect(read('index.html')).toContain('id="replayOnboardingButton"');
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
