import { DurableObject } from 'cloudflare:workers';
import { pick } from './bank';
import { buildingOn } from './env';
import type { Env } from './env';
import { AWAY_MS, GRACE_MS, MAX_PLAYERS, TWICE_MS, hostView, pointsFor, readingMs, screenView, secsFor, studentView } from './game';
import type { Answer, Game, Player, Settings, Table } from './game';
import { HOST_KEY, SHORT_KEY, newCode, newToken, roomIdOf, roomIdOfHost } from './keys';
import { cleanName, friendlyName, nameCore, nameKey } from './names';
import { lessonSettings, sameAgain } from './own';
import type { Lesson } from './own';
import { isRude } from './rude';

// One classroom. Everyone in it -- the teacher, the big screen, each student -- holds a WebSocket to
// this object, and it alone decides what time it is, who was first and who hears what.
//
// Sockets use the hibernation API, so a class sitting in front of a question costs nothing while
// nobody taps. That means this object can be dropped from memory at any moment and built again: all
// state is in storage, and there are no timers here, only the one alarm.
//
// Nothing outlives the lesson. The room deletes everything it holds half an hour after a game ends,
// two hours after the teacher last did anything, or at once when they close it.

const IDLE_MS = 2 * 3600_000;
const AFTER_FINAL_MS = 30 * 60_000;
const MAX_SOCKETS = 300;
const HELLO_MS = 15_000;
// A child who has knocked and is thinking of a name gets longer than a stranger who says nothing.
const NAMING_MS = 10 * 60_000;

type Seat = { room: string; role: 'new'; at: number; ask?: string } | { room: string; role: 'remote'; token: string } | { room: string; role: 'host' | 'screen' } | { room: string; role: 'student'; id: number };

/** Someone connected, by a socket or by asking. */
interface Conn {
  /** The same object for as long as this connection lasts. */
  self: object;
  seat: Seat | null;
  sit(seat: Seat): void;
  send(text: string): void;
  close(code: number, reason: string): void;
}

// A page that cannot hold a socket asks for news and is kept waiting until there is some. These are
// in memory only: the waiting request keeps this object alive, and a page whose place is lost all
// the same is told so, and introduces itself again.
const ASK_MS = 20_000;
const GONE_MS = 12_000;
class Asker implements Conn {
  self = this;
  seat: Seat | null;
  queue: string[] = [];
  shut = 0;
  seen = Date.now();
  wake: (() => void) | null = null;
  constructor(seat: Seat) { this.seat = seat; }
  sit(seat: Seat) { this.seat = seat; }
  send(text: string) { this.queue.push(text); this.wake?.(); }
  close(code: number) { this.shut = code; this.seat = null; this.wake?.(); }
  get gone() { return !this.wake && Date.now() - this.seen > GONE_MS; }
}

export class Room extends DurableObject<Env> {
  private game: Game | null = null;
  private players: Player[] = [];
  private answers: Answer[] = [];
  private askers = new Map<string, Asker>();
  /** When each student who dropped out did so. Only the last few seconds matter, so it is not stored. */
  private away = new Map<number, number>();
  private chatter = new WeakMap<object, { n: number; until: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    // A big screen left open overnight would otherwise create empty tables: only read what exists.
    if (this.hasTables()) {
      const row = ctx.storage.sql.exec<{ json: string }>('SELECT json FROM game').toArray()[0];
      this.game = row ? Object.assign({ removed: [] }, JSON.parse(row.json) as Game) : null;
      this.players = ctx.storage.sql.exec<Player & Record<string, SqlStorageValue>>('SELECT id, name, token FROM players ORDER BY id').toArray()
        .map(({ id, name, token }) => ({ id, name, token }));
      this.answers = ctx.storage.sql.exec<Answer & Record<string, SqlStorageValue>>('SELECT q, player, choice, ms, points FROM answers').toArray()
        .map(({ q, player, choice, ms, points }) => ({ q, player, choice, ms, points }));
    }
  }

  private hasTables(): boolean {
    return this.ctx.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'game'").toArray().length > 0;
  }

  // ---------------------------------------------------------------- opening and closing the room

  /** Starts a new room under this code, replacing any game still open here. `own` is a teacher's own quiz. */
  async open(room: string, code: string, pass: string, settings: Settings, seen: string[], own?: Lesson): Promise<{ ok: boolean }> {
    const questions = own?.questions ?? pick(settings, seen);
    if (questions.length === 0) return { ok: false };
    if (this.game) await this.clear();
    const { sql } = this.ctx.storage;
    sql.exec('CREATE TABLE IF NOT EXISTS game (one INTEGER PRIMARY KEY CHECK (one = 1), json TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, name TEXT NOT NULL, token TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS answers (q INTEGER, player INTEGER, choice INTEGER, ms INTEGER, points INTEGER, PRIMARY KEY (q, player))');
    const now = Date.now();
    await this.save({
      room, code, pass, removed: [], phase: 'lobby', index: 0, phaseAt: now, endsAt: 0, locked: false, settings, questions,
      used: [...new Set([...seen, ...questions.map((q) => q.id)])], createdAt: now, expiresAt: now + IDLE_MS,
      ...(own ? { own: { title: own.title, own: own.own, extra: own.extra, order: questions.map((q) => q.id) } } : {}),
    });
    this.tellAll();
    return { ok: true };
  }

  private async save(game: Game): Promise<void> {
    this.ctx.storage.sql.exec('INSERT INTO game (one, json) VALUES (1, ?) ON CONFLICT (one) DO UPDATE SET json = excluded.json', JSON.stringify(game));
    this.game = game;
    await this.arm(game);
  }

  /** The one alarm: the end of the round or of the room, or when to stop waiting for a dropped phone. */
  private async arm(game: Game): Promise<void> {
    let at = game.endsAt ? game.endsAt + (game.phase === 'open' ? GRACE_MS : 0) : game.expiresAt;
    if (game.phase === 'open') for (const since of this.away.values()) at = Math.min(at, since + AWAY_MS);
    await this.ctx.storage.setAlarm(at);
  }

  /** Deletes the room: names, answers, code, everything. Big screens stay, waiting for next time. */
  private async clear(): Promise<void> {
    const { game } = this;
    this.game = null;
    this.players = [];
    this.answers = [];
    this.away.clear();
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    for (const conn of this.conns()) {
      if (conn.seat?.role === 'remote' || (conn.seat?.role === 'new' && conn.seat.ask)) {
        this.disconnectPhone(conn);
      } else if (conn.seat?.role === 'student') {
        this.send(conn, { t: 'over' });
        conn.close(4003, 'room closed');
      } else if (conn.seat && conn.seat.role !== 'new') {
        this.send(conn, { t: 'empty' });
      }
    }
    if (game) await this.env.DIRECTORY.getByName('codes').release(game.code, game.room);
  }

  // ---------------------------------------------------------------- connections

  private wrap(ws: WebSocket): Conn {
    return {
      self: ws,
      seat: ws.readyState === WebSocket.OPEN ? (ws.deserializeAttachment() as Seat | null) : null,
      sit(seat) { this.seat = seat; ws.serializeAttachment(seat); },
      send(text) { try { ws.send(text); } catch { /* it went away; its close event follows */ } },
      close(code, reason) { try { ws.close(code, reason); } catch { /* already closed */ } },
    };
  }

  private conns(): Conn[] {
    for (const [sid, asker] of this.askers) if (asker.gone) this.askers.delete(sid);
    return [...this.ctx.getWebSockets().map((ws) => this.wrap(ws)), ...this.askers.values()];
  }

  override async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname.split('/');
    if (path.at(-1) === 'poll') return this.asked(request, path.at(-2) ?? '');
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!this.hasRoom()) return new Response('This room is full', { status: 503 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ room: path.at(-1) ?? '', role: 'new', at: Date.now() } satisfies Seat);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private hasRoom(): boolean {
    const now = Date.now();
    const open = this.conns();
    // Somebody who connects and never says who they are is not left holding a place.
    for (const conn of open) if (conn.seat?.role === 'new' && now - conn.seat.at > HELLO_MS) conn.close(4008, 'no introduction');
    return open.length < MAX_SOCKETS;
  }

  private async asked(request: Request, room: string): Promise<Response> {
    const text = await request.text();
    let body: { open?: unknown; sid?: unknown; say?: unknown; bye?: unknown };
    try {
      body = JSON.parse(text.length > 3000 ? '' : text) as typeof body;
    } catch { return Response.json({ error: 'not json' }, { status: 400 }); }
    if (body.open === true) {
      if (!this.hasRoom()) return Response.json({ error: 'full' }, { status: 503 });
      const sid = newToken();
      this.askers.set(sid, new Asker({ room, role: 'new', at: Date.now() }));
      return Response.json({ sid });
    }
    const asker = typeof body.sid === 'string' ? this.askers.get(body.sid) : undefined;
    if (!asker) return Response.json({ error: 'gone' }, { status: 410 });
    asker.seen = Date.now();
    if (body.bye) {
      this.askers.delete(body.sid as string);
      asker.wake?.();
      await this.left(asker);
      return Response.json({});
    }
    if (typeof body.say === 'string') {
      await this.heard(asker, body.say);
      return Response.json({});
    }
    asker.wake?.();
    if (asker.queue.length === 0 && !asker.shut) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, ASK_MS);
        asker.wake = () => { clearTimeout(timer); resolve(); };
      });
      asker.wake = null;
      asker.seen = Date.now();
    }
    if (asker.shut) this.askers.delete(body.sid as string);
    return Response.json({ hear: asker.queue.splice(0), ...(asker.shut ? { shut: asker.shut } : {}) }, { headers: { 'cache-control': 'no-store' } });
  }

  private send(conn: Conn, message: unknown): void {
    conn.send(JSON.stringify(message));
  }

  private online(leaving?: object): Set<number> {
    const ids = new Set<number>();
    for (const { self, seat } of this.conns()) if (self !== leaving && seat?.role === 'student') ids.add(seat.id);
    return ids;
  }

  private table(leaving?: object): Table | null {
    return this.game && { game: this.game, players: this.players, answers: this.answers, online: this.online(leaving), now: Date.now() };
  }

  /** Brings the teacher and the big screen up to date; with `everyone`, each student as well. */
  private tell(everyone: boolean, leaving?: object): void {
    const table = this.table(leaving);
    if (!table) return;
    const host = JSON.stringify({ t: 'host', ...hostView(table) });
    const screen = JSON.stringify({ t: 'screen', ...screenView(table) });
    const byId = new Map(this.players.map((p) => [p.id, p]));
    for (const conn of this.conns()) {
      const seat = conn.self === leaving ? null : conn.seat;
      if (!seat || seat.role === 'new') continue;
      if (seat.role === 'student') {
        const player = everyone && byId.get(seat.id);
        if (player) this.send(conn, { t: 'you', ...studentView(table, player) });
        continue;
      }
      if (seat.role === 'remote' && seat.token !== table.game.remote) this.disconnectPhone(conn);
      else conn.send(seat.role === 'screen' ? screen : host);
    }
  }

  private tellAll = () => this.tell(true);

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    await this.heard(this.wrap(ws), raw);
  }

  private async heard(conn: Conn, raw: string | ArrayBuffer): Promise<void> {
    const { seat } = conn;
    if (!seat) return;
    const now = Date.now();
    let chatter = this.chatter.get(conn.self);
    if (!chatter || chatter.until < now) this.chatter.set(conn.self, (chatter = { n: 0, until: now + 10_000 }));
    chatter.n += 1;
    if (typeof raw !== 'string' || raw.length > 1500 || chatter.n > 40) return conn.close(4008, 'too much');
    let message: Record<string, unknown>;
    try {
      message = JSON.parse(raw) as Record<string, unknown>;
    } catch { return; }
    if (!message || typeof message !== 'object') return;
    if (seat.role === 'new') return this.introduce(conn, seat.room, message);
    if (seat.role === 'host') return this.command(message);
    if (seat.role === 'remote') {
      if (seat.token !== this.game?.remote) return this.disconnectPhone(conn);
      if (message.t === 'offer' || message.t === 'lend' || message.t === 'revoke') return;
      return this.command(message);
    }
    if (seat.role === 'student' && message.t === 'answer') return this.answer(conn, seat.id, message);
  }

  private async introduce(conn: Conn, room: string, message: Record<string, unknown>): Promise<void> {
    const { t, key } = message;
    if (t === 'host' && typeof key === 'string' && HOST_KEY.test(key) && (await roomIdOfHost(key)) === room) {
      conn.sit({ room, role: 'host' } satisfies Seat);
      const table = this.table();
      return this.send(conn, table ? { t: 'host', ...hostView(table) } : { t: 'empty' });
    }
    // A smart board has no link to paste, so it may use today's code instead. That shows this lesson
    // and no other, where the key in a big screen's address is the teacher's for good.
    const byCode = t === 'screen' && this.knows(message);
    if (byCode || (t === 'screen' && typeof key === 'string' && SHORT_KEY.test(key) && (await roomIdOf(key)) === room)) {
      conn.sit({ room, role: 'screen' } satisfies Seat);
      const table = this.table();
      return this.send(conn, table ? { t: 'screen', ...screenView(table) } : { t: 'empty' });
    }
    // Reserve the ticket before any await. A second scan can never take the
    // first phone's place, even if the first one disconnects before approval.
    if (t === 'borrow') {
      const game = this.game;
      const pair = game?.pairing;
      if (!game || !pair || message.ticket !== pair.ticket || pair.number || Date.now() >= pair.until) {
        return this.refuse(conn, 'used');
      }
      const number = newCode();
      conn.sit({ room, role: 'new', at: pair.until, ask: pair.ticket });
      await this.save({ ...game, pairing: { ...pair, number } });
      this.send(conn, { t: 'match', number });
      for (const other of this.conns()) if (other.seat?.role === 'host') this.send(other, { t: 'borrow', ticket: pair.ticket, number });
      return;
    }
    if (t === 'remote') {
      const token = this.game?.remote;
      const table = this.table();
      if (!token || token !== message.token || !table) return this.refuse(conn, 'used');
      conn.sit({ room, role: 'remote', token });
      return this.send(conn, { t: 'host', ...hostView(table) });
    }
    if (t === 'join') return this.join(conn, room, message);
    conn.close(4004, 'not known');
  }

  private disconnectPhone(conn: Conn): void {
    this.send(conn, { t: 'no', why: 'used' });
    conn.close(4003, 'remote ended');
  }

  /** Both the code and the pass that came with it: knowing the room from last week is not enough. */
  private knows(message: Record<string, unknown>): boolean {
    return this.game !== null && message.code === this.game.code && message.pass === this.game.pass;
  }

  private join(conn: Conn, room: string, message: Record<string, unknown>): void {
    const { game } = this;
    if (!game || !this.knows(message)) return this.refuse(conn, 'closed');
    if (game.settings.solo) return this.refuse(conn, 'solo');
    const back = this.players.find((p) => p.id === message.id && p.token === message.token);
    if (back) return this.sit(conn, room, back);
    // A phone that remembers a place it no longer has (the teacher removed it) starts at the name.
    if (message.token) return this.refuse(conn, 'removed');
    if (game.phase === 'final') return this.refuse(conn, 'finished');
    if (game.locked) return this.refuse(conn, 'locked');
    if (this.players.length >= MAX_PLAYERS) return this.refuse(conn, 'full');
    const taken = new Set(this.players.map((p) => nameKey(p.name)));
    let name: string | null;
    if (game.settings.names === 'given' || message.pick === true) name = friendlyName(taken);
    else {
      // A phone knocks before asking for a name, so nobody types one for a door that is closed.
      if (message.knock === true) return this.refuse(conn, 'ask');
      name = cleanName(message.name);
      if (!name) return this.refuse(conn, 'name');
      if (isRude(name)) return this.refuse(conn, 'rude');
      if (game.removed.includes(nameCore(name))) return this.refuse(conn, 'removed');
      if (taken.has(nameKey(name))) return this.refuse(conn, 'taken');
    }
    const player: Player = { id: this.players.reduce((max, p) => Math.max(max, p.id), 0) + 1, name, token: newToken() };
    this.ctx.storage.sql.exec('INSERT INTO players (id, name, token) VALUES (?, ?, ?)', player.id, player.name, player.token);
    this.players.push(player);
    this.sit(conn, room, player);
  }

  /** Says why not. The connection stays open, so choosing another name needs no new one. */
  private refuse(conn: Conn, why: string): void {
    this.send(conn, { t: 'no', why, ...(this.game?.settings.names === 'given' ? { given: true } : {}) });
    if (conn.seat?.role === 'new') conn.sit({ ...conn.seat, at: Date.now() + NAMING_MS });
  }

  private sit(conn: Conn, room: string, player: Player): void {
    // One phone per place: joining again from another tab moves the place there.
    for (const other of this.conns()) {
      if (other.self !== conn.self && other.seat?.role === 'student' && other.seat.id === player.id) other.close(4001, 'opened elsewhere');
    }
    this.away.delete(player.id);
    conn.sit({ room, role: 'student', id: player.id } satisfies Seat);
    this.send(conn, { t: 'in', id: player.id, token: player.token });
    const table = this.table();
    if (table) this.send(conn, { t: 'you', ...studentView(table, player) });
    this.tell(false);
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    await this.left({ ...this.wrap(ws), seat: ws.deserializeAttachment() as Seat | null });
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws);
  }

  private async left(conn: Conn): Promise<void> {
    if (!this.game || conn.seat?.role !== 'student') return;
    const { id } = conn.seat;
    // The same phone may already be back on a newer connection.
    if (!this.online(conn.self).has(id)) {
      this.away.set(id, Date.now());
      if (this.game.phase === 'open') await this.arm(this.game);
    }
    this.tell(false, conn.self);
  }

  // ---------------------------------------------------------------- playing

  private async answer(conn: Conn, id: number, message: Record<string, unknown>): Promise<void> {
    const { game } = this;
    const now = Date.now();
    const question = game?.questions[game.index];
    const choice = message.choice;
    // `n` ties the tap to the question it was meant for, so one that arrives late is not counted
    // against the next. The first tap is final, and time is this clock's, never the phone's.
    if (!game || !question || game.phase !== 'open' || message.n !== game.index + 1 || now > game.endsAt + GRACE_MS
      || typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice >= question.options.length
      || this.answers.some((a) => a.q === game.index && a.player === id)) {
      const table = this.table();
      const player = this.players.find((p) => p.id === id);
      if (table && player) this.send(conn, { t: 'you', ...studentView(table, player) });
      return;
    }
    const secs = secsFor(game, game.index);
    const ms = Math.min(now - game.phaseAt, secs * 1000);
    const answer: Answer = { q: game.index, player: id, choice, ms, points: pointsFor(choice === question.answer, ms, { ...game.settings, secs }) };
    this.ctx.storage.sql.exec('INSERT INTO answers (q, player, choice, ms, points) VALUES (?, ?, ?, ?, ?)', answer.q, id, choice, ms, answer.points);
    this.answers.push(answer);
    this.send(conn, { t: 'got', n: message.n, choice });
    if (!(await this.closeIfAllIn())) this.tell(false);
  }

  /** Nobody waits for a clock once everyone here, or gone only a moment, has answered. */
  private async closeIfAllIn(): Promise<boolean> {
    const { game } = this;
    if (game?.phase !== 'open') return false;
    const done = new Set(this.answers.filter((a) => a.q === game.index).map((a) => a.player));
    const here = this.online();
    for (const [id, since] of this.away) if (Date.now() - since < AWAY_MS) here.add(id); else this.away.delete(id);
    if (here.size === 0 || done.size === 0 || ![...here].every((id) => done.has(id))) return false;
    await this.go('closed');
    return true;
  }

  private async go(phase: Game['phase'], index = this.game?.index ?? 0): Promise<void> {
    const { game } = this;
    if (!game) return;
    const now = Date.now();
    const question = game.questions[index];
    const lasts = phase === 'ready' && question ? readingMs(question) : phase === 'open' ? secsFor(game, index) * 1000 : 0;
    await this.save({
      ...game, phase, index, phaseAt: now, endsAt: lasts ? now + lasts : 0,
      expiresAt: now + (phase === 'final' ? AFTER_FINAL_MS : IDLE_MS),
    });
    this.tellAll();
  }

  private async command(message: Record<string, unknown>): Promise<void> {
    const { game } = this;
    if (!game) return;
    const last = game.index + 1 >= game.questions.length;
    switch (message.t) {
      case 'next':
        // The page says which step it was looking at, so a double press or two open teacher pages
        // cannot skip a question.
        if (message.from !== `${game.phase}:${game.index}`) return this.tell(false);
        if (game.phase === 'lobby') return game.settings.solo ? this.go('open', 0) : this.players.length ? this.go('ready', 0) : undefined;
        if (Date.now() - game.phaseAt < TWICE_MS) return;
        // With nobody to read the answers late or to be a leader, those two steps are left out.
        if (game.settings.solo && game.phase === 'closed' && !last) return this.go('open', game.index + 1);
        if (game.phase === 'ready') return this.go('open');
        if (game.phase === 'open') return this.go('closed');
        if (game.phase === 'closed' && !last && message.skipBoard === true) return this.go('ready', game.index + 1);
        if (game.phase === 'closed') return this.go(last ? 'final' : 'board');
        if (game.phase === 'board') return this.go('ready', game.index + 1);
        return;
      case 'end': {
        if (game.phase === 'lobby' || game.phase === 'final') return;
        if (game.phase === 'closed' || game.phase === 'board') return this.go('final');
        // Stopped in the middle of a question: that question is left out of the results.
        this.answers = this.answers.filter((a) => a.q !== game.index);
        this.ctx.storage.sql.exec('DELETE FROM answers WHERE q = ?', game.index);
        return game.index === 0 ? this.go('lobby') : this.go('final', game.index - 1);
      }
      case 'again': {
        if (game.phase !== 'final' && game.phase !== 'lobby') return;
        const { own } = game;
        const settings = lessonSettings(message.settings ?? game.settings, buildingOn(this.env), Boolean(own));
        if (game.settings.solo) settings.solo = true; else if (settings.solo) return;
        // A teacher's own quiz is the same one again, as it was when this lesson began.
        const questions = own ? sameAgain(game.questions, own, settings) : pick(settings, game.used);
        if (questions.length === 0) return;
        this.answers = [];
        this.ctx.storage.sql.exec('DELETE FROM answers');
        this.game = { ...game, settings, questions, index: 0, used: [...new Set([...game.used, ...questions.map((q) => q.id)])] };
        return this.go('lobby', 0);
      }
      case 'lock':
        await this.save({ ...game, locked: message.on === true, expiresAt: Math.max(game.expiresAt, Date.now() + AFTER_FINAL_MS) });
        return this.tell(false);
      case 'offer': {
        if (game.remote || typeof message.ticket !== 'string' || !SHORT_KEY.test(message.ticket)) return;
        for (const conn of this.conns()) if (conn.seat?.role === 'new' && conn.seat.ask) this.disconnectPhone(conn);
        await this.save({ ...game, pairing: { ticket: message.ticket, until: Date.now() + 120_000 } });
        for (const conn of this.conns()) if (conn.seat?.role === 'host') this.send(conn, { t: 'offered', ticket: message.ticket });
        return;
      }
      case 'lend': {
        const pair = game.pairing;
        if (!pair || pair.ticket !== message.ticket) return;
        const phone = this.conns().find(({ seat }) => seat?.role === 'new' && seat.ask === pair.ticket);
        const allow = phone && pair.number && pair.number === message.number && Date.now() < pair.until;
        const remote = allow ? newToken() : undefined;
        await this.save({ ...game, pairing: undefined, remote });
        if (phone && remote) {
          phone.sit({ room: game.room, role: 'remote', token: remote });
          this.send(phone, { t: 'lent', token: remote });
        } else if (phone) this.disconnectPhone(phone);
        return this.tell(false);
      }
      case 'revoke':
        await this.save({ ...game, remote: undefined, pairing: undefined });
        return this.tell(false);
      case 'remove': return this.remove(message.id);
      case 'finish': return this.clear();
    }
  }

  private async remove(id: unknown): Promise<void> {
    const { game } = this;
    const gone = this.players.find((p) => p.id === id);
    if (!game || !gone) return;
    // A name the game itself gave out may be given again.
    if (game.settings.names === 'typed') await this.save({ ...game, removed: [...game.removed, nameCore(gone.name)] });
    this.away.delete(gone.id);
    this.players = this.players.filter((p) => p.id !== id);
    this.answers = this.answers.filter((a) => a.player !== id);
    this.ctx.storage.sql.exec('DELETE FROM players WHERE id = ?', id as number);
    this.ctx.storage.sql.exec('DELETE FROM answers WHERE player = ?', id as number);
    for (const conn of this.conns()) {
      const { seat } = conn;
      if (seat?.role !== 'student' || seat.id !== id) continue;
      conn.sit({ room: seat.room, role: 'new', at: Date.now() });
      this.refuse(conn, 'removed');
    }
    if (!(await this.closeIfAllIn())) this.tell(false);
  }

  override async alarm(): Promise<void> {
    const { game } = this;
    if (!game) return;
    const now = Date.now();
    if (game.endsAt && now >= game.endsAt) return this.go(game.phase === 'ready' ? 'open' : 'closed');
    if (now >= game.expiresAt) return this.clear();
    if (await this.closeIfAllIn()) return;
    await this.arm(game);
  }
}
