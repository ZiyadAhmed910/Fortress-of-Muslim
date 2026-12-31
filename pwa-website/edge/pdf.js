// The PDF of a page, at the page's own address with .pdf after it:
//   /hisn/chapter41.pdf          a dua
//   /quran/93.pdf                a surah in Arabic and English
//   /quran/93-arabic.pdf         the same in Arabic only, for a reader who has the English hidden
//   /bukhari/book1/1.pdf         a hadith
//
// Made when somebody asks, by the PDF Worker (apps/pdf), from the same data the page is made from, so a
// correction to a dua is in its PDF as soon as it is on the site. Each file is then kept at the edge
// until the next deploy, or for a day.
//
// A PDF that repeats a page names that page as its canonical in a Link header, which is how Google asks
// for it in a file that has no <head>: the page is the one to rank, and the file is for sharing.

import { duaSearchText } from './dua-search.js';

const ORIGIN = 'https://fortressofmuslim.org';

const ROUTES = [
  { pattern: /^\/hisn\/chapter([0-9]{1,4})\.pdf$/, make: dua },
  { pattern: /^\/quran\/([0-9]{1,3})(-arabic)?\.pdf$/, make: surah },
  { pattern: /^\/([a-z0-9-]+)\/book([^/]+)\/([^/]+)\.pdf$/, make: hadith },
];

export const isPdfRoute = (pathname) => ROUTES.some(({ pattern }) => pattern.test(pathname));

async function dua([sequence], { load, engine }) {
  const [duas, audio] = await Promise.all([load('/data/duas.json'), load('/data/dua-audio.json')]);
  if (!duas) return undefined;
  const entry = duas.entries.find((candidate) => candidate.sequence === Number(sequence));
  if (!entry) return null;
  return {
    page: `/hisn/chapter${entry.sequence}`,
    name: `Dua ${entry.id} - ${entry.title}`,
    bytes: await engine.dua(entry, { hasAudio: Boolean(audio?.readings?.[entry.uid]), title: duaSearchText(entry)?.title }),
  };
}

async function surah([number, arabicOnly], { load, loadBytes, engine }) {
  const n = Number(number);
  if (n < 1 || n > 114) return null;
  // The words files hold the full Uthmani text, with every mark, as the ayahs' words.
  const words = (at) => load(`/data/quran/words-${at}.json`);
  const [data, own, opening, art] = await Promise.all([
    load(`/data/quran/surah-${n}.json`), words(n), words(1), loadBytes(`/assets/surah-art/${String(n).padStart(3, '0')}.jpg`)]);
  if (!data || !own || !opening || own.ayahs.length !== data.ayahCount) return undefined;
  const text = (ayah) => ayah.map(([word]) => word).join(' ');
  const facts = { ...data, ayahs: undefined };
  return {
    page: `/quran/${n}/1`,
    name: `Surah ${n} - ${data.nameSimple}${arabicOnly ? ' (Arabic)' : ''}`,
    bytes: await engine.surah(facts, {
      ayahs: own.ayahs.map((ayah, i) => ({ n: i + 1, text: text(ayah), ...(!arabicOnly && { translation: data.ayahs[i].en }) })),
      bismillah: text(opening.ayahs[0]),
      picture: art ? { name: String(n), bytes: art, alt: `Illustration for Surah ${data.nameSimple}` } : undefined,
      credits: `Arabic in the Uthmani script, via Quran.com.${arabicOnly ? '' : ' English: Saheeh International.'}`,
    }),
  };
}

async function hadith([collection, book, number], { fetchHadith, engine }) {
  const found = await fetchHadith(collection, decodeURIComponent(book), decodeURIComponent(number));
  if (!found) return found;
  return { page: new URL(found.canonicalUrl).pathname, name: `${found.collection.title} ${found.displayNumber}`, bytes: await engine.hadith(found) };
}

/** The response for a PDF address, null when there is no such page, or undefined when it cannot be made now. */
export async function pdfResponse(url, sources) {
  for (const { pattern, make } of ROUTES) {
    const match = url.pathname.match(pattern);
    if (!match) continue;
    const pdf = await make(match.slice(1), sources);
    if (!pdf) return pdf;
    const name = pdf.name.replace(/[^\w .,'()-]/g, '').replace(/\s+/g, ' ');
    return new Response(pdf.bytes, {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="${name}.pdf"`,
        link: `<${ORIGIN}${pdf.page}>; rel="canonical"`,
        'cache-control': 'public, max-age=3600',
      },
    });
  }
  return null;
}
