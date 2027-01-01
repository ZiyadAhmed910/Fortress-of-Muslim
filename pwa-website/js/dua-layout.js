// How one reading of a dua is laid out, in the app, in what is shared and in the edge Worker's pages
// (edge/pages.js; so no DOM here). A reading is a list of pieces in the order they are shown, and each
// piece says what it is: docs/dua-data.md.

const LABELS = { note: 'Note', virtue: 'The reward' };
const ORIGIN = 'https://fortressofmuslim.org';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const recited = (role) => role !== 'instruction' && role !== 'virtue';

/** "Then say:" and the like only join two blocks. Anything longer explains something. */
const isLeadIn = (segment) => segment.text.length <= 44 && segment.text.endsWith(':');

export const linkPath = (segment) => (segment.dua ? `/hisn/chapter${segment.dua}` : `/quran/${segment.surah}/${segment.from || 1}`);

/** The pieces of a reading in display order: with nothing to recite, the meaning leads. */
export function orderedPieces(part, role = 'supplication') {
  if (recited(role)) return part;
  const first = part.findIndex((segment) => segment.kind === 'arabic');
  const meaning = part.findIndex((segment) => segment.kind === 'translation');
  if (first < 0 || meaning < first) return part;
  const pieces = part.slice();
  pieces.splice(first, 0, ...pieces.splice(meaning, 1));
  return pieces;
}

const arabicLine = (text) => `<span class="segment-arabic" dir="rtl" lang="ar">${escapeHtml(text)}</span>`;
const label = (text) => `<span class="segment-label">${escapeHtml(text)}</span>`;

function piece(segment, shown, words) {
  const text = escapeHtml(segment.text);
  // Where the English is a few words, the Arabic that says the same stands beside it.
  const beside = segment.arabic ? ` ${arabicLine(segment.arabic)}` : '';
  const narration = beside && `<details class="segment-narration"><summary>In Arabic</summary>${beside}</details>`;
  const once = (name) => (shown.has(segment.kind) ? '' : label(name));
  switch (segment.kind) {
    case 'context':
      return isLeadIn(segment)
        ? `<p class="segment lead-in">${text}${beside}</p>`
        : `<div class="segment context">${once('When and how')}<p>${text}</p>${narration}</div>`;
    case 'heading': return `<h3 class="segment heading">${text}${beside}</h3>`;
    case 'arabic': return `<p class="segment arabic${words ? '' : ' quiet'}" dir="rtl" lang="ar">${text}</p>`;
    case 'count': return `<p class="segment count"><span>${text}</span>${beside}</p>`;
    case 'transliteration': return `<p class="segment transliteration">${once('Pronunciation')}${text}</p>`;
    case 'translation': return `<p class="segment translation">${words ? once('Meaning') : ''}${text}</p>`;
    case 'note':
    case 'virtue': return `<div class="segment ${segment.kind}">${label(segment.label || LABELS[segment.kind])}<p>${text}</p>${narration}</div>`;
    case 'link': return `<a class="segment link" href="${linkPath(segment)}">${text}</a>`;
    default: return `<p class="segment ${escapeHtml(segment.kind)}">${text}</p>`;
  }
}

/** One reading as the reader shows it. */
export function partHtml(part, role = 'supplication') {
  const shown = new Set();
  return orderedPieces(part, role).map((segment) => {
    const html = piece(segment, shown, recited(role));
    // Under a heading a new text starts, such as the evening one, and its lines are named again.
    if (segment.kind === 'heading') shown.clear();
    if (segment.kind !== 'context' || !isLeadIn(segment)) shown.add(segment.kind);
    return html;
  }).join('');
}

/** One reading as plain text, for Share and Copy: the same pieces, each saying what it is. */
export function partText(part, role = 'supplication') {
  return orderedPieces(part, role).map((segment) => {
    const arabic = segment.arabic && segment.kind !== 'count' ? `\n${segment.arabic}` : '';
    if (segment.kind === 'heading') return `\n${segment.text}`;
    if (segment.kind === 'count') return `(${segment.text})`;
    if (LABELS[segment.kind]) return `${segment.label || LABELS[segment.kind]}: ${segment.text}${arabic}`;
    if (segment.kind === 'link') return `${segment.text}: ${ORIGIN}${linkPath(segment)}`;
    return `${segment.text}${arabic}`;
  }).join('\n').trim();
}

/** Everything written in a reading, for search. */
export const partWords = (part) => part.flatMap((segment) => [segment.text, segment.arabic, segment.label]).filter(Boolean).join(' ');
