import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { bindPressFeedback } from '../js/utils.js';

beforeAll(bindPressFeedback);
afterEach(() => {
  window.dispatchEvent(new Event('blur'));
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function pointer(target, type, options = {}) {
  const event = new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 1, button: 0, isPrimary: true, ...options,
  });
  target.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
}

it('paints just the nearest action on dynamic rows and clears it after release', () => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div role="button"><button><span>Save</span></button></div>';
  const icon = document.querySelector('span');
  pointer(icon, 'pointerdown');
  expect(document.querySelectorAll('[data-press]')).toHaveLength(1);
  expect(icon.parentElement.dataset.press).toBe('down');
  pointer(icon, 'pointerup');
  expect(icon.parentElement.dataset.press).toBe('release');
  vi.advanceTimersByTime(160);
  expect(document.querySelector('[data-press]')).toBeNull();
});

it('cancels a swipe before the next paint and skips disabled controls', () => {
  vi.useFakeTimers();
  const button = document.body.appendChild(document.createElement('button'));
  pointer(button, 'pointerdown', { pointerType: 'touch' });
  pointer(button, 'pointermove', { clientY: 30 });
  vi.advanceTimersByTime(40);
  expect(button.dataset.press).toBeUndefined();
  button.disabled = true;
  pointer(button, 'pointerdown');
  expect(button.dataset.press).toBeUndefined();
});

it('clears feedback immediately on pointer cancellation or reduced-motion release', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const link = document.body.appendChild(document.createElement('a'));
  link.href = '#';
  for (const type of ['pointercancel', 'pointerup']) {
    pointer(link, 'pointerdown');
    expect(link.dataset.press).toBe('down');
    pointer(link, type);
    expect(link.dataset.press).toBeUndefined();
  }
});
