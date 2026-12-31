// Live Scores Worker logic: presence pings and the public scores board.
// Storage is injected (D1 in production, a memory store in tests) so the
// handler can be tested without a browser or Cloudflare runtime.

import { NAME_COUNT, NAME_MESSAGES, NAME_RELEASE_MS, isValidToken, validateName } from './names.js';

export const LIVE_DEFAULTS = Object.freeze({
  bodyBytes: 2048,
  presenceWindowMs: 60_000,
  nameReleaseMs: NAME_RELEASE_MS,
  ipWindowMs: 60_000,
  ipMax: 120,
  tokenWindowMs: 60_000,
  tokenMax: 30,
  topCount: NAME_COUNT,
  maxScore: 1e100,
});

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(),
    },
  });
}

function fail(status, code, error) {
  return jsonResponse({ ok: false, code, error }, status);
}

function routeOf(pathname) {
  const path = String(pathname || '').replace(/\/+$/, '');
  if (path === '/presence' || path.endsWith('/presence')) return 'presence';
  if (path === '/scores' || path.endsWith('/scores')) return 'scores';
  return null;
}

async function readJson(request, maxBytes) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declared) && declared > maxBytes) return { error: 'too_large' };
  let text;
  try {
    text = await request.text();
  } catch {
    return { error: 'bad_json' };
  }
  if (typeof text !== 'string' || !text) return { error: 'bad_json' };
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > maxBytes) return { error: 'too_large' };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'bad_json' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: 'bad_json' };
  return { data };
}

function scoreNumber(value, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.min(max, value);
}

/**
 * Build the live handler for a store.
 * Store methods (all may be async):
 *   touchPresence(token, at)
 *   countPresence(since) -> number of tokens with lastSeen > since
 *   getScore(key) -> { key, name, ownerToken, bestCrumbs, cps, touchedAt } | null
 *   putScore(row)
 *   removeOtherNames(token, keepKey)
 *   topScores(limit) -> rows ordered by bestCrumbs DESC, key ASC
 *   countAhead(bestCrumbs, key) -> number of rows ranked above
 *   bumpRate(key, at, windowMs) -> count in the current window
 */
export function createLiveHandler({ store, now = () => Date.now(), limits = {} } = {}) {
  if (!store) throw new Error('createLiveHandler needs a store');
  const cfg = { ...LIVE_DEFAULTS, ...limits };

  async function allow(key, at, windowMs, max) {
    const count = await store.bumpRate(key, at, windowMs);
    return count <= max;
  }

  async function handlePresence(request, ip, at) {
    const body = await readJson(request, cfg.bodyBytes);
    if (body.error === 'too_large') return fail(413, 'too_large', 'Request is too large.');
    if (body.error) return fail(400, 'bad_json', 'Bad request.');
    const { token } = body.data;
    if (!isValidToken(token)) return fail(400, 'token', 'Bad device token.');
    if (!(await allow(`ip:${ip}`, at, cfg.ipWindowMs, cfg.ipMax))) return fail(429, 'rate', 'Too many requests. Slow down.');
    if (!(await allow(`token:${token}`, at, cfg.tokenWindowMs, cfg.tokenMax))) return fail(429, 'rate', 'Too many requests. Slow down.');
    await store.touchPresence(token, at);
    const online = await store.countPresence(at - cfg.presenceWindowMs);
    return jsonResponse({ ok: true, online });
  }

  async function handleScores(request, ip, at) {
    const body = await readJson(request, cfg.bodyBytes);
    if (body.error === 'too_large') return fail(413, 'too_large', 'Request is too large.');
    if (body.error) return fail(400, 'bad_json', 'Bad request.');
    const { token, name, crumbs, cps } = body.data;
    if (!isValidToken(token)) return fail(400, 'token', 'Bad device token.');
    const nameCheck = validateName(name);
    if (!nameCheck.ok) return fail(400, nameCheck.code, nameCheck.message);
    const stash = scoreNumber(crumbs, cfg.maxScore);
    const rate = scoreNumber(cps, cfg.maxScore);
    if (stash === null || rate === null) return fail(400, 'score', 'Bad score.');
    if (!(await allow(`ip:${ip}`, at, cfg.ipWindowMs, cfg.ipMax))) return fail(429, 'rate', 'Too many requests. Slow down.');
    if (!(await allow(`token:${token}`, at, cfg.tokenWindowMs, cfg.tokenMax))) return fail(429, 'rate', 'Too many requests. Slow down.');

    const key = name.toLowerCase();
    const existing = await store.getScore(key);
    if (existing && existing.ownerToken !== token && at - existing.touchedAt < cfg.nameReleaseMs) {
      return fail(409, 'taken', NAME_MESSAGES.taken);
    }

    const sameOwner = !!existing && existing.ownerToken === token;
    const row = {
      key,
      name: nameCheck.name,
      ownerToken: token,
      bestCrumbs: sameOwner ? Math.max(existing.bestCrumbs, stash) : stash,
      cps: rate,
      touchedAt: at,
    };
    // Posting a score is also a sign of life, so score posts count toward the
    // online number even before the next presence ping arrives.
    await store.touchPresence(token, at);
    // One device owns at most one name: claiming a new name releases the old one.
    await store.removeOtherNames(token, key);
    await store.putScore(row);

    const ahead = await store.countAhead(row.bestCrumbs, key);
    const topRows = await store.topScores(cfg.topCount);
    const online = await store.countPresence(at - cfg.presenceWindowMs);
    const rank = ahead + 1;
    return jsonResponse({
      ok: true,
      name: row.name,
      rank,
      you: { rank, name: row.name, crumbs: row.bestCrumbs, cps: row.cps },
      top: topRows.map((entry, index) => ({
        rank: index + 1,
        name: entry.name,
        crumbs: entry.bestCrumbs,
        cps: entry.cps,
      })),
      online,
    });
  }

  async function handle(request, ip = 'unknown') {
    const url = new URL(request.url);
    const route = routeOf(url.pathname);
    if (!route) return fail(404, 'not_found', 'Not found.');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
    if (request.method !== 'POST') return fail(405, 'method', 'Use POST.');
    const at = Number(now());
    try {
      if (route === 'presence') return await handlePresence(request, ip, at);
      return await handleScores(request, ip, at);
    } catch {
      return fail(500, 'server', 'Live scores are unavailable.');
    }
  }

  return { handle, config: cfg };
}

/** Small in-memory store with the same contract as the D1 store (tests, local tools). */
export function createMemoryStore() {
  const presence = new Map();
  const scores = new Map();
  const rates = new Map();
  return {
    presence,
    scores,
    rates,
    async touchPresence(token, at) {
      presence.set(token, at);
    },
    async countPresence(since) {
      let count = 0;
      for (const lastSeen of presence.values()) if (lastSeen > since) count += 1;
      return count;
    },
    async getScore(key) {
      const row = scores.get(key);
      return row ? { ...row } : null;
    },
    async putScore(row) {
      scores.set(row.key, { ...row });
    },
    async removeOtherNames(token, keepKey) {
      for (const [key, row] of scores) {
        if (row.ownerToken === token && key !== keepKey) scores.delete(key);
      }
    },
    async topScores(limit) {
      return [...scores.values()]
        .sort((a, b) => b.bestCrumbs - a.bestCrumbs || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
        .slice(0, limit)
        .map((row) => ({ ...row }));
    },
    async countAhead(best, key) {
      let count = 0;
      for (const row of scores.values()) {
        if (row.bestCrumbs > best || (row.bestCrumbs === best && row.key < key)) count += 1;
      }
      return count;
    },
    async bumpRate(key, at, windowMs) {
      const current = rates.get(key);
      if (!current || at - current.start >= windowMs) {
        rates.set(key, { start: at, count: 1 });
        return 1;
      }
      current.count += 1;
      return current.count;
    },
  };
}
