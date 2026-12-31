// Cloudflare D1 store for the Live Scores Worker.
// Tables are created on first use, so a fresh database works without a
// separate migration step.

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS presence (token TEXT PRIMARY KEY, last_seen INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS presence_seen_idx ON presence(last_seen)',
  'CREATE TABLE IF NOT EXISTS scores (name_key TEXT PRIMARY KEY, name TEXT NOT NULL, owner_token TEXT NOT NULL, best_crumbs REAL NOT NULL, cps REAL NOT NULL, touched_at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS scores_best_idx ON scores(best_crumbs DESC, name_key ASC)',
  'CREATE INDEX IF NOT EXISTS scores_owner_idx ON scores(owner_token)',
  'CREATE TABLE IF NOT EXISTS rate_limits (rate_key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL)',
];

const PRESENCE_RETENTION_MS = 60 * 60 * 1000;

function mapRow(row) {
  if (!row) return null;
  return {
    key: row.name_key,
    name: row.name,
    ownerToken: row.owner_token,
    bestCrumbs: Number(row.best_crumbs),
    cps: Number(row.cps),
    touchedAt: Number(row.touched_at),
  };
}

export function createD1Store(db) {
  if (!db || typeof db.prepare !== 'function') throw new Error('createD1Store needs a D1 binding');
  let readyPromise = null;

  function ready() {
    if (!readyPromise) {
      readyPromise = (async () => {
        for (const sql of SCHEMA) await db.prepare(sql).run();
      })().catch((error) => {
        readyPromise = null;
        throw error;
      });
    }
    return readyPromise;
  }

  return {
    async touchPresence(token, at) {
      await ready();
      await db.prepare('DELETE FROM presence WHERE last_seen < ?').bind(at - PRESENCE_RETENTION_MS).run();
      await db
        .prepare('INSERT INTO presence (token, last_seen) VALUES (?, ?) ON CONFLICT(token) DO UPDATE SET last_seen = excluded.last_seen')
        .bind(token, at)
        .run();
    },
    async countPresence(since) {
      await ready();
      const row = await db.prepare('SELECT COUNT(*) AS n FROM presence WHERE last_seen > ?').bind(since).first();
      return Number(row && row.n) || 0;
    },
    async getScore(key) {
      await ready();
      const row = await db
        .prepare('SELECT name_key, name, owner_token, best_crumbs, cps, touched_at FROM scores WHERE name_key = ?')
        .bind(key)
        .first();
      return mapRow(row);
    },
    async putScore(row) {
      await ready();
      await db
        .prepare(
          'INSERT INTO scores (name_key, name, owner_token, best_crumbs, cps, touched_at) VALUES (?, ?, ?, ?, ?, ?) ' +
            'ON CONFLICT(name_key) DO UPDATE SET name = excluded.name, owner_token = excluded.owner_token, ' +
            'best_crumbs = excluded.best_crumbs, cps = excluded.cps, touched_at = excluded.touched_at'
        )
        .bind(row.key, row.name, row.ownerToken, row.bestCrumbs, row.cps, row.touchedAt)
        .run();
    },
    async removeOtherNames(token, keepKey) {
      await ready();
      await db.prepare('DELETE FROM scores WHERE owner_token = ? AND name_key <> ?').bind(token, keepKey).run();
    },
    async topScores(limit) {
      await ready();
      const res = await db
        .prepare('SELECT name_key, name, owner_token, best_crumbs, cps, touched_at FROM scores ORDER BY best_crumbs DESC, name_key ASC LIMIT ?')
        .bind(limit)
        .all();
      return (res.results || []).map(mapRow);
    },
    async countAhead(best, key) {
      await ready();
      const row = await db
        .prepare('SELECT COUNT(*) AS n FROM scores WHERE best_crumbs > ? OR (best_crumbs = ? AND name_key < ?)')
        .bind(best, best, key)
        .first();
      return Number(row && row.n) || 0;
    },
    async bumpRate(key, at, windowMs) {
      await ready();
      const row = await db.prepare('SELECT window_start, count FROM rate_limits WHERE rate_key = ?').bind(key).first();
      if (!row) {
        await db.prepare('INSERT OR REPLACE INTO rate_limits (rate_key, window_start, count) VALUES (?, ?, 1)').bind(key, at).run();
        return 1;
      }
      if (at - Number(row.window_start) >= windowMs) {
        await db.prepare('UPDATE rate_limits SET window_start = ?, count = 1 WHERE rate_key = ?').bind(at, key).run();
        return 1;
      }
      const next = Number(row.count) + 1;
      await db.prepare('UPDATE rate_limits SET count = ? WHERE rate_key = ?').bind(next, key).run();
      return next;
    },
  };
}
