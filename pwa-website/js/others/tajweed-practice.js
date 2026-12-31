// The questions of the tajweed guide's practice. No DOM: each is made from the guide's own checked examples, so
// there is nothing here that a teacher has not been shown in the review list.

export function shuffled(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Rules that are worth telling apart: the wrong options come from the same family.
export const FAMILIES = [
  ['izhar', 'idgham-with-ghunnah', 'idgham-without-ghunnah', 'iqlab', 'ikhfa'],
  ['izhar-shafawi', 'ikhfa-shafawi', 'idgham-shafawi', 'ghunnah'],
  ['natural-madd', 'madd-arid', 'madd-muttasil', 'madd-munfasil', 'madd-lazim'],
  ['hamzat-wasl', 'sun-letters', 'silent-letters', 'close-letters'],
  ['qalqalah', 'ghunnah', 'izhar', 'close-letters'],
];

const lessonFor = (guide, rule) => guide.lessons.find((lesson) => lesson.rules.includes(rule));

/** What the letters in an example are doing, in one line. */
export function explain(guide, example) {
  const lesson = lessonFor(guide, example.r);
  const noon = ['izhar', 'idgham-ghunnah', 'idgham-no-ghunnah', 'iqlab', 'ikhfa'].includes(example.r);
  const cause = noon ? `${example.t ? 'Tanween' : 'A noon without a vowel'} comes before ${example.l}. `
    : /shafawi$/.test(example.r) ? `A meem without a vowel comes before ${example.l}. ` : '';
  return cause + lesson.short;
}

function nameQuestion(guide, example, random) {
  const lesson = lessonFor(guide, example.r);
  const family = shuffled(FAMILIES.filter((ids) => ids.includes(lesson.id)), random)[0];
  const others = shuffled(family.filter((id) => id !== lesson.id), random).slice(0, 3);
  const options = shuffled([lesson.id, ...others], random).map((id) => {
    const { name, term } = guide.lessons.find((entry) => entry.id === id);
    return { id, text: name, small: term };
  });
  return {
    id: `name-${example.k}-${example.w}-${example.r}`,
    rule: example.r, example, options, answer: lesson.id,
    prompt: 'What happens at the marked letters?',
    note: example.z ? 'You stop at the end of this word.' : '',
    explain: explain(guide, example),
  };
}

const LENGTHS = ['2 counts', '4 or 5 counts', '6 counts', '2, 4 or 6 counts'];
function lengthQuestion(guide, example) {
  const lesson = lessonFor(guide, example.r);
  return {
    id: `length-${example.k}-${example.w}-${example.r}`,
    rule: example.r, example, answer: lesson.length.label,
    options: LENGTHS.map((text) => ({ id: text, text })),
    prompt: 'How long do you hold the marked sound?',
    note: example.z ? 'You stop at the end of this word.' : 'You read on to the next word.',
    explain: `${lesson.name}: ${lesson.length.label}. ${lesson.short}`,
  };
}

const FIND_WORDS = {
  ghunnah: 'a doubled noon or meem, held with a hum',
  qalqalah: 'a letter that bounces',
  'madd-connected': 'a long sound with a hamza after it in the same word',
  'madd-necessary': 'a long sound that always takes six counts',
  'sun-lam': 'an ل that is written but not said',
  ikhfa: 'a noon that hides behind a hum',
};
function findQuestion(guide, find) {
  const lesson = lessonFor(guide, find.r);
  return {
    id: `find-${find.k}-${find.r}`,
    rule: find.r, find, example: null,
    prompt: `Tap ${find.f.length === 1 ? 'the word' : `the ${find.f.length} words`} with ${FIND_WORDS[find.r]}.`,
    note: find.z ? 'You stop at the end of the ayah.' : '',
    explain: lesson.short,
  };
}

/** The examples a question can be made from. A sound you stop on and one you read past are asked differently. */
const pool = (guide, rules) => guide.ex.filter((example) => rules.includes(example.r) && example.r !== 'moon-lam');

/** One from each group in turn, so that no rule takes over a round. */
function spread(groups, count, random) {
  const piles = shuffled(groups.map((group) => shuffled(group, random)).filter((group) => group.length), random);
  const picked = [];
  while (picked.length < count && piles.some((pile) => pile.length)) {
    for (const pile of piles) if (pile.length && picked.length < count) picked.push(pile.pop());
  }
  return shuffled(picked, random);
}

export function askName(guide, { count = 8, random = Math.random } = {}) {
  return spread(guide.lessons.map((lesson) => pool(guide, lesson.rules)), count, random).map((example) => nameQuestion(guide, example, random));
}

export function askLength(guide, { count = 8, random = Math.random } = {}) {
  const long = guide.lessons.filter((lesson) => lesson.length.kind === 'counts');
  return spread(long.map((lesson) => pool(guide, lesson.rules)), count, random).map((example) => lengthQuestion(guide, example));
}

export function askFind(guide, { count = 6, random = Math.random } = {}) {
  const rules = [...new Set(guide.find.map((find) => find.r))];
  return spread(rules.map((rule) => guide.find.filter((find) => find.r === rule)), count, random).map((find) => findQuestion(guide, find));
}

/** Five questions about one rule: some where it is the answer, some where a neighbour is, and an ayah to search. */
export function mixFor(guide, lesson, { random = Math.random } = {}) {
  const find = shuffled(guide.find.filter((entry) => lesson.rules.includes(entry.r)), random).slice(0, 1).map((entry) => findQuestion(guide, entry));
  const own = shuffled(pool(guide, lesson.rules), random).slice(0, find.length ? 2 : 3);
  const family = FAMILIES.find((ids) => ids.includes(lesson.id));
  const near = spread(guide.lessons.filter((other) => other !== lesson && family.includes(other.id)).map((other) => pool(guide, other.rules)), 2, random);
  const names = shuffled([...own, ...near], random).map((example) => {
    const question = nameQuestion(guide, example, random);
    // The rule being practised is always one of the choices.
    if (!question.options.some((option) => option.id === lesson.id)) {
      const swap = question.options.findIndex((option) => option.id !== question.answer);
      question.options[swap] = { id: lesson.id, text: lesson.name, small: lesson.term };
    }
    return question;
  });
  return [...names, ...find];
}
