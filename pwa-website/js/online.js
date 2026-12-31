import { isTestHost } from './utils.js';

export function apiBaseUrl() {
  return isTestHost()
    ? 'https://api-test.fortressofmuslim.org'
    : 'https://api.fortressofmuslim.org';
}

export async function apiRequest(path, options = {}) {
  if (!navigator.onLine) throw new Error('This section needs an internet connection.');
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...options,
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    signal: options.signal || AbortSignal.timeout(20_000),
    cache: 'no-store',
  }).catch((error) => {
    // Stopped by whoever asked, and nobody is waiting for it. Anything else is said in words, not the browser's.
    if (error.name === 'AbortError') throw error;
    throw new Error('This could not be reached just now. Please try again in a moment.');
  });
  let body;
  try { body = await response.json(); } catch { body = null; }
  if (!response.ok) throw new Error(body?.error?.message || `Fortress API returned ${response.status}.`);
  return body;
}
