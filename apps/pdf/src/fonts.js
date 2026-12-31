// The fonts, all under the SIL Open Font Licence, which allows embedding in documents (fonts/OFL.txt).
//   Amiri          Arabic of the duas and hadith
//   Amiri Quran    the Quran, made for its script: every pause sign, small letter and ayah number
//   Gentium Plus   the English, and transliteration with all its dots and long vowels
//   Noto Sans      labels, headings and buttons
export const FONT_FILES = {
  arabic: ['Amiri', 'Amiri-Regular.ttf'],
  quran: ['AmiriQuran', 'AmiriQuran.ttf'],
  serif: ['GentiumPlus', 'GentiumPlus-Regular.ttf'],
  serifItalic: ['GentiumPlus-Italic', 'GentiumPlus-Italic.ttf'],
  sans: ['NotoSans', 'NotoSans-Regular.ttf'],
  sansBold: ['NotoSans-Bold', 'NotoSans-Bold.ttf'],
};

/** `read(file)` gives a font file's bytes. */
export async function openFonts(harfbuzz, read) {
  const entries = await Promise.all(Object.entries(FONT_FILES).map(async ([key, [name, file]]) => (
    [key, { name, font: harfbuzz.openFont(await read(file)), mushaf: key === 'quran', cache: new Map() }]
  )));
  return Object.fromEntries(entries);
}
