import { DurableObject } from 'cloudflare:workers';
import { cleanSettings, pick } from './bank';
import type { Env } from './env';
import { GRACE_MS, MAX_PLAYERS, hostView, pointsFor, readingMs, screenView, studentView } from './game';
import type { Answer, Game, Player, Table } from './game';
import { HOST_KEY, SHORT_KEY, newToken, roomIdOf, roomIdOfHost } from './keys';
import { cleanName, friendlyName, nameKey } from './names';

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

type Seat = { room: string; role: 'new'; at: number } | { room: string; role: 'host' | 'screen' } | { room: string; role: 'student'; id: number };

export class Room extends DurableObject<Env> {
  private game: Game | null = null;
  private players: Player[] = [];
  private answers: Answer[] = [];
  private chatter = new WeakMap<WebSocket, { n: number; until: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    // A big screen left open overnight would otherwise create empty tables: only read what exists.
    if (this.hasTables()) {
      const row = ctx.storage.sql.exec<{ json: string }>('SELECT json FROM game').toArray()[0];
      this.game = row ? (JSON.parse(row.json) as Game) : null;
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

  /** Starts a new room under this code, replacing any game still open here. */
  async open(room: string, code: string, wanted: unknown): Promise<{ ok: boolean }> {
    const settings = cleanSettings(wanted);
    const questions = pick(settings, []);
    if (questions.length === 0) return { ok: false };
    if (this.game) await this.clear();
    const { sql } = this.ctx.storage;
    sql.exec('CREATE TABLE IF NOT EXISTS game (one INTEGER PRIMARY KEY CHECK (one = 1), json TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, name TEXT NOT NULL, token TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS answers (q INTEGER, player INTEGER, choice INTEGER, ms INTEGER, points INTEGER, PRIMARY KEY (q, player))');
    const now = Date.now();
    await this.save({
      room, code, phase: 'lobby', index: 0, phaseAt: now, endsAt: 0, locked: false, settings, questions,
      used: questions.map((q) => q.id), createdAt: now, expiresAt: now + IDLE_MS,
    });
    this.tellAll();
    return { ok: true };
  }

  private async save(game: Game): Promise<void> {
    this.ctx.storage.sql.exec('INSERT INTO game (one, json) VALUES (1, ?) ON CONFLICT (one) DO UPDATE SET json = excluded.json', JSON.stringify(game));
    this.game = game;
    await this.ctx.storage.setAlarm(game.endsAt ? game.endsAt + (game.phase === 'open' ? GRACE_MS : 0) : game.expiresAt);
  }

  /** Deletes the room: names, answers, code, everything. Big screens stay, waiting for next time. */
  private async clear(): Promise<void> {
    const { game } = this;
    this.game = null;
    this.players = [];
    this.answers = [];
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    for (const ws of this.ctx.getWebSockets()) {
      const seat = this.seat(ws);
      if (seat?.role === 'student') {
        this.send(ws, { t: 'over' });
        this.hangUp(ws, 4003, 'room closed');
      } else if (seat && seat.role !== 'new') {
        this.send(ws, { t: 'empty' });
      }
    }
    if (game) await this.env.DIRECTORY.getByName('codes').release(game.code, game.room);
  }

  // ---------------------------------------------------------------- connections

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const room = new URL(request.url).pathname.split('/').pop() ?? '';
    const now = Date.now();
    const open = this.ctx.getWebSockets();
    // Somebody who connects and never says who they are is not left holding a place.
    for (const ws of open) {
      const seat = this.seat(ws);
      if (seat?.role === 'new' && now - seat.at > HELLO_MS) this.hangUp(ws, 4008, 'no introduction');
    }
    if (open.length >= MAX_SOCKETS) return new Response('This room is full', { status: 503 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ room, role: 'new', at: now } satisfies Seat);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private seat(ws: WebSocket): Seat | null {
    return ws.readyState === WebSocket.OPEN ? (ws.deserializeAttachment() as Seat | null) : null;
  }

  private send(ws: WebSocket, message: unknown): void {
    try { ws.send(JSON.stringify(message)); } catch { /* it went away; its close event follows */ }
  }

  private hangUp(ws: WebSocket, code: number, reason: string): void {
    try { ws.close(code, reason); } catch { /* already closed */ }
  }

  private online(leaving?: WebSocket): Set<number> {
    const ids = new Set<number>();
    for (const ws of this.ctx.getWebSockets()) {
      const seat = ws === leaving ? null : this.seat(ws);
      if (seat?.role === 'student') ids.add(seat.id);
    }
    return ids;
  }

  private table(leaving?: WebSocket): Table | null {
    return this.game && { game: this.game, players: this.players, answers: this.answers, online: this.online(leaving), now: Date.now() };
  }

  /** Brings the teacher and the big screen up to date; with `everyone`, each student as well. */
  private tell(everyone: boolean, leaving?: WebSocket): void {
    const table = this.table(leaving);
    if (!table) return;
    const host = JSON.stringify({ t: 'host', ...hostView(table) });
    const screen = JSON.stringify({ t: 'screen', ...screenView(table) });
    const byId = new Map(this.players.map((p) => [p.id, p]));
    for (const ws of this.ctx.getWebSockets()) {
      const seat = ws === leaving ? null : this.seat(ws);
      if (!seat || seat.role === 'new') continue;
      if (seat.role === 'student') {
        const player = everyone && byId.get(seat.id);
        if (player) this.send(ws, { t: 'you', ...studentView(table, player) });
        continue;
      }
      try { ws.send(seat.role === 'host' ? host : screen); } catch { /* as in send() */ }
    }
  }

  private tellAll = () => this.tell(true);

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const seat = this.seat(ws);
    if (!seat) return;
    const now = Date.now();
    let chatter = this.chatter.get(ws);
    if (!chatter || chatter.until < now) this.chatter.set(ws, (chatter = { n: 0, until: now + 10_000 }));
    chatter.n += 1;
    if (typeof raw !== 'string' || raw.length > 1500 || chatter.n > 40) return this.hangUp(ws, 4008, 'too much');
    let message: Record<string, unknown>;
    try {
      message = JSON.parse(raw) as Record<string, unknown>;
    } catch { return; }
    if (!message || typeof message !== 'object') return;
    if (seat.role === 'new') return this.introduce(ws, seat.room, message);
    if (seat.role === 'host') return this.command(message);
    if (seat.role === 'student' && message.t === 'answer') return this.answer(ws, seat.id, message);
  }

  private async introduce(ws: WebSocket, room: string, message: Record<string, unknown>): Promise<void> {
    const { t, key } = message;
    if (t === 'host' && typeof key === 'string' && HOST_KEY.test(key) && (await roomIdOfHost(key)) === room) {
      ws.serializeAttachment({ room, role: 'host' } satisfies Seat);
      const table = this.table();
      return this.send(ws, table ? { t: 'host', ...hostView(table) } : { t: 'empty' });
    }
    if (t === 'screen' && typeof key === 'string' && SHORT_KEY.test(key) && (await roomIdOf(key)) === room) {
      ws.serializeAttachment({ room, role: 'screen' } satisfies Seat);
      const table = this.table();
      return this.send(ws, table ? { t: 'screen', ...screenView(table) } : { t: 'empty' });
    }
    if (t === 'join') return this.join(ws, room, message);
    this.hangUp(ws, 4004, 'not known');
  }

  private join(ws: WebSocket, room: string, message: Record<string, unknown>): void {
    const { game } = this;
    // The code is checked here too: knowing which room it was last week does not let you in today.
    if (!game || message.code !== game.code) return this.refuse(ws, 'closed');
    const back = this.players.find((p) => p.id === message.id && p.token === message.token);
    if (back) return this.sit(ws, room, back);
    // A phone that remembers a place it no longer has (the teacher removed it) starts at the name.
    if (message.token) return this.refuse(ws, 'removed');
    if (game.phase === 'final') return this.refuse(ws, 'finished');
    if (game.locked) return this.refuse(ws, 'locked');
    if (this.players.length >= MAX_PLAYERS) return this.refuse(ws, 'full');
    const taken = new Set(this.players.map((p) => nameKey(p.name)));
    let name: string | null;
    if (game.settings.names === 'given' || message.pick === true) name = friendlyName(taken);
    else {
      // A phone knocks before asking for a name, so nobody types one for a door that is closed.
      if (message.knock === true) return this.refuse(ws, 'ask');
      name = cleanName(message.name);
      if (!name) return this.refuse(ws, 'name');
      if (taken.has(nameKey(name))) return this.refuse(ws, 'taken');
    }
    const player: Player = { id: this.players.reduce((max, p) => Math.max(max, p.id), 0) + 1, name, token: newToken() };
    this.ctx.storage.sql.exec('INSERT INTO players (id, name, token) VALUES (?, ?, ?)', player.id, player.name, player.token);
    this.players.push(player);
    this.sit(ws, room, player);
  }

  /** Says why not. The connection stays open, so choosing another name needs no new one. */
  private refuse(ws: WebSocket, why: string): void {
    this.send(ws, { t: 'no', why });
  }

  private sit(ws: WebSocket, room: string, player: Player): void {
    // One phone per place: joining again from another tab moves the place there.
    for (const other of this.ctx.getWebSockets()) {
      const seat = this.seat(other);
      if (other !== ws && seat?.role === 'student' && seat.id === player.id) this.hangUp(other, 4001, 'opened elsewhere');
    }
    ws.serializeAttachment({ room, role: 'student', id: player.id } satisfies Seat);
    this.send(ws, { t: 'in', id: player.id, token: player.token });
    const table = this.table();
    if (table) this.send(ws, { t: 'you', ...studentView(table, player) });
    this.tell(false);
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    await this.left(ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    await this.left(ws);
  }

  private async left(ws: WebSocket): Promise<void> {
    const seat = ws.deserializeAttachment() as Seat | null;
    if (!this.game || seat?.role !== 'student') return;
    if (!(await this.closeIfAllIn(ws))) this.tell(false, ws);
  }

  // ---------------------------------------------------------------- playing

  private async answer(ws: WebSocket, id: number, message: Record<string, unknown>): Promise<void> {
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
      if (table && player) this.send(ws, { t: 'you', ...studentView(table, player) });
      return;
    }
    const ms = Math.min(now - game.phaseAt, game.settings.secs * 1000);
    const answer: Answer = { q: game.index, player: id, choice, ms, points: pointsFor(choice === question.answer, ms, game.settings) };
    this.ctx.storage.sql.exec('INSERT INTO answers (q, player, choice, ms, points) VALUES (?, ?, ?, ?, ?)', answer.q, id, choice, ms, answer.points);
    this.answers.push(answer);
    this.send(ws, { t: 'got', n: message.n, choice });
    if (!(await this.closeIfAllIn())) this.tell(false);
  }

  /** Nobody waits for a clock once everyone still connected has answered. */
  private async closeIfAllIn(leaving?: WebSocket): Promise<boolean> {
    const { game } = this;
    if (game?.phase !== 'open') return false;
    const done = new Set(this.answers.filter((a) => a.q === game.index).map((a) => a.player));
    const here = [...this.online(leaving)];
    if (done.size === 0 || here.length === 0 || !here.every((id) => done.has(id))) return false;
    await this.go('closed');
    return true;
  }

  private async go(phase: Game['phase'], index = this.game?.index ?? 0): Promise<void> {
    const { game } = this;
    if (!game) return;
    const now = Date.now();
    const question = game.questions[index];
    const lasts = phase === 'ready' && question ? readingMs(question) : phase === 'open' ? game.settings.secs * 1000 : 0;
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
        if (game.phase === 'lobby') return this.players.length ? this.go('ready', 0) : undefined;
        if (game.phase === 'ready') return this.go('open');
        if (game.phase === 'open') return this.go('closed');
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
        const settings = cleanSettings(message.settings ?? game.settings);
        const questions = pick(settings, game.used);
        if (questions.length === 0) return;
        this.answers = [];
        this.ctx.storage.sql.exec('DELETE FROM answers');
        this.game = { ...game, settings, questions, index: 0, used: [...new Set([...game.used, ...questions.map((q) => q.id)])] };
        return this.go('lobby', 0);
      }
      case 'lock':
        await this.save({ ...game, locked: message.on === true, expiresAt: Math.max(game.expiresAt, Date.now() + AFTER_FINAL_MS) });
        return this.tell(false);
      case 'remove': return this.remove(message.id);
      case 'finish': return this.clear();
    }
  }

  private async remove(id: unknown): Promise<void> {
    if (!this.players.some((p) => p.id === id)) return;
    this.players = this.players.filter((p) => p.id !== id);
    this.answers = this.answers.filter((a) => a.player !== id);
    this.ctx.storage.sql.exec('DELETE FROM players WHERE id = ?', id as number);
    this.ctx.storage.sql.exec('DELETE FROM answers WHERE player = ?', id as number);
    for (const ws of this.ctx.getWebSockets()) {
      const seat = this.seat(ws);
      if (seat?.role !== 'student' || seat.id !== id) continue;
      this.send(ws, { t: 'no', why: 'removed' });
      ws.serializeAttachment({ room: seat.room, role: 'new', at: Date.now() } satisfies Seat);
    }
    if (!(await this.closeIfAllIn())) this.tell(false);
  }

  override async alarm(): Promise<void> {
    const { game } = this;
    if (!game) return;
    const now = Date.now();
    if (game.endsAt && now >= game.endsAt) return this.go(game.phase === 'ready' ? 'open' : 'closed');
    if (now >= game.expiresAt) return this.clear();
    await this.save(game);
  }
}
