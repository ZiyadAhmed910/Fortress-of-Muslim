// What a search engine reads for the 99 Names: the wall, "About this list", and a page for each name.
// The words are the ones the screens show, from the same data files. See edge/feature-pages.js.
import { arabic, heading, links, para } from '../html.js';

export const files = ['data/others/99-names/names.json', 'data/others/99-names/details.json'];
export const exact = true;

const ROOT = '/others/99-names';
const EVIDENCE = { q: 'Named in the Quran.', h: 'Named in an authentic hadith.', d: 'From the narrated list.' };

/** The spelling people type: Ar-Rahman, not Ar-Raḥmān. */
const plain = (name) => name.t.normalize('NFD').replace(/[\u0300-\u036fʿʾ]/g, '');
const bare = (text) => text.replace(/[\u064b-\u065f\u0670]/g, '');

function clip(text, limit) {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '')}…`;
}

function title(name) {
  const short = name.m.split(',')[0];
  return [
    `${plain(name)} (${bare(name.ar)}) meaning: ${name.m}`,
    `${plain(name)} (${bare(name.ar)}) meaning: ${short}`,
    `${plain(name)} meaning: ${short}`,
  ].find((text) => text.length <= 66);
}

const source = (ref) => `${ref.label}${ref.grade ? `, graded ${ref.grade}` : ''}`;

function namePage(name, info, dua) {
  const { verse, hadith } = info;
  return {
    path: name.s,
    title: title(name),
    description: clip(`${plain(name)} means “${name.m}”. ${info.about}`, 158),
    heading: name.t,
    html: [
      arabic(name.ar),
      para(`${name.m}. Name ${name.n} of 99. ${EVIDENCE[name.ev]}`),
      heading('What it means'),
      para(info.about),
      info.care ? para(info.care) : '',
      heading('Where it is found'),
      verse ? arabic(verse.ar) + para(verse.en) + links([[`/quran/${verse.ref.replace(':', '/')}`, `Quran ${verse.ref}`]]) : '',
      hadith ? arabic(hadith.ar) + para(hadith.en) + para(source(hadith.ref)) : '',
      info.note ? para(info.note) : '',
      heading('How to use it in your dua'),
      para(info.use),
      arabic(dua.ar),
      para(dua.tr),
      para(dua.en),
      para(source(dua.ref)),
      para(`In your own words, as our suggestion and not a narrated dua: “${info.ask}”`),
      links([[ROOT, 'All 99 names']]),
    ].join(''),
  };
}

export async function pages(load) {
  const [{ names, verse }, { names: details, duas, about }] = await Promise.all(files.map((file) => load(`/${file}`)));
  return [
    {
      path: '',
      title: '99 Names of Allah with meanings, sources and duas',
      description: 'The 99 names of Allah in Arabic with their meanings, where each one is found in the Quran and hadith, and a sourced dua to call on Him with it.',
      heading: '99 Names',
      html: arabic(verse.ar) + para(`${verse.en} Quran ${verse.ref}.`)
        + links(names.map((name) => [`${ROOT}/${name.s}`, `${name.n}. ${name.t} (${bare(name.ar)}): ${name.m}`]))
        + links([[`${ROOT}/about`, 'About this list']]),
    },
    {
      path: 'about',
      title: 'Where the list of the 99 Names of Allah comes from',
      description: 'What the hadith about the 99 names says, why scholars discuss the well-known list in Jami at-Tirmidhi, and how each name on this page was checked.',
      heading: 'About this list',
      html: about.map((part) => heading(part.title) + part.text.map((text) => para(text)).join('')).join(''),
    },
    ...names.map((name) => namePage(name, details[name.n], duas[details[name.n].dua])),
  ];
}
