// What the pages in this folder are written with. Everything here escapes what it is given.

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

/** Cut to what a search result shows, at a word. */
export function summary(text, limit = 155) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : limit).replace(/[,;:.\s]+$/, '')}…`;
}

export const para = (text) => `<p>${escapeHtml(text)}</p>`;
export const heading = (text, level = 3) => `<h${level}>${escapeHtml(text)}</h${level}>`;
export const arabic = (text) => `<p lang="ar" dir="rtl">${escapeHtml(text)}</p>`;
export const list = (items) => `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
/** [[address, text], ...] as links, which is also how a crawler finds the pages under this one. */
export const links = (items) => `<ul>${items.map(([href, text]) => `<li><a href="${escapeHtml(href)}">${escapeHtml(text)}</a></li>`).join('')}</ul>`;
