// Worker for the Pigeon Clicker site.
//   /api/presence  Live Scores presence ping (D1 table "presence")
//   /api/scores    Live Scores board (D1 table "scores")
// Everything else is served from the static build in dist/.
// The live routes return 503 when no DB binding is attached, so the game
// keeps working with the live service off.

import { createD1Store } from './worker/d1-store.js';
import { createLiveHandler } from './worker/live.js';

let livePromise = null;

async function getLive(env) {
  if (!env || !env.DB) return null;
  if (!livePromise) {
    livePromise = Promise.resolve()
      .then(() => createLiveHandler({ store: createD1Store(env.DB) }))
      .catch((error) => {
        livePromise = null;
        throw error;
      });
  }
  return livePromise;
}

function liveOff() {
  return new Response(JSON.stringify({ ok: false, code: 'offline', error: 'Live scores are unavailable.' }), {
    status: 503,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/presence' || url.pathname === '/api/scores') {
      let live;
      try {
        live = await getLive(env);
      } catch {
        return liveOff();
      }
      if (!live) return liveOff();
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      try {
        return await live.handle(request, ip);
      } catch {
        return liveOff();
      }
    }
    return env.ASSETS.fetch(request);
  },
};
