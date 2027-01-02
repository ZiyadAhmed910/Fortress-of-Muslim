# Codebase Map (generated)

Generated 2027-01-02T03:50:45.574Z by `tools/generate-codebase-map.mjs`. Regenerate with:

```powershell
npm run map:build
```

This is a navigational index, not a substitute for reading the file you are about to
change. It answers "where do I look," and flags structural anomalies worth a second
look before trusting them. See `CLAUDE.md` and `docs/project-overview.md` for narrative context.

## Anomalies worth checking

A table/view referenced by exactly one non-defining file is a common shape for stale or
orphaned code paths reading from the wrong schema (this is exactly how the
`record-query.ts` bug looked before it was fixed -- see `docs/project-overview.md`).
Not all of these are bugs; verify before assuming.

- **api_ask_content** (view) — defined in `apps/api/migrations/0023_ask_content_view.sql`, only referenced by `apps/api/test/publish-hadith-migration.test.ts`
- **apikey** (table) — defined in `apps/auth/migrations/0001_identity.sql`, only referenced by `apps/auth/src/admin-plane.ts`
- **ask_query_log** (table) — defined in `apps/api/migrations/0027_ask_query_log.sql`, only referenced by `apps/api/src/rag.ts`
- **canonical_publication_history** (table) — defined in `apps/api/migrations/0006_canonical_editorial.sql`, only referenced by `apps/auth/src/editorial-plane.ts`
- **canonical_search_aliases** (table) — defined in `apps/api/migrations/0020_search_aliases.sql`, only referenced by `apps/api/src/rag.ts`
- **disagreement_queue** (table) — defined in `apps/api/migrations/0006_canonical_editorial.sql`, only referenced by `apps/auth/src/admin-plane.ts`
- **editorial_notifications** (table) — defined in `apps/api/migrations/0016_editorial_notifications.sql`, only referenced by `apps/auth/src/notifications.ts`
- **languages** (table) — defined in `apps/api/migrations/0003_canonical_knowledge.sql`, only referenced by `apps/auth/src/admin-plane.ts`
- **mcp_server_registrations** (table) — defined in `apps/auth/migrations/0002_control_plane.sql`, only referenced by `apps/auth/src/index.ts`
- **meta** (table) — defined in `apps/classroom/src/shelf.ts`, only referenced by `apps/classroom/test/own.test.js`
- **oauthAccessToken** (table) — defined in `apps/auth/migrations/0001_identity.sql`, only referenced by `apps/auth/src/index.ts`
- **oauthRefreshToken** (table) — defined in `apps/auth/migrations/0001_identity.sql`, only referenced by `apps/auth/src/index.ts`
- **operational_alerts** (table) — defined in `apps/auth/migrations/0009_operational_alerts.sql`, only referenced by `apps/auth/src/admin-plane.ts`
- **publication_batch_items** (table) — defined in `apps/api/migrations/0006_canonical_editorial.sql`, only referenced by `apps/auth/src/editorial-plane.ts`
- **publication_batches** (table) — defined in `apps/api/migrations/0006_canonical_editorial.sql`, only referenced by `apps/auth/src/editorial-plane.ts`
- **quran_search_fts** (virtual_table) — defined in `apps/api/migrations/0024_quran_search.sql`, only referenced by `apps/api/src/quran-search.ts`
- **rate_limit_counters** (table) — defined in `apps/auth/migrations/0010_rate_limits.sql`, only referenced by `apps/auth/src/index.ts`
- **session** (table) — defined in `apps/auth/migrations/0001_identity.sql`, only referenced by `apps/auth/src/admin-plane.ts`

## Files

| File | Lang | Lines | Routes | Exports |
| --- | --- | --- | --- | --- |
| `apps/admin/public/app.js` | js | 1594 |  |  |
| `apps/api/migrations/0001_content_schema.sql` | sql | 62 |  |  |
| `apps/api/migrations/0002_import_legacy_dataset.sql` | sql | 1566 |  |  |
| `apps/api/migrations/0003_canonical_knowledge.sql` | sql | 305 |  |  |
| `apps/api/migrations/0004_corpus_ingestion.sql` | sql | 45 |  |  |
| `apps/api/migrations/0005_rag_usage.sql` | sql | 10 |  |  |
| `apps/api/migrations/0006_canonical_editorial.sql` | sql | 427 |  |  |
| `apps/api/migrations/0007_rag_index_state.sql` | sql | 20 |  |  |
| `apps/api/migrations/0008_publication_snapshots.sql` | sql | 15 |  |  |
| `apps/api/migrations/0009_single_verification.sql` | sql | 28 |  |  |
| `apps/api/migrations/0010_api_content_visibility.sql` | sql | 32 |  |  |
| `apps/api/migrations/0011_public_read_indexes.sql` | sql | 12 |  |  |
| `apps/api/migrations/0012_normalize_single_verification_states.sql` | sql | 5 |  |  |
| `apps/api/migrations/0013_verify_and_publish_hisn.sql` | sql | 152 |  |  |
| `apps/api/migrations/0014_book_editorial_and_manual_records.sql` | sql | 31 |  |  |
| `apps/api/migrations/0015_taxonomy_seed.sql` | sql | 23 |  |  |
| `apps/api/migrations/0016_editorial_notifications.sql` | sql | 18 |  |  |
| `apps/api/migrations/0017_canonical_withdrawals.sql` | sql | 83 |  |  |
| `apps/api/migrations/0018_hisn_reading_roles.sql` | sql | 729 |  |  |
| `apps/api/migrations/0019_ask_controls.sql` | sql | 44 |  |  |
| `apps/api/migrations/0020_search_aliases.sql` | sql | 193 |  |  |
| `apps/api/migrations/0021_ask_unverified_fallback.sql` | sql | 15 |  |  |
| `apps/api/migrations/0022_publish_hadith_corpus.sql` | sql | 141 |  |  |
| `apps/api/migrations/0023_ask_content_view.sql` | sql | 23 |  |  |
| `apps/api/migrations/0024_quran_search.sql` | sql | 55 |  |  |
| `apps/api/migrations/0025_quran_ayahs.sql` | sql | 6480 |  |  |
| `apps/api/migrations/0026_quran_arabic.sql` | sql | 6590 |  |  |
| `apps/api/migrations/0027_ask_query_log.sql` | sql | 42 |  |  |
| `apps/api/migrations/0028_ask_log_rejected.sql` | sql | 15 |  |  |
| `apps/api/migrations/0029_media_daily_stats.sql` | sql | 30 |  |  |
| `apps/api/migrations/0030_app_settings.sql` | sql | 20 |  |  |
| `apps/api/migrations/0031_segment_pieces.sql` | sql | 18 |  |  |
| `apps/api/migrations/0032_hisn_dua_text.sql` | sql | 4366 |  |  |
| `apps/api/migrations/0033_hisn_dua_text_2.sql` | sql | 431 |  |  |
| `apps/api/src/app.ts` | ts | 704 | 30 | function createApp, const app |
| `apps/api/src/index.ts` | ts | 58 |  | class ApiWorker |
| `apps/api/src/lib/fuzzy-title.ts` | ts | 75 |  | type TitleCandidate, type RankedTitle, function rankDuaTitles |
| `apps/api/src/lib/hisn-chapters.ts` | ts | 25 |  | const HISN_CHAPTER_BY_READING, function hisnChapterForReading |
| `apps/api/src/lib/pagination.ts` | ts | 15 |  | function encodeCursor, function decodeCursor |
| `apps/api/src/lib/record-query.ts` | ts | 88 |  | type RecordQueryDefinition, function executeRecordQuery |
| `apps/api/src/quran-search.ts` | ts | 269 |  | const QURAN_NAMESPACE, type QuranMatch, function quranCandidates, function searchQuran, const ayahRerankText, function getQuranIndexStatus, +1 more |
| `apps/api/src/rag-intent.ts` | ts | 36 |  | type AskIntent, function detectAskIntent |
| `apps/api/src/rag-quotes.ts` | ts | 226 |  | const ARABIC_IN_SOURCE, type SourceText, function createQuoter, function quoteFromSources, function settleCopiedLines |
| `apps/api/src/rag-reference.ts` | ts | 19 |  | type ExactHadithReference, function parseExactHadithReference |
| `apps/api/src/rag-synonyms.ts` | ts | 66 |  | function expandRetrievalQuery |
| `apps/api/src/rag.ts` | ts | 1780 |  | const EMBEDDING_MODEL, type AyahRecord, type AskRecord, type AskScope, type RagSource, function extractAnswerText, +20 more |
| `apps/api/src/repositories/content-repository.ts` | ts | 63 |  | type DatasetSummary, type DuaTitleMatch, type RagRecordMatch, type RagFilters, type RecordEvidence, interface ContentRepository |
| `apps/api/src/repositories/d1-content-repository.ts` | ts | 773 |  | class D1ContentRepository |
| `apps/api/src/types.ts` | ts | 70 |  | type Bindings, type ApiVariables |
| `apps/api/test/api.test.ts` | ts | 731 |  |  |
| `apps/api/test/app-config.test.ts` | ts | 69 |  |  |
| `apps/api/test/app-settings-admin.test.ts` | ts | 66 |  |  |
| `apps/api/test/arabic-search.test.ts` | ts | 133 |  |  |
| `apps/api/test/ask-citations.test.ts` | ts | 174 |  |  |
| `apps/api/test/ask-follow-up.test.ts` | ts | 142 |  |  |
| `apps/api/test/ask-intent.test.ts` | ts | 125 |  |  |
| `apps/api/test/ask-policy.test.ts` | ts | 244 |  |  |
| `apps/api/test/ask-quotes.test.ts` | ts | 118 |  |  |
| `apps/api/test/ask-quran-sources.test.ts` | ts | 249 |  |  |
| `apps/api/test/ask-scope.test.ts` | ts | 221 |  |  |
| `apps/api/test/ask-streaming.test.ts` | ts | 247 |  |  |
| `apps/api/test/canonical-withdrawal.test.ts` | ts | 111 |  |  |
| `apps/api/test/dua-canonical-url.test.ts` | ts | 106 |  |  |
| `apps/api/test/dua-text-migration.test.ts` | ts | 321 |  |  |
| `apps/api/test/fuzzy-title.test.ts` | ts | 30 |  |  |
| `apps/api/test/hadith-reference.test.ts` | ts | 127 |  |  |
| `apps/api/test/media-stats.test.ts` | ts | 81 |  |  |
| `apps/api/test/publish-hadith-migration.test.ts` | ts | 235 |  |  |
| `apps/api/test/quran-search.test.ts` | ts | 180 |  |  |
| `apps/api/test/rag-filters.test.ts` | ts | 208 |  |  |
| `apps/api/test/rag-index.test.ts` | ts | 125 |  |  |
| `apps/api/test/rag-quality.test.ts` | ts | 193 |  |  |
| `apps/api/test/rag-reference.test.ts` | ts | 28 |  |  |
| `apps/api/test/rag-synonyms.test.ts` | ts | 53 |  |  |
| `apps/api/test/reading-roles-migration.test.ts` | ts | 266 |  |  |
| `apps/api/test/record-query.test.ts` | ts | 182 |  |  |
| `apps/api/test/search-aliases.test.ts` | ts | 123 |  |  |
| `apps/auth/auth.config.ts` | ts | 19 |  | const auth, default export |
| `apps/auth/migrations/0001_identity.sql` | sql | 81 |  |  |
| `apps/auth/migrations/0002_control_plane.sql` | sql | 89 |  |  |
| `apps/auth/migrations/0003_developer_console.sql` | sql | 51 |  |  |
| `apps/auth/migrations/0004_admin_console.sql` | sql | 34 |  |  |
| `apps/auth/migrations/0005_query_and_mcp_toolsets.sql` | sql | 43 |  |  |
| `apps/auth/migrations/0006_editorial_roles.sql` | sql | 19 |  |  |
| `apps/auth/migrations/0007_platform_roles.sql` | sql | 67 |  |  |
| `apps/auth/migrations/0008_account_security.sql` | sql | 34 |  |  |
| `apps/auth/migrations/0009_operational_alerts.sql` | sql | 21 |  |  |
| `apps/auth/migrations/0010_rate_limits.sql` | sql | 26 |  |  |
| `apps/auth/migrations/0011_webhooks.sql` | sql | 32 |  |  |
| `apps/auth/migrations/0012_better_auth_1_7_18.sql` | sql | 15 |  |  |
| `apps/auth/src/admin-plane.ts` | ts | 1145 | 28 | function requiresMfaEnrollment, function handleAdminPlane, function mediaStats, const AUDIO_SOURCES, function appSettings, function updateAppSettings |
| `apps/auth/src/auth.ts` | ts | 117 |  | const FORTRESS_SCOPES, function createAuth |
| `apps/auth/src/editorial-plane.ts` | ts | 2342 | 33 | type EditorialRole, function handleEditorialPlane, class EditorialForbiddenError |
| `apps/auth/src/index.ts` | ts | 897 | 30 | class AuthWorker |
| `apps/auth/src/notifications.ts` | ts | 49 |  | type NotificationType, function notificationStatement, function listNotifications, function markNotificationRead, function markAllNotificationsRead |
| `apps/auth/src/security.ts` | ts | 33 |  | function isMutation, function isTrustedBrowserMutation, function hasOversizedBody |
| `apps/auth/src/taxonomy.ts` | ts | 27 |  | const TAXONOMY_KEYWORD_GROUPS, function suggestTaxonomySlugs |
| `apps/auth/src/types.ts` | ts | 78 |  | type AuthEnvironment, type Bindings, type ServiceState, type McpToolDefinition, type KeyVerification, type TokenVerification, +2 more |
| `apps/auth/src/webhooks.ts` | ts | 113 |  | type WebhookEventType, const WEBHOOK_EVENT_TYPES, function triggerWebhookEvent, function signPayload, function redeliverWebhook, function parseWebhookRegistration |
| `apps/auth/test/admin-mfa-gate.test.ts` | ts | 29 |  |  |
| `apps/auth/test/better-auth-schema.test.ts` | ts | 70 |  |  |
| `apps/auth/test/editorial-pilot.test.ts` | ts | 641 |  |  |
| `apps/auth/test/security.test.ts` | ts | 43 |  |  |
| `apps/auth/test/webhooks.test.ts` | ts | 195 |  |  |
| `apps/classroom/public/static/board.js` | js | 145 |  |  |
| `apps/classroom/public/static/common.js` | js | 137 |  |  |
| `apps/classroom/public/static/my-board.js` | js | 38 |  |  |
| `apps/classroom/public/static/my-sets.js` | js | 45 |  |  |
| `apps/classroom/public/static/my-store.js` | js | 453 |  |  |
| `apps/classroom/public/static/my.js` | js | 1255 |  |  |
| `apps/classroom/public/static/own-store.js` | js | 59 |  |  |
| `apps/classroom/public/static/paste.js` | js | 151 |  |  |
| `apps/classroom/public/static/pipe.js` | js | 66 |  |  |
| `apps/classroom/public/static/powerpoint.js` | js | 63 |  |  |
| `apps/classroom/public/static/pretend.js` | js | 46 |  |  |
| `apps/classroom/public/static/qr.js` | js | 174 |  |  |
| `apps/classroom/public/static/reports.js` | js | 38 |  |  |
| `apps/classroom/public/static/screen-view.js` | js | 153 |  |  |
| `apps/classroom/public/static/screen.js` | js | 68 |  |  |
| `apps/classroom/public/static/sizes.js` | js | 42 |  |  |
| `apps/classroom/public/static/slides.js` | js | 221 |  |  |
| `apps/classroom/public/static/teach.js` | js | 706 |  |  |
| `apps/classroom/public/static/try.js` | js | 18 |  |  |
| `apps/classroom/src/bank.ts` | ts | 124 |  | interface Bank, function shuffle, const optionText, function catalogue, function pick, function ownOf, +1 more |
| `apps/classroom/src/desk.ts` | ts | 180 |  | const DAILY, const FROM_ONE_PLACE, const PAUSE_AT, const REASONS, interface Report, class Desk |
| `apps/classroom/src/directory.ts` | ts | 99 |  | const MAX_WRONG, const MAX_NEW_ROOMS, type Lookup, class Directory |
| `apps/classroom/src/env.ts` | ts | 22 |  | interface Env, type Building, const buildingOn |
| `apps/classroom/src/game.ts` | ts | 242 |  | type Phase, interface Question, interface Settings, interface Game, interface Player, interface Answer, +14 more |
| `apps/classroom/src/http.ts` | ts | 41 |  | function whoIs, function sameOrigin, const listed, type Page, function policyFor |
| `apps/classroom/src/index.ts` | ts | 174 |  | default export |
| `apps/classroom/src/keys.ts` | ts | 40 |  | const ALPHABET, const HOST_KEY, const SHORT_KEY, function newHostKey, const viewKeyOf, const roomIdOf, +3 more |
| `apps/classroom/src/my.ts` | ts | 192 |  | const SHELF, const refuse, function mine, function lessonFrom |
| `apps/classroom/src/names.ts` | ts | 40 |  | const MAX_NAME, function cleanName, const nameKey, const nameCore, function friendlyName |
| `apps/classroom/src/own.ts` | ts | 185 |  | interface Q, interface Sheet, interface Patch, const MAX, const newId, class TooLong, +12 more |
| `apps/classroom/src/powerpoint.ts` | ts | 47 |  | function manifestFor, const powerpointManifest |
| `apps/classroom/src/room.ts` | ts | 551 |  | class Room |
| `apps/classroom/src/rude.ts` | ts | 72 |  | function plain, function isRude, function hasSwearing |
| `apps/classroom/src/shelf.ts` | ts | 361 |  | type No, interface Card, interface Quiz, function hashOf, class Shelf |
| `apps/classroom/test/game.test.ts` | ts | 97 |  |  |
| `apps/classroom/test/own.test.js` | js | 315 |  |  |
| `apps/classroom/test/parts.test.ts` | ts | 176 |  |  |
| `apps/classroom/test/paste.test.js` | js | 128 |  |  |
| `apps/classroom/test/qr.test.js` | js | 26 |  |  |
| `apps/classroom/test/room.test.js` | js | 135 |  |  |
| `apps/classroom/test/slides.test.js` | js | 104 |  |  |
| `apps/classroom/test/workers.js` | js | 43 |  |  |
| `apps/classroom/vitest.config.js` | js | 6 |  |  |
| `apps/developers/public/app.js` | js | 63 |  |  |
| `apps/developers/public/console.js` | js | 777 |  |  |
| `apps/developers/public/device.js` | js | 6 |  |  |
| `apps/developers/public/oauth.js` | js | 112 |  |  |
| `apps/mcp/src/index.ts` | ts | 74 | 2 | default export |
| `apps/media/src/index.ts` | ts | 153 | 1 | interface Env, const isCounted, type Kind, function countAs, function keyFor, function tally, +1 more |
| `apps/media/test/media.test.ts` | ts | 184 |  |  |
| `apps/pdf/src/art.js` | js | 50 |  |  |
| `apps/pdf/src/books.js` | js | 247 |  |  |
| `apps/pdf/src/documents.js` | js | 517 |  |  |
| `apps/pdf/src/fonts.js` | js | 26 |  |  |
| `apps/pdf/src/hb.js` | js | 123 |  |  |
| `apps/pdf/src/index.js` | js | 46 |  |  |
| `apps/pdf/src/layout.js` | js | 339 |  |  |
| `apps/pdf/src/outlines.js` | js | 122 |  |  |
| `apps/pdf/src/writer.js` | js | 478 |  |  |
| `apps/pdf/test/books.test.js` | js | 78 |  |  |
| `apps/pdf/test/text.test.js` | js | 133 |  |  |
| `apps/status/public/app.js` | js | 131 |  |  |
| `packages/contracts/src/index.ts` | ts | 171 |  | const API_VERSION, const PLATFORM_NAME, const PLATFORM_VERSION, const CURRENT_DATASET_ID, const contentSegmentSchema, const editorialWorkflowStateSchema, +31 more |
| `packages/portal-ui/assets/portal.js` | js | 42 |  |  |
| `pwa-website/edge/dua-search.js` | js | 189 |  |  |
| `pwa-website/edge/feature-pages.js` | js | 106 |  |  |
| `pwa-website/edge/html.js` | js | 21 |  |  |
| `pwa-website/edge/others/99-names.js` | js | 82 |  |  |
| `pwa-website/edge/others/classroom.js` | js | 23 |  |  |
| `pwa-website/edge/others/how-to-pray.js` | js | 102 |  |  |
| `pwa-website/edge/others/pdf-books.js` | js | 22 |  |  |
| `pwa-website/edge/others/quiz.js` | js | 119 |  |  |
| `pwa-website/edge/others/tajweed.js` | js | 70 |  |  |
| `pwa-website/edge/pages.js` | js | 166 |  |  |
| `pwa-website/edge/pdf.js` | js | 85 | 1 |  |
| `pwa-website/edge/worker.js` | js | 236 | 1 |  |
| `pwa-website/js/app-config.js` | js | 54 |  |  |
| `pwa-website/js/app.js` | js | 254 |  |  |
| `pwa-website/js/art-motion.js` | js | 93 |  |  |
| `pwa-website/js/assistant.js` | js | 405 |  |  |
| `pwa-website/js/calendar.js` | js | 158 |  |  |
| `pwa-website/js/categories.js` | js | 204 |  |  |
| `pwa-website/js/constants.js` | js | 4 |  |  |
| `pwa-website/js/data.js` | js | 13 |  |  |
| `pwa-website/js/dom.js` | js | 185 |  |  |
| `pwa-website/js/dua-audio.js` | js | 347 |  |  |
| `pwa-website/js/dua-layout.js` | js | 79 |  |  |
| `pwa-website/js/filters.js` | js | 25 |  |  |
| `pwa-website/js/hadith.js` | js | 70 |  |  |
| `pwa-website/js/hijri.js` | js | 253 |  |  |
| `pwa-website/js/home.js` | js | 229 |  |  |
| `pwa-website/js/layout.js` | js | 8 |  |  |
| `pwa-website/js/modes.js` | js | 106 |  |  |
| `pwa-website/js/offline-library.js` | js | 140 |  |  |
| `pwa-website/js/on-demand/backup.js` | js | 153 |  |  |
| `pwa-website/js/on-demand/dua-artwork.js` | js | 44 |  |  |
| `pwa-website/js/on-demand/hadith-library.js` | js | 157 |  |  |
| `pwa-website/js/on-demand/quran-indopak.js` | js | 102 |  |  |
| `pwa-website/js/on-demand/quran-offline.js` | js | 135 |  |  |
| `pwa-website/js/on-demand/quran-verse-search.js` | js | 76 |  |  |
| `pwa-website/js/on-demand/sound.js` | js | 329 |  |  |
| `pwa-website/js/on-demand/walkthrough.js` | js | 220 |  |  |
| `pwa-website/js/onboarding.js` | js | 41 |  |  |
| `pwa-website/js/online.js` | js | 26 |  |  |
| `pwa-website/js/others-registry.js` | js | 135 |  |  |
| `pwa-website/js/others.js` | js | 354 |  |  |
| `pwa-website/js/others/99-names.js` | js | 419 |  |  |
| `pwa-website/js/others/classroom.js` | js | 42 |  |  |
| `pwa-website/js/others/how-to-pray-words.js` | js | 86 |  |  |
| `pwa-website/js/others/how-to-pray.js` | js | 452 |  |  |
| `pwa-website/js/others/pdf-books.js` | js | 40 |  |  |
| `pwa-website/js/others/pdf-share.js` | js | 59 |  |  |
| `pwa-website/js/others/quiz-bank.js` | js | 137 |  |  |
| `pwa-website/js/others/quiz.js` | js | 692 |  |  |
| `pwa-website/js/others/shared-picture-viewer.js` | js | 286 |  |  |
| `pwa-website/js/others/tajweed-practice.js` | js | 134 |  |  |
| `pwa-website/js/others/tajweed.js` | js | 484 |  |  |
| `pwa-website/js/pdf.js` | js | 31 |  |  |
| `pwa-website/js/player-artwork.js` | js | 216 |  |  |
| `pwa-website/js/prayer-times.js` | js | 344 |  |  |
| `pwa-website/js/prayer.js` | js | 596 |  |  |
| `pwa-website/js/pwa.js` | js | 168 |  |  |
| `pwa-website/js/quran-audio.js` | js | 1168 |  |  |
| `pwa-website/js/quran-juz.js` | js | 72 |  |  |
| `pwa-website/js/quran.js` | js | 1281 |  |  |
| `pwa-website/js/reader.js` | js | 149 |  |  |
| `pwa-website/js/routes.js` | js | 77 |  |  |
| `pwa-website/js/seo.js` | js | 172 |  |  |
| `pwa-website/js/settings.js` | js | 262 |  |  |
| `pwa-website/js/sky.js` | js | 259 |  |  |
| `pwa-website/js/splash.js` | js | 190 |  |  |
| `pwa-website/js/state.js` | js | 49 |  |  |
| `pwa-website/js/storage.js` | js | 135 |  |  |
| `pwa-website/js/tasbih.js` | js | 205 |  |  |
| `pwa-website/js/utils.js` | js | 106 |  |  |
| `pwa-website/sw.js` | js | 448 | 2 |  |
| `pwa-website/test/accent-contrast.test.js` | js | 47 |  |  |
| `pwa-website/test/address-bar.test.js` | js | 551 |  |  |
| `pwa-website/test/ask-answer.test.js` | js | 18 |  |  |
| `pwa-website/test/ask-scroll.test.js` | js | 114 |  |  |
| `pwa-website/test/boot-theme.test.js` | js | 103 |  |  |
| `pwa-website/test/calendar.test.js` | js | 43 |  |  |
| `pwa-website/test/card-labels.test.js` | js | 47 |  |  |
| `pwa-website/test/categories.test.js` | js | 121 |  |  |
| `pwa-website/test/classroom-entry.test.js` | js | 28 |  |  |
| `pwa-website/test/deep-links.test.js` | js | 55 |  |  |
| `pwa-website/test/dua-artwork.test.js` | js | 41 |  |  |
| `pwa-website/test/dua-audio.test.js` | js | 134 |  |  |
| `pwa-website/test/dua-search.test.js` | js | 87 |  |  |
| `pwa-website/test/edge-pages.test.js` | js | 215 |  |  |
| `pwa-website/test/edge-pdf.test.js` | js | 84 |  |  |
| `pwa-website/test/edge-worker.test.js` | js | 192 |  |  |
| `pwa-website/test/feature-pages.test.js` | js | 156 |  |  |
| `pwa-website/test/guide-and-tasbih.test.js` | js | 265 |  |  |
| `pwa-website/test/hijri.test.js` | js | 261 |  |  |
| `pwa-website/test/install-affordance.test.js` | js | 70 |  |  |
| `pwa-website/test/no-media-host.js` | js | 7 |  |  |
| `pwa-website/test/offline-library.test.js` | js | 126 |  |  |
| `pwa-website/test/others-99-names.test.js` | js | 265 |  |  |
| `pwa-website/test/others-how-to-pray.test.js` | js | 261 |  |  |
| `pwa-website/test/others-pdf-books.test.js` | js | 36 |  |  |
| `pwa-website/test/others-quiz.test.js` | js | 472 |  |  |
| `pwa-website/test/others-tajweed.test.js` | js | 237 |  |  |
| `pwa-website/test/others.test.js` | js | 134 |  |  |
| `pwa-website/test/pdf-link.test.js` | js | 165 |  |  |
| `pwa-website/test/player-artwork.test.js` | js | 167 |  |  |
| `pwa-website/test/prayer-times.test.js` | js | 167 |  |  |
| `pwa-website/test/preference-defaults.test.js` | js | 82 |  |  |
| `pwa-website/test/preload.test.js` | js | 46 |  |  |
| `pwa-website/test/press-feedback.test.js` | js | 56 |  |  |
| `pwa-website/test/qibla-compass.test.js` | js | 209 |  |  |
| `pwa-website/test/quiz-backup.test.js` | js | 34 |  |  |
| `pwa-website/test/quran-arabic-only.test.js` | js | 126 |  |  |
| `pwa-website/test/quran-audio-host.test.js` | js | 186 |  |  |
| `pwa-website/test/quran-background-playback.test.js` | js | 289 |  |  |
| `pwa-website/test/quran-bismillah.test.js` | js | 41 |  |  |
| `pwa-website/test/quran-download.test.js` | js | 157 |  |  |
| `pwa-website/test/quran-indopak-tajweed.test.js` | js | 163 |  |  |
| `pwa-website/test/quran-juz.test.js` | js | 111 |  |  |
| `pwa-website/test/quran-offline-text.test.js` | js | 140 |  |  |
| `pwa-website/test/quran-repeat-range.test.js` | js | 178 |  |  |
| `pwa-website/test/quran-skip-setting.test.js` | js | 253 |  |  |
| `pwa-website/test/quran-words.test.js` | js | 133 |  |  |
| `pwa-website/test/quran-writing-style.test.js` | js | 220 |  |  |
| `pwa-website/test/reading-roles.test.js` | js | 199 |  |  |
| `pwa-website/test/reciters.test.js` | js | 39 |  |  |
| `pwa-website/test/reload-app.test.js` | js | 118 |  |  |
| `pwa-website/test/shortcuts.test.js` | js | 69 |  |  |
| `pwa-website/test/sky.test.js` | js | 232 |  |  |
| `pwa-website/test/sound.test.js` | js | 295 |  |  |
| `pwa-website/test/splash.test.js` | js | 95 |  |  |
| `pwa-website/test/stamp-version.test.js` | js | 44 |  |  |
| `pwa-website/test/stamp.test.js` | js | 76 |  |  |
| `pwa-website/test/storage.test.js` | js | 163 |  |  |
| `pwa-website/test/sw-carry-over.test.js` | js | 105 |  |  |
| `pwa-website/test/sw-navigation.test.js` | js | 95 |  |  |
| `pwa-website/test/sw-quran-corrections.test.js` | js | 142 |  |  |
| `pwa-website/test/sw-recitation-range.test.js` | js | 81 |  |  |
| `pwa-website/test/sw-shell.test.js` | js | 88 |  |  |
| `pwa-website/test/tajweed-corrections.test.js` | js | 37 |  |  |
| `pwa-website/test/tajweed-spelling.test.js` | js | 38 |  |  |
| `pwa-website/test/worship-nav.test.js` | js | 77 |  |  |
| `pwa-website/vitest.config.js` | js | 13 |  |  |

## Routes

| Method | Path | Style | File:Line |
| --- | --- | --- | --- |
| USE | `*` | hono | `apps/api/src/app.ts:35` |
| USE | `*` | hono | `apps/api/src/app.ts:41` |
| GET | `/` | hono | `apps/api/src/app.ts:142` |
| (any) | `/.well-known/oauth-protected-resource` | manual (exact) | `apps/mcp/src/index.ts:38` |
| (any) | `/^\/v1\/admin\/access-requests\/([^/]+` | manual (pattern) | `apps/auth/src/admin-plane.ts:190` |
| (any) | `/^\/v1\/admin\/alerts\/([^/]+` | manual (pattern) | `apps/auth/src/admin-plane.ts:184` |
| (any) | `/^\/v1\/admin\/editorial\/assignments\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:91` |
| (any) | `/^\/v1\/admin\/editorial\/batches\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:193` |
| (any) | `/^\/v1\/admin\/editorial\/batches\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:202` |
| (any) | `/^\/v1\/admin\/editorial\/batches\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:206` |
| (any) | `/^\/v1\/admin\/editorial\/books\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:127` |
| (any) | `/^\/v1\/admin\/editorial\/datasets\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:219` |
| (any) | `/^\/v1\/admin\/editorial\/notifications\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:120` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:137` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:141` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:145` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:153` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:158` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:163` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:171` |
| (any) | `/^\/v1\/admin\/editorial\/records\/([^/]+` | manual (pattern) | `apps/auth/src/editorial-plane.ts:175` |
| (any) | `/^\/v1\/admin\/rate-limits\/([a-z-]+` | manual (pattern) | `apps/auth/src/admin-plane.ts:170` |
| (any) | `/^\/v1\/admin\/services\/([a-z-]+` | manual (pattern) | `apps/auth/src/admin-plane.ts:164` |
| (any) | `/^\/v1\/admin\/sessions\/([^/]+` | manual (pattern) | `apps/auth/src/admin-plane.ts:159` |
| (any) | `/^\/v1\/admin\/users\/([^/]+` | manual (pattern) | `apps/auth/src/admin-plane.ts:152` |
| (any) | `/^\/v1\/control\/devices\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:277` |
| (any) | `/^\/v1\/control\/mcp\/toolsets\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:374` |
| (any) | `/^\/v1\/control\/mcp\/toolsets\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:388` |
| (any) | `/^\/v1\/control\/mcp\/toolsets\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:403` |
| (any) | `/^\/v1\/control\/named-queries\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:338` |
| (any) | `/^\/v1\/control\/oauth-clients\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:286` |
| (any) | `/^\/v1\/control\/webhooks\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:454` |
| (any) | `/^\/v1\/control\/webhooks\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:468` |
| (any) | `/^\/v1\/control\/webhooks\/deliveries\/([^/]+` | manual (pattern) | `apps/auth/src/index.ts:481` |
| (any) | `/credits` | manual (exact) | `pwa-website/edge/worker.js:208` |
| (any) | `/duas/` | manual (prefix) | `pwa-website/sw.js:16` |
| GET | `/health` | hono | `apps/api/src/app.ts:151` |
| (any) | `/health` | manual (exact) | `apps/auth/src/index.ts:52` |
| (any) | `/health` | manual (exact) | `apps/mcp/src/index.ts:37` |
| (any) | `/health` | manual (exact) | `apps/media/src/index.ts:103` |
| GET | `/health/database` | hono | `apps/api/src/app.ts:159` |
| (any) | `/quran/` | manual (prefix) | `pwa-website/sw.js:21` |
| GET | `/v1` | hono | `apps/api/src/app.ts:197` |
| USE | `/v1/*` | hono | `apps/api/src/app.ts:140` |
| USE | `/v1/*` | hono | `apps/api/src/app.ts:172` |
| (any) | `/v1/admin/` | manual (prefix) | `apps/auth/src/index.ts:82` |
| (any) | `/v1/admin/` | manual (prefix) | `apps/auth/src/index.ts:93` |
| (any) | `/v1/admin/` | manual (prefix) | `apps/auth/src/index.ts:96` |
| GET | `/v1/admin/access-requests` | manual (exact) | `apps/auth/src/admin-plane.ts:150` |
| GET | `/v1/admin/alerts` | manual (exact) | `apps/auth/src/admin-plane.ts:147` |
| GET | `/v1/admin/app-settings` | manual (exact) | `apps/auth/src/admin-plane.ts:141` |
| PATCH | `/v1/admin/app-settings` | manual (exact) | `apps/auth/src/admin-plane.ts:142` |
| GET | `/v1/admin/ask-controls` | manual (exact) | `apps/auth/src/admin-plane.ts:136` |
| PATCH | `/v1/admin/ask-controls` | manual (exact) | `apps/auth/src/admin-plane.ts:137` |
| GET | `/v1/admin/audit` | manual (exact) | `apps/auth/src/admin-plane.ts:146` |
| (any) | `/v1/admin/content` | manual (prefix) | `apps/auth/src/admin-plane.ts:119` |
| (any) | `/v1/admin/editorial` | manual (prefix) | `apps/auth/src/editorial-plane.ts:56` |
| GET | `/v1/admin/editorial/assignments` | manual (exact) | `apps/auth/src/editorial-plane.ts:84` |
| POST | `/v1/admin/editorial/assignments` | manual (exact) | `apps/auth/src/editorial-plane.ts:87` |
| GET | `/v1/admin/editorial/batches` | manual (exact) | `apps/auth/src/editorial-plane.ts:99` |
| POST | `/v1/admin/editorial/batches` | manual (exact) | `apps/auth/src/editorial-plane.ts:102` |
| GET | `/v1/admin/editorial/books` | manual (exact) | `apps/auth/src/editorial-plane.ts:81` |
| GET | `/v1/admin/editorial/datasets` | manual (exact) | `apps/auth/src/editorial-plane.ts:216` |
| GET | `/v1/admin/editorial/lookups` | manual (exact) | `apps/auth/src/editorial-plane.ts:70` |
| GET | `/v1/admin/editorial/notifications` | manual (exact) | `apps/auth/src/editorial-plane.ts:114` |
| POST | `/v1/admin/editorial/notifications/read-all` | manual (exact) | `apps/auth/src/editorial-plane.ts:117` |
| GET | `/v1/admin/editorial/overview` | manual (exact) | `apps/auth/src/editorial-plane.ts:58` |
| GET | `/v1/admin/editorial/queue` | manual (exact) | `apps/auth/src/editorial-plane.ts:67` |
| GET | `/v1/admin/editorial/rag` | manual (exact) | `apps/auth/src/editorial-plane.ts:61` |
| POST | `/v1/admin/editorial/records` | manual (exact) | `apps/auth/src/editorial-plane.ts:73` |
| POST | `/v1/admin/editorial/records/bulk-decision` | manual (exact) | `apps/auth/src/editorial-plane.ts:77` |
| GET | `/v1/admin/editorial/roles` | manual (exact) | `apps/auth/src/editorial-plane.ts:106` |
| PATCH | `/v1/admin/editorial/roles` | manual (exact) | `apps/auth/src/editorial-plane.ts:110` |
| GET | `/v1/admin/editorial/workload` | manual (exact) | `apps/auth/src/editorial-plane.ts:64` |
| GET | `/v1/admin/media-stats` | manual (exact) | `apps/auth/src/admin-plane.ts:149` |
| GET | `/v1/admin/operations` | manual (exact) | `apps/auth/src/admin-plane.ts:125` |
| GET | `/v1/admin/overview` | manual (exact) | `apps/auth/src/admin-plane.ts:124` |
| GET | `/v1/admin/rate-limits` | manual (exact) | `apps/auth/src/admin-plane.ts:148` |
| (any) | `/v1/admin/references` | manual (prefix) | `apps/auth/src/admin-plane.ts:118` |
| GET | `/v1/admin/resources` | manual (exact) | `apps/auth/src/admin-plane.ts:129` |
| GET | `/v1/admin/search` | manual (exact) | `apps/auth/src/admin-plane.ts:127` |
| GET | `/v1/admin/services` | manual (exact) | `apps/auth/src/admin-plane.ts:135` |
| GET | `/v1/admin/session` | manual (exact) | `apps/auth/src/admin-plane.ts:80` |
| GET | `/v1/admin/sessions` | manual (exact) | `apps/auth/src/admin-plane.ts:126` |
| (any) | `/v1/admin/sources` | manual (prefix) | `apps/auth/src/admin-plane.ts:117` |
| GET | `/v1/admin/taxonomy` | manual (exact) | `apps/auth/src/admin-plane.ts:130` |
| POST | `/v1/admin/taxonomy` | manual (exact) | `apps/auth/src/admin-plane.ts:131` |
| GET | `/v1/admin/users` | manual (exact) | `apps/auth/src/admin-plane.ts:128` |
| GET | `/v1/app-config` | hono | `apps/api/src/app.ts:536` |
| POST | `/v1/ask` | hono | `apps/api/src/app.ts:444` |
| GET | `/v1/ask/status` | hono | `apps/api/src/app.ts:527` |
| POST | `/v1/ask/stream` | hono | `apps/api/src/app.ts:471` |
| GET | `/v1/collections` | hono | `apps/api/src/app.ts:231` |
| GET | `/v1/control/access-requests` | manual (exact) | `apps/auth/src/index.ts:176` |
| POST | `/v1/control/access-requests` | manual (exact) | `apps/auth/src/index.ts:185` |
| GET | `/v1/control/devices` | manual (exact) | `apps/auth/src/index.ts:243` |
| POST | `/v1/control/devices` | manual (exact) | `apps/auth/src/index.ts:253` |
| GET | `/v1/control/mcp-servers` | manual (exact) | `apps/auth/src/index.ts:212` |
| POST | `/v1/control/mcp-servers` | manual (exact) | `apps/auth/src/index.ts:222` |
| GET | `/v1/control/mcp/catalog` | manual (exact) | `apps/auth/src/index.ts:352` |
| GET | `/v1/control/mcp/toolsets` | manual (exact) | `apps/auth/src/index.ts:354` |
| POST | `/v1/control/mcp/toolsets` | manual (exact) | `apps/auth/src/index.ts:366` |
| GET | `/v1/control/named-queries` | manual (exact) | `apps/auth/src/index.ts:312` |
| POST | `/v1/control/named-queries` | manual (exact) | `apps/auth/src/index.ts:324` |
| GET | `/v1/control/plans` | manual (exact) | `apps/auth/src/index.ts:169` |
| GET | `/v1/control/profile` | manual (exact) | `apps/auth/src/index.ts:115` |
| GET | `/v1/control/usage` | manual (exact) | `apps/auth/src/index.ts:122` |
| GET | `/v1/control/webhooks` | manual (exact) | `apps/auth/src/index.ts:421` |
| POST | `/v1/control/webhooks` | manual (exact) | `apps/auth/src/index.ts:441` |
| GET | `/v1/datasets/current` | hono | `apps/api/src/app.ts:216` |
| GET | `/v1/duas` | hono | `apps/api/src/app.ts:241` |
| GET | `/v1/duas/:id` | hono | `apps/api/src/app.ts:370` |
| GET | `/v1/duas/:id/evidence` | hono | `apps/api/src/app.ts:321` |
| GET | `/v1/duas/:id/parts` | hono | `apps/api/src/app.ts:327` |
| GET | `/v1/duas/:id/parts/:position` | hono | `apps/api/src/app.ts:341` |
| GET | `/v1/duas/random` | hono | `apps/api/src/app.ts:305` |
| GET | `/v1/duas/search` | hono | `apps/api/src/app.ts:274` |
| GET | `/v1/hadith` | hono | `apps/api/src/app.ts:385` |
| GET | `/v1/hadith/:id` | hono | `apps/api/src/app.ts:438` |
| GET | `/v1/hadith/resolve` | hono | `apps/api/src/app.ts:420` |
| GET | `/v1/hadith/search` | hono | `apps/api/src/app.ts:402` |
| POST | `/v1/internal/vector-index` | hono | `apps/api/src/app.ts:551` |
| GET | `/v1/oauth/client-name` | manual (exact) | `apps/auth/src/index.ts:71` |
| GET | `/v1/queries/:id` | hono | `apps/api/src/app.ts:562` |
| USE | `/v1/queries/*` | hono | `apps/api/src/app.ts:109` |
| GET | `/v1/quran/search` | hono | `apps/api/src/app.ts:500` |
| GET | `/v1/quran/status` | hono | `apps/api/src/app.ts:524` |
| (any) | `pattern` | manual (pattern) | `pwa-website/edge/pdf.js:69` |

## Schema (tables/views -> referencing files)

| Name | Kind | Defined in | Referenced by (excl. definer) |
| --- | --- | --- | --- |
| _m0018_eligible | table | `apps/api/migrations/0018_hisn_reading_roles.sql` | (none) |
| _m0018_record_plan | table | `apps/api/migrations/0018_hisn_reading_roles.sql` | (none) |
| _m0018_role_plan | table | `apps/api/migrations/0018_hisn_reading_roles.sql` | (none) |
| _m0018_segment_plan | table | `apps/api/migrations/0018_hisn_reading_roles.sql` | (none) |
| _m0032_change_plan | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_current_reference | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_eligible | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_expected_reference | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_expected_segment | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_new_reference | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_new_segment | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_record_plan | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0032_role_plan | table | `apps/api/migrations/0032_hisn_dua_text.sql` | (none) |
| _m0033_change_plan | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_current_reference | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_eligible | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_expected_reference | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_expected_segment | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_new_reference | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_new_segment | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_record_plan | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| _m0033_role_plan | table | `apps/api/migrations/0033_hisn_dua_text_2.sql` | (none) |
| a | unknown | `(not defined in scanned files)` | `apps/admin/public/app.js`, `apps/api/src/rag-quotes.ts`, `apps/api/src/rag.ts`, `apps/api/test/ask-follow-up.test.ts`, `apps/api/test/ask-policy.test.ts`, `apps/api/test/ask-scope.test.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/src/index.ts`, `apps/classroom/public/static/my-sets.js`, `apps/classroom/public/static/my.js`, `apps/classroom/test/own.test.js`, `apps/classroom/test/room.test.js`, `apps/media/src/index.ts`, `apps/media/test/media.test.ts`, `apps/pdf/src/hb.js`, `pwa-website/edge/others/classroom.js`, `pwa-website/js/dua-audio.js`, `pwa-website/js/on-demand/backup.js`, `pwa-website/js/others/99-names.js`, `pwa-website/js/others/shared-picture-viewer.js`, `pwa-website/js/pdf.js`, `pwa-website/js/prayer.js`, `pwa-website/js/quran-audio.js`, `pwa-website/js/routes.js`, `pwa-website/js/seo.js`, `pwa-website/js/sky.js`, `pwa-website/sw.js`, `pwa-website/test/address-bar.test.js`, `pwa-website/test/deep-links.test.js`, `pwa-website/test/offline-library.test.js`, `pwa-website/test/others-99-names.test.js`, `pwa-website/test/others-tajweed.test.js`, `pwa-website/test/sky.test.js`, `pwa-website/test/sw-shell.test.js`, `pwa-website/test/tajweed-corrections.test.js`, `pwa-website/test/tajweed-spelling.test.js` |
| access_requests | table | `apps/auth/migrations/0002_control_plane.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| account | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| Adam | unknown | `(not defined in scanned files)` | `pwa-website/edge/others/quiz.js` |
| admin | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| after | unknown | `(not defined in scanned files)` | `pwa-website/js/on-demand/quran-indopak.js` |
| Allah | unknown | `(not defined in scanned files)` | `pwa-website/edge/dua-search.js` |
| an | unknown | `(not defined in scanned files)` | `apps/api/src/rag-quotes.ts`, `apps/api/src/rag.ts`, `pwa-website/js/prayer-times.js`, `pwa-website/js/prayer.js`, `pwa-website/test/quran-audio-host.test.js`, `pwa-website/test/sw-shell.test.js` |
| another | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my.js`, `apps/classroom/src/desk.ts`, `apps/classroom/src/room.ts`, `pwa-website/js/others.js`, `pwa-website/js/others/how-to-pray.js`, `pwa-website/js/quran-audio.js`, `pwa-website/js/quran.js`, `pwa-website/js/seo.js`, `pwa-website/test/address-bar.test.js` |
| answers | table | `apps/classroom/src/room.ts` | (none) |
| any | unknown | `(not defined in scanned files)` | `apps/admin/public/app.js`, `apps/api/src/rag.ts`, `pwa-website/test/hijri.test.js` |
| anything | unknown | `(not defined in scanned files)` | `pwa-website/js/on-demand/quran-offline.js` |
| anyway | unknown | `(not defined in scanned files)` | `pwa-website/js/storage.js` |
| api_ask_content | view | `apps/api/migrations/0023_ask_content_view.sql` | `apps/api/test/publish-hadith-migration.test.ts` |
| api_current_content | view | `apps/api/migrations/0010_api_content_visibility.sql`, `apps/api/migrations/0013_verify_and_publish_hisn.sql`, `apps/api/migrations/0017_canonical_withdrawals.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/publish-hadith-migration.test.ts` |
| api_published_content | view | `apps/api/migrations/0010_api_content_visibility.sql`, `apps/api/migrations/0013_verify_and_publish_hisn.sql`, `apps/api/migrations/0017_canonical_withdrawals.sql` | `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/publish-hadith-migration.test.ts` |
| apikey | table | `apps/auth/migrations/0001_identity.sql` | `apps/auth/src/admin-plane.ts` |
| app_settings | table | `apps/api/migrations/0030_app_settings.sql` | `apps/api/src/app.ts`, `apps/api/test/app-config.test.ts`, `apps/api/test/app-settings-admin.test.ts`, `apps/auth/src/admin-plane.ts` |
| Arabic | unknown | `(not defined in scanned files)` | `apps/admin/public/app.js` |
| Asim | unknown | `(not defined in scanned files)` | `apps/pdf/src/books.js`, `pwa-website/edge/others/tajweed.js`, `pwa-website/js/others/tajweed.js` |
| ask_model_usage | table | `apps/api/migrations/0019_ask_controls.sql` | `apps/api/src/rag.ts`, `apps/auth/src/admin-plane.ts` |
| ask_query_log | table | `apps/api/migrations/0027_ask_query_log.sql` | `apps/api/src/rag.ts` |
| ask_settings | table | `apps/api/migrations/0019_ask_controls.sql` | `apps/api/src/rag.ts`, `apps/api/test/ask-policy.test.ts`, `apps/auth/src/admin-plane.ts` |
| At | unknown | `(not defined in scanned files)` | `pwa-website/test/quran-background-playback.test.js` |
| audit_events | table | `apps/auth/test/editorial-pilot.test.ts`, `apps/auth/migrations/0002_control_plane.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/src/index.ts` |
| automated | unknown | `(not defined in scanned files)` | `pwa-website/test/splash.test.js` |
| banner | unknown | `(not defined in scanned files)` | `pwa-website/sw.js`, `pwa-website/test/install-affordance.test.js` |
| banners | unknown | `(not defined in scanned files)` | `pwa-website/js/quran-audio.js` |
| before | unknown | `(not defined in scanned files)` | `apps/admin/public/app.js`, `apps/api/src/rag.ts`, `pwa-website/js/on-demand/backup.js`, `pwa-website/js/quran-audio.js`, `pwa-website/test/others-quiz.test.js` |
| beginning | unknown | `(not defined in scanned files)` | `pwa-website/js/others/how-to-pray.js` |
| being | unknown | `(not defined in scanned files)` | `pwa-website/js/others/shared-picture-viewer.js` |
| books | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| both | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts` |
| calls | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| can | unknown | `(not defined in scanned files)` | `apps/classroom/src/game.ts` |
| canonical_dataset_items | table | `apps/api/migrations/0008_publication_snapshots.sql` | `apps/api/src/rag.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| canonical_dataset_versions | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/arabic-search.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts` |
| canonical_publication_history | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/auth/src/editorial-plane.ts` |
| canonical_publications | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/arabic-search.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/rag-index.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts` |
| canonical_reading_roles | table | `apps/api/migrations/0018_hisn_reading_roles.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/dua-text-migration.test.ts` |
| canonical_records | table | `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/arabic-search.test.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/api/test/hadith-reference.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| canonical_references | table | `apps/api/test/dua-text-migration.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| canonical_search_aliases | table | `apps/api/migrations/0020_search_aliases.sql` | `apps/api/src/rag.ts` |
| canonical_search_fts | virtual_table | `apps/api/test/record-query.test.ts`, `apps/api/test/record-query.test.ts`, `apps/api/test/search-aliases.test.ts`, `apps/auth/test/editorial-pilot.test.ts`, `apps/auth/test/editorial-pilot.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/arabic-search.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/auth/src/editorial-plane.ts` |
| canonical_withdrawals | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0017_canonical_withdrawals.sql` | `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts` |
| chapters | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| Chrome | unknown | `(not defined in scanned files)` | `apps/pdf/src/writer.js` |
| cited | unknown | `(not defined in scanned files)` | `apps/api/src/quran-search.ts` |
| Cloudflare | unknown | `(not defined in scanned files)` | `pwa-website/edge/worker.js` |
| codes | table | `apps/classroom/src/desk.ts` | (none) |
| collections | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/hadith-reference.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| coming | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my-store.js` |
| Content | unknown | `(not defined in scanned files)` | `pwa-website/js/offline-library.js` |
| content_audit_events | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| content_parts | table | `apps/api/migrations/0001_content_schema.sql` | `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts` |
| content_records | table | `apps/api/migrations/0001_content_schema.sql` | `apps/api/test/arabic-search.test.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/hadith-reference.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/editorial-plane.ts` |
| content_revisions | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/arabic-search.test.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/hadith-reference.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| content_search_fts | virtual_table | `apps/api/test/record-query.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/test/editorial-pilot.test.ts`, `apps/auth/test/editorial-pilot.test.ts`, `apps/api/migrations/0004_corpus_ingestion.sql` | (none) |
| content_segments | table | `apps/api/migrations/0001_content_schema.sql` | `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts` |
| contributors | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| coordinates | unknown | `(not defined in scanned files)` | `pwa-website/js/on-demand/walkthrough.js` |
| correction_history | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| cross_references | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| curated | unknown | `(not defined in scanned files)` | `pwa-website/test/categories.test.js` |
| D1 | unknown | `(not defined in scanned files)` | `apps/media/src/index.ts` |
| data | unknown | `(not defined in scanned files)` | `pwa-website/js/others/tajweed.js`, `pwa-website/test/others-tajweed.test.js` |
| dataset_sources | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| dataset_versions | table | `apps/api/migrations/0001_content_schema.sql` | `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts` |
| date | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer-times.js` |
| days | table | `apps/classroom/src/desk.ts` | (none) |
| developer_profiles | table | `apps/auth/migrations/0002_control_plane.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| development | unknown | `(not defined in scanned files)` | `pwa-website/test/edge-worker.test.js` |
| device_registrations | table | `apps/auth/migrations/0003_developer_console.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| deviceCode | table | `apps/auth/migrations/0003_developer_console.sql` | (none) |
| different | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my.js`, `pwa-website/test/quran-words.test.js` |
| disagreement_queue | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/auth/src/admin-plane.ts` |
| does | unknown | `(not defined in scanned files)` | `pwa-website/test/others.test.js` |
| doors | table | `apps/classroom/src/directory.ts` | (none) |
| dua_metadata | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| each | unknown | `(not defined in scanned files)` | `apps/api/test/ask-policy.test.ts`, `pwa-website/js/others/quiz-bank.js`, `pwa-website/js/others/tajweed-practice.js` |
| early | unknown | `(not defined in scanned files)` | `pwa-website/js/on-demand/sound.js` |
| edge | unknown | `(not defined in scanned files)` | `pwa-website/test/feature-pages.test.js` |
| editorial_assignments | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| editorial_notifications | table | `apps/api/migrations/0016_editorial_notifications.sql` | `apps/auth/src/notifications.ts` |
| editorial_record_state | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/hadith-reference.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| editorial_role_grants | table | `apps/auth/migrations/0006_editorial_roles.sql` | (none) |
| either | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer.js`, `pwa-website/js/quran-audio.js` |
| elsewhere | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my-store.js` |
| ever | unknown | `(not defined in scanned files)` | `apps/api/test/quran-search.test.ts` |
| every | unknown | `(not defined in scanned files)` | `apps/api/test/ask-quotes.test.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/test/admin-mfa-gate.test.ts`, `pwa-website/edge/dua-search.js`, `pwa-website/js/on-demand/hadith-library.js`, `pwa-website/test/others-tajweed.test.js` |
| everyayah | unknown | `(not defined in scanned files)` | `pwa-website/test/quran-audio-host.test.js` |
| everywhere | unknown | `(not defined in scanned files)` | `apps/classroom/src/desk.ts` |
| evidence | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| evil | unknown | `(not defined in scanned files)` | `apps/api/test/ask-policy.test.ts`, `apps/api/test/search-aliases.test.ts`, `pwa-website/edge/dua-search.js` |
| exactly | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| Excel | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my.js` |
| favourites | unknown | `(not defined in scanned files)` | `pwa-website/js/quran.js` |
| field_reviews | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| files | unknown | `(not defined in scanned files)` | `pwa-website/edge/pages.js` |
| filterList | unknown | `(not defined in scanned files)` | `pwa-website/js/home.js` |
| filters | unknown | `(not defined in scanned files)` | `apps/api/test/ask-scope.test.ts` |
| fitAssistantHeight | unknown | `(not defined in scanned files)` | `pwa-website/js/assistant.js` |
| five | unknown | `(not defined in scanned files)` | `pwa-website/js/others/quiz-bank.js`, `pwa-website/js/others/quiz.js`, `pwa-website/test/others-quiz.test.js` |
| for | unknown | `(not defined in scanned files)` | `pwa-website/js/quran.js`, `pwa-website/sw.js` |
| Fortress | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my-board.js`, `apps/classroom/public/static/my.js`, `apps/classroom/public/static/teach.js`, `apps/pdf/src/books.js` |
| from | unknown | `(not defined in scanned files)` | `apps/classroom/src/http.ts`, `apps/classroom/test/parts.test.ts` |
| game | table | `apps/classroom/src/room.ts` | (none) |
| general | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| hadith_grades | table | `apps/api/migrations/0004_corpus_ingestion.sql` | (none) |
| hadith_metadata | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| hand | unknown | `(not defined in scanned files)` | `apps/auth/test/better-auth-schema.test.ts` |
| harm | unknown | `(not defined in scanned files)` | `pwa-website/js/categories.js` |
| here | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/pretend.js`, `apps/classroom/public/static/teach.js`, `pwa-website/js/prayer-times.js`, `pwa-website/test/quran-arabic-only.test.js` |
| HIJRI_MONTHS | unknown | `(not defined in scanned files)` | `pwa-website/js/hijri.js` |
| him | unknown | `(not defined in scanned files)` | `pwa-website/edge/dua-search.js` |
| Hisn | unknown | `(not defined in scanned files)` | `apps/pdf/src/documents.js`, `pwa-website/edge/dua-search.js`, `pwa-website/edge/pages.js` |
| incomplete | unknown | `(not defined in scanned files)` | `pwa-website/sw.js` |
| index | unknown | `(not defined in scanned files)` | `pwa-website/test/boot-theme.test.js`, `pwa-website/test/quran-repeat-range.test.js` |
| inside | unknown | `(not defined in scanned files)` | `pwa-website/js/seo.js` |
| invitation | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| is | unknown | `(not defined in scanned files)` | `apps/api/test/ask-policy.test.ts`, `pwa-website/sw.js` |
| it | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my-store.js`, `apps/classroom/src/index.ts`, `pwa-website/js/on-demand/sound.js`, `pwa-website/js/others/shared-picture-viewer.js`, `pwa-website/js/others/tajweed-practice.js`, `pwa-website/js/pwa.js`, `pwa-website/js/quran-audio.js`, `pwa-website/sw.js`, `pwa-website/test/preload.test.js`, `pwa-website/test/quran-audio-host.test.js`, `pwa-website/test/sound.test.js` |
| its | unknown | `(not defined in scanned files)` | `apps/api/src/rag-quotes.ts`, `apps/api/test/ask-quotes.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/media/src/index.ts`, `apps/pdf/test/text.test.js`, `pwa-website/js/assistant.js`, `pwa-website/js/player-artwork.js`, `pwa-website/js/quran-audio.js`, `pwa-website/js/seo.js`, `pwa-website/sw.js`, `pwa-website/test/address-bar.test.js`, `pwa-website/test/categories.test.js`, `pwa-website/test/guide-and-tasbih.test.js`, `pwa-website/test/others-how-to-pray.test.js`, `pwa-website/test/quran-audio-host.test.js`, `pwa-website/test/quran-bismillah.test.js`, `pwa-website/test/quran-indopak-tajweed.test.js`, `pwa-website/test/sound.test.js`, `pwa-website/test/sw-quran-corrections.test.js` |
| js | unknown | `(not defined in scanned files)` | `pwa-website/test/stamp.test.js` |
| json_each | unknown | `(not defined in scanned files)` | `apps/auth/src/webhooks.ts` |
| jwks | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| keyword | unknown | `(not defined in scanned files)` | `apps/auth/src/taxonomy.ts` |
| landscape | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer.js`, `pwa-website/test/qibla-compass.test.js` |
| languages | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/auth/src/admin-plane.ts` |
| last | unknown | `(not defined in scanned files)` | `apps/classroom/src/room.ts` |
| late | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/screen-view.js` |
| light | unknown | `(not defined in scanned files)` | `apps/classroom/test/paste.test.js` |
| lines | unknown | `(not defined in scanned files)` | `apps/pdf/src/layout.js` |
| Maghrib | unknown | `(not defined in scanned files)` | `pwa-website/test/prayer-times.test.js` |
| making | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| Makkah | unknown | `(not defined in scanned files)` | `pwa-website/edge/others/quiz.js` |
| mcp_server_registrations | table | `apps/auth/migrations/0002_control_plane.sql` | `apps/auth/src/index.ts` |
| mcp_tool_definitions | table | `apps/auth/migrations/0002_control_plane.sql` | (none) |
| mcp_toolset_tools | table | `apps/auth/migrations/0005_query_and_mcp_toolsets.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| mcp_toolsets | table | `apps/auth/migrations/0005_query_and_mcp_toolsets.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| media_daily_stats | table | `apps/api/migrations/0029_media_daily_stats.sql` | `apps/api/test/media-stats.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/media/src/index.ts` |
| member | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| memory | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts`, `apps/classroom/src/room.ts` |
| meta | table | `apps/classroom/src/shelf.ts` | `apps/classroom/test/own.test.js` |
| metal | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer.js` |
| Microsoft | unknown | `(not defined in scanned files)` | `apps/classroom/src/http.ts` |
| missed | unknown | `(not defined in scanned files)` | `pwa-website/test/others-quiz.test.js` |
| model | unknown | `(not defined in scanned files)` | `pwa-website/edge/worker.js`, `pwa-website/test/edge-worker.test.js` |
| more | unknown | `(not defined in scanned files)` | `apps/classroom/test/own.test.js` |
| my | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/teach.js` |
| named_queries | table | `apps/auth/migrations/0003_developer_console.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| natural | unknown | `(not defined in scanned files)` | `apps/api/test/fuzzy-title.test.ts` |
| negative | unknown | `(not defined in scanned files)` | `pwa-website/js/sky.js` |
| network | unknown | `(not defined in scanned files)` | `pwa-website/test/quran-audio-host.test.js`, `pwa-website/test/sw-navigation.test.js`, `pwa-website/test/sw-recitation-range.test.js` |
| north | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer.js` |
| nothing | unknown | `(not defined in scanned files)` | `apps/api/test/ask-scope.test.ts` |
| o | unknown | `(not defined in scanned files)` | `pwa-website/js/others/classroom.js` |
| oauthAccessToken | table | `apps/auth/migrations/0001_identity.sql` | `apps/auth/src/index.ts` |
| oauthClient | table | `apps/auth/migrations/0001_identity.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/auth.ts`, `apps/auth/src/index.ts` |
| oauthClientAssertion | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| oauthClientResource | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| oauthConsent | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| oauthRefreshToken | table | `apps/auth/migrations/0001_identity.sql` | `apps/auth/src/index.ts` |
| oauthResource | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| of | unknown | `(not defined in scanned files)` | `pwa-website/test/hijri.test.js`, `pwa-website/test/sw-shell.test.js` |
| on | unknown | `(not defined in scanned files)` | `pwa-website/edge/others/classroom.js` |
| one | unknown | `(not defined in scanned files)` | `apps/api/src/rag-quotes.ts`, `apps/api/src/rag.ts`, `apps/api/test/ask-quran-sources.test.ts`, `pwa-website/js/pwa.js`, `pwa-website/js/quran-audio.js` |
| opening | unknown | `(not defined in scanned files)` | `pwa-website/js/quran.js` |
| operational_alerts | table | `apps/auth/migrations/0009_operational_alerts.sql` | `apps/auth/src/admin-plane.ts` |
| or | unknown | `(not defined in scanned files)` | `pwa-website/test/dua-search.test.js` |
| organization | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| our | unknown | `(not defined in scanned files)` | `apps/classroom/test/parts.test.ts`, `pwa-website/js/dua-audio.js`, `pwa-website/js/quran-juz.js`, `pwa-website/sw.js`, `pwa-website/test/quran-audio-host.test.js` |
| package | unknown | `(not defined in scanned files)` | `pwa-website/test/stamp-version.test.js` |
| passkey | table | `apps/auth/migrations/0008_account_security.sql` | (none) |
| paths | unknown | `(not defined in scanned files)` | `pwa-website/test/deep-links.test.js` |
| place | unknown | `(not defined in scanned files)` | `pwa-website/js/others/99-names.js` |
| places | table | `apps/classroom/src/desk.ts` | (none) |
| plan_limits | table | `apps/auth/migrations/0010_rate_limits.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| platform | unknown | `(not defined in scanned files)` | `apps/admin/public/app.js` |
| platform_admins | table | `apps/auth/migrations/0004_admin_console.sql` | (none) |
| platform_role_grants | table | `apps/auth/test/editorial-pilot.test.ts`, `apps/auth/migrations/0007_platform_roles.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/src/index.ts` |
| platform_services | table | `apps/auth/migrations/0004_admin_console.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| players | table | `apps/classroom/src/room.ts` | (none) |
| pretending | unknown | `(not defined in scanned files)` | `pwa-website/js/hijri.js` |
| production | unknown | `(not defined in scanned files)` | `pwa-website/js/dua-audio.js`, `pwa-website/test/dua-audio.test.js` |
| publication_batch_items | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/auth/src/editorial-plane.ts` |
| publication_batches | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/auth/src/editorial-plane.ts` |
| publication_history | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| pwa | unknown | `(not defined in scanned files)` | `apps/api/src/lib/hisn-chapters.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `pwa-website/js/others-registry.js` |
| questions | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/paste.js` |
| quizzes | table | `apps/classroom/src/shelf.ts` | (none) |
| quran | unknown | `(not defined in scanned files)` | `pwa-website/test/quran-words.test.js` |
| quran_ayahs | table | `apps/api/migrations/0024_quran_search.sql` | `apps/api/src/quran-search.ts`, `apps/api/test/quran-search.test.ts` |
| quran_index_state | table | `apps/api/migrations/0024_quran_search.sql` | `apps/api/src/quran-search.ts`, `apps/api/test/quran-search.test.ts` |
| quran_search_fts | virtual_table | `apps/api/migrations/0024_quran_search.sql` | `apps/api/src/quran-search.ts` |
| QuranWBW | unknown | `(not defined in scanned files)` | `pwa-website/js/utils.js` |
| R2 | unknown | `(not defined in scanned files)` | `apps/media/src/index.ts` |
| rag_daily_usage | table | `apps/api/migrations/0005_rag_usage.sql` | `apps/api/src/rag.ts`, `apps/auth/src/admin-plane.ts` |
| rag_index_state | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0007_rag_index_state.sql` | `apps/api/src/rag.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| rate_limit_counters | table | `apps/auth/migrations/0010_rate_limits.sql` | `apps/auth/src/index.ts` |
| rather | unknown | `(not defined in scanned files)` | `pwa-website/js/others/quiz-bank.js` |
| reading | unknown | `(not defined in scanned files)` | `pwa-website/test/dua-audio.test.js` |
| Reciter | unknown | `(not defined in scanned files)` | `pwa-website/test/quran-skip-setting.test.js` |
| record_numberings | table | `apps/api/migrations/0004_corpus_ingestion.sql` | (none) |
| record_placements | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/auth/src/editorial-plane.ts` |
| record_search_metadata | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| record_taxonomy | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| reports | table | `apps/classroom/src/desk.ts` | (none) |
| retrieved | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| review_decisions | table | `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts` |
| revision_metadata | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/hadith-reference.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/api/test/record-query.test.ts`, `apps/auth/src/editorial-plane.ts` |
| revision_parts | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/lib/record-query.ts`, `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts` |
| revision_segments | table | `apps/api/test/search-aliases.test.ts`, `apps/api/migrations/0006_canonical_editorial.sql` | `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/rag-filters.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/src/editorial-plane.ts` |
| ruku | unknown | `(not defined in scanned files)` | `pwa-website/edge/dua-search.js` |
| Ruqyah | unknown | `(not defined in scanned files)` | `pwa-website/test/categories.test.js` |
| Satan | unknown | `(not defined in scanned files)` | `pwa-website/edge/dua-search.js` |
| saves | unknown | `(not defined in scanned files)` | `pwa-website/test/sw-shell.test.js` |
| screen | unknown | `(not defined in scanned files)` | `pwa-website/test/card-labels.test.js` |
| secret | table | `apps/classroom/src/desk.ts`, `apps/classroom/src/directory.ts` | (none) |
| segment_translations | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| service | unknown | `(not defined in scanned files)` | `apps/api/test/publish-hadith-migration.test.ts` |
| session | table | `apps/auth/migrations/0001_identity.sql` | `apps/auth/src/admin-plane.ts` |
| SET | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/src/index.ts`, `apps/classroom/src/desk.ts`, `apps/classroom/src/directory.ts`, `apps/classroom/src/room.ts`, `apps/classroom/src/shelf.ts`, `apps/media/src/index.ts` |
| Settings | unknown | `(not defined in scanned files)` | `pwa-website/js/on-demand/walkthrough.js`, `pwa-website/js/onboarding.js`, `pwa-website/js/quran.js`, `pwa-website/test/stamp-version.test.js` |
| several | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| similar | unknown | `(not defined in scanned files)` | `pwa-website/js/others/tajweed.js` |
| six | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| solar | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer-times.js` |
| something | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts`, `apps/api/test/ask-follow-up.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `packages/contracts/src/index.ts` |
| somewhere | unknown | `(not defined in scanned files)` | `pwa-website/js/others.js` |
| source_materials | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| source_references | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| sources | unknown | `(not defined in scanned files)` | `apps/api/test/ask-follow-up.test.ts` |
| splitting | unknown | `(not defined in scanned files)` | `pwa-website/js/quran-audio.js` |
| sqlite_master | unknown | `(not defined in scanned files)` | `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/classroom/src/room.ts`, `apps/classroom/src/shelf.ts` |
| starts | unknown | `(not defined in scanned files)` | `pwa-website/js/others.js` |
| storage | unknown | `(not defined in scanned files)` | `pwa-website/js/on-demand/quran-offline.js` |
| sunset | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer-times.js` |
| supplications | unknown | `(not defined in scanned files)` | `apps/api/test/publish-hadith-migration.test.ts` |
| Surah | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts` |
| taxonomy_terms | table | `apps/api/migrations/0003_canonical_knowledge.sql` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts` |
| teacher | unknown | `(not defined in scanned files)` | `apps/classroom/test/parts.test.ts` |
| ten | unknown | `(not defined in scanned files)` | `pwa-website/js/others/quiz-bank.js` |
| text | unknown | `(not defined in scanned files)` | `apps/api/test/search-aliases.test.ts` |
| that | unknown | `(not defined in scanned files)` | `apps/pdf/src/writer.js`, `pwa-website/js/prayer-times.js`, `pwa-website/test/address-bar.test.js`, `pwa-website/test/guide-and-tasbih.test.js`, `pwa-website/test/sw-carry-over.test.js`, `pwa-website/test/sw-navigation.test.js`, `pwa-website/test/sw-shell.test.js`, `pwa-website/test/worship-nav.test.js` |
| the | unknown | `(not defined in scanned files)` | `apps/admin/public/app.js`, `apps/api/src/app.ts`, `apps/api/src/quran-search.ts`, `apps/api/src/rag-intent.ts`, `apps/api/src/rag-quotes.ts`, `apps/api/src/rag.ts`, `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/ask-citations.test.ts`, `apps/api/test/ask-policy.test.ts`, `apps/api/test/ask-quotes.test.ts`, `apps/api/test/ask-quran-sources.test.ts`, `apps/api/test/ask-scope.test.ts`, `apps/api/test/canonical-withdrawal.test.ts`, `apps/api/test/dua-canonical-url.test.ts`, `apps/api/test/dua-text-migration.test.ts`, `apps/api/test/publish-hadith-migration.test.ts`, `apps/api/test/quran-search.test.ts`, `apps/api/test/search-aliases.test.ts`, `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts`, `apps/auth/test/editorial-pilot.test.ts`, `apps/classroom/public/static/my-sets.js`, `apps/classroom/public/static/my-store.js`, `apps/classroom/public/static/my.js`, `apps/classroom/public/static/pipe.js`, `apps/classroom/public/static/slides.js`, `apps/classroom/public/static/teach.js`, `apps/classroom/src/directory.ts`, `apps/classroom/src/keys.ts`, `apps/classroom/src/own.ts`, `apps/classroom/src/shelf.ts`, `apps/classroom/test/slides.test.js`, `apps/developers/public/console.js`, `apps/media/test/media.test.ts`, `apps/pdf/src/books.js`, `apps/pdf/src/documents.js`, `apps/pdf/src/layout.js`, `apps/pdf/src/writer.js`, `apps/status/public/app.js`, `pwa-website/edge/dua-search.js`, `pwa-website/edge/feature-pages.js`, `pwa-website/edge/others/99-names.js`, `pwa-website/edge/others/how-to-pray.js`, `pwa-website/edge/others/pdf-books.js`, `pwa-website/edge/others/quiz.js`, `pwa-website/edge/others/tajweed.js`, `pwa-website/edge/pages.js`, `pwa-website/edge/pdf.js`, `pwa-website/edge/worker.js`, `pwa-website/js/app-config.js`, `pwa-website/js/app.js`, `pwa-website/js/assistant.js`, `pwa-website/js/calendar.js`, `pwa-website/js/categories.js`, `pwa-website/js/dua-audio.js`, `pwa-website/js/hijri.js`, `pwa-website/js/offline-library.js`, `pwa-website/js/on-demand/quran-offline.js`, `pwa-website/js/on-demand/quran-verse-search.js`, `pwa-website/js/on-demand/walkthrough.js`, `pwa-website/js/others.js`, `pwa-website/js/others/99-names.js`, `pwa-website/js/others/how-to-pray-words.js`, `pwa-website/js/others/how-to-pray.js`, `pwa-website/js/others/quiz-bank.js`, `pwa-website/js/others/shared-picture-viewer.js`, `pwa-website/js/others/tajweed-practice.js`, `pwa-website/js/others/tajweed.js`, `pwa-website/js/prayer-times.js`, `pwa-website/js/prayer.js`, `pwa-website/js/quran-audio.js`, `pwa-website/js/quran.js`, `pwa-website/js/seo.js`, `pwa-website/js/sky.js`, `pwa-website/js/splash.js`, `pwa-website/js/state.js`, `pwa-website/sw.js`, `pwa-website/test/address-bar.test.js`, `pwa-website/test/ask-answer.test.js`, `pwa-website/test/boot-theme.test.js`, `pwa-website/test/calendar.test.js`, `pwa-website/test/categories.test.js`, `pwa-website/test/dua-audio.test.js`, `pwa-website/test/edge-pages.test.js`, `pwa-website/test/edge-pdf.test.js`, `pwa-website/test/feature-pages.test.js`, `pwa-website/test/guide-and-tasbih.test.js`, `pwa-website/test/hijri.test.js`, `pwa-website/test/offline-library.test.js`, `pwa-website/test/others-99-names.test.js`, `pwa-website/test/others-how-to-pray.test.js`, `pwa-website/test/others.test.js`, `pwa-website/test/prayer-times.test.js`, `pwa-website/test/qibla-compass.test.js`, `pwa-website/test/quran-arabic-only.test.js`, `pwa-website/test/quran-audio-host.test.js`, `pwa-website/test/quran-background-playback.test.js`, `pwa-website/test/quran-indopak-tajweed.test.js`, `pwa-website/test/quran-juz.test.js`, `pwa-website/test/quran-repeat-range.test.js`, `pwa-website/test/quran-words.test.js`, `pwa-website/test/quran-writing-style.test.js`, `pwa-website/test/reading-roles.test.js`, `pwa-website/test/reload-app.test.js`, `pwa-website/test/sky.test.js`, `pwa-website/test/sound.test.js`, `pwa-website/test/storage.test.js`, `pwa-website/test/sw-navigation.test.js`, `pwa-website/test/sw-recitation-range.test.js`, `pwa-website/test/sw-shell.test.js`, `pwa-website/test/tajweed-corrections.test.js`, `pwa-website/test/worship-nav.test.js` |
| their | unknown | `(not defined in scanned files)` | `pwa-website/edge/dua-search.js`, `pwa-website/js/quran.js` |
| them | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/pretend.js` |
| then | unknown | `(not defined in scanned files)` | `pwa-website/sw.js` |
| there | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my-store.js`, `apps/classroom/public/static/my.js`, `apps/classroom/src/directory.ts`, `pwa-website/js/assistant.js`, `pwa-website/js/quran.js`, `pwa-website/test/quran-bismillah.test.js` |
| this | unknown | `(not defined in scanned files)` | `apps/api/test/dua-text-migration.test.ts`, `apps/auth/src/editorial-plane.ts`, `apps/classroom/public/static/my.js`, `apps/classroom/public/static/pretend.js`, `apps/classroom/public/static/teach.js`, `apps/classroom/public/static/try.js`, `apps/classroom/src/desk.ts`, `apps/status/public/app.js`, `pwa-website/js/calendar.js`, `pwa-website/js/on-demand/quran-verse-search.js`, `pwa-website/js/on-demand/walkthrough.js`, `pwa-website/js/quran.js`, `pwa-website/js/settings.js`, `pwa-website/sw.js`, `pwa-website/test/calendar.test.js` |
| those | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer-times.js` |
| travel | unknown | `(not defined in scanned files)` | `apps/api/test/ask-follow-up.test.ts`, `apps/api/test/fuzzy-title.test.ts`, `pwa-website/edge/dua-search.js` |
| tries | table | `apps/classroom/src/directory.ts` | (none) |
| true | unknown | `(not defined in scanned files)` | `pwa-website/js/prayer-times.js`, `pwa-website/js/prayer.js` |
| two | unknown | `(not defined in scanned files)` | `pwa-website/js/dua-layout.js` |
| twoFactor | table | `apps/auth/migrations/0008_account_security.sql` | (none) |
| Umm | unknown | `(not defined in scanned files)` | `pwa-website/js/hijri.js` |
| until | unknown | `(not defined in scanned files)` | `pwa-website/sw.js` |
| unverified | unknown | `(not defined in scanned files)` | `apps/admin/public/app.js` |
| usage_events | table | `apps/auth/migrations/0002_control_plane.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/index.ts` |
| user | table | `apps/auth/test/editorial-pilot.test.ts`, `apps/auth/migrations/0001_identity.sql` | `apps/auth/src/admin-plane.ts`, `apps/auth/src/editorial-plane.ts` |
| vector | unknown | `(not defined in scanned files)` | `apps/api/test/api.test.ts` |
| verification | table | `apps/auth/migrations/0001_identity.sql` | (none) |
| verification_records | table | `apps/api/migrations/0003_canonical_knowledge.sql` | (none) |
| verses | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts`, `apps/api/test/ask-quran-sources.test.ts`, `apps/api/test/ask-scope.test.ts` |
| versions | table | `apps/classroom/src/shelf.ts` | (none) |
| webhook_deliveries | table | `apps/auth/test/editorial-pilot.test.ts`, `apps/auth/test/webhooks.test.ts`, `apps/auth/migrations/0011_webhooks.sql` | `apps/auth/src/index.ts`, `apps/auth/src/webhooks.ts` |
| webhook_subscriptions | table | `apps/auth/test/editorial-pilot.test.ts`, `apps/auth/test/webhooks.test.ts`, `apps/auth/migrations/0011_webhooks.sql` | `apps/auth/src/index.ts`, `apps/auth/src/webhooks.ts` |
| what | unknown | `(not defined in scanned files)` | `apps/api/src/repositories/d1-content-repository.ts`, `apps/api/test/reading-roles-migration.test.ts`, `apps/auth/test/editorial-pilot.test.ts`, `apps/classroom/src/shelf.ts`, `apps/pdf/src/layout.js`, `pwa-website/js/on-demand/quran-offline.js`, `pwa-website/js/on-demand/sound.js`, `pwa-website/test/quran-offline-text.test.js`, `pwa-website/test/sw-shell.test.js` |
| whatever | unknown | `(not defined in scanned files)` | `apps/api/src/rag.ts`, `apps/api/test/ask-quran-sources.test.ts`, `pwa-website/js/prayer.js` |
| when | unknown | `(not defined in scanned files)` | `pwa-website/js/quran.js` |
| where | unknown | `(not defined in scanned files)` | `pwa-website/js/modes.js` |
| wherever | unknown | `(not defined in scanned files)` | `pwa-website/test/qibla-compass.test.js` |
| while | unknown | `(not defined in scanned files)` | `pwa-website/js/quran.js` |
| with | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my.js`, `apps/classroom/src/index.ts`, `pwa-website/js/others-registry.js` |
| Word | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my.js` |
| words | unknown | `(not defined in scanned files)` | `apps/pdf/src/layout.js` |
| would | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my-board.js` |
| your | unknown | `(not defined in scanned files)` | `apps/classroom/public/static/my.js`, `pwa-website/js/calendar.js`, `pwa-website/js/on-demand/walkthrough.js`, `pwa-website/js/others/classroom.js`, `pwa-website/test/calendar.test.js` |
