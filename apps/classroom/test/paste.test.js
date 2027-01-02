import { describe, expect, it } from 'vitest';
import { readList, trouble } from '../public/static/paste.js';

const lines = (...all) => all.join('\n');
const brief = (text) => readList(text).map((q) => [q.ask, q.all, q.right]);

describe('pasting a list of questions', () => {
  it('reads a numbered Word list, with the tabs Word puts after its numbers and letters', () => {
    expect(brief(lines('1.\tIn which month do we fast?', 'a.\tRamadan*', 'b.\tShawwal', '2.\tWhat is the meal before dawn?', 'a.\tIftar', 'b.\tSuhur', 'Answer: b'))).toEqual([
      ['In which month do we fast?', ['Ramadan', 'Shawwal'], 'Ramadan'],
      ['What is the meal before dawn?', ['Iftar', 'Suhur'], 'Suhur'],
    ]);
  });

  it('takes the answer with a star or a tick as the right one', () => {
    expect(brief(lines('What do we say before we eat?', '* Bismillah', 'Alhamdulillah', '', 'Which hand?', 'The left', '\u2713 The right', 'Either'))).toEqual([
      ['What do we say before we eat?', ['Bismillah', 'Alhamdulillah'], 'Bismillah'],
      ['Which hand?', ['The left', 'The right', 'Either'], 'The right'],
    ]);
  });

  it('reads an answer line, by letter or in words', () => {
    expect(brief(lines('1. Who?', 'A. Musa', 'B. Nuh', 'Correct answer: B', '2. Who else?', 'A. Musa', 'B. Nuh', 'Answer: Musa'))).toEqual([
      ['Who?', ['Musa', 'Nuh'], 'Nuh'], ['Who else?', ['Musa', 'Nuh'], 'Musa'],
    ]);
  });

  it('reads a key at the end for all questions', () => {
    expect(readList(lines('1. One?', 'a) A', 'b) B', '', '2. Two?', 'a) C', 'b) D', 'Answers: 1a, 2b')).map((q) => q.right)).toEqual(['A', 'D']);
  });

  it('reads (a) (b) (c) on one line', () => {
    expect(brief(lines('1) How many?', '(a) Three (b) Five* (c) Ten', '2) Which?', '(a) One (b) Two', 'Answers: 1b 2a'))).toEqual([
      ['How many?', ['Three', 'Five', 'Ten'], 'Five'], ['Which?', ['One', 'Two'], 'One'],
    ]);
  });

  it('leaves out a heading on top', () => {
    expect(readList(lines('Good manners', '', '1. One?', '* A', 'B', '', '2. Two?', '* A', 'B')).map((q) => q.ask)).toEqual(['One?', 'Two?']);
  });

  it('makes true or false of a question answered so, and leaves Yes and No as written', () => {
    const [light, green, fast] = readList(lines('1. Angels were created from light', 'Answer: True', '2. The sky is green', 'True', 'False*', '3. Do we fast in Ramadan?', '* Yes', 'No'));
    expect(light).toMatchObject({ kind: 'tf', right: 'True' });
    expect(green).toMatchObject({ kind: 'tf', right: 'False' });
    expect(fast).toMatchObject({ all: ['Yes', 'No'], right: 'Yes' });
    expect(fast.kind).toBeUndefined();
  });

  it('does not take numbers and dashes inside answers for numbering', () => {
    expect(brief(lines('1. When?', '* 7:30', '5 - 10 minutes', 'E-mail them', '114'))).toEqual([['When?', ['7:30', '5 - 10 minutes', 'E-mail them', '114'], '7:30']]);
  });

  it('reads Excel cells without a header: the first answer is the right one', () => {
    expect(brief(lines('What do we say?\tBismillah\tNothing\tNever', 'Which hand?\tRight\tLeft'))).toEqual([
      ['What do we say?', ['Bismillah', 'Nothing', 'Never'], 'Bismillah'], ['Which hand?', ['Right', 'Left'], 'Right'],
    ]);
  });

  it('reads Excel cells with a header, and with a column for the right answer', () => {
    expect(brief(lines('Question\tRight answer\tWrong\tWrong', 'Which hand?\tRight\tLeft\tBoth'))).toEqual([['Which hand?', ['Right', 'Left', 'Both'], 'Right']]);
    expect(readList(lines("Question\tA\tB", "One?\tx\ty"))[0].right).toBe("");
    expect(readList(lines('Question\tA\tB\tC\tCorrect', 'One?\tx\ty\tz\tB', 'Two?\tx\ty\tz\t3', 'Three?\tx\ty\tz\tx')).map((q) => q.right)).toEqual(['y', 'z', 'x']);
  });

  it('reads a cell with a line break and quotes in it', () => {
    expect(brief('What did he say?\t"He said ""salam""\nto all"\tNothing')).toEqual([['What did he say?', ['He said "salam" to all', 'Nothing'], 'He said "salam" to all']]);
  });

  it('reads Arabic, with its own digits, letters and answer line', () => {
    expect(brief(lines(
      '\u0661. \u0643\u0645 \u0639\u062f\u062f \u0623\u0631\u0643\u0627\u0646 \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u061f', '* \u062e\u0645\u0633\u0629', '\u0633\u062a\u0629', '',
      '\u0662. \u0643\u0645 \u0631\u0643\u0639\u0629 \u0641\u064a \u0627\u0644\u0641\u062c\u0631\u061f', '\u0623) \u0623\u0631\u0628\u0639', '\u0628) \u0627\u062b\u0646\u062a\u0627\u0646', '\u062c) \u062b\u0644\u0627\u062b', '\u0627\u0644\u062c\u0648\u0627\u0628: \u0628',
    ))).toEqual([
      ['\u0643\u0645 \u0639\u062f\u062f \u0623\u0631\u0643\u0627\u0646 \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u061f', ['\u062e\u0645\u0633\u0629', '\u0633\u062a\u0629'], '\u062e\u0645\u0633\u0629'],
      ['\u0643\u0645 \u0631\u0643\u0639\u0629 \u0641\u064a \u0627\u0644\u0641\u062c\u0631\u061f', ['\u0623\u0631\u0628\u0639', '\u0627\u062b\u0646\u062a\u0627\u0646', '\u062b\u0644\u0627\u062b'], '\u0627\u062b\u0646\u062a\u0627\u0646'],
    ]);
  });

  it('asks which answer is right when none is marked, and never guesses', () => {
    const [q] = readList(lines('1. How many?', 'Three', 'Five'));
    expect(q).toMatchObject({ all: ['Three', 'Five'], right: '' });
    expect(trouble(q)).toBe('Which answer is right? Tap it.');
  });

  it('reads a Word list with bullets on two levels, and one with the same bullet everywhere', () => {
    const want = [['What is zakat?', ['Fasting', 'Charity'], 'Charity'], ['What is sawm?', ['Fasting', 'Charity'], 'Fasting']];
    expect(brief(lines('\u2022 What is zakat?', 'o Fasting', 'o Charity *', '\u2022 What is sawm?', 'o Fasting *', 'o Charity'))).toEqual(want);
    expect(brief(lines('\u2022\tWhat is zakat?', 'o\tFasting', 'o\tCharity *', '\u2022\tWhat is sawm?', 'o\tFasting *', 'o\tCharity'))).toEqual(want);
    expect(brief(lines('\uf0b7 What is zakat?', '\uf0b7 Fasting', '\uf0b7 Charity *', '\uf0b7 What is sawm?', '\uf0b7 Fasting *', '\uf0b7 Charity'))).toEqual(want);
    expect(brief(lines('\u2022 The month of fasting', 'a) Ramadan *', 'b) Rajab', '\u2022 The month of hajj', 'a) Ramadan', 'b) Dhul Hijjah *')).map((q) => q[2])).toEqual(['Ramadan', 'Dhul Hijjah']);
  });

  it('asks when two answers are marked, or every line has a star for a bullet', () => {
    expect(readList(lines('1. How many?', '* Three', '* Five', 'Six'))[0]).toMatchObject({ all: ['Three', 'Five', 'Six'], right: '' });
    expect(readList(lines('* How many?', '* Three', '* Five', '* Which one?', '* This', '* That')).map((q) => [q.ask, q.right])).toEqual([['How many?', ''], ['Which one?', '']]);
  });

  it('leaves out a title above a question without a number', () => {
    expect(brief(lines('Ramadan week 2', '', 'How many pillars are there?', '* Five', 'Six'))).toEqual([['How many pillars are there?', ['Five', 'Six'], 'Five']]);
    expect(brief(lines('How many pillars are there?', '', '* Five', 'Six'))).toEqual([['How many pillars are there?', ['Five', 'Six'], 'Five']]);
  });

  it('reads "1)" under "1." as an answer, and a statement with (True) behind it', () => {
    expect(brief(lines('1. Which?', '1) One', '2) Two *', '2. What?', '1) Three *', '2) Four'))).toEqual([['Which?', ['One', 'Two'], 'Two'], ['What?', ['Three', 'Four'], 'Three']]);
    expect(readList(lines('Zakat is a pillar. (True)', 'Hajj is every month. (False)')).map((q) => [q.ask, q.kind, q.right])).toEqual([['Zakat is a pillar.', 'tf', 'True'], ['Hajj is every month.', 'tf', 'False']]);
  });

  it('reads an answer key with a line for each question', () => {
    expect(brief(lines('1. Which?', 'a) One', 'b) Two', '2. What?', 'a) Three', 'b) Four', '', 'Answer key', '1. b', '2. a')).map((q) => q[2])).toEqual(['Two', 'Three']);
  });

  it('keeps option E in text and spreadsheets, in input order', () => {
    const options = ['One', 'Two', 'Three', 'Four', 'Five'];
    for (const text of [lines('Which?', 'a) One', 'b) Two', 'c) Three', 'd) Four', 'e) Five *'),
      ...['5', 'E'].map((key) => lines('Question\tA\tB\tC\tD\tE\tCorrect', ['Which?', ...options, key].join('\t')))]) {
      expect(brief(text)).toEqual([['Which?', options, 'Five']]);
      expect(trouble(readList(text)[0])).toBe('');
    }
  });

  it('says what is missing', () => {
    expect(trouble(readList('Only a question?')[0])).toMatch(/No answers/);
    expect(trouble(readList(lines('One?', '* a', 'b', 'c', 'd', 'e', 'f'))[0])).toMatch(/five options/);
    expect(readList('  \n ')).toEqual([]);
  });
});
