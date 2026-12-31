import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sitemapPages } from '../edge/feature-pages.js';

export const SITE = 'https://fortressofmuslim.org';
export const FEATURE_SITEMAP = 'sitemap-features.xml';
export const PAGE_SITEMAP = 'sitemap-pages.xml';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The date (YYYY-MM-DD) of the last commit that touched any of these files, or undefined if git cannot say. */
export function committed(...paths) {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...paths], { cwd: root, encoding: 'utf8' }).trim() || undefined;
  } catch {
    return undefined;
  }
}

export function urlset(urls) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(({ loc, lastmod }) => `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`),
    '</urlset>',
    '',
  ].join('\n');
}

/** The home page, the 114 surahs and the 132 duas, each dated by its own data. */
export function appPages() {
  const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
  const duasDate = committed('data/duas.json');
  return [
    { loc: `${SITE}/`, lastmod: committed('index.html') },
    ...read('data/quran/index.json').surahs.map(({ number }) => ({
      loc: `${SITE}/quran/${number}/1`, lastmod: committed(`data/quran/surah-${number}.json`),
    })),
    ...read('data/duas.json').entries.map((entry) => Number(entry.sequence)).filter(Number.isInteger)
      .map((sequence) => ({ loc: `${SITE}/hisn/chapter${sequence}`, lastmod: duasDate })),
  ];
}

/**
 * The sitemap of everything in edge/feature-pages.js. Written into dist by every deploy rather than
 * committed, so it always lists exactly the pages of the build it goes out with.
 */
export async function featureSitemap() {
  const load = async (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
  const dates = new Map();
  const dated = (files) => {
    const key = files.join('\n');
    if (!dates.has(key)) dates.set(key, committed(...files));
    return dates.get(key);
  };
  return urlset((await sitemapPages(load)).map(({ path, files }) => ({ loc: `${SITE}${path}`, lastmod: dated(files) })));
}
