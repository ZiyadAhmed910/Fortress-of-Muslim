import Database from 'better-sqlite3';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { indexNextPendingBatch } from '../src/rag';
import { D1ContentRepository } from '../src/repositories/d1-content-repository';
// @ts-expect-error -- a plain .mjs tool, without type declarations.
import { textHash, websiteReadings } from '../tools/build-dua-text-migration.mjs';
// @ts-expect-error -- a plain .mjs tool, without type declarations.
import { compareRecords, compareResponse, newestTextMigration } from '../tools/compare-duas.mjs';

// The migration that brings the canonical duas to the website's text rewrites most of the published
// Hisn corpus, so it runs here against the real migration chain. The records it is run on are seeded
// from its own list of what it expects to find, which was exported from the live databases.
// It is a draft until the owner approves the text; see tools/build-dua-text-migration.mjs.
const API = resolve(__dirname, '..');
const NAME = /^\d{4}_hisn_dua_text\.sql$/;
const find = (folder: string) => {
  const path = resolve(API, folder);
  const file = existsSync(path) ? readdirSync(path).find((name) => NAME.test(name)) : undefined;
  return file ? { folder, file, text: readFileSync(resolve(path, file), 'utf8') } : undefined;
};
const migration = (find('migrations') ?? find('drafts'))!;
const number = migration.file.slice(0, 4);
const working = `_m${number}`;

const SEED_BEFORE_0006 = `
  INSERT INTO dataset_versions (
    id, source_name, source_version, publication_status, verification_status,
    record_count, content_hash, imported_at
  ) VALUES (
    'dataset.candidate.overlap', 'Candidate overlap test', '1',
    'deprecated', 'pending', 0, 'overlap-hash', '2026-07-22T00:00:00.000Z'
  );
`;

type Segment = { kind: string; text: string; piece?: string; label?: string; times?: number; link?: string };
type Reference = { type: string; locator: string };
type Expected = { id: string; revision: string; published: string; state: string; title: string; segments: Segment[]; references: Reference[] };

/** What the migration expects to find, read by running its plan (everything before step 1) alone. */
function expectedRecords(): Expected[] {
  const scratch = new Database(':memory:');
  scratch.exec(`
    CREATE TABLE canonical_records (canonical_id TEXT, content_type TEXT, current_revision_id TEXT);
    CREATE TABLE canonical_references (canonical_id TEXT, revision_id TEXT, reference_type TEXT, locator TEXT,
      verification_status TEXT, verified_by_external_id TEXT, verified_at TEXT);
  `);
  scratch.exec(migration.text.slice(0, migration.text.indexOf('-- 1. Which records to revise.')));
  return (scratch.prepare(`
    SELECT canonical_id AS id, expected_revision_id AS revision, expected_published_revision_id AS published,
           expected_state AS state, expected_title AS title
    FROM ${working}_record_plan ORDER BY canonical_id
  `).all() as Expected[]).map((record) => ({
    ...record,
    segments: scratch.prepare(`SELECT kind, text FROM ${working}_expected_segment WHERE canonical_id = ? ORDER BY position`).all(record.id) as Segment[],
    references: scratch.prepare(`SELECT reference_type AS type, locator FROM ${working}_expected_reference WHERE canonical_id = ? ORDER BY reference_type`).all(record.id) as Reference[],
  }));
}

/** 075a is reading 75, so every later reading is one further on than its book number. */
const sequenceOf = (id: string) => (id === 'dua.hisn.075a' ? 75 : Number(id.slice(-3)) + (Number(id.slice(-3)) >= 75 ? 1 : 0));

const { entries } = JSON.parse(readFileSync(resolve(API, '../../pwa-website/data/duas.json'), 'utf8'));
type Reading = { chapterId: string; title: string; role: string; reference: string; segments: Array<Segment & { language: string; script: string }> };
const readings = websiteReadings(entries) as Reading[];
const duasHash = textHash(entries) as string;

const records = expectedRecords();
// Two that no longer hold what was exported: one with other text, one with a newer revision.
const [DRIFTED, EDITED_SINCE] = records.filter((record) => record.state === 'published').slice(-2).map((record) => record.id) as [string, string];

function addRevision(db: Database.Database, record: Expected, revision: string, revisionNumber: number, segments: Segment[]) {
  const sequence = sequenceOf(record.id);
  const chapter = readings[sequence - 1]!.chapterId;
  db.prepare(`INSERT INTO content_revisions (id, canonical_id, record_id, revision_number, legacy_id, sequence, title, created_by_external_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'importer')`).run(revision, record.id, `record.${record.id}`, revisionNumber, record.id.replace('dua.hisn.', 'dua-'), sequence, record.title);
  db.prepare('INSERT INTO revision_parts (id, revision_id, position) VALUES (?, ?, 1)').run(`${revision}.part.1`, revision);
  segments.forEach(({ kind, text }, index) => {
    const [language, script] = kind === 'arabic' ? ['ar', 'Arab'] : kind === 'transliteration' ? ['ar-Latn', 'Latn'] : ['en', 'Latn'];
    db.prepare('INSERT INTO revision_segments (id, revision_part_id, position, kind, language_code, script_code, text) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(`${revision}.part.1.segment.${index + 1}`, `${revision}.part.1`, index + 1, kind, language, script, text);
  });
  db.prepare("INSERT INTO revision_metadata (revision_id, collection_id, book_id, chapter_id, display_number) VALUES (?, 'collection.sunnah.hisn', 'book.sunnah.hisn.1', ?, ?)")
    .run(revision, chapter, record.id.replace('dua.hisn.', ''));
  record.references.forEach((reference, index) => {
    db.prepare(`INSERT INTO canonical_references (id, canonical_id, revision_id, reference_type, locator, verification_status, verified_by_external_id, verified_at)
      VALUES (?, ?, ?, ?, ?, 'verified', 'reviewer', '2026-07-23 00:00:00')`).run(`${revision}.reference.${index + 1}`, record.id, revision, reference.type, reference.locator);
  });
}

function seed(db: Database.Database) {
  db.exec(`
    INSERT OR IGNORE INTO collections (id, slug, content_type, title, default_language_code, verification_status)
      VALUES ('collection.sunnah.hisn', 'hisn', 'dua', 'Hisn al-Muslim', 'en', 'verified');
    INSERT OR IGNORE INTO books (id, collection_id, book_number, title, position)
      VALUES ('book.sunnah.hisn.1', 'collection.sunnah.hisn', '1', 'Hisn al-Muslim', 1);
  `);
  const dataset = (db.prepare("SELECT id FROM canonical_dataset_versions WHERE publication_status = 'published'").get() as { id: string }).id;
  for (const record of records) {
    const chapter = readings[sequenceOf(record.id) - 1]!.chapterId;
    const position = Number(/chapter\.c(\d+)\./.exec(chapter)![1]);
    db.prepare("INSERT OR IGNORE INTO chapters (id, book_id, chapter_number, title, position) VALUES (?, 'book.sunnah.hisn.1', ?, ?, ?)").run(chapter, String(position), record.title, position);
    db.prepare(`INSERT INTO content_records (id, dataset_id, content_type, sequence, title, verification_status, created_at, updated_at)
      VALUES (?, 'dataset.fortress.editorial.manual', 'dua', ?, ?, 'verified', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`).run(`record.${record.id}`, sequenceOf(record.id), record.title);
    db.prepare("INSERT OR IGNORE INTO canonical_records (canonical_id, content_type) VALUES (?, 'dua')").run(record.id);
    const segments = record.id === DRIFTED
      ? record.segments.map((segment) => ({ ...segment, text: `${segment.text} (edited here)` }))
      : record.segments;
    // A record approved but not yet published has two revisions: the one that is out and the current one.
    for (const revision of new Set([record.published, record.revision])) {
      if (!db.prepare('SELECT 1 FROM content_revisions WHERE id = ?').get(revision)) {
        addRevision(db, record, revision, Number(revision.split('.').at(-1)), segments);
      }
    }
    db.prepare('UPDATE canonical_records SET current_revision_id = ? WHERE canonical_id = ?').run(record.revision, record.id);
    db.prepare(`INSERT OR REPLACE INTO editorial_record_state (canonical_id, revision_id, workflow_state, verified_by_external_id, verified_at)
      VALUES (?, ?, ?, 'reviewer', '2026-07-23 00:00:00')`).run(record.id, record.revision, record.state);
    db.prepare(`INSERT OR REPLACE INTO canonical_publications (canonical_id, revision_id, record_id, dataset_version_id, revision_number, publication_status, published_by_external_id, published_at)
      VALUES (?, ?, ?, ?, ?, 'published', 'reviewer', '2026-07-23 00:00:00')`).run(record.id, record.published, `record.${record.id}`, dataset, Number(record.published.split('.').at(-1)));
    db.prepare("INSERT OR REPLACE INTO canonical_reading_roles (canonical_id, reading_role) VALUES (?, 'supplication')").run(record.id);
  }
  // Someone revised this one in the Admin Console after the export.
  const edited = records.find((record) => record.id === EDITED_SINCE)!;
  const next = `revision.${edited.id}.9`;
  addRevision(db, edited, next, 9, edited.segments);
  db.prepare('UPDATE canonical_records SET current_revision_id = ? WHERE canonical_id = ?').run(next, edited.id);
  db.prepare('UPDATE editorial_record_state SET revision_id = ? WHERE canonical_id = ?').run(next, edited.id);
}

function databaseBefore() {
  const database = new Database(':memory:');
  database.exec('PRAGMA foreign_keys = ON;');
  const folder = resolve(API, 'migrations');
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.sql')).sort()) {
    if (file.slice(0, 4) >= number) break;
    if (file === '0006_canonical_editorial.sql') database.exec(SEED_BEFORE_0006);
    database.exec(readFileSync(resolve(folder, file), 'utf8'));
  }
  seed(database);
  return database;
}

const fingerprint = (db: Database.Database) => new Map((db.prepare(`
  SELECT revision.id, revision.title || char(10) || COALESCE(group_concat(segment.id || '|' || segment.kind || '|' || segment.text, char(10)), '') AS body
  FROM content_revisions revision
  LEFT JOIN revision_parts part ON part.revision_id = revision.id
  LEFT JOIN revision_segments segment ON segment.revision_part_id = part.id
  GROUP BY revision.id
`).all() as Array<{ id: string; body: string }>).map((row) => [row.id, row.body]));

const isRevised = (record: Expected) => record.id !== DRIFTED && record.id !== EDITED_SINCE;
let db: Database.Database;
let before: Map<string, string>;
let repository: D1ContentRepository;

beforeAll(() => {
  db = databaseBefore();
  before = fingerprint(db);
  // CR LF: what a Windows checkout with core.autocrlf hands to `wrangler d1 migrations apply`.
  db.exec(migration.text.replace(/\r?\n/g, '\r\n'));
  repository = new D1ContentRepository(d1(db));
});

// What a release is stopped for: somebody changed duas.json and not the database, or the other way round.
describe('duas.json and the database', () => {
  it.skipIf(migration.folder === 'drafts')('hold the same text: the newest migration was made from this duas.json', () => {
    expect(newestTextMigration()?.hash, 'run tools/build-dua-text-migration.mjs, see docs/dua-data.md').toBe(duasHash);
  });

  it('are compared piece by piece, and one changed letter shows', () => {
    const served = readings.map((reading, index) => ({
      id: `dua.hisn.${index + 1}`, sequence: index + 1, title: reading.title, chapterId: reading.chapterId, role: reading.role,
      segments: reading.segments.map((segment) => ({ ...segment })), references: [{ type: 'primary', locator: reading.reference }],
    }));
    expect(compareRecords(served, entries)).toEqual([]);
    for (const change of [
      () => { served[4]!.segments[0]!.text += 'x'; },
      () => { const count = served.flatMap((record) => record.segments as Segment[]).find((segment) => segment.times)!; count.times = 99; },
      () => { served[9]!.title += '.'; },
      () => { served[11]!.references[0]!.locator = 'elsewhere'; },
      () => { served[20]!.segments.pop(); },
    ]) {
      const before = compareRecords(served, entries).length;
      change();
      expect(compareRecords(served, entries).length).toBeGreaterThan(before);
    }
  });
});

describe('the dua text migration', () => {
  it('is only in migrations/ once it no longer calls itself a draft', () => {
    expect(migration.text.startsWith('-- DRAFT, NOT APPROVED')).toBe(migration.folder === 'drafts');
  });

  it('keeps every statement under what D1 accepts', () => {
    const longest = Math.max(...migration.text.split(/;\r?\n/).map((statement) => Buffer.byteLength(statement)));
    expect(longest).toBeLessThan(100_000);
  });

  // duas.json moves on after a migration has been applied, so this holds only for the text it was built from.
  it.skipIf(!migration.text.includes(duasHash))('serves the website\'s text, letter for letter', async () => {
    for (const record of records.filter(isRevised)) {
      const reading = readings[sequenceOf(record.id) - 1]!;
      const dua = (await repository.getPublishedDua(record.id))!;
      expect(dua.title, record.id).toBe(reading.title);
      expect(compareResponse(dua, reading), record.id).toEqual([]);
      const evidence = (await repository.getDuaEvidence(record.id))!;
      expect(evidence.references.find((reference) => reference.referenceType === 'primary')?.locator, record.id).toBe(reading.reference);
      expect(evidence.corrections.length, record.id).toBeGreaterThan(0);
    }
  });

  it('gives every new revision the next number and never touches an old one', () => {
    const after = fingerprint(db);
    for (const [id, body] of before) expect(after.get(id), id).toBe(body);
    expect(after.size - before.size).toBe(records.filter(isRevised).length);
    for (const record of records.filter(isRevised)) {
      const row = db.prepare(`SELECT revision.revision_number AS n, revision.supersedes_revision_id AS supersedes
        FROM canonical_records canonical JOIN content_revisions revision ON revision.id = canonical.current_revision_id
        WHERE canonical.canonical_id = ?`).get(record.id);
      expect(row, record.id).toEqual({ n: Number(record.revision.split('.').at(-1)) + 1, supersedes: record.revision });
    }
  });

  it('leaves a record alone when its text or its revision is not what was exported', () => {
    const current = (id: string) => (db.prepare('SELECT current_revision_id AS id FROM canonical_records WHERE canonical_id = ?').get(id) as { id: string }).id;
    expect(current(DRIFTED)).toBe(records.find((record) => record.id === DRIFTED)!.revision);
    expect(current(EDITED_SINCE)).toBe(`revision.${EDITED_SINCE}.9`);
  });

  it('raises no verification: a new revision keeps the status, the verifier and the date of the old one', () => {
    for (const record of records.filter(isRevised)) {
      expect(db.prepare('SELECT workflow_state AS state, verified_by_external_id AS by, verified_at AS at FROM editorial_record_state WHERE canonical_id = ?').get(record.id), record.id)
        .toEqual({ state: 'published', by: 'reviewer', at: '2026-07-23 00:00:00' });
    }
    expect(migration.text).not.toContain('INSERT INTO review_decisions');
  });

  it('publishes a complete new dataset, which only the API of the same release starts to embed', () => {
    const current = db.prepare("SELECT id, record_count AS count FROM canonical_dataset_versions WHERE publication_status = 'published'").all() as Array<{ id: string; count: number }>;
    expect(current).toHaveLength(1);
    const items = db.prepare('SELECT COUNT(*) AS n FROM canonical_dataset_items WHERE dataset_version_id = ?').get(current[0]!.id);
    expect(items).toEqual({ n: current[0]!.count });
    expect(db.prepare('SELECT status, indexed_count AS indexed, expected_count AS expected FROM rag_index_state WHERE dataset_version_id = ?').get(current[0]!.id))
      .toEqual({ status: 'ready', indexed: 0, expected: current[0]!.count });
  });

  it('finds a reading by its new words, in Arabic without vowel marks and by its chapter\'s aliases', async () => {
    const rows = db.prepare("SELECT canonical_id AS id, revision_id AS revision FROM canonical_search_fts WHERE content_type = 'dua'").all() as Array<{ id: string; revision: string }>;
    for (const row of rows) {
      expect(db.prepare('SELECT revision_id AS revision FROM canonical_publications WHERE canonical_id = ?').get(row.id), row.id).toEqual({ revision: row.revision });
    }
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    const found = async (query: string) => (await repository.searchForRag(query, 20)).map((match) => match.id);
    expect(await found('اعوذ بالله من الشيطان الرجيم')).toContain('dua.hisn.141');
    expect(await found('toilet')).toContain('dua.hisn.010');
  });

  it('embeds what surrounds a dua as well as its meaning, in English and once', async () => {
    const texts = new Map<string, string>();
    let sent: string[] = [];
    const env = {
      CONTENT_DB: d1(db),
      AI: { run: async (_model: string, input: { text: string[] }) => { sent.push(...input.text); return { data: input.text.map(() => [0]) }; } },
      VECTOR_INDEX: { upsert: async (items: Array<{ id: string }>) => { items.forEach((item, index) => texts.set(item.id, sent[index]!)); sent = []; } },
    } as never;
    let ticks = 0;
    while (!('skipped' in await indexNextPendingBatch(env))) ticks += 1; // one cron tick each
    expect(ticks).toBeGreaterThan(0);
    const comments = (id: string, script: string) => (db.prepare(`
      SELECT segment.text FROM canonical_records canonical
      JOIN revision_parts part ON part.revision_id = canonical.current_revision_id
      JOIN revision_segments segment ON segment.revision_part_id = part.id
      WHERE canonical.canonical_id = ? AND segment.kind = 'comment' AND segment.script_code = ?
    `).all(id, script) as Array<{ text: string }>).map((row) => row.text);
    const text = texts.get('dua.hisn.141')!;
    const english = comments('dua.hisn.141', 'Latn');
    expect(english.length).toBeGreaterThan(0);
    for (const comment of english) expect(text.split(comment)).toHaveLength(2);
    const narrated = records.filter(isRevised).find((record) => comments(record.id, 'Arab').length > 0)!;
    for (const comment of comments(narrated.id, 'Arab')) expect(texts.get(narrated.id)!.split('\n')).not.toContain(comment);
  });

  it('drops its working tables', () => {
    expect(db.prepare("SELECT name FROM sqlite_master WHERE name LIKE '\\_m%' ESCAPE '\\'").all()).toEqual([]);
  });
});

function d1(database: Database.Database) {
  return {
    prepare(sql: string) {
      return new D1Statement(database.prepare(sql));
    },
  } as unknown as D1Database;
}

class D1Statement {
  constructor(
    private readonly statement: Database.Statement,
    private readonly parameters: unknown[] = [],
  ) {}

  bind(...parameters: unknown[]) {
    return new D1Statement(this.statement, parameters);
  }

  async first<T>() {
    return (this.statement.get(...this.parameters) as T | undefined) ?? null;
  }

  async all<T>() {
    return { results: this.statement.all(...this.parameters) as T[] };
  }

  async run() {
    this.statement.run(...this.parameters);
    return { success: true };
  }
}
