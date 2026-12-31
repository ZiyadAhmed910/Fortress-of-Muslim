import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';
import { newCode } from './keys';

// Which room each six-digit code belongs to. One object for the whole site, because a code must be
// unique across it and because this is where guessing is stopped: a code can only be tried here.
//
// Counting tries needs somebody's network address. It is held in memory for ten minutes and never
// written down.

const WINDOW_MS = 10 * 60_000;
// A whole school shares one address, so only WRONG codes are counted, and the limit leaves room for
// a class of children mistyping. With 900,000 codes, sixty tries in ten minutes finds nothing.
export const MAX_WRONG = 60;
export const MAX_NEW_ROOMS = 30;
const MAX_ROOMS = 1000;
const CODE_LIFE_MS = 12 * 3600_000;

export type Lookup = { room: string } | { error: 'unknown' | 'slow' };

export class Directory extends DurableObject<Env> {
  private wrong = new Map<string, { n: number; until: number }>();
  private made = new Map<string, { n: number; until: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, room TEXT NOT NULL, expires INTEGER NOT NULL)');
  }

  private count(list: Map<string, { n: number; until: number }>, who: string, now: number): { n: number; until: number } {
    if (list.size > 5000) for (const [key, value] of list) if (value.until < now) list.delete(key);
    let entry = list.get(who);
    if (!entry || entry.until < now) {
      entry = { n: 0, until: now + WINDOW_MS };
      list.set(who, entry);
    }
    return entry;
  }

  /** A fresh code for a room, or null when this address has opened too many rooms just now. */
  async reserve(room: string, who: string): Promise<string | null> {
    const now = Date.now();
    const made = this.count(this.made, who, now);
    if (made.n >= MAX_NEW_ROOMS) return null;
    const { sql } = this.ctx.storage;
    sql.exec('DELETE FROM codes WHERE expires < ? OR room = ?', now, room);
    if ((sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM codes').one().n) >= MAX_ROOMS) return null;
    made.n += 1;
    for (;;) {
      const code = newCode();
      const added = sql.exec('INSERT INTO codes (code, room, expires) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', code, room, now + CODE_LIFE_MS);
      if (added.rowsWritten > 0) return code;
    }
  }

  async find(code: string, who: string): Promise<Lookup> {
    const now = Date.now();
    const tries = this.count(this.wrong, who, now);
    // Past the limit even a right code is refused, or the answer would still be there to find.
    if (tries.n >= MAX_WRONG) return { error: 'slow' };
    const row = this.ctx.storage.sql.exec<{ room: string }>('SELECT room FROM codes WHERE code = ? AND expires >= ?', code, now).toArray()[0];
    if (row) return { room: row.room };
    tries.n += 1;
    return { error: 'unknown' };
  }

  async release(code: string, room: string): Promise<void> {
    this.ctx.storage.sql.exec('DELETE FROM codes WHERE code = ? AND room = ?', code, room);
  }
}
