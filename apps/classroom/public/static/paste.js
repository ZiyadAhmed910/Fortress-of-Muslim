// Turns a pasted list into questions. Understands a typed list, a Word list and cells copied from
// Excel or Google Sheets, in English, Arabic or Urdu.

// "1.", "1)", "Q1:", but not "7:30", "2.5" or "5 - 10", which are answers.
const NUMBER = /^\s*(?:q(?:uestion)?\s*)?[0-9\u0660-\u0669\u06f0-\u06f9]{1,3}\s*(?:[.):](?!\d)|-(?!\s*\d))\s*/i;
// "a)", "(b)" and "C." and their Arabic kin, or a bullet; but not the "E-" of "E-mail".
const LETTER = /^\s*(?:\(?([a-e\u0623\u0627\u0628\u062a\u062c\u062b\u062f\u0647])(?:[.)]|[\-:](?=\s))|[-\u2013\u2022\u2023\u25cf\u25cb\u25e6\u25aa\u25ab\u25a0\u00b7\u00a7\uf0a7\uf0b7o]\s)\s*/i;
/** A bullet in front of a line, as Word makes them for each level of a list. */
const BULLET = /^([-\u2013\u2022\u2023\u25cf\u25cb\u25e6\u25aa\u25ab\u25a0\u00b7\u00a7\uf0a7\uf0b7o*])\s+/;
/** "Fasting is in Ramadan. (True)" */
const STATED = /^(.{4,}?)\s*\((true|false|\u0635\u062d|\u0635\u062d\u064a\u062d|\u062e\u0637\u0623|\u062e\u0637\u0627)\)$/i;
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
  if (all.length > 5) q.many = true;
  return q;
}

/** What still has to be put right before the question can be added, or an empty string. */
export function trouble(q) {
  if (!q.ask) return 'The question is missing.';
  if (!q.all.length) return 'No answers found. You can add them later.';
  if (q.all.length < 2) return 'Only one option found. Add another option.';
  if (q.many) return 'Keep up to five options. Edit this question above.';
  if (!q.right) return 'Which answer is right? Tap it.';
  return '';
}

/** A heading above the first question is the name of the list, not a question. */
function dropTitle(out) {
  if (out.length > 1 && !out[0].all.length && !out[0].right && !/[?\u061f]$/.test(out[0].ask)) out.shift();
}

/** An answer key with a line for each question, put on the one line that is understood below. */
function keyInOne(lines) {
  const at = lines.findLastIndex((line) => /^\s*answers?(?:\s+key)?\s*[:.]?\s*$/i.test(line));
  const rest = lines.slice(at + 1).filter((line) => line.trim());
  if (at < 1 || rest.length < 2 || !rest.every((line) => /^\s*\d{1,2}\s*[.):\-]?\s*\(?[a-e]\)?\s*$/i.test(line))) return lines;
  return [...lines.slice(0, at), `Answers: ${rest.map((line) => line.replace(/[^\da-e]/gi, '')).join(', ')}`];
}

export function readList(text) {
  // Excel puts quotes round a cell with a line break in it, and doubles the ones inside.
  const cellsIn = text.replace(/\r/g, '').replace(/(^|[\t\n])"((?:[^"]|"")*)"(?=[\t\n]|$)/g, (all, before, cell) => (text.includes('\t') ? before + cell.replace(/""/g, '"').replace(/\s*\n\s*/g, ' ') : all));
  // Word puts a tab after its own numbers, letters and bullets.
  const lines = keyInOne(cellsIn.split('\n').map((line) => line.replace(/^(\s*(?:[^\s\t]{1,3}[.)]|[-\u2013\u2022\u2023\u25cf\u25cb\u25e6\u25aa\u25ab\u25a0\u00b7\u00a7\uf0a7\uf0b7o*]))\t/, '$1 ')));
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
        const nth = /^[1-5]$/.test(key) ? Number(key) - 1 : /^[a-e]$/i.test(key) ? 'abcde'.indexOf(key.toLowerCase()) : -1;
        const same = rest.find((c) => c === key) ?? rest.find((c) => c.toLowerCase() === key.toLowerCase());
        return make(row[0], rest, same ?? (nth >= 0 ? rest[nth] : key));
      });
    }
    return body.map((row) => {
      const full = row.filter(Boolean);
      const choices = full.slice(1);
      const marked = choices.find((c) => c !== c.replace(STAR, ''));
      const firstIsKey = !titled || col === 1 || !/^(option )?a$/.test(top[1]);
      return make(full[0], choices.map((c) => c.replace(STAR, '')), (marked ?? (firstIsKey ? full[1] : '')).replace(STAR, ''));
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
      for (const part of many) { const words = part.replace(/^\(?[a-e]\)\s*/i, ''); const plain = words.replace(STAR, '').trim(); now.names.push(named(/[a-e]/i.exec(part)[0])); now.all.push(plain); if (plain !== words.trim()) now.right = (now.marks += 1) > 1 ? '' : plain; }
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
    const asks = /[?\u061f]\s*$/.test(line);
    // "1)" and "2)" under a question that has "1." in front are its answers.
    const sign = /^(\d{1,2})([.)])/.exec(line);
    const inner = Boolean(now?.sign && sign && sign[2] !== now.sign && Number(sign[1]) === now.all.length + 1 && !asks);
    const numbered = NUMBER.test(line) && !inner;
    const bullet = BULLET.exec(line)?.[1] ?? '';
    // The bullet that a question has belongs to the next question too, unless the answers have it as well.
    const level = Boolean(now?.bullet && bullet === now.bullet && now.all.length && (asks || !now.flat));
    const answer = LETTER.test(line) || new RegExp(STAR.source, 'i').test(line);
    const stated = !now || numbered || level || now.stated ? STATED.exec(line) : null;
    const titled = now && gap && !now.all.length && !out.length && asks && !/[?\u061f]\s*$/.test(now.ask);
    if (!now || stated || level || (!answer && (numbered || titled || (gap && now.all.length) || (asks && now.all.length)))) {
      close();
      const ask = (stated?.[1] ?? line).replace(NUMBER, '').replace(BULLET, '');
      now = { ask, all: [], names: [], marks: 0, right: '', bullet, sign: sign?.[2], stated: Boolean(stated) };
      if (stated) Object.assign(now, { all: ['True', 'False'], names: ['', ''], right: YES.test(stated[2]) ? 'True' : 'False' });
    } else {
      const marked = new RegExp(STAR.source, 'i').test(line.replace(LETTER, '')) || /^\s*\*/.test(line);
      if (!now.all.length) now.flat = bullet === now.bullet;
      const words = (inner ? line.replace(/^\d+[.)]\s*/, '') : line).replace(STAR, '').replace(LETTER, '').replace(STAR, '').trim();
      now.names.push(named(LETTER.exec(line.replace(STAR, ''))?.[1]));
      now.all.push(words);
      // Two right answers can't both be it, so the teacher is asked.
      if (marked) now.right = (now.marks += 1) > 1 ? '' : words;
    }
    gap = false;
  }
  close();
  dropTitle(out);
  return out.map((q) => make(q.ask, q.all, q.right));
}
