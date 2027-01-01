import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';
import { MAX, copied, finished, fresh, lessonOf, merge, newId } from './own';
import type { Lesson, Patch, Q, Sheet } from './own';
import type { Settings } from './game';

// One teacher's quizzes: a shelf. Its name is in the private link and in every share link; the key that
// opens it is only in the private link. What is kept here is a hash of the key, so nobody who reads this
// storage can open or change a quiz, and nobody can be sent a lost link.
//
// Every Durable Object of the account shares one free allowance of rows written a day, and running out
// would stop the live lessons too. So a save writes a single row, and asks the Desk for its share of a
// daily budget that is far below the allowance.

const DAY = 86_400_000;
const KEPT_DAYS = 30;
const UNUSED_DAYS = 365;
const VERSIONS = 5;
const NEW_A_DAY = 30;
/** What one teacher may write in a day, in the Desk's units: about a thousand saves. */
const SPENT_A_DAY = 1500;
const GRANT = 20;
/** A long save costs more than a short one, so the budget also limits how fast storage can grow. */
const costOf = (json: string) => 1 + Math.floor(json.length / 4096);

type Why = 'key' | 'old' | 'gone' | 'paused' | 'full' | 'too many';
export type No = { error: Why };
interface Meta { name: string; made: number; used: number; hash: string; old: { hash: string; since: number }[] }
type Row = { id: string; json: string; made: number; changed: number; day: number; saves: number; left: number; classes: number; token: string | null; paused: number; gone: number | null };

export interface Card { id: string; title: string; by: string; count: number; ready: number; changed: number; classes: number; share: string | null; paused: boolean; gone: number | null }
export interface Quiz extends Sheet { id: string; changed: number; share: string | null; paused: boolean }

const today = () => Math.floor(Date.now() / DAY);
const no = (error: Why): No => ({ error });
export async function hashOf(key: string): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fortress-classroom:shelf:${key}`)));
  return [...hash].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export class Shelf extends DurableObject<Env> {
  private meta: Meta | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Anyone can ask for a shelf that is not there: that must not write anything.
    if (ctx.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'meta'").toArray().length) {
      const row = ctx.storage.sql.exec<{ json: string }>('SELECT json FROM meta').toArray()[0];
      this.meta = row ? (JSON.parse(row.json) as Meta) : null;
    }
  }

  // ---------------------------------------------------------------- the shelf

  /** A new shelf. False if there is one by this name, which only chance could bring about. */
  async create(name: string, key: string): Promise<boolean> {
    if (this.meta) return false;
    const { sql } = this.ctx.storage;
    sql.exec('CREATE TABLE IF NOT EXISTS meta (one INTEGER PRIMARY KEY CHECK (one = 1), json TEXT NOT NULL)');
    sql.exec(`CREATE TABLE IF NOT EXISTS quizzes (id TEXT PRIMARY KEY, json TEXT NOT NULL, made INTEGER NOT NULL, changed INTEGER NOT NULL, day INTEGER NOT NULL,
      saves INTEGER NOT NULL, left INTEGER NOT NULL, classes INTEGER NOT NULL, token TEXT, paused INTEGER NOT NULL, gone INTEGER) WITHOUT ROWID`);
    sql.exec('CREATE TABLE IF NOT EXISTS versions (quiz TEXT, at INTEGER, json TEXT NOT NULL, PRIMARY KEY (quiz, at)) WITHOUT ROWID');
    this.keep({ name, made: Date.now(), used: Date.now(), hash: await hashOf(key), old: [] });
    await this.ctx.storage.setAlarm(Date.now() + KEPT_DAYS * DAY);
    return true;
  }

  private keep(meta: Meta): void {
    this.meta = meta;
    this.ctx.storage.sql.exec('INSERT INTO meta (one, json) VALUES (1, ?) ON CONFLICT (one) DO UPDATE SET json = excluded.json', JSON.stringify(meta));
  }

  /** Whose key this is. A replaced one reads and copies for thirty days, so a stolen link cannot lock its owner out. */
  private async who(key: string): Promise<{ role: 'own' } | { role: 'old'; since: number } | null> {
    if (!this.meta) return null;
    const hash = await hashOf(key);
    if (this.meta && hash === this.meta.hash) return { role: 'own' };
    const old = this.meta?.old.find((one) => one.hash === hash && one.since > Date.now() - KEPT_DAYS * DAY);
    return old ? { role: 'old', since: old.since } : null;
  }

  private async mine(key: string): Promise<No | null> {
    const role = (await this.who(key))?.role;
    return role === 'own' ? null : no(role ?? 'key');
  }

  async open(key: string): Promise<No | { role: 'own' | 'old'; since?: number; quizzes: Card[] }> {
    const who = await this.who(key);
    if (!who || !this.meta) return no('key');
    // Once a week is enough to know that a shelf is in use.
    if (who.role === 'own' && this.meta.used < Date.now() - 7 * DAY) this.keep({ ...this.meta, used: Date.now() });
    const rows = this.rows().filter((row) => who.role === 'own' || !row.gone);
    return { ...who, quizzes: rows.map((row) => this.card(row)).sort((a, b) => b.changed - a.changed) };
  }

  /** Puts a new key in the place of this one. */
  async rekey(key: string, next: string, address: string): Promise<No | null> {
    const stop = await this.mine(key);
    if (stop) return stop;
    if (!(await this.budget(2, address))) return no('full');
    const hash = await hashOf(next);
    if (!this.meta) return no('key');
    const old = [{ hash: this.meta.hash, since: Date.now() }, ...this.meta.old].slice(0, 20);
    this.keep({ ...this.meta, hash, old });
    return null;
  }

  async forget(key: string): Promise<No | null> {
    const stop = await this.mine(key);
    if (!stop) await this.empty();
    return stop;
  }

  private async empty(): Promise<void> {
    this.meta = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  /** Once a month: lets go of what was deleted thirty days ago, and of a shelf nobody opened for a year. */
  override async alarm(): Promise<void> {
    if (!this.meta) return;
    const now = Date.now();
    const lessons = this.ctx.storage.sql.exec<{ at: number | null }>('SELECT MAX(changed) AS at FROM quizzes').one().at ?? 0;
    if (Math.max(this.meta.used, lessons) < now - UNUSED_DAYS * DAY) return this.empty();
    const { sql } = this.ctx.storage;
    for (const { id } of this.rows().filter((row) => row.gone && row.gone < now - KEPT_DAYS * DAY)) {
      sql.exec('DELETE FROM quizzes WHERE id = ?', id);
      sql.exec('DELETE FROM versions WHERE quiz = ?', id);
    }
    const old = this.meta.old.filter((one) => one.since > now - KEPT_DAYS * DAY);
    if (old.length < this.meta.old.length) this.keep({ ...this.meta, old });
    await this.ctx.storage.setAlarm(now + KEPT_DAYS * DAY);
  }

  // ---------------------------------------------------------------- quizzes

  private rows = () => this.ctx.storage.sql.exec<Row>('SELECT * FROM quizzes').toArray();
  private row(id: string): Row | null {
    return this.ctx.storage.sql.exec<Row>('SELECT * FROM quizzes WHERE id = ? AND gone IS NULL', id).toArray()[0] ?? null;
  }
  private share = (row: Row) => (row.token ? `${this.meta?.name}${row.token}` : null);
  private sheet(row: Pick<Row, 'json'>): Sheet {
    const sheet = JSON.parse(row.json) as Sheet;
    return { ...sheet, qs: sheet.qs.map(fresh) };
  }
  private card(row: Row): Card {
    const { title, by, qs } = this.sheet(row);
    return { id: row.id, title, by, count: qs.length, ready: qs.filter(finished).length, changed: row.changed, classes: row.classes, share: this.share(row), paused: row.paused > 0, gone: row.gone };
  }
  private quiz(row: Row): Quiz {
    return { id: row.id, ...this.sheet(row), changed: row.changed, share: this.share(row), paused: row.paused > 0 };
  }

  private async budget(cost: number, address: string): Promise<boolean> {
    return (await this.env.DESK?.getByName('desk').take(cost, 0, address)) ?? false;
  }

  /** What this shelf has written today. */
  private spent(): number {
    return this.ctx.storage.sql.exec<{ n: number | null }>('SELECT SUM(saves) AS n FROM quizzes WHERE day = ?', today()).one().n ?? 0;
  }

  /**
   * Pays for a change to one quiz from what was granted to it today, or asks for more. Asking lets other
   * calls in between, so the quiz is read again afterwards, and `cost` worked out anew. What the change
   * has to write into the row with it comes back.
   */
  private async pay(id: string, address: string, cost: (row: Row) => number | No, from: (id: string) => Row | null = (one) => this.row(one)): Promise<No | { row: Row; saves: number; left: number }> {
    for (let granted = 0; ;) {
      const row = from(id);
      if (!row) return no('gone');
      const price = cost(row);
      if (typeof price !== 'number') return price;
      const now = row.day === today();
      const left = (now ? row.left : 0) + granted - price;
      if (left >= 0) return { row, saves: (now ? row.saves : 0) + price, left };
      if (this.spent() + price > SPENT_A_DAY) return no('full');
      const ask = Math.max(GRANT, price);
      if (!(await this.budget(ask, address))) return no('full');
      granted += ask;
    }
  }

  /** Adds quizzes. All of them or none. */
  async add(key: string, sheets: Pick<Sheet, 'title' | 'by' | 'qs'>[], address: string): Promise<No | { quiz: Quiz }> {
    const stop = await this.mine(key);
    if (stop) return stop;
    const jsons = sheets.map((sheet) => JSON.stringify({ ...sheet, rev: 1, qs: copied(sheet.qs) } satisfies Sheet));
    const fits = () => {
      const rows = this.rows();
      const fresh = rows.filter((row) => Math.floor(row.made / DAY) === today()).length;
      return rows.filter((row) => !row.gone).length + jsons.length <= MAX.quizzes && (rows.length === 0 || (rows.length < 2 * MAX.quizzes && fresh + jsons.length <= NEW_A_DAY));
    };
    if (!fits()) return no('too many');
    const cost = jsons.reduce((sum, json) => sum + costOf(json), 0);
    if (this.rows().length && this.spent() + cost > SPENT_A_DAY) return no('full');
    if (!(await this.budget(GRANT + cost, address))) return no('full');
    if (!fits() || !this.meta) return no('too many');
    let first = '';
    jsons.forEach((json, i) => {
      const id = newId(10);
      first ||= id;
      this.ctx.storage.sql.exec('INSERT INTO quizzes (id, json, made, changed, day, saves, left, classes, token, paused, gone) VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, 0, NULL)',
        id, json, Date.now(), Date.now() - i, today(), costOf(json), i ? 0 : GRANT);
    });
    return { quiz: this.quiz(this.row(first)!) };
  }

  /** What another shelf copies: one quiz, or every one of them for somebody whose link was replaced. */
  async copy(key: string, quiz?: string): Promise<No | Pick<Sheet, 'title' | 'by' | 'qs'>[]> {
    if (!(await this.who(key))) return no('key');
    const rows = this.rows().filter((row) => !row.gone && (!quiz || row.id === quiz)).sort((a, b) => b.changed - a.changed);
    return rows.length ? rows.map((row) => { const { title, by, qs } = this.sheet(row); return { title, by, qs }; }) : no('gone');
  }

  async read(key: string, id: string): Promise<No | { quiz: Quiz }> {
    if (!(await this.who(key))) return no('key');
    const row = this.row(id);
    return row ? { quiz: this.quiz(row) } : no('gone');
  }

  async save(key: string, id: string, patch: Patch, address: string): Promise<No | { quiz: Quiz; twins: string[] }> {
    const stop = await this.mine(key);
    if (stop) return stop;
    const size = JSON.stringify(patch.qs);
    let now: Sheet;
    let made: ReturnType<typeof merge> = null;
    let older = false;
    let same = false;
    const paid = await this.pay(id, address, (row) => {
      now = this.sheet(row);
      made = merge(now, patch);
      if (!made) return no('too many');
      // Sent twice, or changed back: nothing to write.
      same = made.sheet.title === now.title && made.sheet.by === now.by && JSON.stringify(made.sheet.qs) === JSON.stringify(now.qs);
      if (same) return 0;
      older = row.day !== today() && now.qs.length > 0;
      return costOf(size) + (older ? 1 + costOf(row.json) : 0);
    });
    if ('error' in paid) return paid;
    const { row, saves, left } = paid;
    const { sheet, twins } = made!;
    if (same) return { quiz: this.quiz(row), twins: [] };
    if (older) this.version(id, row);
    this.ctx.storage.sql.exec('UPDATE quizzes SET json = ?, changed = ?, day = ?, saves = ?, left = ? WHERE id = ?', JSON.stringify(sheet), Date.now(), today(), saves, left, id);
    return { quiz: this.quiz(this.row(id)!), twins };
  }

  /**
   * Keeps the quiz as it was: once a day with changes, the last five. Looking through the earlier ones
   * (`looking`) pushes none of them out, and one that is there already isn't kept twice.
   */
  private version(id: string, row: Row, looking = false): void {
    const { sql } = this.ctx.storage;
    const words = (json: string) => { const { title, by, qs } = JSON.parse(json) as Sheet; return JSON.stringify([title, by, qs.map((q) => ({ ...q, r: 0 }))]); };
    const was = words(row.json);
    if (sql.exec<{ json: string }>('SELECT json FROM versions WHERE quiz = ?', id).toArray().some((one) => words(one.json) === was)) return;
    sql.exec('INSERT INTO versions (quiz, at, json) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET json = excluded.json', id, row.changed, row.json);
    sql.exec('DELETE FROM versions WHERE quiz = ? AND at NOT IN (SELECT at FROM versions WHERE quiz = ? ORDER BY at DESC LIMIT ?)', id, id, looking ? 2 * VERSIONS : VERSIONS);
  }

  async versions(key: string, id: string): Promise<No | { versions: { at: number; count: number }[] }> {
    const stop = await this.mine(key);
    if (stop) return stop;
    if (!this.row(id)) return no('gone');
    return { versions: this.ctx.storage.sql.exec<{ at: number; json: string }>('SELECT at, json FROM versions WHERE quiz = ? ORDER BY at DESC', id).toArray()
      .map(({ at, json }) => ({ at, count: (JSON.parse(json) as Sheet).qs.length })) };
  }

  /** Goes back to an earlier day. The quiz as it is now becomes a version too, so this can be undone. */
  async back(key: string, id: string, at: number, address: string): Promise<No | { quiz: Quiz }> {
    const stop = await this.mine(key);
    if (stop) return stop;
    const paid = await this.pay(id, address, (one) => 2 + 2 * costOf(one.json));
    if ('error' in paid) return paid;
    const { row, saves, left } = paid;
    const then = this.ctx.storage.sql.exec<{ json: string }>('SELECT json FROM versions WHERE quiz = ? AND at = ?', id, at).toArray()[0];
    if (!then) return no('gone');
    const now = this.sheet(row);
    const was = JSON.parse(then.json) as Sheet;
    this.version(id, row, true);
    const rev = now.rev + 1;
    this.ctx.storage.sql.exec('UPDATE quizzes SET json = ?, changed = ?, day = ?, saves = ?, left = ? WHERE id = ?', JSON.stringify({ ...was, rev, qs: was.qs.map((q) => ({ ...q, r: rev })) }), Date.now(), today(), saves, left, id);
    return { quiz: this.quiz(this.row(id)!) };
  }

  /** Deletes a quiz for thirty days, or brings it back. It stops being shared, but a pause stays. */
  async bin(key: string, id: string, back: boolean, address: string): Promise<No | null> {
    const stop = await this.mine(key);
    if (stop) return stop;
    const any = (one: string) => this.rows().find((row) => row.id === one) ?? null;
    const paid = await this.pay(id, address, () => 1, any);
    if ('error' in paid) return paid;
    if (Boolean(paid.row.gone) !== back) return null;
    if (back && this.rows().filter((one) => !one.gone).length >= MAX.quizzes) return no('too many');
    this.ctx.storage.sql.exec('UPDATE quizzes SET gone = ?, token = iif(paused, token, NULL), day = ?, saves = ?, left = ? WHERE id = ?', back ? null : Date.now(), today(), paid.saves, paid.left, id);
    return null;
  }

  // ---------------------------------------------------------------- sharing

  async sharing(key: string, id: string, on: boolean, address: string): Promise<No | { share: string | null; quiz: Quiz }> {
    const stop = await this.mine(key);
    if (stop) return stop;
    const row = this.row(id);
    if (!row) return no('gone');
    // A paused quiz can't get out of it with a new link: that would only take one press.
    if (row.paused && on) return no('paused');
    if (Boolean(row.token) !== on && !row.paused) {
      const paid = await this.pay(id, address, () => 1);
      if ('error' in paid) return paid;
      this.ctx.storage.sql.exec('UPDATE quizzes SET token = ?, day = ?, saves = ?, left = ? WHERE id = ?', on ? newId(10) : null, today(), paid.saves, paid.left, id);
    }
    const now = this.row(id)!;
    return { share: on ? this.share(now) : null, quiz: this.quiz(now) };
  }

  private byToken(token: string): Row | null {
    if (!this.meta) return null;
    return this.ctx.storage.sql.exec<Row>('SELECT * FROM quizzes WHERE token = ? AND gone IS NULL', token).toArray()[0] ?? null;
  }

  async shared(token: string): Promise<No | { title: string; by: string; qs: Q[] }> {
    const row = this.byToken(token);
    if (!row) return no('gone');
    if (row.paused) return no('paused');
    const { title, by, qs } = this.sheet(row);
    return { title, by, qs: qs.filter(finished).map((q) => ({ ...q, twin: false })) };
  }

  /** Pauses a shared quiz that was reported, or lets it go on. For the Desk, never for a visitor. */
  async pause(token: string, on: boolean): Promise<void> {
    if (!this.meta) return;
    // Also one that is deleted just now: it may be brought back.
    const row = this.ctx.storage.sql.exec<Row>('SELECT * FROM quizzes WHERE token = ?', token).toArray()[0];
    if (row && row.paused > 0 !== on) this.ctx.storage.sql.exec('UPDATE quizzes SET paused = ? WHERE id = ?', on ? 1 : 0, row.id);
  }

  // ---------------------------------------------------------------- lessons

  /** The questions for a class, from the teacher's own page or through a share link. */
  async lesson(from: { key: string; quiz: string } | { token: string }, settings: Settings, seen: string[], address: string): Promise<No | { error: 'no questions' } | Lesson> {
    if ('key' in from) {
      const stop = await this.mine(from.key);
      if (stop) return stop;
    }
    const row = 'key' in from ? this.row(from.quiz) : this.byToken(from.token);
    if (!row) return no('gone');
    if ('token' in from && row.paused) return no('paused');
    const lesson = lessonOf(this.sheet(row), settings, seen);
    if (!lesson) return { error: 'no questions' };
    if ('key' in from) {
      // Only a count: a lesson never waits for the budget.
      const paid = await this.pay(row.id, address, () => 1);
      if (!('error' in paid)) this.ctx.storage.sql.exec('UPDATE quizzes SET classes = classes + 1, day = ?, saves = ?, left = ? WHERE id = ?', today(), paid.saves, paid.left, row.id);
    }
    return lesson;
  }
}
