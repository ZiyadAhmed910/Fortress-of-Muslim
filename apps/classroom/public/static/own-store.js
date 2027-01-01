// Which shelf of quizzes this browser opens, and the calls to the server about it (OWN-QUIZZES.md).
// Used by the teacher's quiz pages, the set up screen and the smart board.

const NAME = 'classShelf';
const LINK = /^#([a-z2-9]{10})([a-z2-9]{20})$/;

const read = (store) => {
  try {
    const kept = JSON.parse(store().getItem(NAME) ?? 'null');
    return kept?.shelf && kept?.key ? { shelf: kept.shelf, key: kept.key } : null;
  } catch { return null; }
};
const session = () => sessionStorage;
const local = () => localStorage;
/** For a browser that lets nothing be kept: this page only. */
let here = null;

/** { shelf, key } of this browser's quizzes, or null. */
export const who = () => read(session) ?? read(local) ?? here;

/** Keeps a shelf in this browser. Not remembered, it is gone when the tab closes. */
export function keep(mine, remember = true) {
  forgetHere();
  here = { shelf: mine.shelf, key: mine.key };
  try { (remember ? local() : session()).setItem(NAME, JSON.stringify(here)); } catch { /* this page only */ }
}

export function forgetHere() {
  here = null;
  for (const store of [session, local]) try { store().removeItem(NAME); } catch { /* nothing was kept */ }
}

/** The shelf and key in a private link's # part, taken out of the address bar at once; or null. */
export function fromAddress() {
  const found = LINK.exec(location.hash);
  if (!found) return null;
  history.replaceState(null, '', location.pathname);
  return { shelf: found[1], key: found[2] };
}

export const privateLink = (mine = who()) => `${location.origin}/class/my#${mine.shelf}${mine.key}`;
export const shareLink = (share) => `${location.origin}/class/quiz/${share}`;

/**
 * Asks the server. The answer has `error` when it did not work: one of the words in OWN-QUIZZES.md, or
 * 'offline' when nothing came back. Never throws.
 */
export async function ask(path, body = {}) {
  try {
    const reply = await fetch(`/class/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const answer = await reply.json().catch(() => null);
    if (answer && (reply.ok || answer.error)) return answer;
    return { error: 'offline' };
  } catch { return { error: 'offline' }; }
}

/** The same, as this browser's teacher. */
export const askMine = (path, body = {}) => (who() ? ask(`my/${path}`, { ...who(), ...body }) : Promise.resolve({ error: 'key' }));
