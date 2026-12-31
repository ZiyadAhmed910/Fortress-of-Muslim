import { arabic, escapeHtml, heading, links, para, summary } from '../html.js';

// The same words as the feature's own screens (js/others/99-names.js), from the same data.
const DATA = 'data/others/99-names';
export const files = [`${DATA}/names.json`, `${DATA}/details.json`];
export const exact = true;

const EVIDENCE = { q: 'Named in the Quran', h: 'Named in an authentic hadith', d: 'From the narrated list' };

// Titles are written the way people type a name: "Ar-Rahman", "Al-Aziz".
const typed = (name) => name.normalize('NFD').replace(/[\u0300-\u036fʿʾ]/g, '');

function titleOf({ t, m }) {
  const title = `${typed(t)}: ${m}`;
  const full = `${title} (99 Names of Allah)`;
  return full.length <= 66 ? full : title;
}

const source = (ref) => `<p>${ref.href ? `<a href="${escapeHtml(ref.href)}">${escapeHtml(ref.label)}</a>` : escapeHtml(ref.label)}${ref.grade ? `, graded ${escapeHtml(ref.grade)}` : ''}</p>`;

function namePage(name, { names, duas }) {
  const info = names[name.n];
  const dua = duas[info.dua];
  return {
    path: String(name.n),
    title: titleOf(name),
    description: summary(`${name.t} (${name.ar}): ${name.m}. ${info.about}`),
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
        links(names.map((name) => [`/others/99-names/${name.n}`, `${name.t} ${name.ar}: ${name.m}`])),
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
