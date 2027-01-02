import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { silentWavBytes } from '../js/quran-audio.js';

// Listening with the phone locked or another app open. Ayahs are separate, often short files, and a
// page only counts as playing in the background while something long is sounding, so the player runs
// a silent loop for as long as someone is listening.

describe('the silent track', () => {
  const ascii = (bytes, from, to) => String.fromCharCode(...bytes.slice(from, to));

  it('is a valid WAV file', () => {
    const bytes = silentWavBytes(2, 8000);
    const view = new DataView(bytes.buffer);
    expect(ascii(bytes, 0, 4)).toBe('RIFF');
    expect(ascii(bytes, 8, 12)).toBe('WAVE');
    expect(ascii(bytes, 12, 16)).toBe('fmt ');
    expect(ascii(bytes, 36, 40)).toBe('data');
    expect(view.getUint32(4, true)).toBe(bytes.length - 8);
    expect(view.getUint32(24, true)).toBe(8000);
    expect(view.getUint32(40, true)).toBe(16000);
    expect(bytes.length).toBe(44 + 16000);
  });

  it('is silence and nothing else', () => {
    expect(silentWavBytes(1, 8000).slice(44).every((sample) => sample === 0x80)).toBe(true);
  });

  it('is long enough for Chrome to treat it as media', () => {
    const bytes = silentWavBytes();
    expect((bytes.length - 44) / new DataView(bytes.buffer).getUint32(24, true)).toBeGreaterThanOrEqual(5);
  });
});

// The real player with an Audio that behaves like the browser's: play and pause fire their events,
// and an ayah reaching its end fires 'pause' (with ended set) and then 'ended'.
describe('the player in the background', () => {
  let audioModule;
  let elements;
  const heard = [];
  const surahsOpened = [];
  const recitation = () => elements[0];
  const keepAlive = () => elements.find((el) => el.loop);

  beforeEach(async () => {
    vi.resetModules();
    heard.length = 0;
    surahsOpened.length = 0;
    elements = [];
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    document.body.innerHTML = [
      html.match(/<div class="quran-player" id="quranPlayer"[\s\S]*?<\/select>\s*<\/label>\s*<\/div>/)[0],
      html.match(/<dialog class="settings-dialog repeat-dialog"[\s\S]*?<\/dialog>/)[0],
      '<div class="toast" id="toast"></div>',
    ].join('');
    if (typeof URL.createObjectURL !== 'function') URL.createObjectURL = () => 'blob:silence';
    vi.stubGlobal('Audio', class extends EventTarget {
      constructor() {
        super();
        Object.assign(this, { paused: true, ended: false, loop: false, muted: false, src: '' });
        elements.push(this);
      }
      play() {
        this.paused = false;
        this.ended = false;
        const match = this.src.match(/(\d{3})(\d{3})\.mp3$/);
        if (this === recitation() && match) heard.push(match.slice(1).map(Number).join(':'));
        this.dispatchEvent(new Event('play'));
        return Promise.resolve();
      }
      pause() {
        if (this.paused) return;
        this.paused = true;
        this.dispatchEvent(new Event('pause'));
      }
      load() {}
      getAttribute(name) { return name === 'src' ? this.src || null : null; }
      removeAttribute() { this.src = ''; }
    });
    audioModule = await import('../js/quran-audio.js');
    audioModule.initQuranAudio({
      ensureAyahVisible: async () => {},
      onAyahChange: () => {},
      onSurahEnd: (next) => {
        surahsOpened.push(next);
        audioModule.continueIntoSurah({ number: next, nameSimple: `Surah ${next}`, ayahCount: 200, bismillahPre: next !== 9 });
        // What the reader does once it has the page: tells the player which surah is open.
        audioModule.setPlaybackSurah({ number: next, nameSimple: `Surah ${next}`, ayahCount: 200, bismillahPre: next !== 9 });
      },
    });
    audioModule.setPlaybackSurah({ number: 112, nameSimple: 'Al-Ikhlas', ayahCount: 4, bismillahPre: true });
  });

  afterEach(() => {
    audioModule.stopPlayback();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const flush = () => new Promise((done) => setTimeout(done, 0));
  const finishFile = async () => {
    const player = recitation();
    player.paused = true;
    player.ended = true;
    player.dispatchEvent(new Event('pause'));
    player.dispatchEvent(new Event('ended'));
    await flush();
  };

  it('starts the silent loop with the recitation', async () => {
    await audioModule.playAyah(112, 2, { total: 4 });
    expect(audioModule.isKeepingAlive()).toBe(true);
    expect(keepAlive().src).toMatch(/^blob:/);
  });

  it('keeps it going between one ayah and the next', async () => {
    await audioModule.playAyah(112, 2, { total: 4 });
    await finishFile();
    expect(heard).toEqual(['112:2', '112:3']);
    expect(audioModule.isKeepingAlive()).toBe(true);
  });

  it('stops it when the recitation is paused', async () => {
    await audioModule.playAyah(112, 2, { total: 4 });
    audioModule.togglePlayback();
    expect(audioModule.isKeepingAlive()).toBe(false);
    audioModule.togglePlayback();
    expect(audioModule.isKeepingAlive()).toBe(true);
  });

  it('leaves the lock screen to a dua that starts after it, until it is resumed', async () => {
    const session = { metadata: null, playbackState: 'none', setActionHandler() {} };
    vi.stubGlobal('navigator', { onLine: true, mediaSession: session });
    vi.stubGlobal('MediaMetadata', class { constructor(words) { Object.assign(this, words); } });
    await audioModule.playAyah(112, 2, { total: 4 });
    expect(session.metadata.title).toBe('Al-Ikhlas · Ayah 2');
    document.dispatchEvent(new CustomEvent('fortress:audio-start', { detail: 'dua' }));
    session.metadata = { title: 'When waking up' };
    session.playbackState = 'playing';
    // A real pause is told a moment later, which is when this player used to write over the dua's words.
    recitation().dispatchEvent(new Event('pause'));
    expect(session).toMatchObject({ metadata: { title: 'When waking up' }, playbackState: 'playing' });
    audioModule.togglePlayback();
    expect(session.metadata.title).toBe('Al-Ikhlas · Ayah 2');
  });

  it('stops it when the recitation is stopped', async () => {
    await audioModule.playAyah(112, 2, { total: 4 });
    audioModule.stopPlayback();
    expect(audioModule.isKeepingAlive()).toBe(false);
  });

  it('carries on into the next surah without stopping', async () => {
    await audioModule.playAyah(112, 4, { total: 4 });
    await finishFile();
    expect(surahsOpened).toEqual([113]);
    expect(audioModule.isPlaying()).toBe(true);
    expect(audioModule.isKeepingAlive()).toBe(true);
    // The Bismillah, then the surah's first ayah.
    await finishFile();
    expect(heard).toEqual(['112:4', '1:1', '113:1']);
  });

  it('goes into At-Tawbah without a Bismillah', async () => {
    audioModule.setPlaybackSurah({ number: 8, nameSimple: 'Al-Anfal', ayahCount: 75, bismillahPre: true });
    await audioModule.playAyah(8, 75, { total: 75 });
    await finishFile();
    expect(heard).toEqual(['8:75', '9:1']);
  });

  it('gives way to a dua that starts between two ayahs', async () => {
    await audioModule.playAyah(112, 2, { total: 4 });
    recitation().paused = true;
    recitation().ended = true;
    recitation().dispatchEvent(new Event('pause'));
    document.dispatchEvent(new CustomEvent('fortress:audio-start', { detail: 'dua' }));
    expect(audioModule.isKeepingAlive()).toBe(false);
  });

  it('plays the Bismillah when a surah opened from the page starts at its first ayah', async () => {
    await audioModule.playAyah(112, 1, { total: 4 });
    await finishFile();
    expect(heard).toEqual(['1:1', '112:1']);
  });

  it('plays ayah 1 alone when asked for without the Bismillah, as its own play button does', async () => {
    await audioModule.playAyah(112, 1, { total: 4, bismillah: false });
    await finishFile();
    expect(heard).toEqual(['112:1', '112:2']);
  });

  it('repeats ayah 1 without the Bismillah each time', async () => {
    localStorage.setItem('fortress_quran_audio', JSON.stringify({ repeat: 'ayah' }));
    vi.resetModules();
    // Reloaded with the setting; same harness otherwise.
    audioModule.stopPlayback();
    elements.length = 0;
    audioModule = await import('../js/quran-audio.js');
    audioModule.initQuranAudio({ ensureAyahVisible: async () => {}, onAyahChange: () => {}, onSurahEnd: () => {} });
    audioModule.setPlaybackSurah({ number: 112, nameSimple: 'Al-Ikhlas', ayahCount: 4, bismillahPre: true });
    heard.length = 0;
    await audioModule.playAyah(112, 1, { total: 4 });
    await finishFile();
    await finishFile();
    await finishFile();
    expect(heard).toEqual(['1:1', '112:1', '112:1', '112:1']);
  });

  it('steps back to ayah 1 without the Bismillah', async () => {
    await audioModule.playAyah(112, 2, { total: 4 });
    audioModule.playPrevious();
    await flush();
    expect(heard).toEqual(['112:2', '112:1']);
  });

  it('starts the surah again with its Bismillah when repeating the surah', async () => {
    localStorage.setItem('fortress_quran_audio', JSON.stringify({ repeat: 'surah' }));
    vi.resetModules();
    audioModule.stopPlayback();
    elements.length = 0;
    audioModule = await import('../js/quran-audio.js');
    audioModule.initQuranAudio({ ensureAyahVisible: async () => {}, onAyahChange: () => {}, onSurahEnd: () => {} });
    audioModule.setPlaybackSurah({ number: 112, nameSimple: 'Al-Ikhlas', ayahCount: 4, bismillahPre: true });
    heard.length = 0;
    await audioModule.playAyah(112, 4, { total: 4 });
    await finishFile();
    await finishFile();
    expect(heard).toEqual(['112:4', '1:1', '112:1']);
  });

  it('lights the Bismillah line while it plays, then ayah 1', async () => {
    document.body.insertAdjacentHTML('beforeend', '<div class="surah-bismillah" id="bismillah-112"><button data-play-bismillah="112" aria-label="Play the Bismillah">▶ Play</button></div><ol><li class="ayah" id="ayah-112-1"><button data-play-ayah="112:1" aria-label="Play ayah 112:1">▶ Play</button></li></ol>');
    Element.prototype.scrollIntoView ??= () => {};
    await audioModule.playAyah(112, 1, { total: 4 });
    expect(document.getElementById('bismillah-112').classList.contains('is-playing')).toBe(true);
    expect(document.getElementById('quranPlayerLabel').textContent).toBe('Bismillah · Surah 112');
    await finishFile();
    expect(document.querySelector('[data-play-bismillah]').textContent).toBe('▶ Play');
    expect(document.querySelector('[data-play-ayah]').textContent).toBe('↻ Replay');
    expect(document.querySelector('[data-play-ayah]').getAttribute('aria-label')).toBe('Replay ayah 112:1');
    expect(document.getElementById('bismillah-112').classList.contains('is-playing')).toBe(false);
    expect(document.getElementById('ayah-112-1').classList.contains('is-playing')).toBe(true);
    expect(document.getElementById('quranPlayerLabel').textContent).toBe('Ayah 112:1 of 4');
  });

  // The step into the next surah used to be the one boundary fetched from the network after the
  // surah had ended. Everything it needs is now fetched during the last ayah.
  const preloaded = () => elements.filter((el) => el.muted).map((el) => el.src.match(/(\d{3})(\d{3})\.mp3$/)?.slice(1).map(Number).join(':'));

  it('fetches the next ayah while one plays', async () => {
    await audioModule.playAyah(112, 2, { total: 4 });
    recitation().dispatchEvent(new Event('playing'));
    expect(preloaded()).toEqual(['112:3']);
  });

  it('fetches the next surah\'s Bismillah and first ayah during the last ayah', async () => {
    await audioModule.playAyah(112, 4, { total: 4 });
    expect(audioModule.upcomingAyahUrls().map((u) => u.match(/(\d{6})\.mp3$/)[1])).toEqual(['001001', '113001']);
    recitation().dispatchEvent(new Event('playing'));
    expect(preloaded()).toEqual(['1:1', '113:1']);
  });

  it('fetches only At-Tawbah\'s first ayah, since it has no Bismillah', async () => {
    audioModule.setPlaybackSurah({ number: 8, nameSimple: 'Al-Anfal', ayahCount: 75, bismillahPre: true });
    await audioModule.playAyah(8, 75, { total: 75 });
    expect(audioModule.upcomingAyahUrls().map((u) => u.match(/(\d{6})\.mp3$/)[1])).toEqual(['009001']);
  });

  it('fetches the ayah a Bismillah opens while the Bismillah plays', async () => {
    await audioModule.playAyah(112, 1, { total: 4 });
    expect(audioModule.upcomingAyahUrls().map((u) => u.match(/(\d{6})\.mp3$/)[1])).toEqual(['112001']);
  });

  it('fetches nothing past the end of the Quran', async () => {
    audioModule.setPlaybackSurah({ number: 114, nameSimple: 'An-Nas', ayahCount: 6, bismillahPre: true });
    await audioModule.playAyah(114, 6, { total: 6 });
    expect(audioModule.upcomingAyahUrls()).toEqual([]);
  });

  it('says where the recitation is, for the reader to catch up to', async () => {
    expect(audioModule.playbackPosition()).toBe(null);
    await audioModule.playAyah(112, 4, { total: 4 });
    await finishFile();
    await finishFile();
    expect(audioModule.playbackPosition()).toEqual({ surah: 113, ayah: 1 });
  });
});
