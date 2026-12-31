// The whole Quran and the whole of Hisn al-Muslim as PDF books. They are made with each version of the
// site (apps/pdf/tools/make-books.mjs), so they always hold the text the app itself shows.
//
// The buttons are ordinary links with data-pdf, so js/pdf.js looks after them: a new tab in a browser,
// the share sheet in the installed app.

const BOOKS = [
  { file: 'quran-arabic', arabic: 'القرآن الكريم', title: 'The Quran', text: 'All 114 surahs in Arabic, in the Uthmani script, with a list of contents you can press.' },
  { file: 'quran-arabic-english', arabic: 'القرآن الكريم', title: 'The Quran with English', text: 'Every ayah in Arabic with its meaning under it. Translation: Saheeh International.' },
  { file: 'hisn-al-muslim', arabic: 'حصن المسلم', title: 'Hisn al-Muslim', text: 'All 132 chapters of duas, with the Arabic, how to say it, the meaning and the source.' },
];

export async function mount(root, ctx) {
  ctx.setTitle('PDF books', 'To save, share or print');
  root.innerHTML = `
    ${BOOKS.map((book) => `
      <section class="pdf-book o-card">
        <a class="pdf-book-cover" href="/books/${book.file}.pdf" target="_blank" rel="noopener" data-pdf="book" tabindex="-1" aria-hidden="true">
          <span lang="ar" dir="rtl">${book.arabic}</span><small>${book.title}</small>
        </a>
        <div>
          <h2>${book.title}</h2>
          <p>${book.text}</p>
          <a class="o-button" href="/books/${book.file}.pdf" target="_blank" rel="noopener" data-pdf="book" aria-label="Open ${book.title} as a PDF">Open the PDF</a>
          <span class="pdf-book-size" data-size="${book.file}"></span>
        </div>
      </section>`).join('')}
    <p class="pdf-book-note">Only want one? Every dua, surah and hadith has its own PDF button under the text.</p>`;
  // The size is a courtesy; the buttons work without it.
  fetch('/books/sizes.json', { signal: ctx.signal }).then((response) => response.json()).then((sizes) => {
    for (const { file } of BOOKS) root.querySelector(`[data-size="${file}"]`).textContent = `${(sizes[`${file}.pdf`] / 1048576).toFixed(1)} MB`;
  }).catch(() => {});
  return { onRoute() {}, unmount() {} };
}
