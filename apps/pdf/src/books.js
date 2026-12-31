// The whole Quran and the whole of Hisn al-Muslim as books: a cover, a list of contents to press, and
// every surah or chapter one after another. Built with the site (tools/make-books.mjs), from the data
// it is built with, because a book this size is too much work to do while somebody waits.

import { drawLogo, drawPattern, drawStar } from './art.js';
import {
  BOTTOM, Book, CREAM, GOLD, GOLD_LIGHT, HEIGHT, INK, INNER, LINE, MARGIN, MUTED, SITE, SOFT, TEAL, TEAL_LINE, WHITE, WIDTH,
  arabicNumber, mushaf, readings, withMeaning,
} from './documents.js';
import { paragraph } from './layout.js';

const BRASS = '#c39a52';
const ROW = 19;
const ROWS = Math.floor((BOTTOM - 92) / ROW);
const centred = (lineHeight, extra) => ({ width: INNER, lineHeight, align: 'center', ...extra });

function cover(book, { arabicTitle, title, lines }) {
  const { pdf } = book;
  book.cover = pdf.addPage();
  pdf.rect(0, 0, WIDTH, HEIGHT, TEAL);
  drawPattern(pdf, 0, 0, WIDTH, HEIGHT, TEAL_LINE);
  pdf.rect(20, 20, WIDTH - 40, HEIGHT - 40, null, { stroke: BRASS, lineWidth: 1.1, radius: 14 });
  pdf.rect(25, 25, WIDTH - 50, HEIGHT - 50, null, { stroke: BRASS, lineWidth: 0.5, radius: 10 });
  drawLogo(pdf, WIDTH / 2 - 24, 92, 48, GOLD_LIGHT);
  book.text({ text: arabicTitle, style: book.style('arabic', 46, GOLD_LIGHT) }, MARGIN, 178, centred(84, { rtl: true, baseline: 0.62 }), 'H1');
  book.text({ text: title, style: book.style('bold', 26, WHITE) }, MARGIN, 276, centred(36), 'H1');
  let y = 318;
  for (const text of lines) y += book.text({ text, style: book.style('serif', 13, '#cfe0dd') }, MARGIN + 30, y, { ...centred(20), width: INNER - 60 });
  pdf.line(WIDTH / 2 - 60, y + 22, WIDTH / 2 - 14, y + 22, BRASS);
  pdf.line(WIDTH / 2 + 14, y + 22, WIDTH / 2 + 60, y + 22, BRASS);
  drawStar(pdf, WIDTH / 2, y + 22, 5, { fill: BRASS });
  book.text({ text: 'Fortress of Muslim', style: book.style('bold', 12, WHITE) }, MARGIN, HEIGHT - 92, centred(18));
  book.text({ text: 'fortressofmuslim.org', style: book.style('sans', 9.5, '#cfe0dd') }, MARGIN, HEIGHT - 74, centred(15));
  pdf.link(WIDTH / 2 - 90, HEIGHT - 94, 180, 38, SITE, 'Fortress of Muslim');
}

/**
 * Keeps pages for the contents, and returns what fills them in once every row's page is known. A row is
 * { number, title, note, arabic, page, top }.
 */
function contents(book, count) {
  const { pdf } = book;
  const pages = [];
  for (let i = 0; i < Math.ceil(count / ROWS); i += 1) {
    book.runningTitle = 'Contents';
    book.newPage();
    pages.push(pdf.page);
  }
  pdf.bookmark('Contents', pages[0]);
  const at = pdf.structure.length;
  return (rows) => {
    const after = pdf.structure.splice(at);
    rows.forEach((row, i) => {
      const line = i % ROWS;
      pdf.page = pages[Math.floor(i / ROWS)];
      if (!line) book.text({ text: 'Contents', style: book.style('bold', 16, TEAL) }, MARGIN, 58, { width: INNER, lineHeight: 24 }, 'H1');
      const y = 90 + line * ROW;
      if (line) pdf.line(MARGIN, y - 2.5, WIDTH - MARGIN, y - 2.5, '#ece7da', 0.4);
      const options = { lineHeight: 14 };
      const number = pdf.pages.indexOf(row.page) + 1;
      const arabicStyle = book.style('arabic', 12, GOLD);
      const arabicWidth = row.arabic ? paragraph({ text: row.arabic, style: arabicStyle }, { ...options, rtl: true, width: 1000 }).lines[0].width : 0;
      // The English comes first: an Arabic title that would cut it short is left out of the list.
      const natural = paragraph({ text: row.title, style: book.style('bold', 9, INK) }, { ...options, width: 5000 }).lines[0].width;
      const showArabic = natural + arabicWidth + 10 < INNER - 54;
      const room = INNER - 24 - 30 - (showArabic ? arabicWidth + 10 : 0);
      const title = shorten(book, row.title, 'bold', 9, room);
      const titleWidth = paragraph({ text: title, style: book.style('bold', 9, INK) }, { ...options, width: 1000 }).lines[0].width;
      book.text({ text: String(row.number), style: book.style('sans', 8.5, MUTED) }, MARGIN, y, { ...options, width: 22 });
      book.text({ text: title, style: book.style('bold', 9, INK) }, MARGIN + 24, y, { ...options, width: room + 2 });
      if (row.note && room - titleWidth > 60) {
        book.text({ text: shorten(book, row.note, 'serif', 9.5, room - titleWidth - 8), style: book.style('serif', 9.5, SOFT) }, MARGIN + 24 + titleWidth + 8, y, { ...options, width: room - titleWidth });
      }
      if (showArabic && row.arabic) book.text({ text: row.arabic, style: arabicStyle }, WIDTH - MARGIN - 30 - arabicWidth - 1, y - 1, { ...options, width: arabicWidth + 1, rtl: true });
      book.text({ text: String(number), style: book.style('sans', 8.5, MUTED) }, WIDTH - MARGIN - 26, y, { ...options, width: 26, align: 'end' });
      pdf.jump(MARGIN, y - 2, INNER, ROW, row.page, row.top, `${row.title}, page ${number}`);
    });
    pdf.structure.push(...after);
  };
}

function shorten(book, text, kind, size, room) {
  const width = (value) => paragraph({ text: value, style: book.style(kind, size, INK) }, { width: 5000, lineHeight: 12 }).lines[0].width;
  let short = text;
  while (width(short) > room && short.includes(' ')) short = `${short.replace(/…$/, '').split(' ').slice(0, -1).join(' ')}…`;
  return short;
}

/** The band that opens a surah inside the book. Returns where it stands. */
function opening(book, surah, bismillah) {
  const { pdf } = book;
  const height = 46;
  const place = { page: pdf.page, top: book.y - 6 };
  const { y } = book;
  pdf.rect(MARGIN, y, INNER, height, TEAL, { radius: 9 });
  pdf.clipped(MARGIN, y, INNER, height, () => drawPattern(pdf, MARGIN, y, INNER, height, TEAL_LINE), 9);
  pdf.rect(MARGIN + 3, y + 3, INNER - 6, height - 6, null, { radius: 7, stroke: BRASS, lineWidth: 0.6 });
  const side = { width: INNER / 2 - 24 };
  book.text({ text: `سورة ${surah.nameArabic}`, style: book.style('arabic', 19, GOLD_LIGHT) }, WIDTH / 2 + 8, y + 7, { ...side, lineHeight: 32, rtl: true, align: 'start', baseline: 0.68 }, 'H1');
  book.text({ text: `${surah.number}. ${surah.nameSimple}`, style: book.style('bold', 11, WHITE) }, MARGIN + 16, y + 9, { ...side, lineHeight: 15 }, 'H1');
  book.text({ text: `${surah.nameEnglish} · ${surah.ayahCount} ayahs`, style: book.style('serif', 9, '#cfe0dd') }, MARGIN + 16, y + 24, { ...side, lineHeight: 13 });
  pdf.link(MARGIN, y, INNER, height, `${SITE}/quran/${surah.number}/1`, `Listen to Surah ${surah.nameSimple} on the site`);
  book.y += height + 6;
  if (bismillah) book.flow({ text: bismillah, style: book.style('quran', 17, TEAL) }, { rtl: true, align: 'center', lineHeight: 35, baseline: 0.62, gap: 0 });
  else book.y += 4;
  return place;
}

/** The last page: where the text is from, and the way to the site. */
function closing(book, { about, ...invitation }) {
  book.runningTitle = 'About this book';
  book.newPage();
  book.pdf.bookmark('About this book', book.pdf.page);
  book.y = 70;
  book.flow({ text: 'About this book', style: book.style('bold', 16, TEAL) }, { lineHeight: 26, gap: 8, role: 'H1' });
  for (const text of about) book.flow({ text, style: book.style('serif', 11.5, SOFT) }, { lineHeight: 17, gap: 8 });
  book.y += 12;
  book.invitation(invitation);
}

/**
 * `surahs` is [{ ...facts, ayahs: [{ n, text, translation? }] }] in order, `juz` the thirty of
 * data/quran/juz.json. With translations each ayah has its English under it.
 */
export async function quranPdf({ surahs, juz, bismillah }, { harfbuzz, fonts, date }) {
  const english = Boolean(surahs[0].ayahs[0].translation);
  const book = new Book({
    harfbuzz, fonts, date,
    title: english ? 'The Quran in Arabic and English: Saheeh International' : 'The Quran in Arabic: all 114 surahs in the Uthmani script',
    subject: `The complete Quran in Arabic${english ? ' with the Saheeh International English translation' : ''}, all 114 surahs and 6,236 ayahs, with a list of contents to press. Free from Fortress of Muslim.`,
    keywords: `Quran, Quran PDF, Quran in Arabic${english ? ' and English, Saheeh International' : ''}, Uthmani script, mushaf, القرآن الكريم`,
  });
  book.whole = true;
  const { pdf } = book;
  cover(book, { arabicTitle: 'القرآن الكريم', title: 'The Quran', lines: english ? ['All 114 surahs in Arabic and English', 'Translation: Saheeh International'] : ['All 114 surahs in Arabic', 'Uthmani script'] });
  const fill = contents(book, surahs.length);
  const rows = [];
  const d = (value) => value * (english ? 0.78 : 0.84);
  const marker = (n) => `\u06dd${arabicNumber(n)}`;
  const juzOf = (surah, ayah) => juz.findLast(({ start }) => start.surah < surah || (start.surah === surah && start.ayah <= ayah)).number;
  // What stands at the top of each page. A page that opens in the middle of an ayah belongs to that ayah.
  const pageJuz = [];
  let last;
  const label = (top) => {
    const page = pdf.pages.length - 1;
    if (top) pageJuz[page] ??= top;
    for (let i = page; i >= 0 && !pageJuz[i] && i >= firstPage; i -= 1) pageJuz[i] = last;
  };
  book.runningTitle = '';
  book.newPage();
  const firstPage = pdf.pages.length - 1;
  for (const surah of surahs) {
    const opens = surah.bismillahPre && surah.number !== 1 ? bismillah : null;
    const write = english ? withMeaning : mushaf;
    // The band, the bismillah and the start of the first ayah stand on one page.
    // Al-Fatihah has its page to itself, as in a mushaf.
    if (surah.number === 2 || (book.y > 60 && book.room() < 56 + (opens ? 35 : 4) + write.needs(book, surah.ayahs, marker, d))) book.newPage();
    else if (book.y > 60) book.y += 4;
    let fresh = book.y <= 60;
    const place = opening(book, surah, opens);
    rows.push({ number: surah.number, title: surah.nameSimple, note: surah.nameEnglish, arabic: surah.nameArabic, ...place });
    pdf.bookmark(`${surah.number}. ${surah.nameSimple} (${surah.nameEnglish})`, place.page, place.top);
    write(book, surah.ayahs, marker, d, (ayahs) => {
      label(fresh || book.y <= 60 ? { surah, juz: juzOf(surah.number, ayahs[0].n) } : undefined);
      fresh = false;
      last = { surah, juz: juzOf(surah.number, ayahs.at(-1).n) };
    });
    label();
  }
  // The top of each page: the surah it begins with and the juz it is in.
  pageJuz.forEach(({ surah, juz: number }, index) => {
    pdf.page = pdf.pages[index];
    book.text({ text: `${surah.nameSimple} · ${surah.nameEnglish}`, style: book.style('sans', 8, MUTED) }, MARGIN + 19, 23, { width: INNER - 90, lineHeight: 12 });
    book.text({ text: `Juz ${number}`, style: book.style('sans', 8, MUTED) }, WIDTH - MARGIN - 60, 23, { width: 60, lineHeight: 12, align: 'end' });
  });
  pdf.page = pdf.pages.at(-1);
  closing(book, {
    about: [
      'This is the complete Quran, 114 surahs and 6,236 ayahs, in the Uthmani script and the reading of Hafs from Asim.',
      `Arabic text via Quran.com.${english ? ' English translation by Saheeh International: it gives the meaning of the Quran and is not the Quran itself.' : ''} Every ayah in this file was compared, letter for letter, with the text on fortressofmuslim.org when it was made.`,
      'If you find anything that looks wrong, please write to support@fortressofmuslim.org so it can be put right.',
      'Press the name of a surah in the list of contents to go to it, or the band at the start of a surah to hear it on the site.',
    ],
    url: `${SITE}/quran/1/1`,
    title: 'Listen as you read',
    note: 'Hear the recitation ayah by ayah, with tajweed colours. Free and without adverts.',
    button: 'Open the Quran',
  });
  fill(rows);
  return book.finish();
}

/** Every chapter of Hisn al-Muslim. `entries` as in data/duas.json. */
export async function hisnPdf(entries, { harfbuzz, fonts, date }) {
  const total = entries.reduce((sum, entry) => sum + entry.parts.length, 0);
  const book = new Book({
    harfbuzz, fonts, date,
    title: 'Hisn al-Muslim (Fortress of the Muslim): duas in Arabic and English',
    subject: `All ${entries.length} chapters of Hisn al-Muslim: the Arabic, how to say it, the meaning and the source of each dua. Free from Fortress of Muslim.`,
    keywords: 'dua, Hisn al-Muslim, Fortress of the Muslim, daily duas, adhkar, حصن المسلم',
  });
  book.whole = true;
  book.density = 0.93;
  const { pdf } = book;
  cover(book, { arabicTitle: 'حصن المسلم', title: 'Hisn al-Muslim', lines: ['Fortress of the Muslim', `${total} duas and remembrances in Arabic, with how to say them and what they mean`] });
  const fill = contents(book, entries.length);
  const rows = [];
  book.runningTitle = 'Hisn al-Muslim';
  book.newPage();
  for (const entry of entries) {
    book.runningTitle = `${entry.id}. ${entry.title}`;
    const arabic = { text: entry.titleArabic ?? '', style: book.style('arabic', 13, GOLD) };
    const title = { text: entry.title, style: book.style('bold', 12, TEAL) };
    const width = INNER - 46;
    const height = 16 + book.measure(title, { width, lineHeight: 17 }) + (entry.titleArabic ? book.measure(arabic, { width, lineHeight: 23, rtl: true }) : 0);
    const below = entry.parts.length > 1 ? 20 : 10;
    if (book.y > 60 && book.room() < Math.max(190, 14 + height + below + readings.needs(book, entry))) book.newPage();
    else if (book.y > 60) book.y += 14;
    const { y } = book;
    const place = { page: pdf.page, top: y - 6 };
    pdf.rect(MARGIN, y, INNER, height, CREAM, { radius: 9, stroke: LINE });
    drawStar(pdf, MARGIN + 21, y + height / 2, 13, { fill: WHITE, stroke: BRASS, lineWidth: 0.8 });
    book.text({ text: String(entry.id), style: book.style('bold', 8.5, GOLD) }, MARGIN + 6, y + height / 2 - 6, { width: 30, lineHeight: 12, align: 'center' });
    const used = book.text(title, MARGIN + 40, y + 8, { width, lineHeight: 17 }, 'H1');
    if (entry.titleArabic) book.text(arabic, MARGIN + 40, y + 7 + used, { width, lineHeight: 23, rtl: true, align: 'end' }, 'H1');
    pdf.link(MARGIN, y, INNER, height, `${SITE}/hisn/chapter${entry.sequence}`, `${entry.title}, on the site`);
    book.y = y + height + below;
    rows.push({ number: entry.id, title: entry.title, arabic: entry.titleArabic, ...place });
    pdf.bookmark(`${entry.id}. ${entry.title}`, place.page, place.top);
    readings(book, entry);
  }
  closing(book, {
    about: [
      `Hisn al-Muslim, "Fortress of the Muslim", is a collection of duas and remembrances from the Quran and the Sunnah, compiled by Said bin Ali bin Wahf al-Qahtani. This book holds all ${entries.length} chapters as they are on fortressofmuslim.org.`,
      'The source of each dua stands under it.',
      'If you find anything that looks wrong, please write to support@fortressofmuslim.org so it can be put right.',
      'Press a chapter in the list of contents to go to it, or the heading of a chapter to open it on the site, where many of the duas can be heard.',
    ],
    url: SITE,
    title: 'Hear the duas and save them',
    note: 'Free, without adverts, and it works offline once saved to your phone.',
    button: 'Open the site',
  });
  fill(rows);
  return book.finish();
}
