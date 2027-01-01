// Stops a release when the duas in the database are not the duas of pwa-website/data/duas.json.
//
//   node apps/api/tools/compare-duas.mjs                        before anything is deployed: was the newest
//                                                               text migration made from this duas.json?
//   node apps/api/tools/compare-duas.mjs --database test        after the migrations: every reading in D1
//   node apps/api/tools/compare-duas.mjs --database production
//   node apps/api/tools/compare-duas.mjs --export rows.json     the same, on a saved export
//   node apps/api/tools/compare-duas.mjs --api https://...      after the deploy: what the public API answers
//
// Compared for each of the readings, letter for letter: title, role, Arabic, pronunciation, translation,
// every context, heading, count, note, reward and link with its Arabic, label and number, their order, and
// the source. The app and the PDFs read duas.json; the API, MCP and Ask read the database.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXPORT_QUERIES, currentRecords, textHash, websiteReadings } from './build-dua-text-migration.mjs';

const API = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(API, '../..');

const FIELDS = ['kind', 'text', 'piece', 'label', 'times', 'link'];
const shape = (segment) => JSON.stringify(FIELDS.map((field) => segment[field] ?? null));

function compareSegments(served, wanted) {
  const problems = [];
  for (let at = 0; at < Math.max(served.length, wanted.length); at += 1) {
    if (!served[at]) problems.push(`is missing its ${wanted[at].piece ?? wanted[at].kind}: ${wanted[at].text.slice(0, 60)}`);
    else if (!wanted[at]) problems.push(`has a ${served[at].piece ?? served[at].kind} duas.json has not: ${served[at].text.slice(0, 60)}`);
    else if (shape(served[at]) !== shape(wanted[at])) {
      problems.push(`piece ${at + 1} is ${shape(served[at]).slice(0, 160)} and not ${shape(wanted[at]).slice(0, 160)}`);
    }
  }
  return problems;
}

/** Every difference between the records of a database (currentRecords) and duas.json, one line each. */
export function compareRecords(records, entries) {
  const readings = websiteReadings(entries);
  if (records.length !== readings.length) return [`The database has ${records.length} readings and duas.json ${readings.length}.`];
  return records.flatMap((record, index) => {
    const reading = readings[index];
    const problems = compareSegments(record.segments, reading.segments);
    if (record.sequence !== index + 1) problems.push(`is reading ${record.sequence} and not ${index + 1}`);
    if (record.chapterId !== reading.chapterId) problems.push(`is in ${record.chapterId} and not ${reading.chapterId}`);
    if (record.title !== reading.title) problems.push(`is called "${record.title}" and not "${reading.title}"`);
    if (record.role !== reading.role) problems.push(`is a ${record.role} and not a ${reading.role}`);
    const source = record.references.find((item) => item.type === 'primary')?.locator;
    if (source !== reading.reference) problems.push(`has the source "${source}" and not "${reading.reference}"`);
    return problems.map((problem) => `${record.id} (${reading.chapterId.match(/c(\d+)/)[1]}) ${problem}`);
  });
}

/** One dua as the public API answers it, against its reading. */
export function compareResponse(dua, reading) {
  const problems = compareSegments(dua.parts.flat(), reading.segments);
  if (dua.title !== reading.title) problems.push(`is called "${dua.title}" and not "${reading.title}"`);
  return problems;
}

/** The newest migration that carried dua text, and the text it was made from. */
export function newestTextMigration() {
  const folder = resolve(API, 'migrations');
  const file = readdirSync(folder).filter((name) => /^\d{4}_hisn_dua_text(_\w+)?\.sql$/.test(name)).sort().at(-1);
  return file && { file, hash: readFileSync(resolve(folder, file), 'utf8').slice(0, 2_000).match(/\(text ([0-9a-f]{64})\)/)?.[1] };
}

function queryDatabase(environment) {
  const ask = (sql) => JSON.parse(execFileSync('npx', [
    'wrangler', 'd1', 'execute', `fortress-platform-${environment}`, '--remote', '--env', environment, '--json', '--command', sql.replace(/\s+/g, ' '),
  ], { cwd: API, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  return { segments: ask(EXPORT_QUERIES.segments), references: ask(EXPORT_QUERIES.references) };
}

async function askApi(origin, entries) {
  const readings = websiteReadings(entries);
  const problems = [];
  const get = async (path) => {
    const response = await fetch(`${origin}${path}`);
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.json();
  };
  const summaries = [];
  for (let cursor = ''; cursor !== undefined;) {
    const page = await get(`/v1/duas?limit=100${cursor && `&cursor=${encodeURIComponent(cursor)}`}`);
    summaries.push(...page.data);
    cursor = page.pagination.nextCursor ?? undefined;
  }
  summaries.sort((a, b) => a.sequence - b.sequence);
  if (summaries.length !== readings.length) problems.push(`The API lists ${summaries.length} readings and duas.json has ${readings.length}.`);
  for (let start = 0; start < summaries.length; start += 10) {
    const some = summaries.slice(start, start + 10);
    const duas = await Promise.all(some.map((summary) => get(`/v1/duas/${summary.id}`).then((answer) => answer.data)));
    duas.forEach((dua, offset) => problems.push(...compareResponse(dua, readings[start + offset]).map((problem) => `${dua.id} ${problem}`)));
  }
  return problems;
}

async function main() {
  const option = (name) => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? undefined : process.argv[at + 1]; };
  const { entries } = JSON.parse(readFileSync(resolve(REPO, 'pwa-website/data/duas.json'), 'utf8'));
  let problems;
  if (option('database') || option('export')) {
    const rows = option('export') ? JSON.parse(readFileSync(option('export'), 'utf8')) : queryDatabase(option('database'));
    problems = compareRecords(currentRecords(rows), entries);
  } else if (option('api')) {
    // A new version reaches the edge within moments of its deploy, not at once.
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      problems = await askApi(option('api').replace(/\/$/, ''), entries).catch((error) => [String(error)]);
      if (!problems.length || attempt === 3) break;
      await new Promise((done) => { setTimeout(done, 15_000); });
    }
  } else {
    const newest = newestTextMigration();
    problems = newest?.hash === textHash(entries) ? [] : [
      `duas.json changed after ${newest?.file ?? 'no migration'}: the API, MCP and Ask would answer with other words than the app. Make the next migration with tools/build-dua-text-migration.mjs (docs/dua-data.md).`,
    ];
  }
  if (problems.length) {
    console.error(problems.slice(0, 40).join('\n'));
    console.error(`${problems.length} difference(s) between duas.json and ${option('database') ?? option('api') ?? 'the migrations'}.`);
    process.exit(1);
  }
  console.log(`All ${websiteReadings(entries).length} readings are the same as in duas.json.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main();
