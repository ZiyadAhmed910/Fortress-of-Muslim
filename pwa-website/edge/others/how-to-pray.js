import { duaWords, prayerPlan } from '../../js/others/how-to-pray-words.js';
import { arabic, escapeHtml, heading, links, list, para, summary } from '../html.js';

// The same words as the guide's own screens (js/others/how-to-pray.js), from the same data. The steps
// of wudu and of the prayer are one page each: people look for "how to make wudu", not for its third
// step, so a step's own address is answered with the guide's page.
const DATA = 'data/others/how-to-pray';
export const files = [`${DATA}/guide.json`, 'data/duas.json'];

const HOME = '/others/how-to-pray';
const picture = (name, alt) => `<p><img src="/${DATA}/pictures/${name}.webp" alt="${escapeHtml(alt)}" width="840" height="630" loading="lazy" decoding="async"></p>`;

const words = ({ arabic: ar, transliteration, meaning }) => arabic(ar) + (transliteration ? para(transliteration) : '') + para(meaning);

function said(item, { guide, entries, fatihah }) {
  if (item.phrase) return words(guide.phrases[item.phrase]);
  if (item.dua) return words(duaWords(entries, item.dua, item.part));
  if (item.surah === 1) return arabic(fatihah.ayahs.map((ayah) => ayah.ar).join(' ')) + para(fatihah.ayahs.map((ayah) => ayah.en).join(' '));
  return '';
}

const stepHtml = (data) => (step, index) => [
  heading(`${index + 1}. ${step.title}${step.times ? ` (${step.times.toLowerCase()})` : ''}`),
  picture(step.picture, step.alt),
  step.picture2 ? picture(step.picture2, step.alt2) : '',
  ...step.do.map(para),
  ...(step.say ?? []).map((item) => said(item, data)),
  step.note ? para(step.note) : '',
  ...(step.differ ?? []).map(({ topic, text }) => para(`${topic} ${/[?.]$/.test(topic) ? '' : '- '}${text}`)),
  step.women ? para(`For women: ${step.women}`) : '',
].join('');

function prayerPage(prayer, guide) {
  const byId = new Map(guide.prayer.map((step) => [step.id, step.short]));
  const aloud = prayer.aloud === 0 ? 'recited quietly' : prayer.aloud === prayer.rakahs ? 'recited aloud' : `with the first ${prayer.aloud} recited aloud`;
  const sunnah = [prayer.before && `${prayer.before} before`, prayer.after && `${prayer.after} after`].filter(Boolean).join(' and ');
  const facts = `${prayer.name} is ${prayer.rakahs} rak‘ahs, ${aloud}.${sunnah ? ` Regular Sunnah rak‘ahs: ${sunnah}.` : ''}`;
  return {
    path: `times/${prayer.id}`,
    title: `How to pray ${prayer.name}: ${prayer.rakahs} rakahs step by step`,
    description: summary(`${facts} Each rak‘ah in order, with drawings, words and sources.`),
    heading: prayer.name,
    html: [
      para(`${prayer.time}. ${facts}`),
      ...prayerPlan(prayer.rakahs).map(({ rakah, steps }) => heading(`Rak‘ah ${rakah}`) + list(steps.map((id) => byId.get(id)))),
      prayer.id === 'isha' ? para(guide.prayersNote) : '',
      links([[`${HOME}/prayer`, 'Each step, with a drawing and what to say'], [`${HOME}/wudu`, 'How to make wudu'], [HOME, 'How to pray']]),
    ].join(''),
  };
}

export async function pages(load) {
  const [guide, { entries }, fatihah] = await Promise.all([...files, 'data/quran/surah-1.json'].map((file) => load(`/${file}`)));
  const html = stepHtml({ guide, entries, fatihah });
  return [
    {
      path: '',
      title: 'How to pray in Islam, step by step with pictures',
      description: 'Learn wudu and the prayer (salah) one step at a time: a drawing for each step, the Arabic with its meaning, and where the schools of law differ.',
      html: [
        para(guide.teacher),
        links([
          [`${HOME}/wudu`, `Wudu in ${guide.wudu.length} steps`],
          [`${HOME}/prayer`, `The prayer in ${guide.prayer.length} steps`],
          ...guide.prayers.map((prayer) => [`${HOME}/times/${prayer.id}`, `${prayer.name}: ${prayer.rakahs} rak‘ahs. ${prayer.time}`]),
          [`${HOME}/before`, 'Before you pray, and what breaks the prayer'],
        ]),
        heading('Wudu'),
        list(guide.wudu.map((step) => step.title)),
        heading('The prayer'),
        list(guide.prayer.map((step) => step.title)),
      ].join(''),
    },
    {
      path: 'wudu',
      title: 'How to make wudu, step by step with pictures',
      description: `Wudu in ${guide.wudu.length} steps with a drawing for each: hands, mouth, nose, face, arms, head, ears and feet, and the dua to say after wudu.`,
      heading: 'Wudu',
      html: guide.wudu.map(html).join('') + links([[`${HOME}/prayer`, 'The prayer, one step at a time'], [HOME, 'How to pray']]),
    },
    {
      path: 'prayer',
      title: 'Steps of salah: what to do and say in the prayer',
      description: 'Every step of the prayer from the intention to the salam, with a drawing, the Arabic words, how to say them and what they mean.',
      heading: 'The prayer',
      html: guide.prayer.map(html).join('') + links([[`${HOME}/wudu`, 'How to make wudu'], [HOME, 'How to pray']]),
    },
    ...guide.prayers.map((prayer) => prayerPage(prayer, guide)),
    {
      path: 'before',
      title: 'Before you pray, and what breaks wudu and the prayer',
      description: 'A short checklist before the prayer, what ends wudu, what breaks the prayer, and what to do if you cannot stand or if you lose count.',
      heading: 'Before you pray',
      html: guide.before.map((section) => heading(section.title)
        + list(section.items.map((item) => `${item.lead ? `${item.lead}: ` : ''}${item.text}`))
        + (section.note ? para(section.note) : '')).join('') + links([[HOME, 'How to pray']]),
    },
  ];
}
