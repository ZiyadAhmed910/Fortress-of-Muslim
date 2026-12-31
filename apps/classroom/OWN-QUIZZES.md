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
| `/my/save` | who, `quiz, title?, by?, order?, known, qs` | `{ quiz, twins }`. See "Saving" |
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
Q     { id, r, kind: 'choice' | 'tf', ask, ar, ref, right, wrong: [3 texts], unsure, note, long, from, twin }
```

- `ready` counts the finished questions, `gone` is when it was deleted (null if it was not), `share` is
  the 20 letters or null, `classes` is how many lessons were started.
- `id` of a question is made by the page: 8 letters. `r` is the revision the server gave it; 0 for a new one.
- `right` is `'True'` or `'False'` for `tf`. `unsure` is null, or up to four pasted answers with none marked.
- `ref` is `'108:1'` when `ar` was copied from the site's Quran; the page does not let that text be typed over.
- `from` is the id of a ready question copied unchanged, whose words then always come from the bank
  (`/data/others/quiz/questions.json`). Any change clears it.
- `long` gives double time. `twin` marks the earlier version of a question changed in two places.
- Limits: 100 quizzes, 50 questions, title 60, class or teacher 40, question 150, answer 60, note 250,
  Arabic line 400 letters. Longer text is refused, never cut.

### Saving

The page writes every change to the browser first, then sends it 2 seconds after the last one:
`qs` holds only the questions that changed (each with the `r` it was read with), `known` every question id
the page has had for this quiz, deleted ones included, and `order` the ids in order. A question in `known`
and not in `order` was deleted. One that the server has and `known` lacks was added on another device and
is kept. A question whose `r` is behind was changed on two devices: the one now sent wins and the earlier
one is kept right after it as a new question with `twin: true`, its id listed in `twins`. The answer is the
whole quiz as it now stands.

## In the browser

`static/own-store.js` keeps who this browser is (`localStorage.classShelf`, or `sessionStorage` on a
shared computer) and makes the calls. The pages use it and never touch those keys themselves.
