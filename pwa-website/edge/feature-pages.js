// Every public page that is not a dua, a surah or a hadith, listed once.
//
// A page listed here is served with its own title, description, canonical and readable text before
// any JavaScript runs (edge/pages.js), and is in sitemap-features.xml, which the deploy writes from
// this same list (tools/build-dist.mjs). So a page cannot be in one and missing from the other, and a
// feature that is still `ready: false` in js/others-registry.js is in neither.
//
// To add a feature's pages, write edge/others/<id>.js and add it to FEATURES below:
//
//   export const files = ['data/others/<id>/names.json'];   // what the text comes from, for its date
//   export const exact = true;                              // optional, see below
//   export async function pages(load) {
//     const data = await load('/data/others/<id>/names.json');
//     return [{ path: '', title, description, heading, html }, { path: 'ar-rahman', ... }];
//   }
//
// `path` is what follows /others/<id>/, and '' is the feature itself, which every feature has. `html`
// is written with edge/html.js, whose helpers escape what they are given. An address under the feature
// that is not listed -- a question half way through a quiz -- is answered with the feature's own page
// and canonical, unless `exact` is true: then it is a 404, which is right when every page is listed.
//
// This runs in the Worker only, so nothing here adds to what the app downloads.
// test/feature-pages.test.js holds every page to the rules.

import { readyOthers } from '../js/others-registry.js';
import { links, para, summary } from './html.js';
import * as names99 from './others/99-names.js';
import * as classroom from './others/classroom.js';
import * as howToPray from './others/how-to-pray.js';
import * as pdfBooks from './others/pdf-books.js';
import * as quiz from './others/quiz.js';
import * as tajweed from './others/tajweed.js';

export const FEATURES = {
  '99-names': names99,
  classroom,
  'how-to-pray': howToPray,
  'pdf-books': pdfBooks,
  quiz,
  tajweed,
};

// PDF books, made with the site from the data named here (apps/pdf/tools/make-books.mjs) and not kept in
// the repository. tools/build-dist.mjs stops when one of these is not made.
export const BOOKS = [
  { path: '/books/quran-arabic.pdf', files: ['data/quran', '../apps/pdf/src'] },
  { path: '/books/quran-arabic-english.pdf', files: ['data/quran', '../apps/pdf/src'] },
  { path: '/books/hisn-al-muslim.pdf', files: ['data/duas.json', '../apps/pdf/src'] },
];

// Published files that are pages in their own right: an .html file at the top level, or a PDF.
export const FILE_PAGES = ['/privacy.html', '/credits'];
// Top-level .html files that are not: the app itself, the way out of a broken install, a preview.
export const NOT_PAGES = ['/index.html', '/reset.html', '/art-preview.html', '/visualize.html'];
// Answered by another Worker on this domain (edge/worker.js), from the file named here. Only what that
// Worker lets search engines list: `listed` in apps/classroom/src/http.ts.
export const OTHER_WORKERS = [
  { path: '/class', file: '../apps/classroom/public/student.html' },
  { path: '/class/about', file: '../apps/classroom/public/about.html' },
];

/** The pages of one ready feature, each with its full address. The first is the feature itself. */
export async function pagesOf(entry, load) {
  const module = FEATURES[entry.id];
  const own = module ? await module.pages(load) : [{
    path: '', title: entry.name, description: summary(`${entry.summary}. Free and without adverts.`), html: para(`${entry.summary}.`),
  }];
  return own.map((page) => ({ heading: entry.name, ...page, path: `/others/${entry.id}${page.path ? `/${page.path}` : ''}` }));
}

function menuPage() {
  const features = readyOthers();
  return {
    path: '/others',
    title: 'Others',
    description: summary(`More to learn, and quick tools. ${features.map((entry) => `${entry.name}: ${entry.summary}`).join('. ')}`),
    heading: 'Others',
    html: links(features.map((entry) => [`/others/${entry.id}`, `${entry.name}: ${entry.summary}`])),
  };
}

/** The page for an address parseOthersPath() has read, or null where there is none (a 404). */
export async function featurePage({ id, parts }, load) {
  if (!id) return menuPage();
  const entry = readyOthers().find((candidate) => candidate.id === id);
  if (!entry) return null;
  const pages = await pagesOf(entry, load);
  const address = [`/others/${id}`, ...parts].join('/');
  return pages.find((page) => page.path === address) ?? (FEATURES[id]?.exact ? null : pages[0]);
}

/** Every address that belongs in the sitemap, with the files whose last change dates it. */
export async function sitemapPages(load) {
  const list = [
    ...FILE_PAGES.map((path) => ({ path, files: [path === '/credits' ? 'credits/index.html' : path.slice(1)] })),
    ...BOOKS,
    ...OTHER_WORKERS.map(({ path, file }) => ({ path, files: [file] })),
    { path: '/others', files: ['js/others-registry.js'] },
  ];
  for (const entry of readyOthers()) {
    const files = [`edge/others/${entry.id}.js`, ...(FEATURES[entry.id]?.files ?? [])];
    for (const page of await pagesOf(entry, load)) list.push({ path: page.path, files: page.files ?? files });
  }
  return list;
}
