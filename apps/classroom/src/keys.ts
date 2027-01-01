// A classroom has three keys, each worked out from the one before and none leading back:
//
//   host key  kept in the teacher's browser; runs the game
//   view key  in the big screen's address (and so in a PowerPoint file); can watch, nothing else
//   room id   which Durable Object it is; what a student's phone gets for a correct code
//
// So the server stores no keys and there are no accounts, the big screen's address is the same every
// lesson, and a student who looks closely at their own phone cannot open either of the others.

export const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

export const HOST_KEY = /^[0-9a-f]{40}$/;
export const SHORT_KEY = /^[a-z2-9]{20}$/;

export function newHostKey(): string {
  return [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function derive(label: string, key: string): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fortress-classroom:${label}:${key}`)));
  return [...hash.slice(0, 20)].map((b) => ALPHABET[b % 32]).join('');
}

export const viewKeyOf = (hostKey: string) => derive('view', hostKey);
export const roomIdOf = (viewKey: string) => derive('room', viewKey);
export const roomIdOfHost = async (hostKey: string) => roomIdOf(await viewKeyOf(hostKey));

/** Six digits, never starting with 0 so that it reads the same said aloud. */
export function newCode(): string {
  // Values above the largest multiple of 900000 are drawn again, so every code is equally likely.
  const limit = Math.floor(2 ** 32 / 900000) * 900000;
  let n = limit;
  while (n >= limit) n = crypto.getRandomValues(new Uint32Array(1))[0] ?? limit;
  return String(100000 + (n % 900000));
}

export function newToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
