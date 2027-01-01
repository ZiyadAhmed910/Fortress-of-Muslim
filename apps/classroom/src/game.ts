// The rules of the game, with no storage, sockets or clock in them: room.ts supplies those. Keeping
// them apart is what lets test/game.test.ts check scoring, ranking and -- above all -- what each kind
// of screen is told, without running a Durable Object.

export type Phase = 'lobby' | 'ready' | 'open' | 'closed' | 'board' | 'final';

export interface Question {
  id: string;
  topic: string;
  prompt: string;
  arabic?: { text: string; ref?: string };
  image?: { src: string; alt: string };
  options: string[];
  answer: number;
  explain: string;
  source?: string;
  /** Written by the teacher (own.ts), and said so wherever it is shown. */
  own?: true;
  /** Twice the time to answer. */
  long?: boolean;
}

export interface Settings {
  topics: string[];
  age: string;
  count: number;
  secs: number;
  /** Faster correct answers earn more. Off, every correct answer is worth the same. */
  speed: boolean;
  /** 'typed': children type a nickname. 'given': the game hands each one a friendly name. */
  names: 'typed' | 'given';
  /** Nobody joins: a big screen, and the teacher's page as its remote. There may be no countdown then (secs 0). */
  solo?: boolean;
  /** For a teacher's own quiz: its order, and how many ready questions follow it. */
  order?: 'mine' | 'mixed';
  extra?: number;
}

export interface Game {
  room: string;
  code: string;
  /** Given out with a right code and asked for at the door, so a room cannot be tried directly. */
  pass: string;
  /** Names the teacher has taken off, which cannot be used again in this room. */
  removed: string[];
  /** One pending scan or one revocable remote. Neither survives a new room. */
  pairing?: { ticket: string; until: number; number?: string };
  remote?: string;
  phase: Phase;
  index: number;
  /** When the current phase began, and when it ends by itself (0: when the teacher says). */
  phaseAt: number;
  endsAt: number;
  locked: boolean;
  settings: Settings;
  questions: Question[];
  used: string[];
  /** The teacher's own quiz being played, if it is one, its questions in the order they
   *  were written, and how many ready ones come after them. */
  own?: { title: string; own: 'all' | 'some'; order: string[]; extra: number };
  createdAt: number;
  expiresAt: number;
}

export interface Player { id: number; name: string; token: string }
export interface Answer { q: number; player: number; choice: number; ms: number; points: number }
export interface Standing { id: number; name: string; score: number; correct: number; ms: number; rank: number }

export const MAX_PLAYERS = 120;
/** A phone that drops out of a round is waited for this long before the round closes without it. */
export const AWAY_MS = 8000;
/** A second press this soon after a step is a double press, not a decision. */
export const TWICE_MS = 800;
/** Answers sent just before time is up still count if they arrive this much after it. */
export const GRACE_MS = 500;
const BASE_POINTS = 60;
const SPEED_POINTS = 40;

/** 100 is the most a question is worth: 60 for being right, up to 40 for being quick. */
export function pointsFor(correct: boolean, ms: number, settings: Pick<Settings, 'secs' | 'speed'>): number {
  if (!correct) return 0;
  if (!settings.speed) return BASE_POINTS + SPEED_POINTS;
  const left = 1 - Math.min(1, Math.max(0, ms / (settings.secs * 1000)));
  return BASE_POINTS + Math.round(SPEED_POINTS * left);
}

/** How long a question is open, in seconds. */
export const secsFor = (game: Pick<Game, 'settings' | 'questions'>, index: number) => game.settings.secs * (game.questions[index]?.long ? 2 : 1);

/** Time to read the question before the answers appear, longer for a longer question. */
export function readingMs(question: Pick<Question, 'prompt' | 'arabic'>): number {
  return Math.min(8000, 2500 + question.prompt.length * 40 + (question.arabic ? 1500 : 0));
}

/** Everyone in order after question `upTo`. Equal scores are split by speed, unless speed is off. */
export function standings(players: Player[], answers: Answer[], questions: Question[], upTo: number, speed: boolean): Standing[] {
  const totals = new Map(players.map((p) => [p.id, { id: p.id, name: p.name, score: 0, correct: 0, ms: 0, rank: 0 }]));
  for (const answer of answers) {
    const total = totals.get(answer.player);
    if (!total || answer.q > upTo) continue;
    total.score += answer.points;
    if (questions[answer.q]?.answer === answer.choice) {
      total.correct += 1;
      total.ms += answer.ms;
    }
  }
  const ahead = (a: Standing, b: Standing) => b.score - a.score || (speed ? a.ms - b.ms : 0);
  const list = [...totals.values()].sort((a, b) => ahead(a, b) || a.name.localeCompare(b.name));
  list.forEach((entry, i) => {
    const before = list[i - 1];
    entry.rank = before && ahead(before, entry) === 0 ? before.rank : i + 1;
  });
  return list;
}

/** The last question whose answer may be shown: nothing before its round has closed. */
export function shownUpTo(game: Pick<Game, 'phase' | 'index'>): number {
  return game.phase === 'closed' || game.phase === 'board' || game.phase === 'final' ? game.index : game.index - 1;
}

function questionFor(game: Game, teacher: boolean) {
  const q = game.questions[game.index];
  if (!q || game.phase === 'lobby') return null;
  const optionsOut = game.phase !== 'ready';
  const answerOut = game.phase !== 'ready' && game.phase !== 'open';
  return {
    ...(teacher ? { id: q.id } : {}),
    prompt: q.prompt,
    ...(q.own ? { own: true } : {}),
    ...(q.arabic ? { arabic: q.arabic.text } : {}),
    // Where an ayah is from can be the very thing being asked.
    ...(q.own && q.arabic?.ref && answerOut ? { ref: q.arabic.ref } : {}),
    ...(q.image ? { image: q.image } : {}),
    // The answers are held back while the question is being read, so nobody gets them early.
    ...(optionsOut || teacher ? { options: q.options } : {}),
    // The right answer leaves the server only once the round has closed. The teacher is the one
    // exception, and their page keeps it covered until they ask to see it.
    ...(answerOut || teacher ? { answer: q.answer } : {}),
    ...(answerOut ? { explain: q.explain, source: q.source } : {}),
  };
}

export interface Table { game: Game; players: Player[]; answers: Answer[]; online: Set<number>; now: number }

const common = ({ game, now }: Table) => ({
  phase: game.phase,
  n: game.index + 1,
  total: game.questions.length,
  secs: secsFor(game, game.index),
  left: game.endsAt ? Math.max(0, game.endsAt - now) : 0,
  span: game.endsAt ? game.endsAt - game.phaseAt : 0,
  ...(game.settings.solo ? { solo: true } : {}),
  ...(game.own ? { quiz: { title: game.own.title, own: game.own.own } } : {}),
});

function countsFor(game: Game, answers: Answer[]) {
  const counts = (game.questions[game.index]?.options ?? []).map(() => 0);
  for (const a of answers) if (a.q === game.index) counts[a.choice] = (counts[a.choice] ?? 0) + 1;
  return counts;
}

const revealed = (phase: Phase) => phase === 'closed' || phase === 'board' || phase === 'final';

function classShare(game: Game, table: Standing[]) {
  const asked = table.length * (game.index + 1);
  return asked ? Math.round((100 * table.reduce((sum, p) => sum + p.correct, 0)) / asked) : 0;
}

/** What the big screen is told. It is on a wall: only the top few are ever named there. */
export function screenView(t: Table) {
  const { game, players, answers } = t;
  const round = answers.filter((a) => a.q === game.index);
  const view: Record<string, unknown> = {
    ...common(t), code: game.code, locked: game.locked, players: players.length, answered: round.length,
    q: questionFor(game, false),
  };
  if (game.phase === 'lobby') view.names = players.map((p) => p.name);
  if (game.phase === 'closed') {
    view.counts = countsFor(game, answers);
    const right = round.filter((a) => a.choice === game.questions[game.index]?.answer).sort((a, b) => a.ms - b.ms)[0];
    const name = right && players.find((p) => p.id === right.player)?.name;
    if (name && game.settings.speed) view.fastest = { name, ms: right.ms };
  }
  if (game.phase === 'board' || game.phase === 'final') {
    const now = standings(players, answers, game.questions, game.index, game.settings.speed);
    const before = new Map(standings(players, answers, game.questions, game.index - 1, game.settings.speed).map((p) => [p.id, p]));
    const shown = now.slice(0, game.phase === 'final' ? 3 : 5).filter((p) => p.score > 0);
    // Equal scores have no fair order, so whoever does not fit is counted, never silently left off.
    const last = shown.at(-1);
    const level = last ? now.filter((p) => p.rank === last.rank) : [];
    const more = level.length - level.filter((p) => shown.includes(p)).length;
    if (last && more) view.more = { n: more, rank: last.rank };
    if (game.phase === 'final' && more && last?.rank === 1) view.tied = level.slice(0, 40).map((p) => p.name);
    view.top = shown.map((p) => ({
      name: p.name, score: p.score, rank: p.rank, was: game.index > 0 ? before.get(p.id)?.score ?? 0 : 0,
      up: game.index > 0 ? (before.get(p.id)?.rank ?? p.rank) - p.rank : 0,
    }));
    view.share = classShare(game, now);
  }
  return view;
}

/** What one student is told: the question, their own answer, their own score. Nobody else's. */
export function studentView(t: Table, player: Player) {
  const { game, players, answers } = t;
  const mine = answers.find((a) => a.q === game.index && a.player === player.id);
  const view: Record<string, unknown> = {
    ...common(t), name: player.name, players: players.length, q: questionFor(game, false),
    choice: mine ? mine.choice : null,
  };
  if (revealed(game.phase)) {
    const table = standings(players, answers, game.questions, game.index, game.settings.speed);
    const me = table.find((p) => p.id === player.id);
    view.points = mine?.points ?? 0;
    view.score = me?.score ?? 0;
    view.rank = me?.rank ?? table.length;
    view.correct = me?.correct ?? 0;
  }
  return view;
}

/** What the teacher is told: everything. */
export function hostView(t: Table) {
  const { game, players, answers, online } = t;
  const answeredBy = new Set(answers.filter((a) => a.q === game.index).map((a) => a.player));
  const table = standings(players, answers, game.questions, shownUpTo(game), game.settings.speed);
  const view: Record<string, unknown> = {
    ...common(t), code: game.code, locked: game.locked, remote: Boolean(game.remote), settings: game.settings, answered: answeredBy.size,
    q: questionFor(game, true),
    players: table.map((p) => ({ ...p, on: online.has(p.id), done: game.phase !== 'lobby' && answeredBy.has(p.id) })),
  };
  if (revealed(game.phase)) view.counts = countsFor(game, answers);
  if (game.phase === 'final') {
    view.share = classShare(game, table);
    view.review = game.questions.slice(0, game.index + 1).map((q, i) => ({
      prompt: q.prompt, answer: q.options[q.answer],
      right: answers.filter((a) => a.q === i && a.choice === q.answer && players.some((p) => p.id === a.player)).length,
    }));
  }
  return view;
}
