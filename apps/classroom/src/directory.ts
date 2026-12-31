import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';
import { newCode, newToken } from './keys';

// Which room each six-digit code belongs to. One object for the whole site, because a code must be
// unique across it and because this is where guessing is stopped: a code can only be tried here, and
// a right one is answered with a pass that the room asks for at the door.
//
// Counting tries needs somebody's network address. The address itself is never written down: what is
// kept is a scramble of it that means nothing without a secret made for the purpose, for ten minutes
// after a wrong code, or for as long as a room opened from there is open.

const WINDOW_MS = 10 * 60_000;
// A whole school shares one address, so only WRONG codes are counted, and the limit leaves room for
// several classes of children mistyping. With 900,000 codes, that many tries still finds nothing.
export const MAX_WRONG = 200;
export const MAX_NEW_ROOMS = 30;
const MAX_ROOMS = 1000;
const CODE_LIFE_MS = 12 * 3600_000;

export type Lookup = { room: string; pass: string } | { error: 'unknown' | 'slow' };

export class Directory extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const { sql } = ctx.storage;
    sql.exec('DROP TABLE IF EXISTS codes'); // an earlier shape
    sql.exec('CREATE TABLE IF NOT EXISTS doors (code TEXT PRIMARY KEY, room TEXT NOT NULL, pass TEXT NOT NULL, who TEXT NOT NULL, expires INTEGER NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS tries (what TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (what, who))');
    sql.exec('CREATE TABLE IF NOT EXISTS secret (one INTEGER PRIMARY KEY CHECK (one = 1), text TEXT NOT NULL)');
  }

  private async scramble(who: string): Promise<string> {
    const { sql } = this.ctx.storage;
    sql.exec('INSERT INTO secret (one, text) VALUES (1, ?) ON CONFLICT DO NOTHING', newToken());
    const secret = sql.exec<{ text: string }>('SELECT text FROM secret').one().text;
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}:${who}`)));
    return [...hash.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  private count(what: 'wrong' | 'made', who: string, now: number): number {
    return this.ctx.storage.sql.exec<{ n: number }>('SELECT n FROM tries WHERE what = ? AND who = ? AND until >= ?', what, who, now).toArray()[0]?.n ?? 0;
  }

  private async add(what: 'wrong' | 'made', who: string, now: number): Promise<void> {
    this.ctx.storage.sql.exec(`INSERT INTO tries (what, who, n, until) VALUES (?, ?, 1, ?)
      ON CONFLICT (what, who) DO UPDATE SET n = iif(until < ?, 1, n + 1), until = iif(until < ?, excluded.until, until)`, what, who, now + WINDOW_MS, now, now);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(now + WINDOW_MS + 1000);
  }

  /** A fresh code for a room, or null when this address has opened too many rooms just now. */
  async reserve(room: string, address: string): Promise<{ code: string; pass: string } | null> {
    const now = Date.now();
    const who = await this.scramble(address);
    if (this.count('made', who, now) >= MAX_NEW_ROOMS) return null;
    const { sql } = this.ctx.storage;
    sql.exec('DELETE FROM doors WHERE expires < ? OR room = ?', now, room);
    if ((sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM doors').one().n) >= MAX_ROOMS) return null;
    await this.add('made', who, now);
    const pass = newToken();
    for (;;) {
      const code = newCode();
      const added = sql.exec('INSERT INTO doors (code, room, pass, who, expires) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', code, room, pass, who, now + CODE_LIFE_MS);
      if (added.rowsWritten > 0) return { code, pass };
    }
  }

  async find(code: string, address: string): Promise<Lookup> {
    const now = Date.now();
    const who = await this.scramble(address);
    const door = this.ctx.storage.sql.exec<{ room: string; pass: string; who: string }>('SELECT room, pass, who FROM doors WHERE code = ? AND expires >= ?', code, now).toArray()[0];
    // Past the limit even a right code is refused, or the answer would still be there to find. The one
    // exception is a room opened from the same address: that is a school joining its own class.
    if (this.count('wrong', who, now) >= MAX_WRONG && door?.who !== who) return { error: 'slow' };
    if (door) return { room: door.room, pass: door.pass };
    await this.add('wrong', who, now);
    return { error: 'unknown' };
  }

  async release(code: string, room: string): Promise<void> {
    this.ctx.storage.sql.exec('DELETE FROM doors WHERE code = ? AND room = ?', code, room);
    await this.tidy();
  }

  override async alarm(): Promise<void> {
    await this.tidy();
    if (this.ctx.storage.sql.exec('SELECT 1 FROM tries LIMIT 1').toArray().length) await this.ctx.storage.setAlarm(Date.now() + 60_000);
  }

  /** Forgets old tries, and the secret as soon as nothing kept depends on it. */
  private async tidy(): Promise<void> {
    const { sql } = this.ctx.storage;
    const now = Date.now();
    sql.exec('DELETE FROM tries WHERE until < ?', now);
    sql.exec('DELETE FROM doors WHERE expires < ?', now);
    sql.exec('DELETE FROM secret WHERE NOT EXISTS (SELECT 1 FROM tries) AND NOT EXISTS (SELECT 1 FROM doors)');
  }
}
