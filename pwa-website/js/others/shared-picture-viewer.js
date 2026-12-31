// Opens a picture to the whole screen, growing out of the place it was tapped, and puts it back
// there when it is closed. Shared by the Others features: import it from a feature module, never
// from the app shell, so nobody downloads it before they open one.
//
//   import { openPicture } from './shared-picture-viewer.js';
//   await openPicture({ from: img, src, full, alt, caption });     resolves once it is closed
//
//   from     the <img> that was tapped: the picture grows out of it and shrinks back into it
//   src      the picture already on screen (defaults to from.src)
//   full     a sharper version, an SVG ideally; swapped in when it has loaded
//   caption  one line of plain text under the picture, optional
//
// Pinch, double tap or the mouse wheel zooms, a drag moves a zoomed picture, a swipe down closes it.
// So do Escape, the close button and the phone's Back button, which returns to the same screen.
//
// For that Back, the picture has a history entry of its own, and the app hears of it as a move to
// the address it is already at. A feature that starts afresh when its route changes has to let that
// one pass:  onRoute(route) { if (pictureTookBack()) return; ... }

const STYLE = `
.pv { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: transparent; color: #f7f3ea; touch-action: none; overscroll-behavior: contain; }
.pv::backdrop { background: transparent; }
.pv-shade { position: absolute; inset: 0; background: #05090d; opacity: 0; transition: opacity 260ms ease; }
.pv.is-open .pv-shade { opacity: 0.96; }
.pv-picture { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; border-radius: 0.9rem; user-select: none; -webkit-user-drag: none; cursor: zoom-in; }
.pv.is-zoomed .pv-picture { cursor: grab; border-radius: 0; }
.pv.is-moving .pv-picture { transition: transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1), border-radius 300ms ease; }
.pv-close { position: absolute; top: max(0.75rem, env(safe-area-inset-top)); right: 0.75rem; display: grid; place-items: center; width: 2.9rem; height: 2.9rem; border: 1px solid rgba(255, 255, 255, 0.28); border-radius: 50%; color: #fff; background: rgba(5, 9, 13, 0.62); }
.pv-close svg { width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.pv-close:focus-visible { outline: 3px solid #b7dcf5; outline-offset: 3px; }
.pv-foot { position: absolute; inset: auto 0 max(1.1rem, env(safe-area-inset-bottom)); display: grid; gap: 0.3rem; justify-items: center; padding: 0 1.25rem; text-align: center; font-size: 0.86rem; line-height: 1.4; color: rgba(247, 243, 234, 0.82); pointer-events: none; }
.pv-close, .pv-foot { opacity: 0; transition: opacity 200ms ease; }
.pv.is-open .pv-close, .pv.is-open:not(.is-zoomed) .pv-foot { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .pv.is-moving .pv-picture { transition: none; } .pv-shade, .pv-close, .pv-foot { transition-duration: 1ms; } }
`;

const MOST_ZOOM = 5;
const DOUBLE_TAP_ZOOM = 2.6;
let openNow = null;
let ownsBack = false;
let opened = 0;

/** True while a picture is open, and for the Back that closes it. */
export const pictureTookBack = () => ownsBack;

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** Where the picture rests when it fills the screen: whole, centred, clear of the edges. */
export function fitRect(screenWidth, screenHeight, ratio, margin = 12) {
  const width = Math.min(screenWidth - margin * 2, (screenHeight - margin * 2) * ratio);
  const height = width / ratio;
  return { left: (screenWidth - width) / 2, top: (screenHeight - height) / 2, width, height };
}

/** Keeps a zoomed picture from being dragged off the screen; a side with room to spare is centred. */
export function keepInside(offset, size, screen) {
  return size <= screen ? (screen - size) / 2 : clamp(offset, screen - size, 0);
}

// Without the scrollbar of the page underneath, which innerWidth would count.
const screenWidth = () => document.documentElement.clientWidth || innerWidth;

export function openPicture({ from = null, src = from?.currentSrc || from?.src, full = '', alt = from?.alt ?? '', caption = '' } = {}) {
  if (openNow) return openNow;
  openNow = new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'pv';
    dialog.setAttribute('aria-label', alt || 'Picture');
    dialog.innerHTML = `<style>${STYLE}</style><div class="pv-shade"></div><img class="pv-picture" draggable="false">
      <div class="pv-foot"></div>
      <button class="pv-close" type="button" aria-label="Close picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    const picture = dialog.querySelector('.pv-picture');
    const foot = dialog.querySelector('.pv-foot');
    const shade = dialog.querySelector('.pv-shade');
    picture.alt = alt;
    picture.src = src;
    foot.textContent = caption;
    foot.hidden = !caption;
    document.body.append(dialog);

    const ratio = (from?.naturalWidth || 1) / (from?.naturalHeight || 1);
    let rest = fitRect(screenWidth(), innerHeight, ratio);
    let view = { x: rest.left, y: rest.top, scale: 1 };
    let closing = false;
    opened += 1;
    const turn = opened;

    const layout = () => {
      picture.style.width = `${rest.width}px`;
      picture.style.height = `${rest.height}px`;
    };
    const draw = () => {
      picture.style.transform = `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`;
      dialog.classList.toggle('is-zoomed', view.scale > 1.01);
    };
    const settle = () => {
      dialog.classList.add('is-moving');
      view.scale = clamp(view.scale, 1, MOST_ZOOM);
      view.x = keepInside(view.x, rest.width * view.scale, screenWidth());
      view.y = keepInside(view.y, rest.height * view.scale, innerHeight);
      shade.style.opacity = '';
      draw();
    };
    const zoomAt = (x, y, scale) => {
      const next = clamp(scale, 0.8, MOST_ZOOM);
      view.x = x - ((x - view.x) / view.scale) * next;
      view.y = y - ((y - view.y) / view.scale) * next;
      view.scale = next;
    };
    /** The thumbnail's place on screen. It may be cropped, so the picture is laid over its middle. */
    const thumbView = () => {
      const box = from?.isConnected ? from.getBoundingClientRect() : null;
      if (!box?.width || box.bottom < 0 || box.top > innerHeight) return null;
      const scale = Math.max(box.width / rest.width, box.height / rest.height);
      return { x: box.left + (box.width - rest.width * scale) / 2, y: box.top + (box.height - rest.height * scale) / 2, scale, box };
    };
    const crop = (thumb) => {
      const across = (rest.width - thumb.box.width / thumb.scale) / 2;
      const down = (rest.height - thumb.box.height / thumb.scale) / 2;
      return `inset(${Math.max(0, down)}px ${Math.max(0, across)}px round ${12 / thumb.scale}px)`;
    };
    const ease = { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
    const place = (v) => `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.scale})`;

    // ---- Closing ------------------------------------------------------------------------------
    const finish = () => {
      if (from) from.style.visibility = '';
      dialog.close();
      dialog.remove();
      removeEventListener('resize', onResize);
      openNow = null;
      (from?.closest('button') ?? from)?.focus?.({ preventScroll: true });
      resolve();
    };
    const close = ({ byBack = false } = {}) => {
      if (closing) return;
      closing = true;
      if (!byBack) history.back();
      dialog.classList.remove('is-open', 'is-moving');
      shade.style.opacity = '';
      const thumb = thumbView();
      if (reduced() || !picture.animate) return finish();
      const animation = thumb
        ? picture.animate([{ transform: place(view), clipPath: 'inset(0 round 14px)' }, { transform: place(thumb), clipPath: crop(thumb) }], { ...ease, fill: 'forwards' })
        : picture.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      animation.onfinish = finish;
      return undefined;
    };
    // The entry added below is what the phone's Back button uses up. This stays until that Back has
    // arrived, which can be after the picture has gone, and a moment longer for the app's own
    // listener: on the window, the one added first runs first.
    const onBack = () => {
      removeEventListener('popstate', onBack);
      setTimeout(() => { if (turn === opened) ownsBack = false; }, 80);
      if (!closing) close({ byBack: true });
    };
    const onResize = () => {
      rest = fitRect(screenWidth(), innerHeight, ratio);
      view = { x: rest.left, y: rest.top, scale: 1 };
      layout();
      draw();
    };

    // ---- Touch, mouse and keyboard --------------------------------------------------------------
    const fingers = new Map();
    let pinch = null;
    let drag = null;
    let lastTap = 0;
    dialog.addEventListener('pointerdown', (event) => {
      if (event.target.closest('.pv-close') || closing) return;
      dialog.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      dialog.classList.remove('is-moving');
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale: view.scale };
        drag = null;
      } else if (fingers.size === 1) {
        drag = { x: event.clientX, y: event.clientY, fromX: view.x, fromY: view.y, at: event.timeStamp, moved: false, onPicture: event.target === picture };
      }
    });
    dialog.addEventListener('pointermove', (event) => {
      if (!fingers.has(event.pointerId) || closing) return;
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && fingers.size >= 2) {
        const [a, b] = [...fingers.values()];
        zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.scale * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.distance));
        draw();
      } else if (drag) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (Math.hypot(dx, dy) > 8) drag.moved = true;
        if (!drag.moved) return;
        if (view.scale > 1.01) {
          view.x = drag.fromX + dx;
          view.y = drag.fromY + dy;
        } else {
          // Not zoomed: only a downward pull does anything, and the shade lifts as it goes.
          view.x = drag.fromX + dx * 0.4;
          view.y = drag.fromY + Math.max(0, dy);
          shade.style.opacity = String(0.96 * (1 - clamp(dy / (innerHeight * 0.7), 0, 0.7)));
        }
        draw();
      }
    });
    const release = (event) => {
      if (!fingers.delete(event.pointerId) || closing) return;
      if (pinch) {
        if (fingers.size < 2) {
          pinch = null;
          fingers.clear();
          settle();
        }
        return;
      }
      if (!drag) return;
      const { moved, at, onPicture, y } = drag;
      drag = null;
      const pulled = event.clientY - y;
      if (moved && view.scale <= 1.01 && (pulled > innerHeight * 0.16 || (pulled > 40 && pulled / (event.timeStamp - at) > 0.5))) {
        close();
        return;
      }
      if (!moved && event.type === 'pointerup') {
        if (!onPicture) {
          close();
          return;
        }
        if (event.timeStamp - lastTap < 320) {
          lastTap = 0;
          if (view.scale > 1.01) view = { x: rest.left, y: rest.top, scale: 1 };
          else zoomAt(event.clientX, event.clientY, DOUBLE_TAP_ZOOM);
        } else lastTap = event.timeStamp;
      }
      settle();
    };
    dialog.addEventListener('pointerup', release);
    dialog.addEventListener('pointercancel', release);
    dialog.addEventListener('wheel', (event) => {
      event.preventDefault();
      dialog.classList.remove('is-moving');
      zoomAt(event.clientX, event.clientY, view.scale * Math.exp(-event.deltaY * 0.0022));
      view.scale = Math.max(1, view.scale);
      view.x = keepInside(view.x, rest.width * view.scale, screenWidth());
      view.y = keepInside(view.y, rest.height * view.scale, innerHeight);
      draw();
    }, { passive: false });
    dialog.addEventListener('keydown', (event) => {
      const step = { '+': 1.4, '=': 1.4, '-': 1 / 1.4 }[event.key];
      // Kept from the page underneath, whose own keys answer questions.
      event.stopPropagation();
      if (!step) return;
      zoomAt(screenWidth() / 2, innerHeight / 2, view.scale * step);
      settle();
    });
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close();
    });
    dialog.querySelector('.pv-close').addEventListener('click', () => close());

    // ---- Opening --------------------------------------------------------------------------------
    history.pushState({ ...(history.state ?? {}), picture: true }, '', location.href);
    addEventListener('popstate', onBack);
    ownsBack = true;
    addEventListener('resize', onResize);
    layout();
    draw();
    const thumb = thumbView();
    dialog.showModal();
    dialog.querySelector('.pv-close').focus({ preventScroll: true });
    requestAnimationFrame(() => dialog.classList.add('is-open'));
    if (thumb && !reduced() && picture.animate) {
      from.style.visibility = 'hidden';
      picture.animate([{ transform: place(thumb), clipPath: crop(thumb) }, { transform: place(view), clipPath: 'inset(0 round 14px)' }], ease);
    }
    if (full && full !== src) {
      const sharp = new Image();
      sharp.src = full;
      (sharp.decode?.() ?? Promise.resolve()).then(() => { if (!closing) picture.src = full; }).catch(() => {});
    }
  });
  return openNow;
}
