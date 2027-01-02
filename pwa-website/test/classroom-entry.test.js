import { expect, it, vi } from 'vitest';
import { mount } from '../js/others/classroom.js';

it('explains a short code and lets a pupil correct it in place', async () => {
  const root = document.createElement('div');
  document.body.append(root);
  const controller = new AbortController();
  try {
    await mount(root, { setTitle: vi.fn(), signal: controller.signal });
    const input = root.querySelector('input');
    const message = root.querySelector('#code-help');
    input.value = '123';
    root.querySelector('button').click();
    expect(message.hidden).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('123');
    input.value = '123 456';
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('123456');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(message.hidden).toBe(true);
  } finally {
    controller.abort();
    root.remove();
  }
});
