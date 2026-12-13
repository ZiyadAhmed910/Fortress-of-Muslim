import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The lock screen's and headphones' next and previous: by ayah, as before, or by surah, as set in
// the Quran settings. The player bar in the app keeps moving by ayah either way.

const flush = () => new Promise((done) => setTimeout(done, 0));
// A press of the lock screen's next or previous, then long enough for the player to load the file
// once the presses stop.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const press = async (handler) => {
  handler();
  await wait(400);
};

async function player(skip) {
  vi.resetModules();
  localStorage.clear();
  if (skip) localStorage.setItem('fortress_quran_audio', JSON.stringify({ skip }));
  const heard = [];
  const surahsOpened = [];
  const handlers = {};
  const instances = [];
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), {
    mediaSession: { setActionHandler: (action, handler) => { handlers[action] = handler; }, metadata: null, playbackState: 'none' },
  }));
  vi.stubGlobal('Audio', class extends EventTarget {
    constructor() {
      super();
      instances.push(this);
      Object.assign(this, { paused: true, ended: false, loop: false, muted: false, src: '', error: null, loads: 0 });
    }
    play() {
      this.paused = false;
      const match = this.src.match(/(\d{3})(\d{3})\.mp3$/);
      if (match) heard.push(match.slice(1).map(Number).join(':'));
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    }
    pause() { this.paused = true; }
    load() { this.loads += 1; }
    getAttribute(name) { return name === 'src' ? this.src || null : null; }
    removeAttribute() { this.src = ''; }
  });
  if (typeof URL.createObjectURL !== 'function') URL.createObjectURL = () => 'blob:silence';
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  document.body.innerHTML = [
    html.match(/<div class="quran-player" id="quranPlayer"[\s\S]*?<\/select>\s*<\/label>\s*<\/div>/)[0],
    // The Quran audio settings, from Reciter down to the skip setting.
    html.match(/<div class="setting-row setting-row-stack">\s*<span>\s*<strong>Reciter<\/strong>[\s\S]*?<select id="quranSkipSelect">[\s\S]*?<\/select>\s*<\/div>/)[0],
    '<div class="toast" id="toast"></div>',
  ].join('');
  const audio = await import('../js/quran-audio.js');
  const surah = (number) => ({ number, nameSimple: `Surah ${number}`, ayahCount: 20, bismillahPre: false });
  audio.initQuranAudio({
    ensureAyahVisible: async () => {},
    onAyahChange: () => {},
    onSurahEnd: (next) => {
      surahsOpened.push(next);
      audio.continueIntoSurah(surah(next));
    },
  });
  audio.setPlaybackSurah(surah(5));
  return { audio, heard, surahsOpened, handlers, surah, element: instances[0] };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('skipping by ayah', () => {
  it('is the default, and moves one ayah each way', async () => {
    const { audio, heard, handlers } = await player();
    await audio.playAyah(5, 7, { total: 20 });
    await press(handlers.nexttrack);
    await press(handlers.previoustrack);
    await press(handlers.previoustrack);
    expect(heard).toEqual(['5:7', '5:8', '5:7', '5:6']);
    audio.stopPlayback();
  });
});

describe('skipping by surah', () => {
  it('goes to the start of the next surah', async () => {
    const { audio, heard, surahsOpened, handlers } = await player('surah');
    await audio.playAyah(5, 7, { total: 20 });
    await press(handlers.nexttrack);
    expect(surahsOpened).toEqual([6]);
    expect(heard.at(-1)).toBe('6:1');
    audio.stopPlayback();
  });

  it('goes back to the start of this surah first, then to the surah before', async () => {
    const { audio, heard, surahsOpened, handlers } = await player('surah');
    await audio.playAyah(5, 7, { total: 20 });
    await press(handlers.previoustrack);
    expect(heard.at(-1)).toBe('5:1');
    expect(surahsOpened).toEqual([]);
    await press(handlers.previoustrack);
    expect(surahsOpened).toEqual([4]);
    expect(heard.at(-1)).toBe('4:1');
    audio.stopPlayback();
  });

  it('stays put past the last surah and restarts the first', async () => {
    const { audio, heard, surahsOpened, handlers, surah } = await player('surah');
    audio.setPlaybackSurah(surah(114));
    await audio.playAyah(114, 3, { total: 6 });
    await press(handlers.nexttrack);
    expect(surahsOpened).toEqual([]);
    audio.setPlaybackSurah(surah(1));
    await audio.playAyah(1, 1, { total: 7 });
    await press(handlers.previoustrack);
    expect(surahsOpened).toEqual([]);
    expect(heard.at(-1)).toBe('1:1');
    audio.stopPlayback();
  });

  it('leaves the in-app player moving by ayah', async () => {
    const { audio, heard } = await player('surah');
    await audio.playAyah(5, 7, { total: 20 });
    audio.playNext();
    await flush();
    expect(heard.at(-1)).toBe('5:8');
    audio.stopPlayback();
  });
});

describe('the setting', () => {
  it('shows the saved choice and saves a new one', async () => {
    const { audio } = await player('surah');
    audio.initQuranAudioSettings();
    const select = document.getElementById('quranSkipSelect');
    expect(select.value).toBe('surah');
    select.value = 'ayah';
    select.dispatchEvent(new Event('change'));
    expect(JSON.parse(localStorage.getItem('fortress_quran_audio')).skip).toBe('ayah');
  });

  it('ignores an unknown stored value', async () => {
    const { audio, heard, handlers } = await player('page');
    await audio.playAyah(5, 7, { total: 20 });
    await press(handlers.nexttrack);
    expect(heard.at(-1)).toBe('5:8');
    audio.stopPlayback();
  });
});

describe('pressing next several times quickly', () => {
  it('loads only the ayah the presses stop on', async () => {
    const { audio, heard, handlers } = await player();
    await audio.playAyah(5, 7, { total: 20 });
    handlers.nexttrack();
    handlers.nexttrack();
    handlers.nexttrack();
    await flush();
    expect(heard).toEqual(['5:7']);
    await wait(400);
    expect(heard).toEqual(['5:7', '5:10']);
    audio.stopPlayback();
  });

  it('loads only the surah the presses stop on', async () => {
    const { audio, heard, surahsOpened, handlers } = await player('surah');
    await audio.playAyah(5, 7, { total: 20 });
    handlers.nexttrack();
    handlers.nexttrack();
    handlers.nexttrack();
    await wait(400);
    expect(surahsOpened).toEqual([6, 7, 8]);
    expect(heard).toEqual(['5:7', '8:1']);
    audio.stopPlayback();
  });

  it('does not start the next ayah when the one sounding ends mid-presses', async () => {
    const { audio, heard, handlers, element } = await player();
    await audio.playAyah(5, 7, { total: 20 });
    handlers.nexttrack();
    element.ended = true;
    element.dispatchEvent(new Event('ended'));
    element.ended = false;
    await wait(400);
    expect(heard).toEqual(['5:7', '5:8']);
    audio.stopPlayback();
  });

  it('keeps playing when a load given up for a newer one reports an error', async () => {
    const { audio, heard, handlers, element } = await player();
    await audio.playAyah(5, 7, { total: 20 });
    await press(handlers.nexttrack);
    // Aborted by the newer load, then an error left over with nothing set on the new load.
    element.error = { code: 1 };
    element.dispatchEvent(new Event('error'));
    element.error = null;
    element.dispatchEvent(new Event('error'));
    element.dispatchEvent(new Event('error'));
    expect(heard.at(-1)).toBe('5:8');
    expect(element.src).toMatch(/005008\.mp3$/);
    expect(document.getElementById('toast').textContent).not.toMatch(/Could not load/);
    audio.stopPlayback();
  });

  it('still tries the other source when the file itself fails', async () => {
    const { audio, handlers, element } = await player();
    await audio.playAyah(5, 7, { total: 20 });
    await press(handlers.nexttrack);
    const before = element.src;
    element.error = { code: 4 };
    element.dispatchEvent(new Event('error'));
    expect(element.src).not.toBe(before);
    expect(element.src).toMatch(/005008\.mp3$/);
    audio.stopPlayback();
  });

  it('asks once more for a file that has not started after a while', async () => {
    const { audio, handlers, element } = await player();
    vi.useFakeTimers();
    try {
      await audio.playAyah(5, 7, { total: 20 });
      element.dispatchEvent(new Event('playing'));
      handlers.nexttrack();
      await vi.advanceTimersByTimeAsync(400);
      expect(element.loads).toBe(0);
      await vi.advanceTimersByTimeAsync(9000);
      expect(element.loads).toBe(1);
      // Only once: a second stall is left to the error handling.
      await vi.advanceTimersByTimeAsync(20000);
      expect(element.loads).toBe(1);
      audio.stopPlayback();
    } finally {
      vi.useRealTimers();
    }
  });

  it('leaves a file that started alone', async () => {
    const { audio, handlers, element } = await player();
    vi.useFakeTimers();
    try {
      await audio.playAyah(5, 7, { total: 20 });
      handlers.nexttrack();
      await vi.advanceTimersByTimeAsync(400);
      element.dispatchEvent(new Event('playing'));
      await vi.advanceTimersByTimeAsync(20000);
      expect(element.loads).toBe(0);
      audio.stopPlayback();
    } finally {
      vi.useRealTimers();
    }
  });
});
