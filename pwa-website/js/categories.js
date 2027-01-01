import { partWords } from './dua-layout.js';
// Categories and moods are curated per dua in data/duas.json and are NOT inferred from the text.
//
// They used to be derived by testing whether a keyword appeared anywhere in the dua, body text
// included. Because almost every supplication contains "I seek refuge" or "praise be to Allah",
// that filed 58% of assignments wrongly -- "When wearing a new garment" became a healing recitation
// on the strength of the word "refuge". Terms are gone entirely; the labels below are presentation
// only, and membership comes from the data.
export const CATEGORY_GROUPS = {
  all: {
    label: 'All',
    description: 'Complete dua library',
  },
  morning: {
    label: 'Morning',
    description: 'Morning and waking remembrances',
  },
  evening: {
    label: 'Evening',
    description: 'Evening remembrances',
  },
  sleep: {
    label: 'Sleep',
    description: 'Before sleep and night protection',
  },
  salah: {
    label: 'Salah',
    description: 'Prayer, mosque, and ablution',
  },
  travel: {
    label: 'Travel',
    description: 'Travel, pilgrimage, and journeys',
  },
  protection: {
    label: 'Protection',
    description: 'Seeking refuge from harm, fear, and evil',
  },
  ruqyah: {
    label: 'Ruqyah',
    description: 'Recitation over a person for protection or cure',
  },
  other: {
    label: 'Other',
    description: 'Everything else in the collection',
  },
};

export const MOOD_GROUPS = {
  anxious: {
    label: 'Anxious',
    description: 'Duas for worry, distress, and difficult moments',
  },
  afraid: {
    label: 'Afraid',
    description: 'Duas for fear, danger, and seeking refuge',
  },
  sad: {
    label: 'Sad',
    description: 'Duas for grief, sorrow, and hardship',
  },
  grateful: {
    label: 'Grateful',
    description: 'Duas for praise, thanks, and gratitude',
  },
  protection: {
    label: 'Protection',
    description: 'Duas for protection from harm and evil',
  },
};

export const QUICK_FILTERS = ['all', 'morning', 'evening', 'sleep', 'salah', 'travel', 'protection', 'ruqyah', 'other'];
export const DEFAULT_MOOD = 'anxious';

export function enrichEntry(entry) {
  const curated = entry.categories || [];
  // Anything the curators have not placed is browsable under Other rather than being unreachable.
  const categories = ['all', ...(curated.length ? curated : ['other'])];
  const moods = [...(entry.moods || [])];
  const tags = [...new Set([...(entry.tags || []), ...categories, ...moods, ...tokenTags(entry.title)])];
  // Body text still feeds SEARCH -- that is what search is for. It just no longer decides categories.
  const searchText = normalizeSearch(`${buildSearchText(entry)} ${categories.join(' ')} ${moods.join(' ')} ${tags.join(' ')}`);

  return { ...entry, categories, moods, tags, searchText, searchJoined: joined(searchText) };
}

export function filterEntryByGroup(entry, group) {
  if (!group || group === 'all') return true;
  if (group === 'moods') return entry.moods.length > 0;
  if (group === 'favourites') return true;
  return entry.categories.includes(group);
}

export function filterEntryByMood(entry, mood) {
  if (!mood) return true;
  return entry.moods.includes(mood);
}

// Shown as a count badge on each category/mood chip so someone can see how much is inside before
// tapping in -- discoverability that a bare label doesn't give, especially for a lightly-populated
// group like a mood that only matches a handful of entries.
export function countByGroup(entries, group) {
  return entries.filter((entry) => filterEntryByGroup(entry, group)).length;
}

export function countByMood(entries, mood) {
  return entries.filter((entry) => filterEntryByMood(entry, mood)).length;
}

export function groupLabel(group) {
  if (group === 'all') return 'All Duas';
  if (CATEGORY_GROUPS[group]) return CATEGORY_GROUPS[group].label;
  if (MOOD_GROUPS[group]) return MOOD_GROUPS[group].label;
  if (group === 'moods') return 'Moods';
  if (group === 'favourites') return 'Favourites';
  return 'All Duas';
}

/**
 * What a search compares, for both what is typed and what it is typed for. Nobody types vowel marks, and
 * people write one alif, hamza, final ya or ta marbuta for another by habit. Punctuation only separates
 * words, except the signs that stand for a hamza or an ayn in the pronunciation. ﷺ and the numbers of the
 * verses stand between words that people type one after the other.
 */
export function normalizeSearch(value) {
  return String(value)
    .replace(/ﷺ|[﴾﴿]\s*\p{N}+\s*[﴾﴿]/gu, ' ')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\p{M}\p{Lm}`'\u2018\u2019ء]/gu, '')
    .replace(/ٱ/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ة/g, 'ه').replace(/ک/g, 'ك').replace(/سماوات/g, 'سموات')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const joined = (text) => text.replaceAll(' ', '');

/** Whether a dua has what was typed (already normalised), also when words are joined or split: alhamdu lillah. */
export function matchesSearch(entry, query) {
  return entry.searchText.includes(query) || (query.length > 7 && entry.searchJoined.includes(joined(query)));
}

/** The part to open for what was typed: the first that has it, or the first of all when the title or a tag does. */
export function matchingPart(entry, query) {
  if (!query || normalizeSearch(entry.title).includes(query)) return 0;
  return Math.max(0, entry.parts.findIndex((part) => {
    const words = normalizeSearch(`${partWords(part)} ${countInWords(part)}`);
    return words.includes(query) || (query.length > 7 && joined(words).includes(joined(query)));
  }));
}

/** Where `query`, already normalised, stands in `text` as it is written: [start, end], or null. */
export function findMatch(text, query) {
  let folded = '';
  const from = [];
  let at = 0;
  for (const char of text) {
    const kept = normalizeSearch(char) || (/[\p{M}\p{Lm}`'\u2018\u2019ء]/u.test(char) || !folded || folded.endsWith(' ') ? '' : ' ');
    folded += kept;
    for (let n = 0; n < kept.length; n += 1) from.push(at);
    at += char.length;
  }
  from.push(at);
  const index = query ? folded.indexOf(query) : -1;
  return index < 0 ? null : [from[index], from[index + query.length]];
}

// A count is written "3 times"; people also search for it in words.
const NUMBERS = { 3: 'three', 4: 'four', 7: 'seven', 10: 'ten', 33: 'thirty three', 34: 'thirty four', 100: 'one hundred' };
const countInWords = (part) => part.map((segment) => (NUMBERS[segment.times] ? `${NUMBERS[segment.times]} times` : '')).join(' ');

// The names people search by where a chapter's own title says it in English.
const KNOWN_AS = {
  6: 'toilet', 7: 'toilet', 8: 'wudu wudhu', 9: 'wudu wudhu', 12: 'masjid', 13: 'masjid', 14: 'masjid', 15: 'adhan azan',
  17: 'ruku', 18: 'ruku', 19: 'sujud sajdah', 20: 'sujud sajdah', 21: 'sujud sajdah tilawah', 22: 'attahiyat',
  23: 'durood salawat', 25: 'ayatul kursi', 26: 'istikhara istikharah', 27: 'ayatul kursi sayyidul istighfar', 28: 'ayatul kursi',
  30: 'nightmare', 31: 'nightmare', 32: 'qunut', 42: 'waswas', 45: 'waswas', 47: 'baby newborn', 49: 'illness',
  55: 'janazah janaza', 56: 'janazah janaza', 67: 'new moon', 68: 'iftar', 73: 'iftar', 79: 'marriage nikah', 80: 'marriage',
  107: 'durood salawat', 108: 'salam', 115: 'talbiyah', 129: 'istighfar tawbah',
};

function buildSearchText(entry) {
  const body = entry.parts.map((part) => `${partWords(part)} ${countInWords(part)}`).join(' ');
  const metadata = [
    entry.title,
    entry.titleArabic,
    KNOWN_AS[entry.id],
    entry.id,
    ...(entry.categories || []),
    ...(entry.moods || []),
    ...(entry.tags || []),
  ].join(' ');

  return normalizeSearch(`${metadata} ${body}`);
}


function tokenTags(title) {
  return String(title)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3)
    .slice(0, 6);
}
