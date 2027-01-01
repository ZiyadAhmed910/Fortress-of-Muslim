// Just enough of a Durable Object to test one in Node: its storage, held in memory by Node's own
// SQLite, and its name. No sockets and no clock.
import { DatabaseSync } from 'node:sqlite';

export class DurableObject {
  constructor(ctx, env) { Object.assign(this, { ctx, env }); }
}

/** How many rows were written, counted the way the free plan does (an alarm is one too). */
export const written = { rows: 0 };

export function storage() {
  let db = new DatabaseSync(':memory:');
  let alarm = null;
  const exec = (query, ...values) => {
    const ready = db.prepare(query);
    if (/^\s*SELECT/i.test(query)) {
      const rows = ready.all(...values).map((row) => ({ ...row }));
      return { rowsWritten: 0, toArray: () => rows, one: () => { if (rows.length !== 1) throw new Error(`${rows.length} rows`); return rows[0]; } };
    }
    const rowsWritten = Number(ready.run(...values).changes);
    if (!/^\s*(CREATE|DROP)/i.test(query)) written.rows += rowsWritten;
    return { rowsWritten, toArray: () => [] };
  };
  return {
    sql: { exec },
    setAlarm: async (at) => { written.rows += 1; alarm = at; }, getAlarm: async () => alarm, deleteAlarm: async () => { alarm = null; },
    deleteAll: async () => { db = new DatabaseSync(':memory:'); },
  };
}

/** A namespace of `Kind`. `all` holds the objects themselves, for a test to look inside. */
export function namespace(Kind, env) {
  const all = new Map();
  return {
    all,
    getByName(name) {
      if (!all.has(name)) all.set(name, new Kind({ storage: storage(), id: {} }, env));
      return new Proxy({}, { get: (_, call) => async (...args) => structuredClone(await all.get(name)[call](...structuredClone(args))) });
    },
  };
}
