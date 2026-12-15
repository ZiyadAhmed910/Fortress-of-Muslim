/*
 * The opening animation, the same one the Android app plays on launch: the gold crescent turns in,
 * the dome rises, the star lights, then a ring and eight stars open out, the mark lifts, the name
 * comes in, and the whole layer fades up and away. About 2.4 seconds; a tap, click or key skips it.
 *
 * It is an experiment, kept in this one file so it can be switched off or taken out cleanly:
 *   - to switch it off, set ENABLED below to false;
 *   - to remove it, delete this file and its <script> tag at the top of <body> in index.html
 *     (and its line in sw.js and test/splash.test.js).
 *
 * It is a classic script loaded at the top of <body>, not a module, because modules run only after
 * the page has painted: the cover has to be in place before the first frame or the home screen
 * would flash under it. Nothing here waits on the app, and the app never waits on this. The app
 * loads underneath while it plays, and any error just removes the cover.
 *
 * It plays once per visit (per tab), on the home address only. It stays out of the way for
 * - anyone who asked their system for reduced motion, or chose still artwork in Settings;
 * - deep links (a surah, a dua, a hadith), home-screen shortcuts and reminder notifications,
 *   which open straight onto what was asked for, as in the Android app;
 * - tabs opened in the background, and automated browsers (test runs, screenshot tools).
 * Adding ?splash to the address plays it anyway, for checking it.
 */
(function () {
  'use strict';

  var ENABLED = true;
  var SEEN_KEY = 'fortressSplashSeen';
  var TOTAL_MS = 2420;
  var EXIT_MS = 340;
  var SPLASH_COLOUR = '#113f45';

  function shouldPlay() {
    if (!ENABLED) return false;
    var params = new URLSearchParams(location.search);
    var forced = params.has('splash');
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      if (localStorage.getItem('artMotion') === 'still') return false;
    } catch (error) { /* storage blocked: carry on */ }
    if (forced) return true;
    if (navigator.webdriver) return false;
    if (document.visibilityState === 'hidden') return false;
    var path = location.pathname.replace(/\/+$/, '');
    if (path !== '' && path !== '/index.html') return false;
    if (params.has('screen') || params.has('adhkar')) return false;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return false;
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch (error) { /* storage blocked: play, once per load */ }
    return true;
  }

  // icons/logo.svg's three shapes with the logo's gold gradient, in its 128-unit box.
  var GRADIENT_STOPS = '<stop offset="0" stop-color="#fff0c5"/><stop offset=".45" stop-color="#e7c581"/><stop offset="1" stop-color="#bd8c4e"/>';
  function gradient(id, x1, y1, x2, y2) {
    return '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1
      + '" x2="' + x2 + '" y2="' + y2 + '">' + GRADIENT_STOPS + '</linearGradient>';
  }
  var GLYPH = '<svg class="fs-glyph" viewBox="0 0 128 128" aria-hidden="true" focusable="false"><defs>'
    + gradient('fs-g1', 32.2, 17, 85, 109) + gradient('fs-g2', 68.9, 44, 84.5, 74) + gradient('fs-g3', 87, 24, 99, 44)
    + '</defs>'
    + '<g class="fs-crescent"><path fill="url(#fs-g1)" d="M64.26 17.06A45 45 0 1 0 106.94 59.74A40 40 0 1 1 64.26 17.06Z"/></g>'
    + '<g class="fs-dome"><path fill="url(#fs-g2)" d="M65 74V63C65 53 74 50 78 44C82 50 91 53 91 63V74H84V63C84 59 80 57 78 55C76 57 72 59 72 63V74Z"/></g>'
    + '<g class="fs-star"><path fill="url(#fs-g3)" d="M94 24L97 31 104 34 97 37 94 44 91 37 84 34 91 31Z"/></g>'
    + '</svg>';

  // The dua cards' eight-point star (two squares, one turned 45 degrees), as one outline.
  function starPath() {
    var points = [];
    for (var i = 0; i < 16; i += 1) {
      var a = (i * Math.PI) / 8;
      var r = i % 2 === 0 ? 50 : 50 * 0.7654;
      points.push((50 + r * Math.cos(a)).toFixed(2) + ' ' + (50 + r * Math.sin(a)).toFixed(2));
    }
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path fill="#e7c581" d="M' + points.join('L') + 'Z"/></svg>';
  }

  // Timings in ms from the start, matching the app: its splash-screen part (0-900ms) and then its
  // intro, which starts here at 600ms so the two overlap a little.
  var FOSI = 'cubic-bezier(.4,0,.2,1)';
  var DECEL = 'cubic-bezier(.215,.61,.355,1)';
  var OVERSHOOT = 'cubic-bezier(.34,1.56,.64,1)';
  var EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
  var CSS = ''
    + '.fs-splash{position:fixed;inset:0;z-index:9998;overflow:hidden;background:' + SPLASH_COLOUR + ';'
    + 'cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;'
    + 'animation:fs-exit ' + EXIT_MS + 'ms ' + FOSI + ' ' + (TOTAL_MS - EXIT_MS) + 'ms both}'
    // A skip swaps in a second, identical fade, because restyling the first would not restart it.
    + '.fs-splash.fs-skip{animation:fs-exit-now ' + EXIT_MS + 'ms ' + FOSI + ' both}'
    + '.fs-splash *{box-sizing:border-box}'
    + '.fs-bg{position:absolute;inset:0;background:radial-gradient(circle 70vmax at 50% 50%,#245d60 0%,#113f45 50%,#092c35 100%);'
    + 'animation:fs-fade-in 500ms linear 600ms both}'
    + '.fs-centre{position:absolute;left:50%;top:50%;width:0;height:0;animation:fs-lift 450ms ' + FOSI + ' 1200ms both}'
    + '.fs-centre>*{position:absolute;left:0;top:0}'
    + '.fs-glow{width:300px;height:300px;margin:-150px 0 0 -150px;border-radius:50%;'
    + 'background:radial-gradient(closest-side,rgba(231,197,129,.42),rgba(231,197,129,0));'
    + 'animation:fs-glow 1100ms linear 600ms both}'
    + '.fs-ring{width:140px;height:140px;border:3px solid rgba(255,240,197,.55);border-radius:50%;'
    + 'transform:translate(-50%,-50%);animation:fs-ring 820ms ' + EASE_OUT + ' 680ms both}'
    + '.fs-star-burst{width:0;height:0;animation:fs-burst 1000ms ' + EASE_OUT + ' 750ms both}'
    + '.fs-star-burst svg{position:absolute;display:block;width:var(--fs-size);height:var(--fs-size);'
    + 'margin:calc(var(--fs-size) / -2) 0 0 calc(var(--fs-size) / -2);animation:fs-twinkle 1000ms linear 750ms both}'
    + '.fs-glyph{display:block;width:158.4px;height:158.4px;margin:-79.2px 0 0 -79.2px;overflow:visible;'
    + 'animation:fs-shrink 450ms ' + FOSI + ' 1200ms both}'
    + '.fs-glyph g{transform-box:view-box}'
    + '.fs-crescent{transform-origin:63px 63px;animation:fs-turn-in 600ms ' + DECEL + ' both,fs-grow-from-40 600ms ' + OVERSHOOT + ' both,fs-fade-in 300ms ' + FOSI + ' both}'
    + '.fs-dome{animation:fs-rise 450ms ' + DECEL + ' 250ms both,fs-fade-in 350ms ' + FOSI + ' 250ms both}'
    + '.fs-star{transform-origin:94px 34px;animation:fs-spin-in 450ms ' + DECEL + ' 450ms both,fs-grow-from-0 450ms ' + OVERSHOOT + ' 450ms both,fs-fade-in 250ms ' + FOSI + ' 450ms both}'
    + '.fs-words{position:absolute;left:0;right:0;top:50%;margin-top:92px;padding:0 1rem;text-align:center;'
    + 'transform:translateY(-50%);animation:fs-words 460ms ' + FOSI + ' 1320ms both}'
    + '.fs-name{margin:0;color:#fff0c5;font:700 26px/1.2 Arial,Helvetica,sans-serif;letter-spacing:.3px}'
    + '.fs-arabic{margin:6px 0 0;color:#e7c581;font:22px/1.4 "Traditional Arabic","Scheherazade New","Noto Naskh Arabic",serif}'
    + '@keyframes fs-exit{from{opacity:1;transform:none}to{opacity:0;transform:scale(1.08)}}'
    + '@keyframes fs-exit-now{from{opacity:1;transform:none}to{opacity:0;transform:scale(1.08)}}'
    + '@keyframes fs-fade-in{from{opacity:0}to{opacity:1}}'
    + '@keyframes fs-lift{from{transform:translateY(0)}to{transform:translateY(-52px)}}'
    + '@keyframes fs-shrink{from{transform:none}to{transform:scale(.82)}}'
    + '@keyframes fs-glow{0%{opacity:0}41%{opacity:1}100%{opacity:.45}}'
    + '@keyframes fs-ring{from{width:140px;height:140px;border-width:3px;opacity:1}to{width:600px;height:600px;border-width:.5px;opacity:0}}'
    + '@keyframes fs-burst{from{transform:rotate(0)}to{transform:rotate(34.4deg)}}'
    + '@keyframes fs-twinkle{0%{opacity:0}6%{opacity:.9}20%{opacity:.55}45%{opacity:.18}100%{opacity:0}}'
    + '@keyframes fs-turn-in{from{rotate:-40deg}to{rotate:0deg}}'
    + '@keyframes fs-grow-from-40{from{scale:.4}to{scale:1}}'
    + '@keyframes fs-grow-from-0{from{scale:0}to{scale:1}}'
    + '@keyframes fs-spin-in{from{rotate:-90deg}to{rotate:0deg}}'
    + '@keyframes fs-rise{from{translate:0 14px}to{translate:0 0}}'
    + '@keyframes fs-words{from{opacity:0;transform:translateY(calc(-50% + 14px))}to{opacity:1;transform:translateY(-50%)}}';

  // Eight stars, one every 45 degrees. Each arm carries its star out from 64px to 214px, spinning it
  // 90 degrees, while the whole burst turns a further 34 degrees, as in the app.
  function starsMarkup() {
    var star = starPath();
    var html = '';
    for (var i = 0; i < 8; i += 1) {
      var angle = i * 45 - 90;
      var size = (i % 2 === 0 ? 9 : 6) * 2 * 1.414;
      html += '<div class="fs-star-burst" style="rotate:' + angle + 'deg">'
        + '<div class="fs-star-arm" style="--fs-size:' + size.toFixed(1) + 'px">' + star + '</div></div>';
    }
    return html;
  }
  var STAR_ARM_CSS = '.fs-star-arm{position:absolute;left:0;top:0;'
    + 'animation:fs-arm 1000ms ' + EASE_OUT + ' 750ms both}'
    + '@keyframes fs-arm{from{transform:translateX(64px) rotate(0)}to{transform:translateX(214px) rotate(90deg)}}';

  function play() {
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    var themeBefore = themeMeta && themeMeta.getAttribute('content');
    var style = document.createElement('style');
    style.textContent = CSS + STAR_ARM_CSS;
    var cover = document.createElement('div');
    cover.className = 'fs-splash';
    cover.setAttribute('aria-hidden', 'true');
    cover.innerHTML = '<div class="fs-bg"></div><div class="fs-centre"><div class="fs-glow"></div>'
      + '<div class="fs-ring"></div>' + starsMarkup() + GLYPH + '</div>'
      + '<div class="fs-words"><p class="fs-name">Fortress of Muslim</p>'
      + '<p class="fs-arabic" lang="ar" dir="rtl">حصن المسلم</p></div>';

    var timers = [];
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', skip, true);
      if (cover.parentNode) cover.parentNode.removeChild(cover);
      if (style.parentNode) style.parentNode.removeChild(style);
      if (themeMeta && themeMeta.getAttribute('content') === SPLASH_COLOUR) {
        themeMeta.setAttribute('content', themeBefore || '');
      }
    }
    function skip() {
      if (done || cover.classList.contains('fs-skip')) return;
      cover.classList.add('fs-skip');
      timers.forEach(clearTimeout);
      timers = [setTimeout(finish, EXIT_MS + 20)];
    }

    document.head.appendChild(style);
    document.body.insertBefore(cover, document.body.firstChild);
    if (themeMeta) themeMeta.setAttribute('content', SPLASH_COLOUR);
    cover.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip, true);
    // Removed on a timer rather than on animationend, which a backgrounded tab may never fire.
    timers.push(setTimeout(finish, TOTAL_MS + 20));
    window.fortressSplash = { skip: skip, finish: finish };
  }

  try {
    if (shouldPlay()) play();
  } catch (error) {
    // The animation is decoration: if anything here fails, take the cover away and let the app be.
    var leftover = document.querySelector('.fs-splash');
    if (leftover && leftover.parentNode) leftover.parentNode.removeChild(leftover);
  }
}());
