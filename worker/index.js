// Standalone Live Scores Worker entry (optional).
// The live site serves the same routes from the site Worker (../worker.js)
// through /api/presence and /api/scores. Use this entry if you want to host
// the live service as its own Cloudflare Worker with a D1 binding named DB.
// See worker/README.md for deploy notes.

import { createD1Store } from './d1-store.js';
import { createLiveHandler } from './live.js';

let store = null;

export default {
  async fetch(request, env) {
    if (!env || !env.DB) {
      return new Response(JSON.stringify({ ok: false, code: 'offline', error: 'Live scores are unavailable.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' },
      });
    }
    if (!store) store = createD1Store(env.DB);
    const live = createLiveHandler({ store });
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    return live.handle(request, ip);
  },
};
