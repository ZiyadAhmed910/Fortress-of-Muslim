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

The app, the PDFs and Android read `duas.json`. The API, MCP and Ask read their own copy from D1, and the
two must always say the same. **A change to the text of `duas.json` is not finished until a migration
carries it to the database**, written by `apps/api/tools/build-dua-text-migration.mjs`:

1. `--queries` prints two SELECTs. Run them on the test and the production database and save the results,
   outside the repository, as `{ "segments": rows, "references": rows }`. While a text migration is on
   `dev` and not yet on `main` the two differ; give the test one alone, since production will have run the
   same migrations by then.
2. Run it with `--current test.json --current production.json` and a new `--slug` (`hisn_dua_text_2`, ...).
   It writes a draft to `apps/api/drafts/`, which no deployment reads.
3. When the owner has approved the text, add `--approved`: the file goes to `apps/api/migrations/`. The next
   push to `dev` runs it on the test database, a push to `main` on production. It adds revisions and a new
   dataset and changes none of the old ones, so the Admin Console can roll back to the one before.

`apps/api/tools/compare-duas.mjs` holds the two together, letter for letter, in three places: the tests and both
website deploys fail when `duas.json` changed and no migration was made from it; the platform deploy fails
when the database, after its migrations, differs; and it fails again when the public API answers otherwise.

D1 knows four kinds of segment. `context`, `heading`, `count`, `note`, `virtue` and `link` are `comment`
segments in their own place, and say what they are in `piece`, with `label`, `times` and `link` beside it
(migration 0031). The Arabic of a piece is the comment after it, with the same `piece` and the script `Arab`.

A new revision keeps the verification of the one it replaces; the migration never raises one. "Verified"
there means that an editor approved the text. No scholar has checked it.
