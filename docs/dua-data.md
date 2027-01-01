# How a dua is written down

`pwa-website/data/duas.json` holds the 132 chapters and 268 readings of Hisn al-Muslim. The website,
its edge pages and the Android app all read this one file. A reading (one entry of `parts`) is a list
of pieces, already in the order they are shown, and every piece says what it is:

| `kind` | What it holds | Extra fields |
| --- | --- | --- |
| `context` | When and how to say it, and who narrated it. A short one ending in `:` ("Then say:") only joins two blocks | `arabic`: the same in Arabic |
| `heading` | The name of one of several blocks: Morning, Evening, Surah Al-Ikhlas (112) | `arabic` |
| `arabic` | The words to recite | |
| `count` | How many times | `times`; `arabic` |
| `transliteration` | How the Arabic is pronounced | |
| `translation` | What it means | |
| `note` | Anything to know or do afterwards | `label` replaces the word "Note"; `arabic` |
| `virtue` | The reward | `label` |
| `link` | Where the text is in the app | `surah`, `from`, `to`, or `dua` (a chapter) |
| `reference` | The source; always the last piece, and always one | |

`arabic`, `count`, `transliteration` and `translation` may repeat as a block when a reading has more
than one thing to say: a dua and its reply, or a morning and an evening wording.

Rules, held by `pwa-website/test/reading-roles.test.js`:

- The `arabic` of a `supplication` or `framed` reading is only words to recite. A narrator, an
  instruction or a count goes in its own piece, never inside the words, their pronunciation or meaning.
- Every such block has a pronunciation and a meaning.
- A reading whose role is `instruction` or `virtue` has nothing to recite. Its `arabic` is the hadith
  itself, so it has no transliteration, and it is shown quietly under the English.
- Every piece keeps its words in `text`, so a reader that does not know a kind can still print it.

`pwa-website/js/dua-layout.js` turns the pieces into the reader, the text that is shared, the search
text and the edge pages. The Android app does the same in `ui/duas/DuaReaderScreen.kt`.

Never renumber chapters or parts: favourites, recordings (`data/dua-audio.json`), search aliases and
public addresses all point at them.

## The canonical copy

<<<<<<< HEAD
The API, MCP and Ask read their own copy of the duas from D1. A change to `duas.json` does not reach
it by itself; a migration does, written by `apps/api/tools/build-dua-text-migration.mjs`:

1. `--queries` prints two SELECTs. Run them on the test and the production database and save the
   results, outside the repository, as `{ "segments": rows, "references": rows }`.
2. Run it with `--current test.json --current production.json`. It writes a draft to
   `apps/api/drafts/`, which no deployment reads. Run it again after every further change to
   `duas.json`; the last run should be on the text that is merged.
3. The migration records the text as verified and published by the owner's account, so it waits for
   the owner's yes. Then add `--approved`: the file moves to `apps/api/migrations/`, and the next push
   to `dev` runs it on the test database, a push to `main` on production.
4. Once it is on `dev` it never runs there again. For later changes, export again and pass a new
   `--slug`.

D1 knows four kinds of segment. `context`, `heading`, `count`, `note`, `virtue` and `link` become
`comment` segments, in their place, each followed by its Arabic as a second `comment`; a `label` stays
in front of its text, and a link reads "See: ...".
=======
The API's D1 copy still has the older text: its segments know only the kinds before `context` became
common to all readings (a narration there is a `comment`). Bringing it in line means one new revision
for each changed reading, with `context`, `heading`, `count`, `note`, `virtue` and `link` either added
to its kinds or folded into `comment`, roles for 31:2, 125:1 and 131:1 set to `instruction`, and those
readings embedded again for Ask. That is an editorial release and is not part of this change.

## Morning and evening

Every part of chapter 27 opens with a `context` that says when it is for: in the morning, in the evening,
both, or during the day. That comes from the book: from its bracketed words ("إذا أصبح"), and otherwise from the
chapter's title. Where the evening words differ, the part holds two complete blocks under the headings
"Morning" and "Evening", never one block and a note on what to swap.
>>>>>>> fix/dua-last-choices
