import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// js/splash.js covers the page before its first paint and must never be in the way of the app:
// it plays once per tab on the home address, steps aside for deep links, shortcuts, reduced motion
// and still artwork, and always takes itself away.
const SCRIPT = readFileSync(resolve(process.cwd(), 'js/splash.js'), 'utf8');
const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

function run(url) {
  window.happyDOM.setURL(url);
  // eslint-disable-next-line no-new-func -- run the shipped file, not a copy of it
  new Function(SCRIPT)();
  return document.querySelector('.fs-splash');
}

beforeEach(() => {
  vi.useFakeTimers();
  // happy-dom calls itself an automated browser, which the splash stays away from; act as a person.
  vi.spyOn(navigator, 'webdriver', 'get').mockReturnValue(false);
  sessionStorage.clear();
  localStorage.clear();
  document.head.innerHTML = '<meta name="theme-color" content="#071827">';
  document.body.innerHTML = '<main id="app"></main>';
});

afterEach(() => {
  window.fortressSplash?.finish();
  delete window.fortressSplash;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('opening animation', () => {
  it('is loaded at the top of <body>, before the app can paint', () => {
    const body = HTML.slice(HTML.indexOf('<body>'));
    expect(body.indexOf('js/splash.js?v=')).toBeGreaterThan(-1);
    expect(body.indexOf('js/splash.js?v=')).toBeLessThan(body.indexOf('id="bootFallback"'));
  });

  it('covers the home page, tints the browser bar, then takes itself away', () => {
    const cover = run('https://fortressofmuslim.org/');
    expect(cover).not.toBeNull();
    expect(cover.getAttribute('aria-hidden')).toBe('true');
    expect(document.body.firstElementChild).toBe(cover);
    expect(document.querySelector('meta[name="theme-color"]').getAttribute('content')).toBe('#113f45');
    vi.advanceTimersByTime(2500);
    expect(document.querySelector('.fs-splash')).toBeNull();
    expect(document.querySelector('meta[name="theme-color"]').getAttribute('content')).toBe('#071827');
  });

  it('plays once per tab', () => {
    expect(run('https://fortressofmuslim.org/')).not.toBeNull();
    window.fortressSplash.finish();
    expect(run('https://fortressofmuslim.org/')).toBeNull();
  });

  it('stays out of the way of deep links, shortcuts and older adhkar links', () => {
    expect(run('https://fortressofmuslim.org/quran/2/255')).toBeNull();
    expect(run('https://fortressofmuslim.org/?screen=quran')).toBeNull();
    expect(run('https://fortressofmuslim.org/?adhkar=morning')).toBeNull();
  });

  it('stays away from automated browsers, so test runs and screenshots see the app', () => {
    vi.spyOn(navigator, 'webdriver', 'get').mockReturnValue(true);
    expect(run('https://fortressofmuslim.org/')).toBeNull();
  });

  it('respects still artwork and reduced motion', () => {
    localStorage.setItem('artMotion', 'still');
    expect(run('https://fortressofmuslim.org/')).toBeNull();
    localStorage.clear();
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    expect(run('https://fortressofmuslim.org/')).toBeNull();
  });

  it('can be skipped with a tap or a key', () => {
    run('https://fortressofmuslim.org/');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(document.querySelector('.fs-splash').classList.contains('fs-skip')).toBe(true);
    vi.advanceTimersByTime(400);
    expect(document.querySelector('.fs-splash')).toBeNull();
  });

  it('plays anyway with ?splash, for checking it', () => {
    sessionStorage.setItem('fortressSplashSeen', '1');
    expect(run('https://fortressofmuslim.org/?splash')).not.toBeNull();
  });

  it('is in the offline cache', () => {
    expect(readFileSync(resolve(process.cwd(), 'sw.js'), 'utf8')).toContain('./js/splash.js?v=${APP_VERSION}');
  });
});
