import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextRangeStep, normaliseRange } from '../js/quran-audio.js';

// Repeating a stretch of ayahs, for learning and hifz: Al-Baqarah 10 to 15, each ayah so many
// times, the whole stretch so many rounds.

// Every ayah the player would go through, from `from` until it stops (or `limit` steps).
function sequence(spec, limit = 100) {
  const heard = [spec.from];
  let state = { ayah: spec.from, play: 1, round: 1 };
  while (heard.length < limit) {
    state = nextRangeStep(spec, state.ayah, state.play, state.round);
    if (!state) break;
    heard.push(state.ayah);
  }
  return heard;
}

describe('the order a range is recited in', () => {
  it('goes through the range once', () => {
    expect(sequence({ from: 10, to: 12, perAyah: 1, rounds: 1 })).toEqual([10, 11, 12]);
  });

  it('repeats each ayah before moving on', () => {
    expect(sequence({ from: 10, to: 11, perAyah: 3, rounds: 1 })).toEqual([10, 10, 10, 11, 11, 11]);
  });

  it('goes back to the start for each round', () => {
    expect(sequence({ from: 10, to: 12, perAyah: 1, rounds: 3 })).toEqual([10, 11, 12, 10, 11, 12, 10, 11, 12]);
  });

  it('keeps going until stopped when rounds is 0', () => {
    expect(sequence({ from: 10, to: 11, perAyah: 1, rounds: 0 }, 50)).toHaveLength(50);
  });

  it('can be a single ayah', () => {
    expect(sequence({ from: 255, to: 255, perAyah: 1, rounds: 3 })).toEqual([255, 255, 255]);
  });
});

describe('a range as typed in', () => {
  it('is put in order', () => {
    expect(normaliseRange(15, 10, 286)).toEqual({ from: 10, to: 15 });
  });

  it('stays inside the surah', () => {
    expect(normaliseRange(0, 400, 7)).toEqual({ from: 1, to: 7 });
    expect(normaliseRange('', 'x', 7)).toEqual({ from: 1, to: 1 });
  });
});

// The real player and the real panel from index.html, with an Audio that "plays" instantly.
describe('the Repeat panel and the player', () => {
  let audioModule;
  let player;
  const played = [];

  beforeEach(async () => {
    vi.resetModules();
    played.length = 0;
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    const pick = (pattern) => html.match(pattern)[0];
    document.body.innerHTML = [
      pick(/<div class="quran-player" id="quranPlayer"[\s\S]*?<\/select>\s*<\/label>\s*<\/div>/),
      pick(/<dialog class="settings-dialog repeat-dialog"[\s\S]*?<\/dialog>/),
      '<div class="toast" id="toast"></div>',
    ].join('');
    // happy-dom's <dialog> has no modal machinery worth testing here; this is the part that matters.
    HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
    HTMLDialogElement.prototype.close = function close(value) {
      this.returnValue = value ?? '';
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    vi.stubGlobal('Audio', class extends EventTarget {
      constructor() { super(); this.paused = true; this.src = ''; player ??= this; }
      play() { this.paused = false; if (this === player) played.push(this.src.match(/(\d{3})(\d{3})\.mp3$/).slice(1).map(Number).join(':')); return Promise.resolve(); }
      pause() { this.paused = true; }
      load() {}
      getAttribute(name) { return name === 'src' ? this.src || null : null; }
      removeAttribute() { this.src = ''; }
    });
    player = undefined;
    audioModule = await import('../js/quran-audio.js');
    audioModule.initQuranAudio({ ensureAyahVisible: async () => {}, onAyahChange: () => {}, onSurahEnd: () => {} });
    audioModule.setPlaybackSurah({ number: 2, nameSimple: 'Al-Baqarah', ayahCount: 286, bismillahPre: true });
  });

  afterEach(() => {
    audioModule.stopPlayback();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const flush = () => new Promise((done) => setTimeout(done, 0));
  const finishAyah = async () => { player.paused = true; player.dispatchEvent(new Event('ended')); await flush(); };
  const dialog = () => document.getElementById('quranRepeatDialog');
  const form = () => document.getElementById('quranRepeatForm');
  const choose = (mode) => {
    for (const input of form().querySelectorAll('input[name="mode"]')) input.checked = input.value === mode;
    form().querySelector(`input[value="${mode}"]`).dispatchEvent(new Event('change', { bubbles: true }));
  };

  it('opens from the repeat button, showing only the four choices at first', async () => {
    await audioModule.playAyah(2, 10, { total: 286 });
    document.getElementById('quranPlayerRepeat').click();
    expect(dialog().open).toBe(true);
    expect(form().querySelectorAll('input[name="mode"]')).toHaveLength(4);
    expect(document.getElementById('quranRepeatRange').hidden).toBe(true);
  });

  it('suggests the ayah playing and the four after it', async () => {
    await audioModule.playAyah(2, 10, { total: 286 });
    document.getElementById('quranPlayerRepeat').click();
    choose('range');
    expect(document.getElementById('quranRepeatRange').hidden).toBe(false);
    expect(form().elements.from.value).toBe('10');
    expect(form().elements.to.value).toBe('14');
    expect(document.getElementById('quranRepeatHint').textContent).toBe('Surah Al-Baqarah has 286 ayahs.');
  });

  it('plays 2:10 to 2:12, each ayah three times, for three rounds, then stops', async () => {
    await audioModule.playAyah(2, 20, { total: 286 });
    document.getElementById('quranPlayerRepeat').click();
    choose('range');
    form().elements.from.value = '10';
    form().elements.to.value = '12';
    form().elements.perAyah.value = '3';
    form().elements.rounds.value = '3';
    dialog().close('apply');
    await flush();
    played.length = 0;
    played.push('2:10');
    expect(document.getElementById('quranPlayerLabel').textContent).toBe('Ayah 2:10 · 10–12 · round 1 of 3');
    for (let i = 0; i < 27; i += 1) await finishAyah();
    expect(played).toEqual(Array.from({ length: 3 }, () => ['2:10', '2:10', '2:10', '2:11', '2:11', '2:11', '2:12', '2:12', '2:12']).flat());
    expect(audioModule.isPlaying()).toBe(false);
    expect(document.getElementById('toast').textContent).toBe('Finished 2:10–12, 3 times.');
  });

  it('starts at ayah 1 without the Bismillah, which is for opening the surah', async () => {
    await audioModule.playAyah(2, 5, { total: 286 });
    document.getElementById('quranPlayerRepeat').click();
    choose('range');
    form().elements.from.value = '1';
    form().elements.to.value = '3';
    dialog().close('apply');
    await flush();
    expect(player.src).toMatch(/002001\.mp3$/);
  });

  it('leaves the range when an ayah outside it is played by hand', async () => {
    await audioModule.playAyah(2, 10, { total: 286 });
    document.getElementById('quranPlayerRepeat').click();
    choose('range');
    dialog().close('apply');
    await flush();
    await audioModule.playAyah(2, 100);
    await finishAyah();
    expect(player.src).toMatch(/002101\.mp3$/);
    expect(document.getElementById('quranPlayerLabel').textContent).toBe('Ayah 2:101 of 286');
  });

  it('keeps the old choices one tap away, and Cancel changes nothing', async () => {
    await audioModule.playAyah(2, 10, { total: 286 });
    document.getElementById('quranPlayerRepeat').click();
    choose('ayah');
    dialog().close('apply');
    expect(document.getElementById('quranPlayerRepeat').getAttribute('aria-label')).toBe('Repeating this ayah');
    document.getElementById('quranPlayerRepeat').click();
    choose('off');
    dialog().close('cancel');
    expect(document.getElementById('quranPlayerRepeat').getAttribute('aria-label')).toBe('Repeating this ayah');
  });
});
