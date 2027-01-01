// Nicknames. They are the only thing a child is asked for, they are shown on a classroom wall, and
// they are deleted with the room.

import { plain } from './rude';

const FIRST = ['Bright', 'Gentle', 'Golden', 'Silver', 'Swift', 'Kind', 'Brave', 'Quiet', 'Shining', 'Clever',
  'Happy', 'Calm', 'Green', 'Noble', 'Sunny', 'Patient', 'Curious', 'Steady', 'Merry', 'Loyal'];
const SECOND = ['Falcon', 'Lantern', 'Cedar', 'River', 'Star', 'Gazelle', 'Palm', 'Crescent', 'Dove', 'Olive',
  'Camel', 'Pearl', 'Hillside', 'Rain', 'Honeybee', 'Hoopoe', 'Garden', 'Horizon', 'Meadow', 'Compass'];

export const MAX_NAME = 24;

/** A nickname as it will be shown, or null if there is nothing usable in it. */
export function cleanName(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 200) return null;
  const name = [...input.normalize('NFKC')
    // Control, invisible and direction-changing characters, which could disguise a name or upset a page.
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/gu, '')
    .replace(/\s+/gu, ' ').trim()]
    .slice(0, MAX_NAME).join('').trim();
  return /[\p{L}\p{N}]/u.test(name) ? name : null;
}

export const nameKey = (name: string) => name.toLocaleLowerCase('en');
/** The bare letters of a name, so that a removed one cannot return with a dot or an accent added. */
export const nameCore = (name: string) => plain(name).replace(/[^\p{L}\p{N}]/gu, '') || nameKey(name);

/** A friendly name nobody in the room has yet. */
export function friendlyName(taken: Set<string>, random: () => number = Math.random): string {
  const total = FIRST.length * SECOND.length;
  const start = Math.floor(random() * total);
  for (let i = 0; i < total; i += 1) {
    // A step with no factor in common with the total visits every pair once.
    const at = (start + i * 137) % total;
    const name = `${FIRST[at % FIRST.length]} ${SECOND[Math.floor(at / FIRST.length)]}`;
    if (!taken.has(nameKey(name))) return name;
  }
  return `Friend ${taken.size + 1}`;
}
