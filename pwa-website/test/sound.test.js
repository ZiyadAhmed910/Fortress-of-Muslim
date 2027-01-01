import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { allowance, createPlayer, forget, take, warm } from '../js/on-demand/sound.js';
import { duaSound } from '../js/dua-audio.js';

// Sounds fetched before they are pressed. What matters: they start from the phone when they are, they
// never cost a person who did not ask for much, and a recording is counted when it is heard, not when
// it is fetched.

const settle = async () => { for (let i = 0; i < 20; i += 1) await Promise.resolve(); await new Promise((done) => setTimeout(done)); };
let asked;
let ranges;
let hold;
const line = (connection, onLine = true) => vi.stubGlobal('navigator', { onLine, connection });

beforeEach(() => {
  forget();
  asked = [];
  ranges = [];
  hold = null;
  line({ effectiveType: '4g' });
  vi.stubGlobal('caches', { match: async () => undefined });
  vi.stubGlobal('fetch', async (url, { signal, headers } = {}) => {
    asked.push(url);
    if (headers?.range) {
      ranges.push(headers.range);
      return new Response(new Blob([new Uint8Array(1000)]), { status: 206 });
    }
    if (hold) await new Promise((go, stop) => { signal?.addEventListener('abort', () => stop(new Error('aborted'))); hold.push(go); });
    if (url.includes('missing')) return new Response('no', { status: 404 });
    const size = url.includes('huge') ? 3_000_000 : 100_000;
    return new Response(new Blob([new Uint8Array(100_000)]), { headers: { 'content-length': String(size) } });
  });
});
afterEach(() => { forget(); vi.unstubAllGlobals(); });

describe('fetching ahead', () => {
  it('hands over what it fetched, and the address itself for anything else', async () => {
    warm(['https://m/a.mp3']);
    await settle();
    expect(take('https://m/a.mp3')).toMatch(/^blob:/);
    expect(take('https://m/b.mp3')).toBe('https://m/b.mp3');
    // Heard again: still here.
    expect(take('https://m/a.mp3')).toMatch(/^blob:/);
    expect(asked).toEqual(['https://m/a.mp3']);
  });

  it('fetches nothing for someone saving data, on a very slow line or offline', async () => {
    for (const [connection, onLine] of [[{ saveData: true, effectiveType: '4g' }], [{ effectiveType: '2g' }], [{ effectiveType: 'slow-2g' }], [undefined, false]]) {
      line(connection, onLine);
      warm(['https://m/a.mp3']);
      await settle();
    }
    expect(asked).toEqual([]);
    // A browser that says nothing about the line, as on an iPhone, is taken to be fine.
    expect(allowance({ onLine: true })).toMatchObject({ sounds: 4 });
    expect(allowance({ onLine: true, connection: { effectiveType: '3g' } })).toMatchObject({ sounds: 2 });
  });

  it('takes only the first few, and stops when nobody presses play', async () => {
    warm(Array.from({ length: 30 }, (_, i) => `https://m/${i}.mp3`));
    await settle();
    expect(asked).toHaveLength(4);
    for (let page = 1; page < 30; page += 1) {
      warm([`https://m/p${page}.mp3`]);
      await settle();
    }
    // 2.5 MB of recordings nobody has asked to hear, and no more.
    expect(asked).toHaveLength(27);
    take('https://m/p1.mp3');
    warm(['https://m/next.mp3']);
    await settle();
    expect(asked.at(-1)).toBe('https://m/next.mp3');
  });

  it('gives up what the page has moved on from, and clears the line when play is pressed', async () => {
    hold = [];
    warm(['https://m/a.mp3', 'https://m/b.mp3', 'https://m/c.mp3']);
    await settle();
    // One at a time: the likeliest has the line to itself.
    expect(asked).toEqual(['https://m/a.mp3']);
    warm(['https://m/b.mp3', 'https://m/d.mp3']);
    await settle();
    expect(asked).toEqual(['https://m/a.mp3', 'https://m/b.mp3']);
    // Another sound is pressed: what was coming gives way, and can be asked for again later.
    expect(take('https://m/z.mp3')).toBe('https://m/z.mp3');
    await settle();
    hold = null;
    warm(['https://m/b.mp3']);
    await settle();
    expect(take('https://m/b.mp3')).toMatch(/^blob:/);
  });

  it('does not keep asking for a file that is not there', async () => {
    warm(['https://m/missing.mp3']);
    await settle();
    warm(['https://m/missing.mp3']);
    await settle();
    expect(asked).toHaveLength(1);
    expect(take('https://m/missing.mp3')).toBe('https://m/missing.mp3');
  });

  it('fetches only the first part of a long recording', async () => {
    warm([{ url: 'https://m/huge.mp3', ahead: 'https://m/huge.mp3?intent=ahead', bytes: 3_000_000 }]);
    await settle();
    expect(ranges).toEqual(['bytes=0-131071']);
    // The address its first part was kept under, so that the player starts from it.
    expect(take({ url: 'https://m/huge.mp3', ahead: 'https://m/huge.mp3?intent=ahead' })).toBe('https://m/huge.mp3?intent=ahead');
    // One whose length is only known from the answer.
    warm(['https://m/huge-too.mp3']);
    await settle();
    expect(ranges).toEqual(['bytes=0-131071', 'bytes=0-131071']);
  });
});

describe('a dua, whose plays are counted', () => {
  const track = { path: 'duas/v1/dua-001/1.mp3', bytes: 160_952 };
  const url = 'https://media-test.fortressofmuslim.org/duas/v1/dua-001/1.mp3';

  it('is fetched early without counting, and counted once each time it is played', async () => {
    warm([duaSound(track)]);
    await settle();
    expect(asked).toEqual([`${url}?intent=ahead`]);
    expect(take(duaSound(track))).toMatch(/^blob:/);
    expect(asked).toEqual([`${url}?intent=ahead`, `${url}?intent=play`]);
    // Heard again from the phone's own copy: as before, that is not another play.
    take(duaSound(track));
    expect(asked).toHaveLength(2);
  });

  it('that was not fetched early is played from its own address, which counts by itself', () => {
    expect(take(duaSound(track))).toBe(url);
    expect(asked).toEqual([]);
  });

  it('that is saved on the phone is not fetched again', async () => {
    vi.stubGlobal('caches', { match: async (address) => (address === url ? new Response('') : undefined) });
    warm([duaSound(track)]);
    await settle();
    expect(asked).toEqual([]);
    expect(take(duaSound(track))).toBe(url);
  });
});

describe('the shared player', () => {
  // An <audio> that says what a real one says, when told to.
  class FakeAudio extends EventTarget {
    static made = [];
    paused = true;
    ended = false;
    attrs = {};
    constructor() { super(); FakeAudio.made.push(this); }
    set src(value) { this.attrs.src = value; this.ended = false; }
    get src() { return this.attrs.src; }
    setAttribute(name, value) { this.attrs[name] = value; }
    getAttribute(name) { return this.attrs[name] ?? null; }
    removeAttribute(name) { delete this.attrs[name]; }
    load() {}
    async play() { this.paused = false; this.say('play'); }
    pause() { if (!this.paused) { this.paused = true; this.say('pause'); } }
    say(type) { this.dispatchEvent(new Event(type)); }
    finish() { this.paused = true; this.ended = true; this.say('ended'); }
  }
  let states;
  let player;
  let audio;
  const failed = vi.fn();
  beforeEach(() => {
    FakeAudio.made = [];
    states = [];
    failed.mockClear();
    vi.stubGlobal('Audio', FakeAudio);
    player = createPlayer({ onState: (key, state, index) => states.push(`${key}:${state}:${index}`), onFail: failed });
    [audio] = FakeAudio.made;
  });

  it('says it is loading the moment it is pressed, then that it is playing', () => {
    player.play('a', 'https://m/a.mp3');
    expect(states).toEqual(['a:loading:0']);
    audio.say('playing');
    audio.finish();
    expect(states).toEqual(['a:loading:0', 'a:playing:0', 'a::0']);
    expect(player.key).toBeNull();
  });

  it('plays a list in order and brings the next while one is heard', async () => {
    player.play('surah', ['https://m/1.mp3', 'https://m/2.mp3']);
    await settle();
    expect(asked).toEqual([]);
    audio.say('playing');
    await settle();
    expect(asked).toEqual(['https://m/2.mp3']);
    audio.finish();
    expect(audio.src).toMatch(/^blob:/);
    expect(player.index).toBe(1);
  });

  it('tries the other source once before giving up', () => {
    player.play('a', 'https://m/a.mp3', { otherSource: (url) => url.replace('//m', '//other') });
    audio.say('error');
    expect(audio.src).toBe('https://other/a.mp3');
    expect(failed).not.toHaveBeenCalled();
    audio.say('error');
    expect(failed).toHaveBeenCalledOnce();
    expect(states.at(-1)).toBe('a::0');
  });

  it('stops when another recitation starts', () => {
    player.play('a', 'https://m/a.mp3');
    audio.say('playing');
    document.dispatchEvent(new CustomEvent('fortress:audio-start', { detail: 'quran' }));
    expect(player.state).toBe('paused');
  });

  it('is not paused by its own change of sound', () => {
    player.play('a', 'https://m/a.mp3');
    audio.say('playing');
    player.play('b', 'https://m/b.mp3');
    audio.say('pause');
    expect(player.state).toBe('loading');
  });

  const media = () => {
    const session = { metadata: null, playbackState: 'none', setActionHandler() {} };
    vi.stubGlobal('navigator', { onLine: true, connection: { effectiveType: '4g' }, mediaSession: session });
    vi.stubGlobal('MediaMetadata', class { constructor(words) { Object.assign(this, words); } });
    return session;
  };
  const about = (title) => ({ title, artwork: () => [] });
  const another = () => document.dispatchEvent(new CustomEvent('fortress:audio-start', { detail: 'quran' }));

  it('pressed while the sound is on its way, plays whichever copy is here first', async () => {
    hold = [];
    warm(['https://m/a.mp3']);
    await settle();
    player.play('a', 'https://m/a.mp3');
    expect(audio.src).toBe('https://m/a.mp3');
    hold.forEach((go) => go());
    await settle();
    expect(audio.src).toMatch(/^blob:/);
    expect(audio.paused).toBe(false);
    expect(asked).toEqual(['https://m/a.mp3']);
  });

  it('leaves a sound alone once it is heard, or stopped, and frees the line', async () => {
    for (const then of [() => audio.say('playing'), () => player.stop()]) {
      forget();
      hold = [];
      warm(['https://m/a.mp3']);
      await settle();
      player.play('a', 'https://m/a.mp3');
      then();
      const { src } = audio;
      hold.forEach((go) => go());
      await settle();
      expect(audio.src).toBe(src);
    }
  });

  it('leaves the lock screen to whichever player started last', () => {
    const session = media();
    player.play('a', 'https://m/a.mp3', { about: about('A dua') });
    audio.say('playing');
    expect(session.metadata.title).toBe('A dua');
    another();
    session.metadata = { title: 'Al-Ikhlas' };
    session.playbackState = 'playing';
    audio.say('pause');
    player.stop();
    expect(session).toMatchObject({ metadata: { title: 'Al-Ikhlas' }, playbackState: 'playing' });
  });

  it('says its own words again when it is resumed', () => {
    const session = media();
    player.play('a', 'https://m/a.mp3', { about: about('A dua') });
    another();
    session.metadata = { title: 'Al-Ikhlas' };
    player.resume();
    expect(session.metadata.title).toBe('A dua');
  });

  it('gives up on a sound that never answers, and says so', () => {
    vi.useFakeTimers();
    player.play('a', 'https://m/a.mp3', { otherSource: (url) => url.replace('//m', '//other') });
    vi.advanceTimersByTime(31_000);
    expect(audio.src).toBe('https://other/a.mp3');
    vi.advanceTimersByTime(31_000);
    expect(failed).toHaveBeenCalledOnce();
    player.play('b', 'https://m/b.mp3');
    audio.say('playing');
    vi.advanceTimersByTime(60_000);
    expect(failed).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
