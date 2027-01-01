import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';
import { newToken } from './keys';

// What all teachers' shelves have in common: how much they may write in a day, the codes that open a
// shelf on another device, and the reports about shared quizzes. One object for the whole site.
//
// The free plan lets every Durable Object of the account together write 100,000 rows a day, and past
// that no lesson could start until midnight UTC. The quizzes get a fifth of it and then wait.

export const DAILY = { writes: 20_000, shelves: 300 };
// A whole school shares one address. Nobody needs a quarter of the day's budget, though.
export const FROM_ONE_PLACE = { writes: 5000, shelves: 60 };
const SHELVES_AT_ONCE = 20;
const WINDOW_MS = 10 * 60_000;
const CODE_MS = 10 * 60_000;
// With 400,000 codes, so few wrong ones from everywhere together find nothing.
const WRONG_HERE = 15;
const WRONG_ANYWHERE = 100;
const REPORTS_HERE = 10;
/** From this many different places, a report pauses the share link until somebody has looked. */
export const PAUSE_AT = 3;
const REPORTS_KEPT = 2000;
const REPORTS_ASIDE = 300;
const REPORT_DAYS = 180;

const WORDS = `apple amber autumn bamboo basket berry bridge bright butter candle canyon carpet castle cedar cherry circle
  clover cocoa copper coral cotton desert eagle earth falcon feather field flower forest garden ginger grape harbor
  honey island jasmine kettle ladder lantern lemon lily maple marble meadow melon mint mirror morning mountain`.split(/\s+/);

export const REASONS = ['rude', 'wrong', 'child', 'other'];
export interface Report { share: string; title: string; n: number; reasons: Record<string, number>; first: number; last: number }

const today = () => Math.floor(Date.now() / 86_400_000);

export class Desk extends DurableObject<Env> {
  /** Counts for one place, for ten minutes and in memory only. */
  private counts = new Map<string, { n: number; until: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const { sql } = ctx.storage;
    sql.exec('CREATE TABLE IF NOT EXISTS days (day INTEGER PRIMARY KEY, writes INTEGER NOT NULL, shelves INTEGER NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS places (who TEXT PRIMARY KEY, writes INTEGER NOT NULL, shelves INTEGER NOT NULL) WITHOUT ROWID');
    sql.exec('CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, shelf TEXT NOT NULL, key TEXT NOT NULL, until INTEGER NOT NULL) WITHOUT ROWID');
    sql.exec('CREATE TABLE IF NOT EXISTS reports (share TEXT, who TEXT, title TEXT NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (share, who)) WITHOUT ROWID');
    sql.exec('CREATE TABLE IF NOT EXISTS secret (one INTEGER PRIMARY KEY CHECK (one = 1), text TEXT NOT NULL)');
  }

  private count(what: string, add = 1): number {
    const now = Date.now();
    let one = this.counts.get(what);
    if (!one || one.until < now) {
      if (this.counts.size > 5000) for (const [name, old] of this.counts) if (old.until < now) this.counts.delete(name);
      this.counts.set(what, (one = { n: 0, until: now + WINDOW_MS }));
    }
    return one.n += add;
  }

  // ---------------------------------------------------------------- the day's budget

  /**
   * Whether this many more rows may be written today, by everyone and from this address. What is granted
   * counts as written. The address is kept scrambled, until the next day.
   */
  async take(writes: number, shelves: number, address: string): Promise<boolean> {
    const { sql } = this.ctx.storage;
    const who = await this.scramble('day', address);
    const day = sql.exec<{ writes: number; shelves: number }>('SELECT writes, shelves FROM days WHERE day = ?', today()).toArray()[0];
    if ((day?.writes ?? 0) + writes > DAILY.writes || (day?.shelves ?? 0) + shelves > DAILY.shelves) return false;
    const place = day && sql.exec<{ writes: number; shelves: number }>('SELECT writes, shelves FROM places WHERE who = ?', who).toArray()[0];
    if ((place?.writes ?? 0) + writes > FROM_ONE_PLACE.writes || (place?.shelves ?? 0) + shelves > FROM_ONE_PLACE.shelves) return false;
    if (!day) {
      sql.exec('DELETE FROM days');
      sql.exec('DELETE FROM places');
    }
    const more = 'writes = writes + excluded.writes, shelves = shelves + excluded.shelves';
    sql.exec(`INSERT INTO places (who, writes, shelves) VALUES (?, ?, ?) ON CONFLICT (who) DO UPDATE SET ${more}`, who, writes, shelves);
    sql.exec(`INSERT INTO days (day, writes, shelves) VALUES (?, ?, ?) ON CONFLICT (day) DO UPDATE SET ${more}`, today(), writes + 2, shelves);
    return true;
  }

  /** Whether somebody at this address may have a new shelf. */
  async welcome(address: string): Promise<'slow' | 'full' | null> {
    if (this.count(`new ${address}`) > SHELVES_AT_ONCE) return 'slow';
    return (await this.take(8, 1, address)) ? null : 'full';
  }

  // ---------------------------------------------------------------- opening a shelf on another device

  /**
   * A code that stands for a private link for ten minutes, once. The key is here for just that long:
   * it is the one time the server knows it.
   */
  async lend(shelf: string, key: string, address: string): Promise<{ code: string; until: number } | 'slow' | 'full'> {
    if (this.count(`lend ${shelf}`) > 10) return 'slow';
    if (!(await this.take(4, 0, address))) return 'full';
    const { sql } = this.ctx.storage;
    const until = Date.now() + CODE_MS;
    sql.exec('DELETE FROM codes WHERE until < ? OR shelf = ?', Date.now(), shelf);
    for (;;) {
      const [a, b] = crypto.getRandomValues(new Uint32Array(2)) as unknown as [number, number];
      const code = `${WORDS[a % WORDS.length]} ${String(b % 10_000).padStart(4, '0')}`;
      if (sql.exec('INSERT INTO codes (code, shelf, key, until) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', code, shelf, key, until).rowsWritten === 0) continue;
      if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(until + 1000);
      return { code, until };
    }
  }

  claim(code: string, address: string): { shelf: string; key: string } | 'gone' | 'slow' {
    if (this.count(`wrong ${address}`, 0) >= WRONG_HERE || this.count('wrong', 0) >= WRONG_ANYWHERE) return 'slow';
    const { sql } = this.ctx.storage;
    const found = sql.exec<{ shelf: string; key: string }>('SELECT shelf, key FROM codes WHERE code = ? AND until >= ?', code, Date.now()).toArray()[0];
    if (!found) {
      this.count(`wrong ${address}`);
      this.count('wrong');
      return 'gone';
    }
    sql.exec('DELETE FROM codes WHERE code = ?', code);
    return found;
  }

  /** A replaced key must not come out of a code that was made before. */
  drop(shelf: string): void {
    if (this.ctx.storage.sql.exec('SELECT 1 FROM codes WHERE shelf = ?', shelf).toArray().length) this.ctx.storage.sql.exec('DELETE FROM codes WHERE shelf = ?', shelf);
  }

  override async alarm(): Promise<void> {
    const { sql } = this.ctx.storage;
    sql.exec('DELETE FROM codes WHERE until < ?', Date.now());
    const next = sql.exec<{ at: number | null }>('SELECT MIN(until) AS at FROM codes').one().at;
    if (next) await this.ctx.storage.setAlarm(next + 1000);
  }

  // ---------------------------------------------------------------- reports

  /** Writes a report down. True when enough different places have made one that the quiz should pause. */
  async report(share: string, title: string, reason: string, address: string): Promise<boolean | 'slow'> {
    const { sql } = this.ctx.storage;
    const who = await this.scramble(share, address);
    if (sql.exec('SELECT 1 FROM reports WHERE share = ? AND who = ?', share, who).toArray().length) return false;
    if (this.count(`report ${address}`) > REPORTS_HERE) return 'slow';
    // Also on a day when the teachers' budget is used up, or a bad quiz could not be stopped: some are kept aside.
    if (!(await this.take(2, 0, address)) && sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM reports WHERE at >= ?', today() * 86_400_000).one().n >= REPORTS_ASIDE) return 'slow';
    sql.exec('DELETE FROM reports WHERE at < ?', Date.now() - REPORT_DAYS * 86_400_000);
    if (sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM reports').one().n >= REPORTS_KEPT) return 'slow';
    sql.exec('INSERT INTO reports (share, who, title, reason, at, seen) VALUES (?, ?, ?, ?, ?, 0)', share, who, title, REASONS.includes(reason) ? reason : 'other', Date.now());
    return sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM reports WHERE share = ? AND seen = 0', share).one().n >= PAUSE_AT;
  }

  /** Tells one address from another, for one purpose, without saying what either is. */
  private async scramble(what: string, address: string): Promise<string> {
    const { sql } = this.ctx.storage;
    let secret = sql.exec<{ text: string }>('SELECT text FROM secret').toArray()[0]?.text;
    if (!secret) sql.exec('INSERT INTO secret (one, text) VALUES (1, ?)', (secret = newToken()));
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}:${what}:${address}`)));
    return [...hash.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /** Every quiz with a report nobody has dealt with, the latest first. */
  reports(): Report[] {
    const rows = this.ctx.storage.sql.exec<{ share: string; title: string; reason: string; at: number }>('SELECT share, title, reason, at FROM reports WHERE seen = 0 ORDER BY at').toArray();
    const list = new Map<string, Report>();
    for (const { share, title, reason, at } of rows) {
      const one = list.get(share) ?? { share, title, n: 0, reasons: {}, first: at, last: at };
      one.title = title;
      one.n += 1;
      one.reasons[reason] = (one.reasons[reason] ?? 0) + 1;
      one.last = at;
      list.set(share, one);
    }
    return [...list.values()].sort((a, b) => b.last - a.last);
  }

  /** Somebody looked. The same people reporting again does not bring it back. */
  close(share: string): void {
    this.ctx.storage.sql.exec('UPDATE reports SET seen = 1 WHERE share = ? AND seen = 0', share);
  }
}
