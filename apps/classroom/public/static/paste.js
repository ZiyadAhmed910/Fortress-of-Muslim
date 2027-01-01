// Turns a pasted list into questions. Understands a typed list, a Word list and cells copied from
// Excel or Google Sheets, in English, Arabic or Urdu.

// "1.", "1)", "Q1:", but not "7:30", "2.5" or "5 - 10", which are answers.
const NUMBER = /^\s*(?:q(?:uestion)?\s*)?[0-9\u0660-\u0669\u06f0-\u06f9]{1,3}\s*(?:[.):](?!\d)|-(?!\s*\d))\s*/i;
// "a)", "(b)" and "C." and their Arabic kin, or a bullet; but not the "E-" of "E-mail".
const LETTER = /^\s*(?:\(?([a-e\u0623\u0627\u0628\u062a\u062c\u062b\u062f\u0647])(?:[.)]|[\-:](?=\s))|[-\u2022\u25cf\u25e6o]\s)\s*/i;
/** The letter in front of an answer, so that "Answer: b" finds it, whichever Arabic order is used. */
const named = (text) => (text ?? '').toLowerCase().replace('\u0623', '\u0627');
const STAR = /^\s*(?:\*|\u2713|\u2714|\u2705|\+)\s*|\s*(?:\*|\u2713|\u2714|\u2705|\((?:correct|right|answer|\u0635\u062d\u064a\u062d)\))\s*$/gi;
const KEY = /^\s*(?:correct\s+)?(?:answer|ans|\u0627\u0644\u062c\u0648\u0627\u0628|\u062c\u0648\u0627\u0628)\s*[:=\-]\s*/i;
const YES = /^(?:true|yes|\u0635\u062d|\u0635\u062d\u064a\u062d|\u062f\u0631\u0633\u062a)$/i;
const NO = /^(?:false|no|\u062e\u0637\u0623|\u062e\u0637\u0627|\u063a\u0644\u0637)$/i;
const clean = (text) => text.replace(/\s+/g, ' ').trim();

function make(ask, answers, right) {
  const all = [...new Set(answers.map(clean).filter(Boolean))];
  const q = { ask: clean(ask), all, right: right ? clean(right) : '' };
  // "Yes" and "No" given as answers stay the teacher's own words.
  if (all.every((a) => (YES.test(a) || NO.test(a)) && !/^(yes|no)$/i.test(a)) && right && (YES.test(q.right) || NO.test(q.right))) {
    return { ask: q.ask, kind: 'tf', right: YES.test(q.right) ? 'True' : 'False', all: ['True', 'False'] };
  }
  if (q.right && !all.includes(q.right)) all.unshift(q.right);
  if (all.length > 4) q.many = true;
  return q;
}

/** What still has to be put right before the question can be added, or an empty string. */
export function trouble(q) {
  if (!q.ask) return 'The question is missing.';
  if (!q.all.length) return 'No answers found. You can add them later.';
  if (q.all.length < 2) return 'Only one answer found. Add a wrong one after adding it.';
  if (!q.right) return 'Which answer is right? Tap it.';
  if (q.many) return 'More than four answers. The first four are kept.';
  return '';
}

/** A heading above the first question is the name of the list, not a question. */
function dropTitle(out) {
  if (out.length > 1 && !out[0].all.length && !out[0].right && !/[?\u061f]$/.test(out[0].ask)) out.shift();
}

export function readList(text) {
  // Excel puts quotes round a cell with a line break in it, and doubles the ones inside.
  const cellsIn = text.replace(/\r/g, '').replace(/(^|[\t\n])"((?:[^"]|"")*)"(?=[\t\n]|$)/g, (all, before, cell) => (text.includes('\t') ? before + cell.replace(/""/g, '"').replace(/\s*\n\s*/g, ' ') : all));
  // Word puts a tab after its own numbers and letters.
  const lines = cellsIn.split('\n').map((line) => line.replace(/^(\s*[^\s\t]{1,3}[.)])\t/, '$1 '));
  const cells = lines.map((line) => line.split('\t').map((c) => c.trim()))
    .map((row) => (row.length > 2 && /^\d*[.)]?$/.test(row[0]) ? row.slice(1) : [row[0].replace(NUMBER, ''), ...row.slice(1)]));
  // Cells: most lines have a question and at least one answer beside it.
  const rows = cells.filter((row) => row.filter(Boolean).length >= 2);
  const filled = lines.filter((line) => line.trim()).length;
  if (filled && rows.length >= filled * 0.6) {
    const top = rows[0].map((c) => c.toLowerCase());
    const titled = /^(questions?|\u0627\u0644\u0633\u0624\u0627\u0644)$/.test(top.find(Boolean));
    const body = titled ? rows.slice(1) : rows;
    // A sheet with a column of its own for the right answer, holding the words, a number or a letter.
    const col = titled ? top.findIndex((c, i) => i > 0 && /^(correct|right|answer key|key|answer$)/.test(c)) : -1;
    if (col > 1) {
      return body.map((row) => {
        const rest = row.filter((_, i) => i > 0 && i !== col).map((c) => c.replace(STAR, ''));
        const key = (row[col] ?? '').replace(/^(answer|option)\s*/i, '').trim();
        const nth = /^[1-4]$/.test(key) ? Number(key) - 1 : /^[a-d]$/i.test(key) ? 'abcd'.indexOf(key.toLowerCase()) : -1;
        const same = rest.find((c) => c === key) ?? rest.find((c) => c.toLowerCase() === key.toLowerCase());
        return make(row[0], rest, same ?? (nth >= 0 ? rest[nth] : key));
      });
    }
    return body.map((row) => {
      const full = row.filter(Boolean);
      return make(full[0], full.slice(1).map((c) => c.replace(STAR, '')), full[1].replace(STAR, ''));
    });
  }
  // A list: a question, then its answers. A new question begins after an empty line, at a number, or
  // at a line that asks something once the last question has answers.
  const out = [];
  let now = null;
  let gap = true;
  const close = () => { if (now) out.push(now); now = null; };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { gap = true; continue; }
    // "Answers: 1a, 2b" at the end belongs to the questions above.
    const keys = [...line.matchAll(/(\d{1,2})\s*[.):\-]?\s*([a-e])\b/gi)];
    if (/^\s*answers?\b/i.test(line) && keys.length > 1) {
      close();
      dropTitle(out);
      for (const [, n, l] of keys) { const o = out[n - 1]; if (o) o.right = o.all['abcde'.indexOf(l.toLowerCase())] ?? o.right; }
      continue;
    }
    // "(a) One (b) Two (c) Three" on a line of its own.
    const many = line.split(/\s+(?=\(?[a-e]\)\s)/i).filter(Boolean);
    if (now && many.length > 1 && /^\(?a\)/i.test(line)) {
      for (const part of many) { const words = part.replace(/^\(?[a-e]\)\s*/i, ''); const plain = words.replace(STAR, '').trim(); now.names.push(named(/[a-e]/i.exec(part)[0])); now.all.push(plain); if (plain !== words.trim()) now.right = plain; }
      gap = false;
      continue;
    }
    const key = KEY.test(line) ? line.replace(KEY, '').trim() : null;
    if (key !== null && now) {
      const letter = named(/^\(?(\p{L})[.)]?$/u.exec(key)?.[1]);
      const nth = 'abcde'.indexOf(letter);
      now.right = letter ? now.all[now.names.indexOf(letter)] ?? now.all[nth] ?? key : key.replace(LETTER, '');
      gap = false;
      continue;
    }
    const numbered = NUMBER.test(line);
    const answer = LETTER.test(line) || new RegExp(STAR.source, 'i').test(line);
    const asks = /[?\u061f]\s*$/.test(line);
    if (!now || (!answer && (numbered || (gap && now.all.length) || (asks && now.all.length)))) {
      close();
      now = { ask: line.replace(NUMBER, ''), all: [], names: [], right: '' };
    } else {
      const marked = new RegExp(STAR.source, 'i').test(line.replace(LETTER, '')) || /^\s*\*/.test(line);
      const words = line.replace(STAR, '').replace(LETTER, '').replace(STAR, '').trim();
      now.names.push(named(LETTER.exec(line.replace(STAR, ''))?.[1]));
      now.all.push(words);
      if (marked) now.right = words;
    }
    gap = false;
  }
  close();
  dropTitle(out);
  return out.map((q) => make(q.ask, q.all, q.right));
}
