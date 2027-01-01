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
