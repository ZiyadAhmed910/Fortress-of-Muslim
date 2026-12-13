import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The lock screen's and headphones' next and previous: by ayah, as before, or by surah, as set in
// the Quran settings. The player bar in the app keeps moving by ayah either way.

const flush = () => new Promise((done) => setTimeout(done, 0));

async function player(skip) {
  vi.resetModules();
  localStorage.clear();
  if (skip) localStorage.setItem('fortress_quran_audio', JSON.stringify({ skip }));
  const heard = [];
  const surahsOpened = [];
  const handlers = {};
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), {
    mediaSession: { setActionHandler: (action, handler) => { handlers[action] = handler; }, metadata: null, playbackState: 'none' },
  }));
  vi.stubGlobal('Audio', class extends EventTarget {
    constructor() {
      super();
      Object.assign(this, { paused: true, ended: false, loop: false, muted: false, src: '' });
    }
    play() {
      this.paused = false;
      const match = this.src.match(/(\d{3})(\d{3})\.mp3$/);
      if (match) heard.push(match.slice(1).map(Number).join(':'));
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    }
    pause() { this.paused = true; }
    load() {}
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
  return { audio, heard, surahsOpened, handlers, surah };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('skipping by ayah', () => {
  it('is the default, and moves one ayah each way', async () => {
    const { audio, heard, handlers } = await player();
    await audio.playAyah(5, 7, { total: 20 });
    handlers.nexttrack();
    await flush();
    handlers.previoustrack();
    await flush();
    handlers.previoustrack();
    await flush();
    expect(heard).toEqual(['5:7', '5:8', '5:7', '5:6']);
    audio.stopPlayback();
  });
});

describe('skipping by surah', () => {
  it('goes to the start of the next surah', async () => {
    const { audio, heard, surahsOpened, handlers } = await player('surah');
    await audio.playAyah(5, 7, { total: 20 });
    handlers.nexttrack();
    await flush();
    expect(surahsOpened).toEqual([6]);
    expect(heard.at(-1)).toBe('6:1');
    audio.stopPlayback();
  });

  it('goes back to the start of this surah first, then to the surah before', async () => {
    const { audio, heard, surahsOpened, handlers } = await player('surah');
    await audio.playAyah(5, 7, { total: 20 });
    handlers.previoustrack();
    await flush();
    expect(heard.at(-1)).toBe('5:1');
    expect(surahsOpened).toEqual([]);
    handlers.previoustrack();
    await flush();
    expect(surahsOpened).toEqual([4]);
    expect(heard.at(-1)).toBe('4:1');
    audio.stopPlayback();
  });

  it('stays put past the last surah and restarts the first', async () => {
    const { audio, heard, surahsOpened, handlers, surah } = await player('surah');
    audio.setPlaybackSurah(surah(114));
    await audio.playAyah(114, 3, { total: 6 });
    handlers.nexttrack();
    await flush();
    expect(surahsOpened).toEqual([]);
    audio.setPlaybackSurah(surah(1));
    await audio.playAyah(1, 1, { total: 7 });
    handlers.previoustrack();
    await flush();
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
    handlers.nexttrack();
    await flush();
    expect(heard.at(-1)).toBe('5:8');
    audio.stopPlayback();
  });
});
