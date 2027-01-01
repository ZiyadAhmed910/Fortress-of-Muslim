import { els } from './dom.js';

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[char]));
}

export function toast(message) {
  raise(els.toast);
  els.toast.textContent = message;
  els.toast.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => els.toast.classList.remove('visible'), Math.max(2100, message.length * 45));
}

// Settings is a dialog, which the browser draws above everything else on the page, a message about the
// setting just pressed included. A popover is drawn there too, and above whatever opened before it.
function raise(element) {
  if (!element.showPopover) return;
  element.popover = 'manual';
  if (element.matches(':popover-open')) element.hidePopover();
  element.showPopover();
}

/**
 * Whether this copy of the app belongs to the test environment, and so should talk to the test API
 * and the test media host. The test site itself, a local preview, and the Cloudflare preview address
 * of the test deployment (fortress-pwa-test.<account>.workers.dev). Anything else is production.
 */
export function isTestHost(hostname = window.location.hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1'
    || hostname.startsWith('test.') || hostname.startsWith('fortress-pwa-test.');
}

// Keep the writing style on test hosts only pending permission from QuranWBW.
const INDOPAK_IN_PRODUCTION = false;
export const indopakEnabled = () => INDOPAK_IN_PRODUCTION || isTestHost();

export function isLocalPreview() {
  return ['127.0.0.1', 'localhost'].includes(window.location.hostname);
}

// Only the nearest control reacts (a star inside a row, for example). Leave
// activation and scrolling to the browser, including native keyboard clicks.
export function bindPressFeedback() {
  const targets = [
    'button', 'a[href]', 'summary', '[role="button"]', '[role="tab"]', '.tjg-ayah', '.ayah',
    'label:has(input:is([type=checkbox], [type=radio]))', 'label[for]', 'select',
    'input:is([type=button], [type=submit], [type=checkbox], [type=radio])',
  ].join(', ');
  let press;
  const timers = new WeakMap();
  function end(cancel) {
    if (!press) return;
    const { node, frame } = press;
    press = null;
    cancelAnimationFrame(frame);
    if (cancel || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      delete node.dataset.press;
      return;
    }
    node.dataset.press = 'release';
    timers.set(node, setTimeout(() => {
      delete node.dataset.press;
      timers.delete(node);
    }, 160));
  }
  const capture = { capture: true, passive: true };
  document.addEventListener('pointerdown', (event) => {
    end(true);
    if (!event.isPrimary || event.button !== 0) return;
    let node = event.target.closest(targets);
    if (!node || node.matches(':disabled, [aria-disabled="true"]')) return;
    if (node.matches('input')) node = node.closest('label') || node;
    if (node.matches('label') && node.control?.disabled) return;
    if (node.matches('.qz-ages label')) node = node.querySelector('span');
    clearTimeout(timers.get(node));
    const show = () => { node.dataset.press = 'down'; };
    press = { node, id: event.pointerId, x: event.clientX, y: event.clientY };
    // Coalesce touch movement before paint. A quick tap still gets its
    // release animation even when pointerup arrives in the first frame.
    if (event.pointerType === 'touch') press.frame = requestAnimationFrame(show);
    else show();
  }, capture);
  document.addEventListener('pointermove', (event) => {
    if (press && press.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 7) end(true);
  }, capture);
  document.addEventListener('pointerup', (event) => {
    if (!press || press.id !== event.pointerId) return;
    const { node } = press;
    if (node.dataset.press !== 'down') {
      node.dataset.press = 'down';
      node.getBoundingClientRect();
    }
    end(false);
  }, capture);
  window.addEventListener('pointercancel', () => end(true), capture);
  window.addEventListener('scroll', () => end(true), capture);
  window.addEventListener('blur', () => end(true));
}
