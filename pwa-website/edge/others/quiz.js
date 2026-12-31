// What a search engine, or anyone before the app has started, reads at /others/quiz and at each
// topic under it. One page per topic, none per question: and the sample questions stand here
// without their choices or answers, because the same address is where they are played.
import { heading, links, list, para } from '../html.js';

export const files = ['data/others/quiz/questions.json'];

// Every other address under /others/quiz (today's five, a game half way through) is the quiz itself.
export const exact = false;

const TOPIC_PAGES = {
  quran: {
    title: 'Quran quiz: questions and answers about the Quran',
    description: 'A free Quran quiz: how it was sent down, its surahs, juz and best known ayahs. Each answer is explained and names its source.',
    about: 'How the Quran was sent down, how it is divided, and what its best known surahs and ayahs are.',
  },
  surahs: {
    title: 'Surah quiz: names, meanings and opening words',
    description: 'Learn the surahs by playing: match a surah with its meaning, its number, its opening words, or a recitation you listen to.',
    about: 'The names of the surahs, what those names mean, where they stand in the Quran, and how they begin.',
  },
  creation: {
    title: 'Animals and nature in the Quran: a quiz',
    description: 'A quiz on the animals, trees and skies the Quran speaks of, from the bee and the ant to the olive, with the ayah behind each question.',
    about: 'The creatures and the signs in nature that the Quran speaks of, each question with the ayah it comes from.',
  },
  faith: {
    title: 'Pillars of Islam and iman: an easy quiz',
    description: 'Questions on the five pillars of Islam and the pillars of iman: what Muslims believe, with a short explanation and a source for each.',
    about: 'The five pillars of Islam, the pillars of iman, and what Muslims believe about Allah, the angels, the books and the Last Day.',
  },
  prayer: {
    title: 'Salah and wudu quiz: the five daily prayers',
    description: 'Test what you know of the five daily prayers, the call to prayer and wudu, with a short explanation and a source after each answer.',
    about: 'The five daily prayers and when they are, the call to prayer, and wudu.',
  },
  ramadan: {
    title: 'Ramadan quiz: fasting, zakah and Eid',
    description: 'A Ramadan quiz for children and adults: fasting, suhur and iftar, Laylat al-Qadr, zakah and Eid, with a source for each answer.',
    about: 'Fasting in Ramadan, the Night of Decree, zakah and charity, and the two Eids.',
  },
  hajj: {
    title: 'Hajj quiz: the pilgrimage and the Islamic months',
    description: 'Questions on Hajj, the Kaaba, Arafah and Mina, and on the twelve months of the Islamic year, for children and adults.',
    about: 'The rites and the places of Hajj, and the months of the Islamic year.',
  },
  prophets: {
    title: 'Prophets in Islam quiz: stories from the Quran',
    description: 'A quiz on the prophets named in the Quran, from Adam to Isa, peace be upon them, with the ayah behind each question.',
    about: 'The prophets named in the Quran, peace be upon them, and what the Quran tells of them.',
  },
  seerah: {
    title: 'Seerah quiz: the life of Prophet Muhammad ﷺ',
    description: 'Questions on the life of the Prophet Muhammad ﷺ: the first revelation, the hijrah, the years in Madinah, and more, each with its source.',
    about: 'The life of the Prophet Muhammad ﷺ, from Makkah to Madinah: the first revelation, the hijrah and what followed.',
  },
  companions: {
    title: 'Companions of the Prophet ﷺ: a sahabah quiz',
    description: 'How well do you know the sahabah? A quiz on the companions of the Prophet ﷺ and what each of them is remembered for.',
    about: 'The companions of the Prophet ﷺ, men and women, and what each of them is remembered for.',
  },
  manners: {
    title: 'Islamic manners and everyday duas: a quiz',
    description: 'Good character and the words Muslims say every day: greetings, eating, sneezing, travelling and more, in a quiz for the family.',
    about: 'Good character, and the short words said through the day: when eating, greeting, sneezing and travelling.',
  },
  places: {
    title: 'Islamic places quiz: Makkah, Madinah and beyond',
    description: 'A quiz with pictures on places Muslims should know: Makkah, Madinah, Jerusalem, and the mosques and mountains around them.',
    about: 'Places every Muslim hears of: Makkah, Madinah, Jerusalem, and the mosques and mountains around them.',
  },
};

/** Up to five questions that make sense on their own, taken evenly from the topic. */
function samples(questions) {
  const plain = questions.filter((question) => !question.image && !question.audio && !question.arabic
    && question.prompt.endsWith('?') && question.prompt.length > 24);
  const step = Math.max(1, Math.floor(plain.length / 5));
  return plain.filter((_, index) => index % step === 0).slice(0, 5).map((question) => question.prompt);
}

export async function pages(load) {
  const { ages, topics, questions } = await load('/data/others/quiz/questions.json');
  const ageNames = ages.map((age) => age.name).join(', ');
  const topicLinks = topics.map((topic) => [`/others/quiz/topic/${topic.id}`, `${topic.name}: ${topic.blurb}`]);
  return [
    {
      path: '',
      title: 'Islamic quiz: daily questions for children and adults',
      description: 'Five Islamic quiz questions a day, and practice on the Quran, prayer, the prophets and more. Four age groups, free, with no account.',
      heading: 'Quiz',
      html: para(`Five questions every day, and ${topics.length} topics to practise. Choose an age group (${ageNames}) and the questions follow it.`)
        + para('Every answer comes with a short explanation and the ayah, hadith or reference behind it. There is no account: your stars and best scores stay on your device.')
        + heading('Topics') + links(topicLinks)
        + heading('Ways to play') + list([
          'Today’s five: the same five questions for everyone of your age group',
          'Beat the clock: as many as you can in one minute',
          'Match pairs: surahs with their meanings, and more',
          'Listen: hear an ayah and name the surah',
          'Try again: the ones you missed',
        ]),
    },
    ...topics.map((topic) => {
      const own = questions.filter((question) => question.topic === topic.id);
      const page = TOPIC_PAGES[topic.id];
      return {
        path: `topic/${topic.id}`,
        title: page.title,
        description: page.description,
        heading: topic.name,
        html: para(page.about)
          + para(`${own.length} questions for four age groups. Pick an answer, then read why it is right and where it comes from.`)
          + heading('Some of the questions') + list(samples(own))
          + heading('More topics') + links([['/others/quiz', 'All quiz topics'], ...topicLinks.filter(([href]) => !href.endsWith(`/${topic.id}`))]),
      };
    }),
  ];
}
