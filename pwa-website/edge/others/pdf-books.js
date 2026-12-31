import { heading, links, para } from '../html.js';

export const files = ['js/others/pdf-books.js'];
export const exact = true;

export async function pages(load) {
  const { entries } = await load('/data/duas.json');
  return [{
    path: '',
    title: 'Quran PDF in Arabic and English, and Hisn al-Muslim PDF',
    description: 'Free PDF books to save, share or print: the whole Quran in Arabic, the Quran with English translation, and all the duas of Hisn al-Muslim.',
    heading: 'PDF books',
    html: heading('The Quran')
      + para('All 114 surahs and 6,236 ayahs in Arabic, in the Uthmani script. The list of contents leads to every surah, each page names its surah and juz, and the text can be searched and copied.')
      + links([['/books/quran-arabic.pdf', 'The Quran in Arabic (PDF)'], ['/books/quran-arabic-english.pdf', 'The Quran in Arabic and English, Saheeh International (PDF)']])
      + heading('Hisn al-Muslim')
      + para(`All ${entries.length} chapters of duas and remembrances: the Arabic, how to say it, what it means, and the source of each.`)
      + links([['/books/hisn-al-muslim.pdf', 'Hisn al-Muslim in Arabic and English (PDF)']])
      + para('Every dua, surah and hadith on the site also has a PDF of its own, from the button under its text.'),
  }];
}
