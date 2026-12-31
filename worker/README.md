# Live Scores Worker

The Live Scores service is small and dependency-free. It powers the player count pill, the Live Scores panel and name claims on Pigeon Clicker.

## Routes

| Route | Method | Body | Returns |
| --- | --- | --- | --- |
| `/api/presence` | `POST` | `{ "token": "<device token>" }` | `{ ok, online }` where `online` is the number of distinct tokens seen in the last 60 seconds |
| `/api/scores` | `POST` | `{ "token", "name", "crumbs", "cps" }` | `{ ok, name, rank, you: { rank, name, crumbs, cps }, top: [ { rank, name, crumbs, cps } ], online }` |
| any | `OPTIONS` | — | `204` with CORS headers |

Error replies are JSON `{ ok: false, code, error }`:

| Status | Code | Meaning |
| --- | --- | --- |
| `400` | `bad_request`, `token`, `length`, `clean`, `spaces`, `charset`, `crumbs`, `cps`, `name` | Invalid body, token, name or score |
| `409` | `taken` | `That name is taken. Pick another.` |
| `413` | `too_large` | Body over the size cap |
| `429` | `rate` | Too many requests from this IP or device token |

## Rules

- Names: 3–16 characters, letters, numbers and spaces only, no leading or trailing spaces, bad-word filter after normalising case, spaces, punctuation and leetspeak. The rules live in `names.js` and are shared with the browser (`src/live.js`, `src/main.js`).
- Names are unique case-insensitively. A device token owns one name; the same device may ask for its own name (including another capitalisation) and renaming releases the old name. A name untouched for 60 days can be released to another device.
- The board stores the best stash per name (crumbs) and the crumbs per second sent with the latest accepted score. Rank order is best stash, then name; top 5 plus your rank are returned.
- A score post also counts as presence.
- Limits: per-IP and per-token request windows, a 2 KB body cap, a crumbs/cps range cap and a token format of 16–64 characters `[A-Za-z0-9_-]`.
- Scores are accepted as sent by the browser. This is a friendly board; there are no replay checks and no server authority over game progress.
- No secrets, no login, no cookies and no personal data beyond the display name.

## How it is hosted now

The live routes run on the same Sites Worker as the game (`../worker.js`), so the client's default build-time URL `/api` needs no configuration. The D1 database is bound as `DB` in both the preview and production environments. `d1-store.js` creates and uses three tables lazily:

- `presence (token PRIMARY KEY, last_seen)`
- `scores (name_key PRIMARY KEY, token, name, name_key, crumbs, cps, updated_at)`
- `rate_limits (bucket PRIMARY KEY, count, reset_at)`

The game's `freebuff-site.json` lists `worker.js`, `worker/live.js`, `worker/d1-store.js` and `worker/names.js` as Worker modules and `dist` as the assets directory.

If the `DB` binding is missing, or storage fails, `/api/*` replies `503` and the game keeps working with the live service off (pill hidden, last list kept, one quiet line).

## Hosting it as its own Worker (optional)

1. Create a D1 database and a KV-free Worker with the files in this folder: `index.js` (entry), `live.js`, `d1-store.js`, `names.js`.
2. Put the real database id in `wrangler.toml` (the committed id is a placeholder).
3. Apply the schema (the store also creates it lazily on first use):

   ```sql
   CREATE TABLE IF NOT EXISTS presence (token TEXT PRIMARY KEY, last_seen INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS scores (name_key TEXT PRIMARY KEY, token TEXT NOT NULL, name TEXT NOT NULL, crumbs REAL NOT NULL, cps REAL NOT NULL, updated_at INTEGER NOT NULL);
   CREATE INDEX IF NOT EXISTS scores_rank ON scores (crumbs DESC, name_key ASC);
   CREATE TABLE IF NOT EXISTS rate_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL);
   ```

4. Deploy with `wrangler deploy` (run inside `worker/`).
5. Build the game with the Worker URL: `VITE_LIVE_API_URL=https://<your-worker-host> npm run build`, then deploy `dist/` as usual. Use `VITE_LIVE_API_URL=off npm run build` to turn live scores off.

`CF-Connecting-IP` is used for the per-IP limit when present. Responses send `Access-Control-Allow-Origin: *` so the game can call a Worker on another host.

## Tests

`tests/live.test.js` exercises the handler with an in-memory store (`createMemoryStore` from `live.js`) and the client/gate fallback logic; `tests/names.test.js` covers the shared name rules, tokens and save fields.
