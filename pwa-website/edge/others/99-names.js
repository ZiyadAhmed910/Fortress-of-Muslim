import { arabic, escapeHtml, heading, links, para, summary } from '../html.js';

// The same words as the feature's own screens (js/others/99-names.js), from the same data.
const DATA = 'data/others/99-names';
export const files = [`${DATA}/names.json`, `${DATA}/details.json`];
export const exact = true;

const EVIDENCE = { q: 'Named in the Quran', h: 'Named in an authentic hadith', d: 'From the narrated list' };

// Titles are written the way people type a name: "Ar-Rahman", "Al-Aziz".
const typed = (name) => name.normalize('NFD').replace(/[\u0300-\u036fʿʾ]/g, '');

const bare = (arabicText) => arabicText.replace(/[\u064b-\u065f\u0670]/g, '');

// "Ar-Rahman (الرحمن) meaning: The Entirely Merciful", shortened from the end where that is too long.
function titleOf({ t, ar, m }) {
  const short = m.split(',')[0];
  return [
    `${typed(t)} (${bare(ar)}) meaning: ${m}`,
    `${typed(t)} (${bare(ar)}) meaning: ${short}`,
    `${typed(t)} meaning: ${short}`,
  ].find((title) => title.length <= 66);
}

const source = (ref) => `<p>${ref.href ? `<a href="${escapeHtml(ref.href)}">${escapeHtml(ref.label)}</a>` : escapeHtml(ref.label)}${ref.grade ? `, graded ${escapeHtml(ref.grade)}` : ''}${ref.hisn ? `. Also in <a href="/hisn/chapter${Number(ref.hisn)}">Hisn al-Muslim, chapter ${Number(ref.hisn)}</a>` : ''}</p>`;

function namePage(name, { names, duas }) {
  const info = names[name.n];
  const dua = duas[info.dua];
  return {
    path: name.s,
    title: titleOf(name),
    description: summary(`${typed(name.t)} means “${name.m}”. ${info.about}`),
    heading: name.t,
    html: [
      arabic(name.ar),
      para(`${name.m}. ${EVIDENCE[name.ev]}.`),
      heading('What it means'),
      para(info.about),
      info.care ? para(info.care) : '',
      heading('Where it is found'),
      info.verse ? arabic(info.verse.ar) + para(info.verse.en) + source({ label: `Quran ${info.verse.ref}`, href: `/quran/${info.verse.ref.replace(':', '/')}` }) : '',
      info.hadith ? arabic(info.hadith.ar) + para(info.hadith.en) + source(info.hadith.ref) : '',
      info.note ? para(info.note) : '',
      heading(dua.k === 'quran' ? 'A dua from the Quran' : 'A dua from the Sunnah'),
      arabic(dua.ar),
      para(dua.tr),
      para(dua.en),
      source(dua.ref),
      para(info.use),
      para(`In your own words (our suggestion, not a narrated dua): “${info.ask}”`),
      links([['/others/99-names', 'All 99 names']]),
    ].join(''),
  };
}

export async function pages(load) {
  const [{ names, verse }, details] = await Promise.all(files.map((file) => load(`/${file}`)));
  return [
    {
      path: '',
      title: '99 Names of Allah in Arabic with meanings and duas',
      description: 'The 99 Names of Allah in Arabic with their meanings, where each one is found in the Quran or hadith, and a dua from the Quran or the Sunnah for each.',
      html: [
        arabic(verse.ar),
        para(verse.en),
        source({ label: `Quran ${verse.ref}`, href: `/quran/${verse.ref.replace(':', '/')}` }),
        links(names.map((name) => [`/others/99-names/${name.s}`, `${name.t} ${name.ar}: ${name.m}`])),
        links([['/others/99-names/about', 'About this list']]),
      ].join(''),
    },
    ...names.map((name) => namePage(name, details)),
    {
      path: 'about',
      title: 'Where the list of the 99 Names of Allah comes from',
      description: summary(details.about[0].text[0]),
      heading: 'About this list',
      html: details.about.map((part) => heading(part.title) + part.text.map(para).join('')).join(''),
    },
  ];
}
