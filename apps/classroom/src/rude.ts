// Names no classroom wall should show. A child types a name and it is up in front of everyone a second
// later, so swear words in the languages these classes speak are refused before that. No list catches
// everything: the teacher can still remove a name, or have the game give the names out.
//
// The hard part is what must NOT be refused. "Assad", "Shittu", "Dikshit" and "Cockburn" are people. So
// most words count only when they stand alone, and only those found inside no real name count anywhere.

const ANYWHERE = `fuck fvck fukk phuck phuk motherf shit bitch biatch cunt nigg faggot whore slut penis vagina pussy
  bastard asshole arsehole dickhead cocksuck bollock wanker jackass dumbass retard pornhub porns blowjob boobs
  chutiy chootiy madarch maderch bhench behench bhosd bhosad haramza sharmout sharmut kosom kussom qahba kahba
  siktir orospu kontol ngentot bangsat mierda pendejo putain connard salope`.split(/\s+/);
const ALONE = `ass arse asses tit tits cock cocks dick dicks cum sex sexy porn anal anus wank fuk fck sht dildo hoe hitler nazi
  gand gaand gandu lund lawda lavda loda lodu choot chut chod randi kutta harami bsdk manyak manyouk amk memek puta puto merde`.split(/\s+/);
// Real names with one of the words above inside them.
const NAMES = /^(shittu|dikshit|dixit|shitta|shittabey|bakshit|parikshit|rakshit|lakshit|harshit|takeshita|kinoshita|yamashita|matsushita|akshit|akshita|harshita|rakshita|lakshita)$/;

const ARABIC_ANYWHERE = ['شرموط', 'شراميط', 'قحبة', 'منيوك', 'متناك', 'عاهرة', 'كسمك', 'كسامك', 'ابن الكلب',
  'چوتیا', 'مادرچود', 'مادر چود', 'بہنچود', 'بہن چود', 'گانڈ', 'حرامزاد'];
const ARABIC_ALONE = ['كس', 'طيز', 'زب', 'زبي', 'نيك', 'خرا', 'خراء', 'خول', 'عرص', 'كلب', 'حمار', 'خنزير',
  'چوت', 'چود', 'لنڈ', 'لوڑا', 'لوڑے', 'رنڈی', 'حرامی', 'کتا', 'کتیا', 'کنجر'];
const DEVANAGARI = ['चूतिया', 'चुतिया', 'मादरचोद', 'भेनचोद', 'बहनचोद', 'गांडू', 'रंडी', 'लौड़ा', 'भोसड़ी', 'हरामी'];

// What stands in for a letter when somebody is getting round a filter.
const LOOKS: Record<string, string> = { a: 'a4@^', e: 'e3€', i: 'i1!|', l: 'l1|', o: 'o0', u: 'uv', s: 's5$', t: 't7+', b: 'b8', g: 'g9', c: 'c(' };
const escape = (chars: string) => chars.replace(/[\]\\^-]/g, '\\$&');
const spelled = (word: string) => [...word].map((c) => `[${escape((LOOKS[c] ?? c) + ('aeiou'.includes(c) ? '*#' : ''))}]+`).join('');
const FAR = ANYWHERE.map((word) => new RegExp(spelled(word), 'g'));
const NEAR = ALONE.map((word) => new RegExp(`^\\d*${spelled(word)}\\d*$`));

// Cyrillic and Greek letters that look like Latin ones.
const TWINS: Record<string, string> = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', і: 'i', ѕ: 's', т: 't', в: 'b', н: 'h', м: 'm', υ: 'u', ο: 'o', α: 'a', ι: 'i', κ: 'k', τ: 't', ν: 'v', ß: 'ss', ı: 'i', ł: 'l', ø: 'o' };
const SAME: Record<string, string> = { ٱ: 'ا', ى: 'ي', ی: 'ي', ے: 'ي', ک: 'ك', ہ: 'ه', ھ: 'ه', ة: 'ه', ۃ: 'ه', ں: 'ن' };
const MARKS = /[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g;

/** Lower case, without accents or vowel marks, letters that look alike made the same. */
export function plain(text: string): string {
  return [...text.normalize('NFKD').replace(MARKS, '').toLowerCase()].map((c) => TWINS[c] ?? SAME[c] ?? c).join('');
}
const ARABIC_FAR = [...ARABIC_ANYWHERE, ...DEVANAGARI].map((word) => plain(word).replaceAll(' ', ''));
const ARABIC_NEAR = new Set(ARABIC_ALONE.map(plain));
/** Not rude, but not for a name on a leaderboard either: refused only as the whole name. */
const SACRED = new Set(['allah', 'الله']);
const once = (text: string) => text.replace(/(.)\1+/gu, '$1');

export function isRude(name: string): boolean {
  const parts = plain(name).split(/[^\p{L}\p{M}\p{N}!@$|+*#€^(]+/u).map((part) => part.replace(/^[!|+*#^(]+|[!|+#^(]+$/g, '')).filter(Boolean);
  if (parts.some((part) => !/^\d+$/.test(part) && NEAR.some((word) => word.test(part)))) return true;
  if (parts.some((part) => !NAMES.test(part) && FAR.some((word) => { word.lastIndex = 0; return word.test(part); }))) return true;
  if (parts.length === 1 && SACRED.has(parts[0]!)) return true;
  // Letters with gaps between them: "s h i t", "fu.ck". A word found across a gap has to begin and end
  // where the pieces do, or "Dope Nis" would be refused.
  const joined = parts.join('');
  const edges = new Set([0]);
  let at = 0;
  for (const part of parts) edges.add(at += part.length);
  if (parts.length > 1) {
    for (const word of FAR) for (const hit of joined.matchAll(word)) if (edges.has(hit.index) && edges.has(hit.index + hit[0].length)) return true;
    // The short words only when every piece is a letter or two: "Ana L" is a girl and her initial.
    if (parts.every((part) => part.length <= 2) && NEAR.some((word) => word.test(joined))) return true;
  }
  const squeezed = [joined, once(joined)];
  if (squeezed.some((text) => ARABIC_FAR.some((word) => text.includes(word)))) return true;
  if (parts.some((part) => ARABIC_NEAR.has(part) || ARABIC_NEAR.has(once(part)))) return true;
  return parts.length > 1 && parts.every((part) => part.length === 1) && squeezed.some((text) => ARABIC_NEAR.has(text));
}

/**
 * For a quiz somebody is about to share: only the words that are never anything else. A lesson on halal
 * food needs its pigs and its dogs, which no child's nickname does.
 */
export function hasSwearing(text: string): boolean {
  const parts = plain(text).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  return parts.some((part) => (!NAMES.test(part) && FAR.some((word) => { word.lastIndex = 0; return word.test(part); })) || ARABIC_FAR.some((word) => part.includes(word)));
}
