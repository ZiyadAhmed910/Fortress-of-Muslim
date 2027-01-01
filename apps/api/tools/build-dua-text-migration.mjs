// Generates the migration that brings the canonical duas (what the API, MCP and Ask serve) to the
// text the website uses, pwa-website/data/duas.json.
//
//   node apps/api/tools/build-dua-text-migration.mjs --current test.json --current production.json
//   node apps/api/tools/build-dua-text-migration.mjs --current test.json --current production.json --approved
//   node apps/api/tools/build-dua-text-migration.mjs --queries
//
// --current   What a database holds now: { "segments": rows, "references": rows }, the results of the
//             two SELECTs --queries prints. Give it once per environment; the tool stops if they
//             differ, because then one migration does not fit both. Keep these files out of the repo.
// --approved  The owner has approved this text. See APPROVED below. Without it the SQL is a draft.
//             tools/compare-duas.mjs then holds the database and duas.json together on every release.
// --slug      Names the file and the dataset, default hisn_dua_text. The file is rewritten on every run, so
//             re-running after another text change is safe until it has been applied. Once it is on
//             dev it has run on the test database and never runs there again: export afresh and give a
//             new slug (hisn_dua_text_2). The tool refuses to rewrite a file origin/dev already has.
// --date      Goes into the dataset id, default today.
//
// Only readings whose text, title or reference differ get a new revision. The SQL follows 0018:
// revisions are immutable, so a correction supersedes; a record that is not exactly what the export
// showed is skipped; the result is a new dataset version, which the Admin Console can roll back.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(API, '../..');
const DUAS = resolve(REPO, 'pwa-website/data/duas.json');

// The owner decides what is published. Until then the same SQL is written to apps/api/drafts/, which no
// deployment reads; --approved writes it to apps/api/migrations/, where the next push to dev runs it on
// the test database. It never raises a verification: a new revision keeps the status, the verifier and
// the date of the one it replaces, and its correction reason says who approved the text and who did not.
const APPROVED = process.argv.includes('--approved');
const OWNER_ACCOUNT = 'SxmXyBhmsGgVo5yCXiAl0XAHbiSwzCrZ';

// D1 refuses a statement over 100 KB. Counted in bytes: an Arabic letter is two.
const STATEMENT_LIMIT = 80_000;

export const EXPORT_QUERIES = {
  segments: `SELECT r.canonical_id AS c, r.current_revision_id AS rev, v.revision_number AS n, v.sequence AS seq,
  v.title AS title, m.chapter_id AS ch, rr.reading_role AS role, s.workflow_state AS ws, s.revision_id AS srev,
  p.revision_id AS prev, p.publication_status AS ps, q.position AS pp, g.position AS sp, g.kind AS k,
  g.language_code AS l, g.script_code AS sc, g.text AS t, g.piece AS pc, g.label AS lb, g.times AS tm, g.link AS lk
FROM canonical_records r
JOIN content_revisions v ON v.id = r.current_revision_id
JOIN revision_parts q ON q.revision_id = v.id
JOIN revision_segments g ON g.revision_part_id = q.id
LEFT JOIN revision_metadata m ON m.revision_id = v.id
LEFT JOIN canonical_reading_roles rr ON rr.canonical_id = r.canonical_id
LEFT JOIN editorial_record_state s ON s.canonical_id = r.canonical_id
LEFT JOIN canonical_publications p ON p.canonical_id = r.canonical_id
WHERE r.content_type = 'dua' ORDER BY v.sequence, q.position, g.position`,
  // One scan. Do not look references up per revision: revision_id has no index there.
  references: `SELECT f.id, f.canonical_id AS c, f.revision_id AS rev, f.reference_type AS ty, f.locator AS loc,
  f.verification_status AS vs
FROM canonical_references f WHERE f.canonical_id LIKE 'dua.%' ORDER BY f.canonical_id, f.revision_id, f.id`,
};

const ENGLISH = ['en', 'Latn'];
const ARABIC = ['ar', 'Arab'];
const LANGUAGE = { arabic: ARABIC, transliteration: ['ar-Latn', 'Latn'], translation: ENGLISH };

/**
 * One reading of duas.json as canonical segments. D1 knows four kinds, so everything that is not the
 * words, their pronunciation or their meaning becomes a comment, in its own place, followed by its
 * Arabic when it has some. What it was stays beside it (0031_segment_pieces.sql), so nothing is lost:
 * tools/compare-duas.mjs turns the segments back into the pieces they came from.
 */
export function canonicalSegments(part) {
  return part.flatMap((piece) => {
    if (piece.kind === 'reference') return [];
    if (LANGUAGE[piece.kind]) return [segment(piece.kind, LANGUAGE[piece.kind], piece.text)];
    if (!['context', 'heading', 'count', 'note', 'virtue', 'link'].includes(piece.kind)) {
      throw new Error(`Unknown kind of piece in duas.json: ${piece.kind}`);
    }
    const known = ['kind', 'text', 'arabic', 'label', 'times', 'surah', 'from', 'to', 'dua'];
    const unknown = Object.keys(piece).find((key) => !known.includes(key));
    if (unknown) throw new Error(`duas.json says "${unknown}" of a ${piece.kind}, which the database has no place for.`);
    const link = piece.dua ? `hisn:${piece.dua}` : piece.surah ? `quran:${piece.surah}:${piece.from ?? ''}-${piece.to ?? ''}` : null;
    const about = { piece: piece.kind, label: piece.label ?? null, times: piece.times ?? null, link };
    return [
      { ...segment('comment', ENGLISH, piece.text), ...about },
      ...(piece.arabic ? [{ ...segment('comment', ARABIC, piece.arabic), piece: piece.kind }] : []),
    ];
  });
}

const segment = (kind, [language, script], text) => ({ kind, language, script, text, piece: null, label: null, times: null, link: null });

/** What the text of every reading comes to, whatever else in duas.json changes. The migration names it. */
export const textHash = (entries) => sha256(JSON.stringify(websiteReadings(entries)));

/** duas.json's readings in book order: reading n is the canonical record whose sequence is n. */
export function websiteReadings(entries) {
  return [...entries].sort((a, b) => a.sequence - b.sequence).flatMap((entry) => entry.parts.map((part, index) => {
    const references = part.filter((piece) => piece.kind === 'reference');
    if (references.length !== 1) throw new Error(`Chapter ${entry.sequence} part ${index + 1} needs exactly one reference.`);
    return {
      chapterId: `book.sunnah.hisn.1.chapter.c${entry.sequence}.00`,
      title: entry.title,
      role: entry.partRoles[index],
      segments: canonicalSegments(part),
      reference: references[0].text.replace(/^Source: /, ''),
    };
  }));
}

/** An export, as one object per record, in sequence order. */
export function currentRecords({ segments, references }) {
  const records = new Map();
  for (const row of rows(segments)) {
    if (row.pp !== 1) throw new Error(`${row.c} has more than one part; this tool expects one.`);
    if (row.srev !== row.rev || row.ps !== 'published' || !['approved', 'published'].includes(row.ws)) {
      throw new Error(`${row.c} is not a verified, published record right now (${row.ws}); look at it in the Admin Console first.`);
    }
    const record = records.get(row.c) ?? {
      id: row.c, revision: row.rev, number: row.n, sequence: row.seq, title: row.title, chapterId: row.ch,
      role: row.role, state: row.ws, publishedRevision: row.prev, segments: [], references: [],
    };
    record.segments.push({
      ...segment(row.k, [row.l, row.sc], row.t), piece: row.pc ?? null, label: row.lb ?? null, times: row.tm ?? null, link: row.lk ?? null,
    });
    records.set(row.c, record);
  }
  for (const row of rows(references)) {
    const record = records.get(row.c);
    if (record?.revision === row.rev) record.references.push({ type: row.ty, locator: row.loc });
  }
  return [...records.values()].sort((a, b) => a.sequence - b.sequence);
}

// `wrangler d1 execute --json` and the Cloudflare connector both wrap the rows.
const rows = (value) => (Array.isArray(value) && value[0]?.results ? value[0].results : value);

export function plan(records, readings) {
  if (records.length !== readings.length) throw new Error(`${records.length} records, ${readings.length} readings.`);
  return records.map((record, index) => {
    const reading = readings[index];
    if (record.sequence !== index + 1 || record.chapterId !== reading.chapterId) {
      throw new Error(`${record.id} (sequence ${record.sequence}) is not reading ${index + 1} of ${reading.chapterId}.`);
    }
    // The book number ("Hisn al-Muslim 12") stands beside the source and is not in duas.json. One
    // record (149) had nothing else, as its source was missing.
    const book = record.references.filter((item) => /^Hisn al-Muslim \w+$/.test(item.locator));
    if (book.length !== 1 || record.references.length > 2) throw new Error(`${record.id}: unexpected references.`);
    const references = [{ type: 'primary', locator: reading.reference }, { type: 'supporting', locator: book[0].locator }];
    const next = { title: reading.title, role: reading.role, segments: reading.segments, references };
    const changes = changedFields(record, next);
    return { record, next, changes, revise: changes.some((change) => change.field !== 'reading_role') };
  });
}

function changedFields(before, after) {
  const byKind = (item, kind) => item.segments.filter((entry) => entry.kind === kind).map((entry) => entry.text).join('\n');
  const source = (item) => item.references.filter((entry) => entry.type === 'primary').map((entry) => entry.locator).join('\n');
  const fields = [
    ['part.1.arabic', 'Arabic', byKind(before, 'arabic'), byKind(after, 'arabic')],
    ['part.1.transliteration', 'transliteration', byKind(before, 'transliteration'), byKind(after, 'transliteration')],
    ['part.1.translation', 'translation', byKind(before, 'translation'), byKind(after, 'translation')],
    ['part.1.comment', 'context, counts and notes', byKind(before, 'comment'), byKind(after, 'comment')],
    ['title', 'title', before.title, after.title],
    ['reference.primary', 'source reference', source(before), source(after)],
    ['reading_role', 'reading role', before.role ?? '', after.role],
  ].filter(([, , old, now]) => old !== now)
    .map(([field, name, old, now]) => ({ field, name, previousHash: sha256(old), replacementHash: sha256(now) }));
  // The same words in a different order is still a different reading.
  const layout = (item) => JSON.stringify(item.segments.map((entry) => [entry.kind, entry.text, entry.piece, entry.label, entry.times, entry.link]));
  if (!fields.some((change) => change.field.startsWith('part.')) && layout(before) !== layout(after)) {
    fields.push({ field: 'part.1.order', name: 'order and naming of the pieces', previousHash: sha256(layout(before)), replacementHash: sha256(layout(after)) });
  }
  return fields;
}

const sha256 = (value) => createHash('sha256').update(value, 'utf8').digest('hex');
// A raw line break would become CR LF on a Windows checkout and stop matching; see 0018.
const sql = (value) => (value === null || value === undefined ? 'NULL'
  : typeof value === 'number' ? String(value)
    : `'${String(value).replaceAll("'", "''").replaceAll('\n', "' || char(10) || '")}'`);

function inserts(table, columns, values) {
  const head = `INSERT INTO ${table} (${columns.join(', ')}) VALUES\n`;
  const statements = [];
  let lines = [];
  let size = 0;
  const flush = () => {
    if (lines.length) statements.push(`${head}${lines.join(',\n')};\n`);
    lines = [];
    size = 0;
  };
  for (const row of values) {
    const line = `  (${row.map(sql).join(', ')})`;
    const bytes = Buffer.byteLength(line) + 2;
    if (size + bytes + Buffer.byteLength(head) > STATEMENT_LIMIT) flush();
    lines.push(line);
    size += bytes;
  }
  flush();
  return statements.join('\n');
}

const NORMALIZE = ['ً', 'ٌ', 'ٍ', 'َ', 'ُ', 'ِ', 'ّ', 'ْ', 'ٰ', 'ـ'].map((mark) => [mark, ''])
  .concat(['آ', 'أ', 'إ', 'ٱ'].map((alef) => [alef, 'ا']));
// Tashkeel and tatweel removed, alef forms folded: the same as every other write to
// canonical_search_fts, so it matches the queries d1-content-repository.ts sends.
const normalized = (expression) => `${'REPLACE('.repeat(NORMALIZE.length)}${expression}${NORMALIZE.map(([from, to]) => `, '${from}', '${to}')`).join('')}`;

export function buildMigration(planned, { number, slug, date, approved, duasHash }) {
  const revised = planned.filter((item) => item.revise);
  const roles = planned.filter((item) => item.changes.some((change) => change.field === 'reading_role'));
  const label = slug.replaceAll('_', '-');
  const dataset = `canonical.${label}.${date}`;
  const m = `_m${number}`;
  const owner = sql(OWNER_ACCOUNT);
  const reason = ({ changes }) => `Brought in line with the website's corrected text (duas.json ${duasHash.slice(0, 12)}): ${changes.map((change) => change.name).join(', ')}. The owner approved this text on 2026-12-31, after it was compared with the printed Hisn al-Muslim; no scholar has checked it.`;
  const has = (field) => revised.filter((item) => item.changes.some((change) => change.field === field)).length;

  return `${approved ? '' : `-- DRAFT, NOT APPROVED. DO NOT MERGE THIS INTO migrations/.
-- The owner has not approved this text yet. It lies in drafts/, which no deployment reads. After the
-- owner's yes, run the generator again with --approved.
--
`}-- The canonical duas, brought to the text the website uses.
--
-- Generated by apps/api/tools/build-dua-text-migration.mjs from pwa-website/data/duas.json
-- (text ${duasHash}). Do not edit by hand; run it again.
--
-- What this migration does:
--   1. Publishes a new revision of ${revised.length} of the ${planned.length} Hisn readings. Changed: Arabic in ${has('part.1.arabic')}, transliteration
--      in ${has('part.1.transliteration')}, translation in ${has('part.1.translation')}, comments in ${has('part.1.comment')}, title in ${has('title')}, source in ${has('reference.primary')}. The old
--      revisions stay in the history untouched.
--      Context, headings, counts, notes, rewards and links are comment segments, each in its own
--      place, followed by its Arabic where it has some, and each says which of them it is (0031).
--      Each keeps the verification of the revision it replaces. Nothing is raised here.
--   2. Gives ${roles.length} readings the reading role the website gives them.
--   3. Publishes the result as dataset ${dataset}, the way 0018 did, so the Admin
--      Console can roll back to the previous one. A dataset is a namespace in the vector index, so
--      the per-minute cron embeds every published record again, duas first; Ask also searches by
--      words, which works throughout.
--   4. Rebuilds the dua rows of canonical_search_fts.
--
-- Guarded: a record gets a new revision only if its current revision, state, title, every segment and
-- every reference are exactly what was exported. Anything else is skipped, not overwritten.
--
-- Actor: the owner's account, the one 0013 and 0018 recorded, as the one who approved the text.

PRAGMA foreign_keys = ON;

-- Working tables, dropped at the end.
CREATE TABLE ${m}_record_plan (
  canonical_id TEXT PRIMARY KEY,
  expected_revision_id TEXT NOT NULL,
  expected_published_revision_id TEXT NOT NULL,
  expected_state TEXT NOT NULL,
  expected_title TEXT NOT NULL,
  new_title TEXT NOT NULL,
  correction_reason TEXT NOT NULL
);

CREATE TABLE ${m}_expected_segment (
  canonical_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (canonical_id, position)
);

CREATE TABLE ${m}_expected_reference (
  canonical_id TEXT NOT NULL,
  reference_type TEXT NOT NULL,
  locator TEXT NOT NULL,
  PRIMARY KEY (canonical_id, reference_type)
);

CREATE TABLE ${m}_new_segment (
  canonical_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  kind TEXT NOT NULL,
  language_code TEXT NOT NULL,
  script_code TEXT NOT NULL,
  text TEXT NOT NULL,
  piece TEXT,
  label TEXT,
  times INTEGER,
  link TEXT,
  PRIMARY KEY (canonical_id, position)
);

CREATE TABLE ${m}_new_reference (
  canonical_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  reference_type TEXT NOT NULL,
  locator TEXT NOT NULL,
  PRIMARY KEY (canonical_id, position)
);

CREATE TABLE ${m}_change_plan (
  canonical_id TEXT NOT NULL,
  field_path TEXT NOT NULL,
  previous_hash TEXT NOT NULL,
  replacement_hash TEXT NOT NULL,
  reason TEXT NOT NULL,
  PRIMARY KEY (canonical_id, field_path)
);

CREATE TABLE ${m}_role_plan (
  canonical_id TEXT PRIMARY KEY,
  expected_revision_id TEXT NOT NULL,
  reading_role TEXT NOT NULL
);

CREATE TABLE ${m}_eligible (
  canonical_id TEXT PRIMARY KEY,
  old_revision_id TEXT NOT NULL,
  new_revision_id TEXT NOT NULL,
  new_revision_number INTEGER NOT NULL,
  record_id TEXT NOT NULL
);

-- canonical_references has no index on revision_id, so the duas' rows are copied out in one scan
-- instead of scanning all of them once per record.
CREATE TABLE ${m}_current_reference (
  canonical_id TEXT NOT NULL,
  revision_id TEXT NOT NULL,
  reference_type TEXT NOT NULL,
  locator TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  verified_by_external_id TEXT,
  verified_at TEXT
);

INSERT INTO ${m}_current_reference
SELECT reference.canonical_id, reference.revision_id, reference.reference_type, reference.locator,
       reference.verification_status, reference.verified_by_external_id, reference.verified_at
FROM canonical_references reference
JOIN canonical_records canonical ON canonical.canonical_id = reference.canonical_id
WHERE canonical.content_type = 'dua'
  AND reference.revision_id = canonical.current_revision_id;

CREATE INDEX ${m}_current_reference_record ON ${m}_current_reference(canonical_id, reference_type);

${inserts(`${m}_record_plan`, ['canonical_id', 'expected_revision_id', 'expected_published_revision_id', 'expected_state', 'expected_title', 'new_title', 'correction_reason'],
    revised.map((item) => [item.record.id, item.record.revision, item.record.publishedRevision, item.record.state, item.record.title, item.next.title, reason(item)]))}
-- What each of those records must hold now.
${inserts(`${m}_expected_segment`, ['canonical_id', 'position', 'kind', 'text'],
    revised.flatMap(({ record }) => record.segments.map((entry, index) => [record.id, index + 1, entry.kind, entry.text])))}
${inserts(`${m}_expected_reference`, ['canonical_id', 'reference_type', 'locator'],
    revised.flatMap(({ record }) => record.references.map((entry) => [record.id, entry.type, entry.locator])))}
-- What it will hold.
${inserts(`${m}_new_segment`, ['canonical_id', 'position', 'kind', 'language_code', 'script_code', 'text', 'piece', 'label', 'times', 'link'],
    revised.flatMap(({ record, next }) => next.segments.map((entry, index) => [
      record.id, index + 1, entry.kind, entry.language, entry.script, entry.text, entry.piece, entry.label, entry.times, entry.link])))}
${inserts(`${m}_new_reference`, ['canonical_id', 'position', 'reference_type', 'locator'],
    revised.flatMap(({ record, next }) => next.references.map((entry, index) => [record.id, index + 1, entry.type, entry.locator])))}
-- SHA-256 of the UTF-8 text before and after, as correction_history records them. Several segments of
-- one kind are joined with a line break.
${inserts(`${m}_change_plan`, ['canonical_id', 'field_path', 'previous_hash', 'replacement_hash', 'reason'],
    revised.flatMap((item) => item.changes.map((change) => [item.record.id, change.field, change.previousHash, change.replacementHash, `The ${change.name} now matches the website's corrected text.`])))}
${roles.length ? inserts(`${m}_role_plan`, ['canonical_id', 'expected_revision_id', 'reading_role'],
    roles.map(({ record, next }) => [record.id, record.revision, next.role])) : ''}
-- 1. Which records to revise. One difference from the export and the whole record is left alone.
INSERT INTO ${m}_eligible (canonical_id, old_revision_id, new_revision_id, new_revision_number, record_id)
SELECT record.canonical_id,
       revision.id,
       'revision.' || record.canonical_id || '.' || (revision.revision_number + 1),
       revision.revision_number + 1,
       revision.record_id
FROM ${m}_record_plan record
JOIN canonical_records canonical
  ON canonical.canonical_id = record.canonical_id
 AND canonical.content_type = 'dua'
 AND canonical.current_revision_id = record.expected_revision_id
JOIN content_revisions revision
  ON revision.id = canonical.current_revision_id
 AND revision.title = record.expected_title
JOIN editorial_record_state state
  ON state.canonical_id = canonical.canonical_id
 AND state.revision_id = canonical.current_revision_id
 AND state.workflow_state = record.expected_state
JOIN canonical_publications publication
  ON publication.canonical_id = canonical.canonical_id
 AND publication.revision_id = record.expected_published_revision_id
 AND publication.publication_status = 'published'
JOIN revision_parts part
  ON part.revision_id = revision.id
 AND part.position = 1
WHERE (SELECT COUNT(*) FROM revision_parts every WHERE every.revision_id = revision.id) = 1
  AND (SELECT COUNT(*) FROM revision_segments segment WHERE segment.revision_part_id = part.id)
    = (SELECT COUNT(*) FROM ${m}_expected_segment expected WHERE expected.canonical_id = record.canonical_id)
  AND NOT EXISTS (
    SELECT 1 FROM ${m}_expected_segment expected
    LEFT JOIN revision_segments segment
      ON segment.revision_part_id = part.id
     AND segment.position = expected.position
     AND segment.kind = expected.kind
     AND segment.text = expected.text
    WHERE expected.canonical_id = record.canonical_id AND segment.id IS NULL
  )
  AND (SELECT COUNT(*) FROM ${m}_current_reference reference WHERE reference.canonical_id = record.canonical_id)
    = (SELECT COUNT(*) FROM ${m}_expected_reference expected WHERE expected.canonical_id = record.canonical_id)
  AND NOT EXISTS (
    SELECT 1 FROM ${m}_expected_reference expected
    LEFT JOIN ${m}_current_reference reference
      ON reference.canonical_id = expected.canonical_id
     AND reference.reference_type = expected.reference_type
     AND reference.locator = expected.locator
    WHERE expected.canonical_id = record.canonical_id AND reference.canonical_id IS NULL
  )
  AND NOT EXISTS (
    SELECT 1 FROM content_revisions existing
    WHERE existing.id = 'revision.' || record.canonical_id || '.' || (revision.revision_number + 1)
  );

-- 2. The new revisions. Nothing about the old ones is modified.
INSERT INTO content_revisions (
  id, canonical_id, record_id, revision_number, legacy_id, sequence, title,
  supersedes_revision_id, created_by_external_id, correction_reason
)
SELECT eligible.new_revision_id, eligible.canonical_id, revision.record_id,
       eligible.new_revision_number, revision.legacy_id, revision.sequence, record.new_title,
       revision.id, ${owner}, record.correction_reason
FROM ${m}_eligible eligible
JOIN content_revisions revision ON revision.id = eligible.old_revision_id
JOIN ${m}_record_plan record ON record.canonical_id = eligible.canonical_id;

INSERT INTO revision_parts (id, revision_id, position)
SELECT eligible.new_revision_id || '.part.1', eligible.new_revision_id, 1
FROM ${m}_eligible eligible;

INSERT INTO revision_segments (
  id, revision_part_id, position, kind, language_code, script_code, text, piece, label, times, link
)
SELECT eligible.new_revision_id || '.part.1.segment.' || segment.position,
       eligible.new_revision_id || '.part.1',
       segment.position, segment.kind, segment.language_code, segment.script_code, segment.text,
       segment.piece, segment.label, segment.times, segment.link
FROM ${m}_eligible eligible
JOIN ${m}_new_segment segment ON segment.canonical_id = eligible.canonical_id;

INSERT INTO revision_metadata (
  revision_id, collection_id, book_id, chapter_id, display_number,
  narrator, grade, grading_authority
)
SELECT eligible.new_revision_id, metadata.collection_id, metadata.book_id, metadata.chapter_id,
       metadata.display_number, metadata.narrator, metadata.grade, metadata.grading_authority
FROM ${m}_eligible eligible
JOIN revision_metadata metadata ON metadata.revision_id = eligible.old_revision_id;

-- Every reference keeps the verification of the one it takes the place of; one that is new waits for it.
INSERT INTO canonical_references (
  id, canonical_id, revision_id, reference_type, locator, verification_status,
  created_by_external_id, verified_by_external_id, verified_at
)
SELECT eligible.new_revision_id || '.reference.' || planned.position,
       eligible.canonical_id, eligible.new_revision_id, planned.reference_type, planned.locator,
       COALESCE(kept.verification_status, 'pending'), ${owner}, kept.verified_by_external_id, kept.verified_at
FROM ${m}_eligible eligible
JOIN ${m}_new_reference planned ON planned.canonical_id = eligible.canonical_id
LEFT JOIN ${m}_current_reference kept
  ON kept.canonical_id = planned.canonical_id
 AND kept.reference_type = planned.reference_type;

-- The audit trail the API's evidence endpoint serves: one row per changed field.
INSERT INTO correction_history (
  id, record_id, field_path, previous_hash, replacement_hash, reason, changed_by_external_id
)
SELECT 'correction.' || eligible.new_revision_id || '.' || change.field_path,
       eligible.record_id, change.field_path, change.previous_hash, change.replacement_hash,
       change.reason, ${owner}
FROM ${m}_eligible eligible
JOIN ${m}_change_plan change ON change.canonical_id = eligible.canonical_id;

-- No review decision is written: nobody has reviewed these revisions in the Admin Console.

UPDATE canonical_records
SET current_revision_id = (
      SELECT eligible.new_revision_id FROM ${m}_eligible eligible
      WHERE eligible.canonical_id = canonical_records.canonical_id
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE canonical_id IN (SELECT canonical_id FROM ${m}_eligible);

UPDATE editorial_record_state
SET revision_id = (
      SELECT eligible.new_revision_id FROM ${m}_eligible eligible
      WHERE eligible.canonical_id = editorial_record_state.canonical_id
    ),
    workflow_state = 'published',
    assigned_to_external_id = NULL,
    changed_by_external_id = ${owner},
    changed_at = CURRENT_TIMESTAMP
WHERE canonical_id IN (SELECT canonical_id FROM ${m}_eligible);

-- Roles, for a record that was just revised or still holds the revision that was exported.
UPDATE canonical_reading_roles
SET reading_role = (
      SELECT planned.reading_role FROM ${m}_role_plan planned
      WHERE planned.canonical_id = canonical_reading_roles.canonical_id
    ),
    assigned_by_external_id = ${owner},
    assigned_at = CURRENT_TIMESTAMP
WHERE canonical_id IN (
  SELECT planned.canonical_id FROM ${m}_role_plan planned
  JOIN canonical_records canonical ON canonical.canonical_id = planned.canonical_id
  WHERE canonical.canonical_id IN (SELECT canonical_id FROM ${m}_eligible)
     OR (canonical.current_revision_id = planned.expected_revision_id
         AND planned.canonical_id NOT IN (SELECT canonical_id FROM ${m}_record_plan))
);

-- 3. Publish: a new dataset version snapshotting every published record. Skipped entirely if no
--    record was revised, so a run that matches nothing changes nothing here.
INSERT INTO canonical_publication_history (
  id, canonical_id, revision_id, record_id, dataset_version_id, revision_number,
  event_type, actor_external_id, occurred_at
)
SELECT 'publication-history.${label}.superseded.' || publication.canonical_id,
       publication.canonical_id, publication.revision_id, publication.record_id,
       publication.dataset_version_id, publication.revision_number,
       'superseded', ${owner}, CURRENT_TIMESTAMP
FROM canonical_publications publication
JOIN ${m}_eligible eligible ON eligible.canonical_id = publication.canonical_id
WHERE publication.publication_status = 'published';

UPDATE canonical_dataset_versions
SET publication_status = 'superseded'
WHERE publication_status = 'published'
  AND EXISTS (SELECT 1 FROM ${m}_eligible);

-- The dataset is only called verified if every record in it is. The hadith 0022 published are not.
INSERT INTO canonical_dataset_versions (
  id, version_label, publication_status, verification_status, record_count,
  canonical_hash, published_by_external_id, published_at
)
SELECT '${dataset}',
       'Hisn dua text ${label === 'hisn-dua-text' ? '' : `(${label}) `}${date}',
       'published',
       CASE WHEN EXISTS (
         SELECT 1 FROM canonical_publications publication
         JOIN editorial_record_state state ON state.canonical_id = publication.canonical_id
         WHERE publication.publication_status = 'published'
           AND (state.verified_at IS NULL OR state.workflow_state NOT IN ('approved', 'published'))
       ) THEN 'pending' ELSE 'verified' END,
       (SELECT COUNT(*) FROM canonical_publications WHERE publication_status = 'published'),
       '${label}-${duasHash.slice(0, 16)}',
       ${owner}, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM ${m}_eligible);

UPDATE canonical_publications
SET revision_id = (
      SELECT eligible.new_revision_id FROM ${m}_eligible eligible
      WHERE eligible.canonical_id = canonical_publications.canonical_id
    ),
    record_id = (
      SELECT eligible.record_id FROM ${m}_eligible eligible
      WHERE eligible.canonical_id = canonical_publications.canonical_id
    ),
    revision_number = (
      SELECT eligible.new_revision_number FROM ${m}_eligible eligible
      WHERE eligible.canonical_id = canonical_publications.canonical_id
    ),
    published_by_external_id = ${owner},
    published_at = CURRENT_TIMESTAMP,
    superseded_at = NULL
WHERE canonical_id IN (SELECT canonical_id FROM ${m}_eligible);

UPDATE canonical_publications
SET dataset_version_id = '${dataset}'
WHERE publication_status = 'published'
  AND EXISTS (SELECT 1 FROM canonical_dataset_versions WHERE id = '${dataset}');

INSERT INTO canonical_publication_history (
  id, canonical_id, revision_id, record_id, dataset_version_id, revision_number,
  event_type, actor_external_id, occurred_at
)
SELECT 'publication-history.${label}.published.' || publication.canonical_id,
       publication.canonical_id, publication.revision_id, publication.record_id,
       publication.dataset_version_id, publication.revision_number,
       'published', ${owner}, CURRENT_TIMESTAMP
FROM canonical_publications publication
JOIN ${m}_eligible eligible ON eligible.canonical_id = publication.canonical_id;

INSERT INTO canonical_dataset_items (dataset_version_id, canonical_id, revision_id)
SELECT '${dataset}', canonical_id, revision_id
FROM canonical_publications
WHERE publication_status = 'published'
  AND EXISTS (SELECT 1 FROM canonical_dataset_versions WHERE id = '${dataset}');

-- 'ready' with nothing indexed: the API that is still running skips it, and the one this release deploys
-- a minute later, which knows how to embed the new pieces, sees that it is not (indexNextPendingBatch).
INSERT INTO rag_index_state (dataset_version_id, expected_count, indexed_count, status, updated_at)
SELECT id, record_count, 0, 'ready', CURRENT_TIMESTAMP
FROM canonical_dataset_versions
WHERE id = '${dataset}';

-- 4. Lexical search: every published dua from its published revision, with the chapter's aliases, as
--    0020 built it.
DELETE FROM canonical_search_fts WHERE content_type = 'dua';
INSERT INTO canonical_search_fts (
  canonical_id, revision_id, content_type, collection_slug, title, body, narrator
)
SELECT canonical.canonical_id, revision.id, canonical.content_type,
       COALESCE(collection.slug, 'hisn'),
       ${normalized('revision.title')},
       ${normalized("COALESCE(GROUP_CONCAT(segment.text, ' '), '') || ' ' || COALESCE(alias.aliases, '')")},
       COALESCE(metadata.narrator, '')
FROM canonical_publications publication
JOIN canonical_records canonical ON canonical.canonical_id = publication.canonical_id
JOIN content_revisions revision ON revision.id = publication.revision_id
LEFT JOIN revision_metadata metadata ON metadata.revision_id = revision.id
LEFT JOIN canonical_search_aliases alias ON alias.chapter_id = metadata.chapter_id
LEFT JOIN collections collection ON collection.id = metadata.collection_id
LEFT JOIN revision_parts part ON part.revision_id = revision.id
LEFT JOIN revision_segments segment ON segment.revision_part_id = part.id
WHERE canonical.content_type = 'dua'
  AND publication.publication_status = 'published'
  AND NOT EXISTS (
    SELECT 1 FROM canonical_withdrawals withdrawal
    WHERE withdrawal.canonical_id = canonical.canonical_id
  )
GROUP BY canonical.canonical_id, revision.id;

${['eligible', 'current_reference', 'role_plan', 'change_plan', 'new_reference', 'new_segment', 'expected_reference', 'expected_segment', 'record_plan'].map((name) => `DROP TABLE ${m}_${name};`).join('\n')}
`;
}

function main() {
  const options = (name) => process.argv.flatMap((value, index) => (value === `--${name}` ? [process.argv[index + 1]] : []));
  if (process.argv.includes('--queries')) {
    console.log(`-- segments\n${EXPORT_QUERIES.segments};\n\n-- references\n${EXPORT_QUERIES.references};`);
    return;
  }
  const exportsGiven = options('current');
  if (exportsGiven.length === 0) throw new Error('Give at least one --current export; --queries prints the SELECTs it needs.');
  const slug = options('slug')[0] ?? 'hisn_dua_text';
  const date = options('date')[0] ?? new Date().toISOString().slice(0, 10);
  if (!/^[a-z0-9_]+$/.test(slug) || !/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error('Bad --slug or --date.');

  const databases = exportsGiven.map((path) => currentRecords(JSON.parse(readFileSync(path, 'utf8'))));
  for (const [index, records] of databases.entries()) {
    const other = records.find((record, at) => JSON.stringify(record) !== JSON.stringify(databases[0][at]));
    if (other || records.length !== databases[0].length) {
      throw new Error(`${exportsGiven[index]} and ${exportsGiven[0]} differ${other ? `, first at ${other.id}` : ''}: one migration cannot fit both.`);
    }
  }

  const bytes = readFileSync(DUAS);
  const { entries } = JSON.parse(bytes.toString('utf8'));
  const planned = plan(databases[0], websiteReadings(entries));
  if (!planned.some((item) => item.revise)) {
    console.log('Nothing to do: these records already hold the text of duas.json.');
    return;
  }

  const migrations = resolve(API, 'migrations');
  const drafts = resolve(API, 'drafts');
  const files = readdirSync(migrations).filter((name) => /^\d{4}_.*\.sql$/.test(name));
  const ours = files.find((name) => name.slice(5) === `${slug}.sql`);
  const number = ours?.slice(0, 4) ?? String(Math.max(...files.map((name) => Number(name.slice(0, 4)))) + 1).padStart(4, '0');
  const file = `${number}_${slug}.sql`;
  if (ours && onDev(`apps/api/migrations/${ours}`)) {
    throw new Error(`${ours} is already on dev, so the test database has run it. Export again and give a new --slug.`);
  }

  const text = buildMigration(planned, { number, slug, date, approved: APPROVED, duasHash: textHash(entries) });
  const longest = Math.max(...text.split(/;\n/).map((statement) => Buffer.byteLength(statement)));
  if (longest > 100_000) throw new Error(`A statement is ${longest} bytes; D1 allows 100,000.`);

  for (const folder of [drafts, migrations]) {
    if (existsSync(folder)) for (const name of readdirSync(folder)) if (name.slice(5) === `${slug}.sql`) rmSync(resolve(folder, name));
  }
  const target = APPROVED ? migrations : drafts;
  mkdirSync(target, { recursive: true });
  writeFileSync(resolve(target, file), text);

  const revised = planned.filter((item) => item.revise);
  const count = (field) => planned.filter((item) => item.changes.some((change) => change.field === field)).length;
  console.log(`${APPROVED ? 'migrations' : 'drafts'}/${file}: ${revised.length} of ${planned.length} readings revised, ${Buffer.byteLength(text)} bytes, longest statement ${longest}.`);
  for (const field of ['part.1.arabic', 'part.1.transliteration', 'part.1.translation', 'part.1.comment', 'part.1.order', 'title', 'reference.primary', 'reading_role']) {
    console.log(`  ${field}: ${count(field)}`);
  }
  if (!APPROVED) console.log('Draft only: the owner has not approved this text. No deployment reads drafts/.');
}

function onDev(path) {
  try {
    execFileSync('git', ['cat-file', '-e', `origin/dev:${path}`], { cwd: REPO, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
