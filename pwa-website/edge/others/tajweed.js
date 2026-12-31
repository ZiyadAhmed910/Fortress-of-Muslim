import { arabic, heading, links, list, para, summary } from '../html.js';

// The same words as the guide's own screens (js/others/tajweed.js), from the same data.
export const files = ['data/others/tajweed/guide.json'];

const typed = (term) => term.replace(/[’‘]/g, "'");
const words = (example) => example.p.join('');

function titleOf({ term, name }) {
  const title = `${typed(term)} in tajweed: ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  return title.length <= 66 ? title : `${typed(term)} in tajweed`;
}

function lessonPage(lesson, { ex, colours }) {
  const colour = colours.find((entry) => entry.id === lesson.colour);
  const letters = Object.entries(lesson.letters?.by ?? {});
  return {
    path: lesson.id,
    title: titleOf(lesson),
    description: summary(`${lesson.term} (${lesson.ar}). ${lesson.short} ${lesson.what}`),
    heading: lesson.name,
    html: [
      para(`${lesson.term}, ${lesson.ar}. ${colour.name}: ${colour.does.toLowerCase()}. ${lesson.length.label}.`),
      para(lesson.short),
      heading('What happens'),
      para(lesson.what),
      heading('How to say it'),
      list([...lesson.how, lesson.tip]),
      letters.length ? heading(lesson.letters.title) + list(letters.map(([letter, n]) => `${letter}: ${words(ex[n])} (Quran ${ex[n].k})`)) : '',
      heading('In the Quran'),
      ...lesson.ex.map((n) => arabic(words(ex[n])) + links([[`/quran/${ex[n].k.replace(':', '/')}`, `${ex[n].n} ${ex[n].k}`]])),
      lesson.onSite ? heading('On this site') + para(lesson.onSite) : '',
      lesson.differ ? heading('Good to know') + para(lesson.differ) : '',
      links([['/others/tajweed', 'All the tajweed colours and rules']]),
    ].join(''),
  };
}

export async function pages(load) {
  const guide = await load('/data/others/tajweed/guide.json');
  return [
    {
      path: '',
      title: 'Tajweed rules and colours explained, with examples',
      description: 'What each tajweed colour in the Quran means, with a short lesson for every rule, examples from the Quran to hear, and practice. Hafs from Asim.',
      html: [
        para('What the colours in the Quran mean, one simple rule at a time. Every example comes from the Quran, and you can hear a reciter read it.'),
        ...guide.colours.map((colour) => heading(`${colour.name}: ${colour.does.toLowerCase()}`)
          + links(guide.lessons.filter((lesson) => lesson.colour === colour.id).map((lesson) => [`/others/tajweed/${lesson.id}`, `${lesson.name} (${lesson.term}): ${lesson.short}`]))),
        links([['/others/tajweed/basics', guide.basics.title], ['/others/tajweed/about', 'About this guide']]),
      ].join(''),
    },
    ...guide.lessons.map((lesson) => lessonPage(lesson, guide)),
    {
      path: 'basics',
      title: 'Tajweed for beginners: the words you need first',
      description: summary(`${guide.basics.intro} ${guide.basics.words.map((word) => word.name).join(', ')}.`),
      heading: guide.basics.title,
      html: para(guide.basics.intro) + guide.basics.words.map((word) => heading(word.name) + para(word.text)).join(''),
    },
    {
      path: 'about',
      title: 'Where this tajweed guide comes from',
      description: summary(guide.about[0].text[0]),
      heading: 'About this guide',
      html: guide.about.map((part) => heading(part.title) + part.text.map(para).join('')).join(''),
    },
  ];
}
