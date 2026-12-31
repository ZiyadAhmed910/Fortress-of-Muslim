// Gives each content URL its own HTML, before any JavaScript runs.
//
// The app renders on the client, so every route used to be answered with the same index.html: the
// home page's title and description, and a canonical link pointing at the home page. That is what a
// crawler reads first, and to it the 246 dua and surah pages in sitemap.xml were 246 copies of the
// home page -- Search Console listed them as "Discovered - currently not indexed", and the one it did
// crawl as a duplicate whose canonical Google chose itself. js/seo.js corrects all of this at
// runtime, but only for a crawler that runs the app.
//
// So for a dua (/hisn/chapter<n>) and a verse (/quran/<surah>/<ayah>) this fills in, from the same
// data files the app reads: the title, description, canonical and social tags, and the text itself
// in an <article id="prerender"> the app removes as it starts (js/app.js). A URL naming a dua or
// verse that does not exist is a 404 rather than an empty shell.
//
// Hadith (/<collection>/book<b>/<n>) get the same, from the API rather than from files -- the corpus
// is not shipped with the app. The Worker passes a fetcher (edge/worker.js) that caches each answer
// at the edge for a day. A hadith the API says does not exist is a 404; an API that cannot be
// reached is not, and the page falls back to the plain shell rather than telling a crawler that
// 14,000 pages vanished during an outage.
//
// Plain string replacement, not HTMLRewriter: index.html is ours and its tags are fixed, and this
// way the whole thing runs -- and is tested -- outside the Workers runtime.

import { duaSearchText } from './dua-search.js';
import { findOther, parseOthersPath, readyOthers } from '../js/others-registry.js';

const SITE = 'Fortress of Muslim';
const ORIGIN = 'https://fortressofmuslim.org';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function summary(text, limit = 155) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : limit).replace(/[,;:.\s]+$/, '')}…`;
}

const arabic = (text) => `<p lang="ar" dir="rtl">${escapeHtml(text)}</p>`;

async function duaPage(sequence, load) {
  const data = await load('/data/duas.json');
  const entry = data?.entries?.find((candidate) => Number(candidate.sequence ?? candidate.number) === sequence);
  if (!entry) return null;
  const segments = entry.parts.flat();
  const translation = segments.find((segment) => segment.kind === 'translation')?.text;
  const body = entry.parts.map((part) => `<section>${part.map((segment) => (
    /[؀-ۿ]/.test(segment.text) ? arabic(segment.text) : `<p>${escapeHtml(segment.text)}</p>`
  )).join('')}</section>`).join('');
  // What a search result says, and what the page itself is headed: the app's own name for the chapter.
  const heading = `${entry.id}. ${entry.title}`;
  const search = duaSearchText(entry) ?? {
    title: heading,
    description: summary(translation ? `${entry.title}: ${translation}` : `${entry.title}, from Hisn al-Muslim.`),
  };
  return {
    ...search,
    heading,
    path: `/hisn/chapter${sequence}`,
    body: `<h2>${escapeHtml(heading)}</h2>${entry.titleArabic ? arabic(entry.titleArabic) : ''}${body}`,
  };
}

async function versePage(surahNumber, ayahNumber, load) {
  if (surahNumber < 1 || surahNumber > 114) return null;
  const surah = await load(`/data/quran/surah-${surahNumber}.json`);
  if (!surah || ayahNumber < 1 || ayahNumber > surah.ayahCount) return null;
  const name = `Surah ${surah.nameSimple} (${surah.nameEnglish})`;
  const ayah = (item) => `${arabic(`${item.ar} ﴿${item.n}﴾`)}<p>${escapeHtml(item.en)}</p>`;
  const place = surah.revelationPlace === 'madinah' ? 'Madinah' : 'Makkah';
  if (ayahNumber === 1) {
    // The first ayah's URL is the surah's page -- it is the one sitemap.xml lists -- so it carries
    // the whole surah.
    return {
      title: name,
      description: summary(`${name}, ${surah.ayahCount} ayahs, revealed in ${place}. Arabic with English translation, tajweed and recitation. ${surah.ayahs[0].en}`),
      path: `/quran/${surahNumber}/1`,
      body: `<h2>${escapeHtml(name)}</h2>${arabic(surah.nameArabic)}${surah.ayahs.map(ayah).join('')}`,
    };
  }
  const item = surah.ayahs[ayahNumber - 1];
  return {
    title: `Surah ${surah.nameSimple}, Ayah ${ayahNumber}`,
    description: summary(`${surah.nameSimple} ${surahNumber}:${ayahNumber} — ${item.en}`),
    path: `/quran/${surahNumber}/${ayahNumber}`,
    body: `<h2>${escapeHtml(`Surah ${surah.nameSimple}, Ayah ${ayahNumber}`)}</h2>${ayah(item)}`,
  };
}

/**
 * The page for a content URL: an object to render, null for a dua or verse that does not exist
 * (a 404), or undefined for any other URL (the plain app shell).
 */
export async function pageFor(pathname, load, fetchHadith) {
  const path = pathname.replace(/\/+$/, '');
  const other = parseOthersPath(path);
  if (other) return othersPage(other);
  const dua = path.match(/^\/hisn\/chapter([0-9]{1,4})$/);
  if (dua) return duaPage(Number(dua[1]), load);
  const verse = path.match(/^\/quran\/([0-9]{1,3})\/([0-9]{1,3})$/);
  if (verse) return versePage(Number(verse[1]), Number(verse[2]), load);
  const hadith = path.match(/^\/([a-z0-9-]+)\/book([^/]+)\/([^/]+)$/);
  if (hadith && fetchHadith) return hadithPage(hadith[1], decodeURIComponent(hadith[2]), decodeURIComponent(hadith[3]), fetchHadith);
  return undefined;
}

/** The Others menu, or one feature of it. A feature that is not ready yet has no page (a 404). */
function othersPage({ id }) {
  if (!id) {
    const features = readyOthers();
    return {
      title: 'Others',
      description: summary(`More to learn, and quick tools. ${features.map((entry) => `${entry.name}: ${entry.summary}`).join('. ')}`),
      path: '/others',
      body: `<ul>${features.map((entry) => `<li><a href="/others/${entry.id}">${escapeHtml(entry.name)}</a>: ${escapeHtml(entry.summary)}</li>`).join('')}</ul>`,
    };
  }
  const entry = findOther(id);
  if (!entry) return null;
  // One canonical address per feature, whatever screen of it the link names.
  return {
    title: entry.name,
    description: summary(entry.description ?? `${entry.summary}. Free and without adverts.`),
    path: `/others/${entry.id}`,
    body: `<h2>${escapeHtml(entry.name)}</h2><p>${escapeHtml(entry.summary)}.</p>`,
  };
}

/**
 * `fetchHadith` answers with the API's hadith, null when the API says there is none, or undefined
 * when the API could not be asked -- in which case the page is the plain shell, not a 404.
 */
async function hadithPage(collection, book, number, fetchHadith) {
  const hadith = await fetchHadith(collection, book, number);
  if (hadith === null) return null;
  if (!hadith) return undefined;
  const segments = Array.isArray(hadith.segments) ? hadith.segments : [];
  const translation = segments.find((segment) => segment.kind === 'translation')?.text ?? '';
  const where = [hadith.collection?.title, hadith.book ? `Book ${hadith.book.number}: ${hadith.book.title}` : '', hadith.chapter?.title]
    .filter(Boolean).map(escapeHtml).join(' &middot; ');
  const grade = hadith.grade?.value ? `<p>Grade: ${escapeHtml(hadith.grade.value)}${hadith.grade.authority ? ` (${escapeHtml(hadith.grade.authority)})` : ''}</p>` : '';
  const text = segments.map((segment) => (
    /[\u0600-\u06FF]/.test(segment.text) ? arabic(segment.text) : `<p>${escapeHtml(segment.text)}</p>`
  )).join('');
  const title = hadith.book?.title ? `${hadith.title} - ${hadith.book.title}` : hadith.title;
  const path = new URL(hadith.canonicalUrl).pathname;
  return {
    title,
    description: summary(`${hadith.title}${hadith.narrator ? `. ${hadith.narrator}` : ''} ${translation}`),
    path,
    body: `<h2>${escapeHtml(hadith.title)}</h2><p>${where}</p>${hadith.narrator ? `<p>${escapeHtml(hadith.narrator)}</p>` : ''}${text}${grade}`,
  };
}

function replaceTag(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`index.html is missing ${pattern}`);
  return html.replace(pattern, replacement);
}

/** index.html with the page's own head tags and its text. */
export function applyPage(html, page) {
  const title = escapeHtml(`${page.title} - ${SITE}`);
  const description = escapeHtml(page.description);
  const url = `${ORIGIN}${page.path}`;
  let out = html;
  out = replaceTag(out, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  out = replaceTag(out, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${description}">`);
  out = replaceTag(out, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  out = replaceTag(out, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`);
  out = replaceTag(out, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${description}">`);
  out = replaceTag(out, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  out = replaceTag(out, /<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${title}">`);
  out = replaceTag(out, /<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${description}">`);
  // The page has one main heading, and it should name the page: the app header's <h1> said "Fortress
  // of Muslim" on every URL, so it carries the page's name here (the app sets the same on start)
  // and the text below uses <h2>.
  out = replaceTag(out, /<h1 id="screenTitle">[^<]*<\/h1>/, `<h1 id="screenTitle">${escapeHtml(page.heading ?? page.title)}</h1>`);
  out = replaceTag(out, /<main>/, `<main>\n        <article id="prerender" class="prerender">${page.body}</article>`);
  return out;
}
