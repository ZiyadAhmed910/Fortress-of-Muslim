# Fortress Platform — Project Overview

This is the "what is this, why does it exist, what does it actually do right now" reference.
Update it when functionality changes meaningfully. Keep it verified against code, the same way
`CLAUDE.md` asks for everything else — this file is not a place for aspiration or marketing copy.

## Mission

Fortress Platform is an open-source Islamic data and agent platform. It exists because most dua
apps are heavy, ad-laden, tied to app stores, or hostile to offline use. The platform commits to:
free, ad-free, tracking-free, offline-capable core content, with genuine editorial verification
behind anything presented as authoritative, and an open API/agent surface so the data isn't locked
inside one app.

Two commitments shape every other decision in this codebase:

1. **Religious content is never silently overwritten.** Publishing creates an auditable, immutable
   revision. A record cannot become "verified" without a verified reference from a trusted,
   legally-approved source, stamped with the verifier's real identity and a timestamp.
2. **AI retrieves and cites; it never originates a religious claim.** The Ask assistant only
   answers from numbered, published, verified sources and must cite every paragraph or explicitly
   say the evidence is insufficient.

## Current version

`0.47.0` (`packages/contracts/src/index.ts` → `PLATFORM_VERSION`, mirrored in every workspace
`package.json`). See `README.md` → `## Platform Releases` for the full version history — it is
the closest thing this repo has to a changelog and should be treated as one.

## Live environments — this is not a sandbox

| Branch | Deploys to | Databases |
| --- | --- | --- |
| `dev` (push) | `test.fortressofmuslim.org`, `api-test`, `auth-test`, `admin-test`, `developers-test`, `mcp-test`, `status-test`, `media-test` | `fortress-identity-test`, `fortress-platform-test` (Cloudflare D1) |
| `main` (push) | production equivalents of the above | `fortress-identity-production`, `fortress-platform-production` |

Both run on a real Cloudflare account. The PWA is moving from Bluehost to Cloudflare Workers static
assets (`pwa-website/wrangler.jsonc`, `edge/worker.js`); every push deploys to both, with Bluehost
kept as a standby. Both test and production (`fortressofmuslim.org`, with `www`
redirecting) are served from Cloudflare since 2026-09-23. Details in `docs/deployment.md` -> "PWA hosting".
Bluehost also hosts email, FTP and cPanel, and keeps doing so.
See `CLAUDE.md` section 1 before pushing or running anything against Cloudflare.

## System map

A Cloudflare Workers monorepo. Independently deployable apps share two packages.

```text
apps/
  api/          Public content API (Hono, D1) — duas, Hadith, search, Ask/RAG, named-query execution
  auth/         Identity Worker — Better Auth (sessions, API keys, OAuth 2.1, passkeys, TOTP),
                plus Fortress-owned control plane (plans, roles, audit, usage, MCP registration),
                the Admin plane, and the Editorial plane
  admin/        Static Admin Console frontend (talks to auth Worker's /v1/admin/*)
  developers/   Static Developer Portal frontend (API docs, keys, OAuth apps, named queries, MCP toolsets)
  mcp/          MCP (Model Context Protocol) gateway Worker — OAuth-protected agent tool execution
  classroom/    Live classroom quiz Worker — one Durable Object per room, served at /class
  media/        Media Worker — serves self-hosted audio from R2 (bucket fortress-media) and counts plays
  pdf/          PDF Worker — lays out the PDF of a dua, surah or hadith for the PWA Worker; no address of its own
  status/       Static status dashboard — client-side probes of every service
packages/
  contracts/    Shared Zod schemas, TypeScript types, PLATFORM_VERSION
  portal-ui/    Shared design system + static build pipeline for admin/developers/status
pwa-website/    The original static PWA — offline dua reader, online Hadith browser, Ask UI
android-app/    Not started — README stub only, planned after PWA/API contracts stabilize
```

`docs/platform-architecture.md` still labels Admin, Help, and MCP as "Future" — that's stale.
Admin and MCP are live; Help does not exist yet (it's real future work, tracked below).

## What each app actually does today

### `apps/api` — Public Content API
Anonymous, unauthenticated reads for: dua list/search/detail/parts/random/evidence, Hadith
list/search/detail/canonical-path-resolve, collections, current dataset metadata. All of it reads
through `api_current_content` (current editorial state, including unverified candidates, always
labeled with `verificationStatus`/`workflowState`) or `api_published_content` (verified + published
only, used by RAG). `POST /v1/ask` is the source-grounded assistant: hybrid vector (Cloudflare
Vectorize) + lexical (D1 FTS5, Arabic-diacritic/alef-form normalized on both the index and query
side) retrieval widened to 16 candidates, then a cross-encoder rerank (`@cf/baai/bge-reranker-base`)
that scores each candidate against the question and drops everything below the relevance floor —
embeddings can only say "near this question", which is why an unfamiliar wording used to surface
half a dozen loosely-related readings. Also: curated synonym expansion plus LLM query-expansion
before retrieval, chapter search aliases (`canonical_search_aliases`, migration `0020`) folded into
both indexes, an exact-reference fast path for questions like `"Bukhari 52"`, optional
`contentType`/`collection` metadata filters, an optional unverified-content fallback (clearly
labeled) when verified results are thin — `ask_settings.unverified_fallback`, off by default:
its LIKE-over-every-segment query has no index and can read ~200,000 rows for one question — and
citation-validated generated answers with a
deterministic non-generated fallback when citations don't check out. What an answer quotes is taken
from the sources and not from the model (`rag-quotes.ts`): a dua's Arabic, pronunciation and meaning
appear whole and letter for letter as published, and Arabic that is in no source is not shown. Which model answers, how much
of each model may be spent per day, and the per-client daily limit are admin-set (`ask_settings`,
`ask_model_usage`, migration `0019`): the better reasoning model answers until a configured share of
its allowance is gone, then the cheaper one does, so a busy day serves more questions rather than
refusing them. A limit of 0 means unlimited. `GET /v1/queries/:id` executes
developer-owned named queries — the only credentialed route family on this Worker (Fortress API key
or OAuth bearer token required).

### `apps/auth` — Identity, Control Plane, Admin Plane, Editorial Plane
One Worker, several responsibilities:
- **Better Auth**: email/password, sessions (7-day, httpOnly/secure/SameSite=Lax cookies), TOTP
  two-factor, WebAuthn passkeys, hashed API keys, OAuth 2.1 authorization server (PKCE, device
  authorization flow, JWKS, audience-bound tokens for the API and MCP resources).
- **Developer control plane** (`/v1/control/*`, session-cookie gated): profile, MCP server
  registration, device inventory, named-query CRUD, MCP toolset/catalog management.
- **Admin plane** (`/v1/admin/*`, requires an active `admin`/`editor`/`reviewer` role + a 12-hour
  absolute session cap): platform overview, operations monitor, global search, user/role
  management, resource lifecycle (API keys, OAuth clients, devices, MCP servers/tools, named
  queries), service maintenance toggles, taxonomy, audit log.
- **Editorial plane** (`/v1/admin/editorial/*`, nested under the admin plane): the actual
  verification workflow — queue, record creation, bulk decisions, book-level Hadith verification,
  reviewer assignments, publication batches, role grants, dataset/rollback management, RAG index
  monitoring, workload analytics.

### `apps/admin` — Admin Console (static frontend)
Team access / role editing, developer account suspension, editorial verification workload and
queue, RAG/vector index monitor, operations monitor (traffic, queues, routes, deployment probes —
on-demand, not push alerting), audit log, admin session inventory + MFA/passkey management link,
service maintenance controls. Consistently escapes user-controlled data via a shared `esc()`
helper before DOM insertion (checked during the 2026-08-06 review).

### `apps/developers` — Developer Portal (static frontend)
Sign-up/sign-in, API key management (one-time reveal), connected OAuth apps (PKCE, confidential,
device flow), named-query builder, custom MCP toolset builder, device inventory, API Explorer,
documentation.

### `apps/mcp` — MCP Gateway
`POST /mcp` JSON-RPC 2.0 endpoint, OAuth-protected (`mcp:connect` scope, audience-bound token).
Exposes standard tools (`find_dua`, `search_duas`, `get_dua`, `get_dua_evidence`, `list_duas`,
`random_dua`, `list_collections`, `list_hadith`, `search_hadith`, `get_hadith`, `ask_fortress`,
`current_dataset`) plus user-defined named-query-backed and review-gated external-HTTPS-backed
tools. External tool calls are restricted to HTTPS, block obvious private/loopback hosts, cap
response size at 1MB, and time out at 10s — note this is a string-based host check, not a DNS
resolution check, so it doesn't fully close a DNS-rebinding SSRF path; the mitigating control is
that external tools require review/approval before they're callable.

### `apps/media` — Media Worker
Serves the app's large on-demand audio from the R2 bucket `fortress-media` (one bucket for both
environments) at `media.fortressofmuslim.org` / `media-test.fortressofmuslim.org`. Read-only, byte
ranges honoured, and only prefixes in `PUBLIC_PREFIXES` are served: `duas/`, and since 0.50.3
`quran/` -- ayah-by-ayah recitation for all six reciters and word-by-word audio, about 15 GB, moved
here from everyayah.com and audio.qurancdn.com on the owner's decision, laid out as those hosts had
it. Only `duas/` is counted (`COUNTED_PREFIXES`). It exists mainly for counting: each play (a request for the start of a file) and each offline download
(`?intent=download`) is tallied into `media_daily_stats` in that environment's content D1, which the
Admin console's Audio usage page reports on (`GET /v1/admin/media-stats`, CSV export). A recording
the app fetches early, so that play starts at once (`?intent=ahead`, `js/on-demand/sound.js`), is not
counted; `?intent=play` counts it when it is played. Plays from a
copy saved on the phone are not counted. The dua recordings are used under a written agreement
whose provider must not be named in this repo; `tools/verify-public-canonical-boundary.mjs` fails
the check if any tracked file does. The private tooling that matched and uploaded them lives outside
git.

### `apps/classroom` — Live classroom quiz
A teacher opens a room, students join on their phones with a six-digit code, and a big screen shows
the question, a lantern lit for each answer, and the leaders. Reached at `/class` on the main site
through the PWA Worker's `CLASSROOM` service binding; the app holds only a small doorway to it
(`pwa-website/js/others/classroom.js`), and the student's page is one file of about 7 KB.

- `src/room.ts`: one Durable Object per classroom, using hibernating WebSockets and a single alarm.
  It keeps the clock and the score. `src/game.ts` holds the rules and decides what each kind of
  screen is told; the right answer leaves the server only when the round closes.
- The teacher sets everything up on one screen, then shares a lobby with a QR code. A smart board can
  open `/class/screen` and type the class code to show the same thing.
- `/class/board` is the way that needs no student devices and no room: questions and answers for a
  smart board. `public/static/slides.js` writes the same quiz as a .pptx file in the browser.
- `/class/sizes` (test site only) shows any class page at phone widths side by side.
- `src/directory.ts`: one Durable Object that hands out codes and limits wrong guesses. A right code
  is answered with the room and a pass, and the room wants both, so it cannot be tried directly.
- `src/rude.ts` refuses swear words as nicknames, in the languages these classes speak. Its test holds
  the real names it must let in: add to that list before adding a word.
- A round closes when everyone has answered, but waits 8 seconds for a phone that dropped out.
- No accounts. `src/keys.ts` explains the three keys (teacher, big screen, room).
- Children give a nickname and nothing else. A room deletes itself 30 minutes after a game ends, two
  hours after the teacher's last action, or when it is closed. Nothing is kept elsewhere.
- Teachers' own quizzes (`/class/my`, test site only): written on the site, opened by a private link, no
  accounts. How they work, the limits that protect the free plan, and how to turn them on for the live site
  are in `apps/classroom/OWN-QUIZZES.md`.
- `/class/powerpoint.xml` is a PowerPoint content add-in that shows the big screen on a slide.
- `npm run simulate --workspace @fortress/classroom -- https://test.fortressofmuslim.org` plays a
  whole class of 40 against a running site and checks the rules hold.

### `apps/pdf` — PDFs of the pages
`/hisn/chapter41.pdf`, `/quran/93.pdf`, `/bukhari/book1/1.pdf`: the page's own address with `.pdf` after
it. `pwa-website/edge/pdf.js` finds the entry and hands it to this Worker over the `PDF` service binding,
so the fonts and the text shaper (HarfBuzz, compiled to WebAssembly) are never loaded by an ordinary
visit. The PWA Worker caches each file until the next deploy, or for a day.

- `src/documents.js` says what goes on the page, `src/layout.js` breaks lines and orders right-to-left
  text, `src/writer.js` writes the file.
- Arabic is drawn as shapes, with the same words as hidden text under each line. PDF readers put
  ordinary Arabic text back together in the wrong order; this way search and copy give the exact words.
- `node apps/pdf/tools/make-samples.mjs <folder>` writes sample files without a server.
- `src/books.js` sets the whole Quran and the whole of Hisn al-Muslim. They are not made by the Worker:
  `pwa-website/tools/build-dist.mjs` runs `tools/make-books.mjs`, which writes `dist/books/` on every
  deploy and refuses a Quran whose ayahs do not all read back as the data has them.
- Deploy it before the PWA: the PWA Worker's binding needs it to exist. Both workflows do.

### `apps/status` — Status Portal
Client-side, on-page-load probes of every service (API, D1, Ask readiness, Auth, MCP, PWA,
Developer Portal, Admin Console). This is a passive dashboard, not an alerting system — nothing
pages anyone when a probe fails. Closing that gap is 0.20 Operations work (see below).

### `pwa-website` — The PWA (fortressofmuslim.org)
The flagship and still the primary user-facing product. Offline-first in the strong sense: only the
Hadith browser and Ask need a network, and both are isolated from the offline caches so they can
never take the offline content down with them. Shows its own display version (release version from
`pwa-website/package.json`, the same on test and production, stamped by `tools/stamp_version.py`) separate from `PLATFORM_VERSION`.

What it actually contains today:

- **Duas** — 132 Hisn al-Muslim chapters / 268 readings bundled locally (`pwa-website/data/duas.json`).
  The API, MCP and Ask read a second copy in D1; `apps/api/tools/compare-duas.mjs` stops a release when the
  two differ (`docs/dua-data.md`).
  Categories and moods are read from curated fields on each entry. They used to be inferred by
  keyword-matching the text, which put 58% of assignments in the wrong place (a dua for wearing new
  clothes was filed as healing recitation because its translation contains "protection"); that
  inference is gone and `test/categories.test.js` asserts no category is ever assigned that a
  curator did not set. Each reading also has a role (`entry.partRoles`, parallel to `parts`):
  supplication (200), framed (35 — a narration around the words), instruction (17 — what to
  do, no fixed words) or virtue (16 — a merit, nothing to recite), and is made of labelled pieces
  always shown in one order: when and how to say it, the words, how many times, pronunciation,
  meaning, notes, reward, a link to the surah or chapter it names, source. The pieces are described in
  `docs/dua-data.md` and laid out by `js/dua-layout.js`.
- **Quran** — all 114 surahs, Saheeh International translation, tajweed colouring, sajdah marks,
  page or continuous reading, per-ayah and per-surah favourites, continue-reading, and a
  download-everything option. Surah bodies are fetched per surah into `fortress-quran-v1`, a cache
  keyed by content version rather than by build so a deploy never wipes downloaded scripture.
- **Juz (parah) browsing** — the same mushaf walked by its thirty ajza instead of its 114 surahs,
  opening at each juz's own first ayah rather than at the top of the surah containing it, with a
  strip in the reader that tracks which juz the reading has reached. The boundaries in
  `pwa-website/data/quran/juz.json` are our own canonical data, served from our own origin and
  precached -- the app asks no third party where a juz begins. `tools/verify-quran-juz.mjs` checks
  that file rather than generating it: offline it proves the thirty ajza tile all 6,236 ayahs of the
  mushaf we ship, and `--online` corroborates them against quran.com and alquran.cloud, which can
  only ever disagree and never supply. The offline check runs in `npm run data:safety`, and
  `test/quran-juz.test.js` enforces the same invariant at test time.
- **Recitation** — ayah-by-ayah playback (six reciters) that advances through the surah, with
  a Repeat panel (this ayah, this surah, or a range of ayahs repeated per ayah and per round, for
  learning and hifz -- 0.51.0) and a cancellable per-surah offline download in `fortress-quran-audio-v1`. Served
  from our own media host since 0.50.3, with a switch: Admin Console -> App settings -> Quran audio
  source chooses our host (default) or the external hosts it came from (everyayah.com,
  audio.qurancdn.com). The PWA reads it once per launch in the background (`js/app-config.js`,
  `GET /v1/app-config`, table `app_settings`, migration 0030) and keeps the last value offline. A file
  that fails to load is retried once from the other source. Downloads made under either address play
  offline whichever way the switch points: the service worker answers each address from a copy stored
  under the other (`legacyQuranUrl` / `ownQuranUrls` in `sw.js`). It keeps
  playing with the phone locked: lock-screen controls via the Media Session API, the next ayah
  preloaded, and no page render awaited between ayahs while hidden. The screen is held awake only
  while "Follow the recitation" is on. The lock screen shows each surah's own picture
  (`assets/surah-art/NNN.jpg`, drawn by `tools/surah-art`), fetched when the surah first plays or is
  downloaded and kept in the `fortress-surah-art-v1` cache; until then, a name card drawn on a canvas
  (`js/player-artwork.js`). Duas share pictures by the moment they are said in
  (`assets/dua-art`, listed in `js/on-demand/dua-artwork.js`, drawn by `tools/dua-art`), fetched and
  kept the same way.
- **Word by word** — every word with its English gloss, tappable for word audio. Segmentation is
  built from quran.com rather than derived from the text; see `tools/build-quran-words.mjs` for why
  that distinction is load-bearing.
- **Prayer times** — Meeus solar position, five calculation methods, both Asr methods, four
  high-latitude conventions plus a nearest-latitude fallback inside the polar circles, with derived
  times labelled as estimated. `test/prayer-times.test.js` covers ordering across a full year,
  Hanafi vs standard Asr, all three night-division rules at Oslo, and the polar case at Tromsø.
- **Prayer-card sky** — a responsive SVG with a clock-driven sun arc anchored to Sunrise,
  Dhuhr and Maghrib, plus a decorative crescent tracking progress through the night. Solar
  altitude controls twilight colours; layered rays and glow animate independently of position.
  Artwork motion preferences apply immediately; Still keeps time updates but stops ambient motion.
- **Qibla** — great-circle bearing plus a live compass that works in any pose. The device's top
  edge and its back are both derived from the spec's rotation matrix, and whichever is more
  horizontal is used: flat in the palm follows the top edge, held upright follows where the phone
  points (roll-invariant, so landscape is fine). Readings with no north reference are refused
  rather than pointed somewhere confidently wrong, the screen's own rotation is accounted for in
  the flat pose, and the dial is smoothed and never spins the long way round at north. When no
  usable reading arrives within 2.5s, or the browser refuses sensor access, the card says so and
  how to fix it instead of claiming to be live.
- **Tasbih** — presets, custom phrases, lifetime totals.
- **Islamic calendar** — the fourth tool behind the Prayer button: today's Hijri date, the next
  major date with a countdown, and the year ahead. From the browser's Umm al-Qura calendar (`Intl`,
  `islamic-umalqura`), shifted by whole days for where you are: South Asia and Morocco default to a
  day behind (local moon sighting), the Gulf and everywhere else to Umm al-Qura unchanged. The region
  comes from the prayer-times location (else the time zone), and a "Date convention" menu overrides
  it. Month names come from the app's own list, never from `Intl`, which on Android Chrome lends
  Gregorian names. Hidden rather than approximated where unsupported. Logic in `js/hijri.js`, the
  screen in `js/calendar.js`, fixed event dates in `data/hijri-events.json`.
- **Dua recitation** — a Listen button in the reader for parts with a recording (232 recordings
  over 109 readings; Morning/Evening pairs get one button each), from our media host. Recordings
  were matched to parts by comparing text, and unmatched ones were left out, so a missing button is
  expected. Settings → Data saves them all for offline listening into `fortress-dua-audio-v1`, which
  the service worker answers with proper 206 ranges. Map in `data/dua-audio.json`, player in
  `js/dua-audio.js`. Only one of the Quran and dua players sounds at a time.
- **Reminders are Android-only** under [ADR 0006](adr/0006-android-only-reminders.md). Keep scheduling, permission prompts and reminder settings out of the PWA.
- **Source credits** live at `/credits`, linked from the standalone privacy page. Keep app settings free of credits and preserve reading references.
- **Shell** — two home screens (cards with artwork, or a plain list), dark mode, first-run
  walkthrough, and backup export/import covering favourites, settings, tasbih and Quran preferences.
  Per-tab show/hide was removed in 0.39.0: every tab is present for everyone, and the only grouping
  left is structural -- Prayer Times, Qibla and Tasbih behind one Prayer button.
  Installing is always offered in Settings: an Install button where the browser supports prompting,
  and otherwise the platform's own route (iOS has no prompt event at all), plus a dismissible
  banner when the browser reports the app installable.
- **Others** — a sixth tab holding a menu of extra features (`js/others-registry.js`), each fetched
  only when it is opened, plus shortcuts to the prayer tools. The rule that keeps the PWA light:
  nothing of a feature is in the first load or the install precache (`test/others.test.js`).
  How to pray (`js/others/how-to-pray.js`) teaches wudu and the prayer step by step, from a data file.
  `docs/how-to-pray-sources.json` names the source of every step.
- **Arabic-only reading** — "Show translation" in Settings > Quran, on by default. Off, each ayah keeps
  its own row with only the Arabic and its buttons.
- **Quiz** — `/others/quiz`: five questions a day, practice by topic, and quicker games, for four age
  groups. Every question names a source and is built and checked by `pwa-website/tools/quiz`; none is
  marked `checked` until a knowledgeable person has read it. Progress stays on the device. The quiz and
  each topic is a page in the sitemap (`edge/others/quiz.js`), with sample questions and no answers.
- **Install shortcuts** — the installed app's icon offers Prayer Times, Qibla, Tasbih and Quran
  (`manifest.json` `shortcuts`), each opening `./?screen=<name>`. Handled at boot by
  `shortcutScreen()` in `routes.js` against an allow-list, deliberately separate from the
  canonical content routes. Icons generated by `tools/build-shortcut-icons.mjs`.
- **Storage manager** — Settings > Data lists each cache the service worker fills (Quran
  recitation, Quran text, app files) with its size, and clears the first two individually; the app
  shell is shown but never clearable. `js/storage.js` holds the cache names, which must match
  `sw.js` -- `test/storage.test.js` enforces it, since the worker deletes any cache it does not
  recognise on activate.
- **PWA identity** — a shared gold crescent/gateway mark with a simplified favicon, separate
  maskable install icons and an Apple touch icon, generated from one vector source
  (`tools/build-brand.mjs`). References are versioned for each deployment. The icons the app
  shows are precached; the install-only ones are not, since the OS reads them at install time.
- **Advanced card artwork** — nine text-free SVG scenes with shaded architecture and gentle
  ambient animation. Each card's title, description and reading count are HTML over the art, in
  the same words as the screen the card opens (`test/card-labels.test.js` holds the two together). Appearance settings offer Optimized (default), Full and Still, persisted
  locally and in backups. Device reduced motion overrides animation. All three file variants
  use the optional offline artwork cache, so mode switching works without network access.
  `pwa-website/art-preview.html` displays the full collection; `tools/build-living-art.mjs`
  regenerates it from deterministic vector builders.

### `android-app`
Not started. Planned after the PWA and API contracts stabilize.

## Content & editorial model

```text
canonical_records (stable identity, e.g. dua.hisn.001)
  -> content_revisions (immutable; a correction creates a new one, never mutates)
    -> revision_parts -> revision_segments (arabic / transliteration / translation / comment;
       a dua's comment says in `piece` whether it is context, heading, count, note, virtue or link)
  -> editorial_record_state (current workflow_state + verification_status)
  -> canonical_publications (which revision is live, joined into canonical_dataset_versions)
  -> canonical_reading_roles (dua only: supplication / framed / instruction / virtue)
  -> canonical_withdrawals (a record taken out of every public read without deleting it)
```

Every Hisn reading has a role (migration `0018`), served as `readingRole` on every dua response; a
dua with no row reads as `supplication`. A framed reading's narration is a `comment` segment. Roles
can currently be changed only by migration — the Admin Console does not edit them yet.

Withdrawal (`0017`) exists because revisions, parts and segments are undeletable by trigger: a
withdrawn record drops out of both API views, search, Ask and counts, while its history stays
intact. It is reversible by deleting the withdrawal row. No record is withdrawn today — the two
that `0017` withdrew (chapter 45's adhan and adhkar readings) were restored by `0018` as
instruction readings.

Public workflow states are intentionally small: `pending_review`, `verified`, `changes_requested`.
Every record exposed via API/MCP carries its verification status, workflow state, verifier identity
and timestamp when present, and a nullable `publishedAt` — consumers make their own trust decision
rather than the platform silently hiding unverified content. Only verified + published revisions
ever reach RAG (`canonical_publications`) or the PWA offline snapshot.

Roles: `admin` (full authority), `editor` (create/correct records, manage references/assignments,
manage `reviewer` access only), `reviewer` (verify or request changes), `developer` (Developer
Portal only, no Admin Console). One verification is sufficient (single-reviewer model, not the old
multi-review flow) but must come from an authorized identity, stamped and auditable.

**Legacy tables still present, mostly retired:** `content_records` / `dataset_versions` /
`content_parts` (from `apps/api/migrations/0001_content_schema.sql`) still exist and are still the
identity backbone that `canonical_records`/`content_revisions` foreign-key into for manually-created
editorial records — they were not fully retired, just superseded as the *query* source of truth.
`dataset_versions.publication_status = 'active'` matches exactly one permanent row (the original
unverified 2026-07-18 DOCX import, 135 records) — this caused a real bug (named queries reading
stale data, fixed in `0.19.1`; see README). If you touch anything referencing these table names
directly, check whether it should be reading `api_current_content` / `canonical_*` instead.

## Documentation gaps

- ~~`docs/platform-architecture.md` labels Admin/Help/MCP as "Future"~~ — the labels were corrected
  in 0.24.0; the Help row (an app that was never built), the missing Media Worker, the claim that
  content routes need a credential, and the legacy-table storage description were corrected in
  0.49.3 after a documentation audit.
- ~~`README.md`'s Admin Console section says "Never hard-code a privileged email"~~ — reconciled in
  0.49.3: it now describes `bootstrapDefaultAdmin` for what it is, a deliberate break-glass grant for
  the owner's account, and names the real `platform_role_grants` table (it still named
  `platform_admins`, which migration 0007 replaced).
- `docs/codebase-map`'s "referenced by exactly one file" list cannot see a table or view whose name
  is passed as a string -- `api_ask_content` is used through `getDuaFromSource(id, 'api_ask_content')`
  and is flagged as test-only for that reason. Verify before assuming a flagged table is unused.

## Deliberate decisions an audit may flag

Recorded so they are not "fixed" by the next read-through:

- **The install splash screen is light.** `manifest.json`'s `theme_color` and `background_color`
  are `#f3f3f0` although the app defaults to dark: the logo is a gradient and did not sit well on a dark
  splash, so the splash stays light (the owner's call, 2026-09-24).
- **`ask_query_log` has no retention limit.** Questions are kept in full on purpose (no IP or account
  is stored with them); unlike `usage_events` (30 days) it is not pruned by the cron job.
- `docs/canonical-data-roadmap.md`'s "Platform Increments" list is effectively the source the 0.20
  Operations plan below was validated against — the two should be read together.

## Known implementation gaps (full code read-through, 2026-08-06)

Found by reading essentially the entire codebase end to end (`editorial-plane.ts` in full, the
entire Developer Portal frontend, the entire PWA, the Status portal, the remaining `admin-plane.ts`
handlers) rather than sampling. Ranked by how directly they block a feature the platform claims to
support, not by severity.

1. ~~**Taxonomy term assignment does not exist.**~~ Fixed 2026-08-06: added the missing
   `INSERT INTO record_taxonomy` path (`GET`/`POST /v1/admin/editorial/records/:id/taxonomy` in
   `apps/auth/src/editorial-plane.ts`), keyword-derived suggestions (`apps/auth/src/taxonomy.ts`,
   ported from `pwa-website/js/categories.js`'s existing offline logic) that an editor must still
   confirm before anything is assigned, a seed migration giving the online taxonomy the same
   starting mood/occasion vocabulary the offline PWA already uses, and an Admin Console checklist
   in the record detail dialog. This still doesn't populate actual editorial content for moods/
   Ruqyah (that's still gated on qualified editorial review, see Goals below) — it closes the
   missing *mechanism*, not the missing *content*.
2. ~~**TOTP setup showed no QR code, just a raw `otpauth://` URI as text.**~~ Fixed 2026-08-06:
   `apps/developers/public/console.js` rendered `result.totpURI` as plain text in a `<code>` tag --
   almost no authenticator app accepts pasting a full URI, they expect a QR scan. Found by the user
   actually trying to use it, not by this read-through (a miss worth naming: reading the line and
   confirming it "renders something" isn't the same as confirming the UX is actually usable). Fixed
   by vendoring `qrcode-generator` (Kazuhiko Arase, MIT) as static files in
   `packages/portal-ui/assets/` -- rendered fully client-side as inline SVG, never sent anywhere,
   since the URI contains the actual TOTP secret and the portal's CSP (`script-src 'self'`) wouldn't
   have allowed an external QR API regardless. Also extracts just the base32 secret for a manual-entry
   fallback. Verified structurally (not just "didn't throw"): the rendered module grid's finder
   patterns at all three required corners exactly match the canonical QR pattern
   (`1111111/1000001/1011101/1011101/1011101/1000001/1111111`), which is strong evidence a real
   scanner would read it correctly.
3. ~~**Passkey buttons could hang forever with zero feedback.**~~ Fixed 2026-08-06: reported by the
   user as "click it, nothing happens, UI stuck" while actually using it. Every `fetch()` call in
   `console.js` uses `AbortSignal.timeout(...)` -- a consistent, deliberate pattern throughout the
   file -- except the two `navigator.credentials.get()`/`.create()` calls for passkey sign-in and
   registration, which had no timeout at all. If the browser/OS fails to show the WebAuthn prompt
   (common with cross-device/phone-QR passkey flows), that `await` never resolves or rejects, so the
   button stays disabled indefinitely with no error and no way to retry -- indistinguishable from
   "the click didn't register." Fixed with an explicit 60s `AbortSignal.timeout` on both calls (much
   longer than the 12s used for network requests, since a WebAuthn ceremony waits on a human, not a
   server) plus explicit `TimeoutError`/`AbortError` handling in `friendlyCredentialError` instead of
   falling through to a generic browser string. Verified the mechanism itself, not just the code
   shape: forced `AbortSignal.timeout(500)` against a real `navigator.credentials.get()` call in a
   live browser and confirmed it rejects with `error.name === 'TimeoutError'` after the timeout --
   the exact condition the new error handling checks for.
4. ~~**Named Queries can only target Duas, never Hadith.**~~ Fixed 2026-08-06: `parseRecordQuery`
   (`apps/auth/src/index.ts`) now reads `objectName` from the request instead of hardcoding
   `'duas'`, `apps/api/src/lib/record-query.ts` branches on it (`OBJECT_CONFIG` adds the Hadith-only
   joins/fields), and the Developer Portal named-query builder gained a content-type picker.
5. ~~**The OAuth consent screen hardcodes "ChatGPT."**~~ Fixed 2026-08-06: added an unauthenticated
   `GET /v1/oauth/client-name` route and wired `apps/developers/public/oauth.js` to fetch and show
   the real connecting client's name instead.
6. ~~**Minor: inconsistent SQL parameterization in `editorial-plane.ts`.**~~ Fixed 2026-08-06: the
   three `sqlLiteral()` call sites (`decideBook` x2, `rollbackDataset`) now use `.bind()`
   parameterization like the rest of the file; `sqlLiteral()` itself was deleted as dead code.

**Explicitly checked and confirmed correct, so it doesn't need re-litigating:** Admin/Editor/
Reviewer role gating including the developer-login-restriction question (`apps/auth/src/admin-plane.ts`
rejects `role === 'developer'` server-side on every `/v1/admin/*` route); the mandatory-MFA gate;
the IoT device-authorization login round-trip (`device.js` save-and-resume via `sessionStorage`);
FTS index sync across all three publish paths (book verification, batch publish, rollback all
correctly update `canonical_search_fts`); PWA offline/online mode isolation and service worker
caching/update behavior; the browser-persisted API key convenience feature (correctly reconciled
against server state on every load, not a stale-data risk).

## Goals — what's next

### 0.20 Operations (current priority, validated against code on 2026-08-06)
Reliability and safety, not new features, before anything else ships. Status of each item:

1. **D1 backup + Time Travel restore drill** — done and logged (`docs/incident-response.md` Drill
   Log, 2026-08-06). Only the content DB and the Time Travel path were exercised; identity-DB
   restore and the disaster-recovery SQL-export-rebuild path are still unverified in practice.
2. **Automate FTS rebuild after disaster recovery** — done (`tools/rebuild-fts.ps1`, 2026-08-06).
   Reuses the exact rebuild SQL the application already runs during Hadith book verification
   (`editorial-plane.ts`) rather than reinventing it, creates the FTS5 virtual table if missing,
   and verifies the resulting row count against `editorial_record_state` before declaring success.
   Live-run against test: it found and corrected a real 1-row drift between `canonical_search_fts`
   (268 rows) and current editorial state (269 rows) — a record verified individually since the
   last dataset publish wasn't in the search index. Root cause not yet identified; the bulk-decision
   path correctly delegates to the same single-record path that does sync FTS, so the gap is
   elsewhere (`createRecord` or a correction flow are the likely candidates) — worth a dedicated look.
3. **Scheduled encrypted backups + retention** — done (2026-08-06). `backup-d1.ps1` now actually
   encrypts (it previously wrote plain SQL despite `docs/incident-response.md` calling it
   "encrypted-at-rest" -- fixed honestly rather than left as a false claim): AES-256-CBC + a
   separate HMAC-SHA256 integrity tag, fully streamed (`tools/lib/backup-crypto.ps1`) so it
   handles the 150MB+ content export without loading it into memory -- the first, in-memory
   version of this hit an `OutOfMemoryException` against the real export during live verification
   and had to be rewritten. New `.github/workflows/scheduled-backup.yml` runs it daily for both
   environments and uploads to a new `fortress-platform-backups` R2 bucket with a 30-day lifecycle
   retention rule, gated behind the same `CLOUDFLARE_DEPLOY_ENABLED` switch every other deployment
   job uses. New `tools/decrypt-backup.ps1` companion script verifies the integrity tag before
   writing any plaintext.
   Verified live end-to-end against test: real encrypted backup of both databases, confirmed no
   plaintext SQL was left on disk, decrypted the result back, and confirmed a byte-for-byte SHA-256
   match against the original 150MB export.
   **Manual setup required before this actually runs** (documented in `docs/cloudflare-setup.md`
   step 9, not done automatically): create the R2 bucket, add R2 permission to the existing
   deployment token, set its lifecycle rule, generate a key, and add it as the `FORTRESS_BACKUP_KEY`
   GitHub secret. This follows the same pattern every other piece of Cloudflare account setup in
   this repo already uses (manual, operator-performed, documented) rather than provisioning new
   billed cloud infrastructure unilaterally.
4. **Alerts for downtime/errors/queue failures/unusual API usage** — done (2026-08-06), scoped to
   Admin Console surfacing only (no external paging channel, by explicit choice). New `operational_alerts`
   table (`apps/auth/migrations/0009_operational_alerts.sql`) and `GET /v1/admin/alerts` evaluate four
   conditions fresh on every view (service down/maintenance, 24h 5xx error rate >=5%/20%, RAG indexing
   failures, routes with >=50 rate-limited responses in 24h), upsert findings so they persist as
   history, and auto-resolve anything that stops triggering. Surfaced as a dedicated Admin Console
   "Alerts" view plus a banner on the Overview page. Schema and the full insert/auto-resolve lifecycle
   verified live against the test identity DB, not just the in-memory migration check. Shares its table
   with item 7 (incident acknowledgement) by design — no reason to model the same lifecycle twice.
5. **Enforceable per-key/per-plan rate limits** — done (2026-08-06). New `plan_limits` (admin-
   configurable via Admin Console -> Rate limits: basic 100/min+5,000/day, premium 500/min+50,000/day,
   enterprise 2,000/min+200,000/day) and `rate_limit_counters` tables (`apps/auth/migrations/0010`),
   enforced by a new `checkRateLimit` AUTH RPC using the same atomic UPSERT+RETURNING pattern already
   proven by `/v1/ask`'s daily limiter, called from a new `apps/api` middleware on every `/v1/*`
   request that carries a credential. Anonymous public reads are untouched by design (unlimited, as
   the architecture already intends). Returns `X-RateLimit-*` headers and a `429` with `Retry-After`
   when exceeded. `/v1/ask`'s existing IP-based 20/day limiter is separate and untouched -- it serves
   a different purpose (anonymous AI-cost throttling) than per-developer plan enforcement. Verified:
   atomic counter and admin-update SQL exercised directly against live test D1, plus new automated
   tests covering allowed/anonymous/blocked paths (was previously silently masked by fail-open
   behavior against an incomplete test mock -- fixed alongside this).
6. **Admin MFA enforcement + recovery codes + account recovery procedure** — done (2026-08-06).
   `requiresMfaEnrollment` (`apps/auth/src/admin-plane.ts`, unit-tested in
   `apps/auth/test/admin-mfa-gate.test.ts`) blocks every `/v1/admin/*` route for an Admin-role user
   without TOTP enabled, except their own `GET /v1/admin/session` so the Admin Console can show a
   clear "enable two-factor authentication" panel with a direct link instead of a broken console.
   Editor/Reviewer stay optional, per explicit decision. Account recovery documented in
   `docs/incident-response.md` (backup-code path is self-service; full lockout requires direct D1
   access, documented with exact commands).
   **Operationally important:** as of this review, the live test environment's actual owner account
   (`ziyadahmed910@gmail.com`) does **not** have MFA enabled, so deploying this would lock the owner
   out of their own Admin Console until they enable it via the Developer Portal first. Not fixed
   automatically — this needs the account holder to actually do it.
7. **Incident timeline + acknowledgement workflow** — done (2026-08-06). `POST /v1/admin/alerts/:id/acknowledge`
   and `.../resolve` on the same `operational_alerts` table item 4 built (an "incident" is an alert
   at a different point in its lifecycle, not a second system). Acknowledging only applies from
   `active` and leaves an acknowledged-but-still-triggering alert alone on the next evaluation
   (avoids repeat notifications for something already being worked); resolving applies from `active`
   or `acknowledged` and will be correctly reopened to `active` by the next evaluation if the
   underlying condition is still actually happening. Both actions are audited. Admin Console
   Alerts view got per-row Acknowledge/Resolve buttons. Verified live against test: the full
   active -> acknowledged -> (blocked re-acknowledge) -> resolved lifecycle, including the D1
   foreign-key constraint on `acknowledged_by` correctly rejecting a bad user id during
   verification (a testing artifact, not an application bug -- real calls always bind a real
   session user id).
8. **Soak, then promote the exact verified commit to production** — tooling and process are solid
   and documented (`docs/release-readiness.md`, `tools/test-environment-soak.mjs`); this is the
   gate everything else feeds into.

### After 0.20 (from `docs/canonical-data-roadmap.md`, roughly matching the user's longer roadmap)
- **0.21 Admin/Editorial** — shipped in 0.21.0 (2026-08-06): step-by-step record editor,
  Arabic/transliteration preview+validation, verification workload tooling assessed as already
  adequate (no gap found), audit export, review notifications.
- **0.22 Search/RAG** — shipped in 0.22.0 (curated synonym dictionary, LLM query expansion,
  unverified-content fallback, Ctrl+Enter/Alt+Enter submit) and 0.23.0 (Arabic normalization/
  diacritic+alef-form matching, exact-reference search, metadata-filtered retrieval). Still open:
  a permanent eval dataset, quality/cost dashboards, stricter refusal behavior, automatic vector
  reindex/recovery, and the embedding-model upgrade (deliberately deferred — the stronger Workers AI
  options use a different vector dimension than the existing Vectorize index, which means recreating
  real Cloudflare infrastructure, not just a code change; needs a separate explicit go/no-go).
- **0.23 Developer Platform**: real plan management, access-request approval workflow, OAuth
  hardening. Usage/quota dashboards, better named-query/MCP builders (inline validation + live
  preview), SDK examples, and webhooks shipped early in 0.21.0 (2026-08-06) alongside a broader
  Developer Portal/Admin Console UX pass — see `README.md` 0.21.0 release notes.
- **0.24 User-Facing**: category/mood chip counts + descriptions shipped in 0.23.0. Still open: the
  Help Portal (doesn't exist yet, no decision recorded on scope), moods/Ruqyah/anxiety/gratitude
  content — **only after verified data backs them**, real-device testing, native Android app
  (explicitly skipped for now per user decision).

Human-reviewed content expansion (more duas, Hadith collections, moods, Ruqyah) is explicitly
gated on qualified editorial review — it is not a data-import problem, it's a "find qualified
Editors and Reviewers" problem (`docs/canonical-data-roadmap.md` → Editorial Operations).

## The two products, and what each is for

The repo serves two audiences with genuinely different goals, and confusing them is the main way
effort gets misspent here.

**The PWA is for ordinary Muslims and must stay light.** Its job is to be the app someone opens
five times a day: fast, offline, ad-free, no account required, nothing to configure before it is
useful. Every feature added to it is weighed against install size and first-load time — which is
why the Quran text, word data and recitation audio all load per surah on demand rather than
shipping in the install, and why word data (2.6MB across 114 files) is fetched only when word mode
is switched on. "It would be nice to have" is not sufficient reason to make the first load slower.

**The Developer Portal is the ambitious one: a single open API and database of verified Islamic
data.** The intent is that a developer arrives, signs up, and can build on canonical, verified,
citable content — Quran, duas, hadith, prayer times — without assembling it from a dozen
inconsistent sources first. The moat is not the API surface; it is that the corpus is verified,
attributed, and stable, with an editorial process behind it that can be pointed at.

That framing has a consequence worth stating plainly: the platform's value is the *corpus*, not
generic platform machinery. Building tenant-content storage, custom objects, or hosted execution
would mean competing with Cloudflare and Supabase on their own ground while the thing nobody else
has — the verified library — gets less attention. Features that make the corpus more usable
(delta sync, bulk export, SDKs, stable ids, published licensing) rank above features that make the
platform more general.

One gap follows directly from that: there is still no published statement of what a developer is
permitted to do with the corpus — how it may be cached, redistributed, or attributed. Per-source
terms are recorded as structured metadata in `pwa-website/data/quran/index.json` under
`attribution`, but that covers the Quran alone and is not a platform-wide grant. A developer
evaluating this commercially reaches that question before they reach any feature gap, so publishing
it is worth more than most of what is on the roadmap above.

## Where to look for more detail

- `docs/codebase-map/README.md` — generated navigational index (files/exports/routes/schema
  reverse-index); regenerate with `npm run map:build`. Start here to find *where* something lives
  before grepping the repo by hand; it's not a substitute for reading the file itself.
- `README.md` — features, full version history, local dev commands, contributing guide.
- `docs/platform-architecture.md` — system boundaries and architectural rules (verify against code).
- `docs/canonical-editorial-architecture.md` — record lifecycle, roles, publication mechanics.
- `docs/canonical-data-roadmap.md` — the original source for the 0.20+ roadmap.
- `docs/incident-response.md` — runbook + drill log.
- `docs/release-readiness.md` — the promote-to-production checklist.
- `docs/deployment.md`, `docs/cloudflare-setup.md` — CI/CD and Cloudflare account mechanics.
- `docs/adr/*.md` — why past architectural decisions were made.
- `CLAUDE.md` — how to work in this repo (git workflow, versioning, read-before-you-act).
