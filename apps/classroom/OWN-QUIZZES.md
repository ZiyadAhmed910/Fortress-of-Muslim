# Teachers' own quizzes

A teacher writes a quiz at `/class/my`, keeps one private link that opens all their quizzes, and uses a
quiz with any number of classes. There are no accounts. On the test site only: see "Turning it on".

## Addresses

| Address | What it is |
|---|---|
| `/class/my` | My quizzes: the list, one quiz, writing, pasting, picking, sharing (`my.html`, `static/my.js`) |
| `/class/my#<shelf><key>` | The private link: 10 letters for the shelf, 20 for the key, all from the alphabet in `keys.ts`. The page keeps it in the browser and takes it out of the address bar at once |
| `/class/quiz/<share>` | What another teacher sees: 20 letters. Shows the answers. Same page file, `my.html` |
| `/class/teach?own=<quiz>` | The set up screen with one of this browser's quizzes chosen |
| `/class/teach?quiz=<share>` | The set up screen with a shared quiz chosen |
| `/class/board?own=<quiz>` or `?quiz=<share>` | The smart board only way; also `order=mixed`, `extra=5`, `secs=20`, `topics`, `age` |
| `/class/reports` | The plain list of reports, for whoever holds its key |

What follows a # never reaches the server, a log or a link preview.

## The API

Everything is a POST with a JSON body, from our own pages only, under `/class/api`. A failure is
`{ error }` with a status: `key` 403 (the link is wrong), `old` 403 (the link was replaced: it can read
and copy, nothing else), `gone` 404, `paused` 403, `slow` 429 (too many from this address just now),
`full` 503 (today's share of the free plan is used up; try tomorrow), `rude` 422, `too many` 422 (a limit),
`too long` 413, `not json` 400, `origin` 403.

`who` below is `shelf, key`, two fields of the body. Times are milliseconds since 1970.

| Call | Body | Answer |
|---|---|---|
| `/my/start` | `title, by, copy?` | `{ shelf, key, quiz }`. A new shelf with its first quiz. `copy: { share }` or `copy: { shelf, key }` (every quiz of a replaced link) fills it |
| `/my/open` | who | `{ role: 'own' or 'old', since?, quizzes: Card[] }` |
| `/my/add` | who, `title, by, copy?` | `{ quiz }`. `copy: { quiz }` or `copy: { share }` |
| `/my/read` | who, `quiz` | `{ quiz }` |
| `/my/save` | who, `quiz, title?, by?, order, rev, known, qs` | `{ quiz, twins }`. See "Saving" |
| `/my/share` | who, `quiz, on, sure?` | `{ share }` or `{ share: null }`. `rude` the first time if a word looks rude; `sure: true` shares it all the same |
| `/my/delete` | who, `quiz, back?` | `{}`. Deleted quizzes stay 30 days; `back: true` brings one back |
| `/my/versions` | who, `quiz` | `{ versions: [{ at, count }] }`, newest first, at most five |
| `/my/version` | who, `quiz, at` | `{ quiz }` after going back to that version |
| `/my/rekey` | who | `{ key }`. The old key can read and copy for 30 days |
| `/my/lend` | who | `{ code, until }`, such as `cedar 4827`: once, for ten minutes |
| `/my/claim` | `code` | `{ shelf, key }` or `gone` |
| `/my/forget` | who | `{}`. Deletes the shelf and everything on it, at once |
| `/shared` | `share` | `{ title, by, questions: Q[] }`, finished questions only |
| `/report` | `share, reason` | `{}`. `reason`: `rude`, `wrong`, `child`, `other` |

Lessons: `/rooms` and `/questions` take one more field, `own: { shelf, key, quiz }` or `own: { share }`, and
`settings` may hold `order: 'mine' | 'mixed'`, `extra: 0 | 3 | 5 | 10` (ready questions added after the
teacher's, chosen by `topics` and `age`) and `solo: true` (nobody joins; the big screen and the remote
only). `/questions` then also answers `title`. `/catalogue` says `own: true` when the builder is on.

```
Card  { id, title, by, count, ready, changed, classes, share, paused, gone }
Quiz  { id, title, by, rev, changed, share, paused, qs: Q[] }
Q     { id, r, kind: 'choice' | 'tf', ask, ar, ref, right, wrong: [up to 4 texts], slot?, unsure, note, long, from, twin }
```

- `ready` counts the finished questions, `gone` is when it was deleted (null if it was not), `share` is
  the 20 letters or null, `classes` is how many lessons were started.
- `id` of a question is made by the page: 8 letters. `r` is the revision the server gave it; 0 for a new one.
- `right` is `'True'` or `'False'` for `tf`. `unsure` is null, or up to five options with none marked.
- Pick an answer starts with two rows. Add up to five, mark exactly one correct, or remove down to two.
  Removing the marked row clears the choice. Enter moves to the next box. A draft can keep empty rows.
  New choices store the zero-based position of the correct answer in `slot`. Insert `right` there among
  `wrong` to recover editing order. With `slot: -1`, `unsure` holds the ordered draft. Older questions
  omit `slot` and keep the original right-first interpretation, ignoring blank padding.
- Text paste accepts a star or answer key through E. In a spreadsheet, put the correct answer first
  or use a Correct column after the options with an answer, A–E or 1–5. Oversized questions stay
  in the paste box. Live classes still shuffle the choices. The fifth choice uses E.
- `ref` is `'108:1'` when `ar` was copied from the site's Quran; the page does not let that text be typed over.
- `from` is the id of a ready question copied unchanged, whose words then always come from the bank
  (`/data/others/quiz/questions.json`). Any change clears it.
- `long` gives double time. `twin` marks the earlier version of a question changed in two places.
- Limits: 100 quizzes, 50 questions, title 60, class or teacher 40, question 150, answer 60, note 250,
  Arabic line 400 letters, or 600 for an ayah copied from the site. Longer text is refused, never cut.

### Saving

The page writes every change to the browser first, then sends it 2 seconds after the last one:
`qs` holds only the questions that changed (each with the `r` it was read with), `known` every question id
the page has had for this quiz, deleted ones included, `order` the ids in order, and `rev` the quiz's `rev` as
the page last had it. A question in `known` and not in `order` was deleted, unless it was changed after `rev`. One that the server has and `known` lacks was added on another device and
is kept. A question whose `r` is behind was changed on two devices: the one now sent wins and the earlier
one is kept right after it as a new question with `twin: true`, its id listed in `twins`. The answer is the
whole quiz as it now stands.

## In the browser

`static/own-store.js` keeps who this browser is (`localStorage.classShelf`, or `sessionStorage` on a
shared computer) and makes the calls. The pages use it and never touch those keys themselves.

## On the server

- `src/own.ts` has the rules and no storage: what may be saved, putting two devices' changes together, and
  what a class is asked. `src/my.ts` answers the calls. `test/own.test.js` covers both.
- `src/shelf.ts`: one Durable Object per teacher with all their quizzes. It keeps a hash of the key, never
  the key, so a lost link can't be sent to anybody. A save writes one row. Quizzes keep the last five days
  they were changed on; a deleted quiz stays 30 days, a replaced link can look for 30 days, and a shelf
  nobody opened for a year is deleted.
- `src/desk.ts`: one object for the site. It holds the codes for another device (the only time the server
  has a key, for ten minutes), the reports, and the day's budget.
- **The free plan.** All Durable Objects of the account share 100,000 written rows a day, and past that no
  lesson could start until midnight UTC. So the quizzes get 20,000 rows and 300 new shelves a day
  (`DAILY` in desk.ts); one teacher gets 1,500 of them and one address 5,000, so nobody uses them up alone. When those are used up, saving waits until tomorrow and the page keeps the
  changes; reading, lessons and the rest of the site go on.
- A lesson copies its questions when it opens. Changing the quiz, its link or a pause doesn't touch it.

The form for a first quiz asks whether this is a shared school computer. If it is, everything is kept in
this tab only, and the page warns before it closes until the private link has been shown.

## Reports

A shared quiz has a Report button. Three reports from different places pause the share link; the teacher can
still use the quiz. Up to 300 reports are taken also on a day when the budget is used up. Everything reported is listed at `/class/reports`, which opens with a key after a #
(`/class/reports#<key>`); `REPORTS_HASH` in wrangler.jsonc is that key's SHA-256. To change who can read it,
make a new key of 20 letters from the alphabet in `keys.ts` and put its hash there. Nobody is told of a new
report yet.

## Turning it on

It is on where `OWN_QUIZZES` is `on` and the `SHELVES` and `DESK` bindings exist: today the test site only.
For the live site, copy from `test` to `production` in `wrangler.jsonc`: `vars` (with a new `REPORTS_HASH`),
the two bindings, and the `v2` migration. Before that, add a line about it to the privacy page. Where it is
off, every address above is a 404, `/catalogue` has no `own`, and the other pages neither show nor load
anything of it; `test/own.test.js` checks the configuration and the addresses.

`node tools/try-own-quiz.mjs https://test.fortressofmuslim.org` tries all of it against a running site and
deletes what it made. The test deploy runs it.
