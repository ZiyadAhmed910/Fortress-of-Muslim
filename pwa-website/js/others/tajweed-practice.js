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

// The wrong options for each rule. They are worth telling apart from it, and none of them is also true of its
// letters: the ل of a sun letter is written but not said, so "silent letters" is never offered beside it.
export const WRONG = {
  ghunnah: ['izhar-shafawi', 'ikhfa-shafawi', 'qalqalah', 'izhar'],
  izhar: ['idgham-with-ghunnah', 'idgham-without-ghunnah', 'iqlab', 'ikhfa'],
  'idgham-with-ghunnah': ['izhar', 'idgham-without-ghunnah', 'iqlab', 'ikhfa'],
  'idgham-without-ghunnah': ['izhar', 'idgham-with-ghunnah', 'iqlab', 'ikhfa'],
  iqlab: ['izhar', 'idgham-with-ghunnah', 'idgham-without-ghunnah', 'ikhfa'],
  ikhfa: ['izhar', 'idgham-with-ghunnah', 'idgham-without-ghunnah', 'iqlab'],
  'izhar-shafawi': ['ikhfa-shafawi', 'idgham-shafawi', 'ghunnah'],
  'ikhfa-shafawi': ['izhar-shafawi', 'idgham-shafawi', 'ghunnah'],
  'idgham-shafawi': ['izhar-shafawi', 'ikhfa-shafawi', 'iqlab'],
  'close-letters': ['qalqalah', 'sun-letters', 'izhar'],
  qalqalah: ['ghunnah', 'izhar', 'close-letters', 'silent-letters'],
  'natural-madd': ['madd-arid', 'madd-muttasil', 'madd-munfasil', 'madd-lazim'],
  'madd-arid': ['natural-madd', 'madd-muttasil', 'madd-munfasil', 'madd-lazim'],
  'madd-muttasil': ['natural-madd', 'madd-arid', 'madd-munfasil', 'madd-lazim'],
  'madd-munfasil': ['natural-madd', 'madd-arid', 'madd-muttasil', 'madd-lazim'],
  'madd-lazim': ['natural-madd', 'madd-arid', 'madd-muttasil', 'madd-munfasil'],
  'hamzat-wasl': ['sun-letters', 'qalqalah', 'natural-madd'],
  'sun-letters': ['hamzat-wasl', 'qalqalah', 'izhar'],
  'silent-letters': ['hamzat-wasl', 'sun-letters', 'qalqalah'],
};

const lessonFor = (guide, rule) => guide.lessons.find((lesson) => lesson.rules.includes(rule));

/** What the letters in an example are doing, in one line. */
export function explain(guide, example) {
  const lesson = lessonFor(guide, example.r);
  const noon = ['izhar', 'idgham-ghunnah', 'idgham-no-ghunnah', 'iqlab', 'ikhfa'].includes(example.r);
  const cause = noon ? `${example.t ? 'Tanween' : 'A noon without a vowel'} comes before ${example.l}. `
    : /shafawi$/.test(example.r) ? `A meem without a vowel comes before ${example.l}. ` : '';
  return cause + lesson.short;
}

// `with` is a rule that has to be among the choices: the one being practised.
function nameQuestion(guide, example, random, { with: always } = {}) {
  const lesson = lessonFor(guide, example.r);
  const wrong = shuffled(WRONG[lesson.id], random).sort((x, y) => (y === always) - (x === always));
  const others = wrong.slice(0, 3);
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
    note: example.z ? 'You stop at the end of this word.'
      : example.r === 'madd-separated' ? 'You read on without stopping.' : '',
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
  const near = spread(guide.lessons.filter((other) => WRONG[other.id].includes(lesson.id)).map((other) => pool(guide, other.rules)), 2, random);
  const names = shuffled([...own, ...near], random).map((example) => nameQuestion(guide, example, random, { with: lesson.id }));
  return [...names, ...find];
}
