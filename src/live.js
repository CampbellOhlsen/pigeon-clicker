// Live Scores client: talks to the Live Scores Worker, keeps the last board
// when the service is unreachable, and drives the name card gate.
// Everything here works without a DOM so Node tests can cover it.

import {
  NAME_MESSAGES,
  validateName,
} from '../worker/names.js';

export const LIVE_PRESENCE_EVERY_MS = 25_000;
export const LIVE_SCORE_EVERY_MS = 10_000;
export const LIVE_TIMEOUT_MS = 8_000;

export const LIVE_NOTES = Object.freeze({
  live: 'Scores update live while you play.',
  offlineFirst: 'Live scores are offline right now.',
  offlineLast: 'Live scores are offline. Showing the last list.',
  empty: 'No scores yet. Be the first one on the board!',
});

/**
 * Build-time Worker address. VITE_LIVE_API_URL can be a full URL
 * (https://my-worker.example) or a path (/api). Leave it empty or set it to
 * "off" to turn the live service off.
 */
export function resolveLiveBase(raw) {
  if (raw === undefined || raw === null) return '/api';
  const text = String(raw).trim();
  if (!text || /^(off|false|disabled|none)$/i.test(text)) return '';
  return text.replace(/\/+$/, '');
}

function isOfflineStatus(status) {
  return status === 0 || status === 404 || status === 408 || status >= 500;
}

/**
 * POST JSON and never throw.
 * Returns { ok: true, status, data } | { ok: false, offline: true } |
 * { ok: false, offline: false, status, code, error }.
 */
export async function postJson(url, payload, { fetchImpl = globalThis.fetch, timeoutMs = LIVE_TIMEOUT_MS } = {}) {
  if (typeof fetchImpl !== 'function') return { ok: false, offline: true };
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer = null;
  let timedOut = false;
  if (controller && timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true;
      try {
        controller.abort();
      } catch {
        /* ignore */
      }
    }, timeoutMs);
    if (timer && typeof timer.unref === 'function') timer.unref();
  }
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  } catch {
    if (timer) clearTimeout(timer);
    return { ok: false, offline: true, timedOut };
  }
  if (timer) clearTimeout(timer);
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  const ok = response.ok && data && data.ok !== false;
  if (ok) return { ok: true, status: response.status, data };
  if (isOfflineStatus(response.status) || !data) return { ok: false, offline: true, status: response.status };
  return {
    ok: false,
    offline: false,
    status: response.status,
    code: typeof data.code === 'string' ? data.code : 'error',
    error: typeof data.error === 'string' ? data.error : '',
  };
}

/** Live Scores API client. Keeps the last good board when the service goes away. */
export function createLiveClient({ baseUrl, fetchImpl = globalThis.fetch, timeoutMs = LIVE_TIMEOUT_MS } = {}) {
  const base = resolveLiveBase(baseUrl);
  const state = {
    online: null, // number of open tabs when the Worker was last reachable, null when off/unreachable
    offline: true,
    board: null, // last good { top, you, rank, online }
    lastError: null,
  };

  function view() {
    return {
      configured: !!base,
      online: state.online,
      // Before the first reply the client is only connecting, not offline.
      offline: !base || state.lastError === 'offline',
      board: state.board,
    };
  }

  async function pingPresence(token) {
    if (!base) {
      state.online = null;
      return { ok: false, offline: true, disabled: true };
    }
    const result = await postJson(`${base}/presence`, { token }, { fetchImpl, timeoutMs });
    if (result.ok) {
      state.online = Number(result.data.online) || 0;
      state.offline = false;
      state.lastError = null;
    } else if (result.offline) {
      state.online = null;
      state.offline = true;
      state.lastError = 'offline';
    }
    return result;
  }

  async function submitScore({ token, name, crumbs, cps }) {
    if (!base) {
      state.online = null;
      return { ok: false, offline: true, disabled: true };
    }
    const result = await postJson(`${base}/scores`, { token, name, crumbs, cps }, { fetchImpl, timeoutMs });
    if (result.ok) {
      const data = result.data;
      state.online = Number(data.online) || 0;
      state.offline = false;
      state.lastError = null;
      state.board = {
        top: Array.isArray(data.top) ? data.top : [],
        you: data.you || null,
        rank: Number(data.rank) || null,
        online: state.online,
      };
    } else if (result.offline) {
      state.online = null;
      state.offline = true;
      state.lastError = 'offline';
    } else {
      state.lastError = result.code || 'error';
    }
    return result;
  }

  return { base, state, view, pingPresence, submitScore, get configured() { return !!base; } };
}

/**
 * Pure state for the name card: input → button state, error text and submit
 * flow. A refused name never calls accept(), which is what saves the name
 * and sends it to the board.
 */
export function evaluateNameInput(value) {
  const raw = typeof value === 'string' ? value : '';
  const check = validateName(raw);
  const empty = raw.length === 0;
  let error = '';
  let showError = false;
  if (!check.ok && !empty) {
    error = check.message;
    // Wait until 3 characters before nagging about the length; show other
    // rule breaks (spaces, symbols, rude words) as soon as they appear.
    showError = raw.length >= 3 || check.code !== 'length';
  }
  return {
    raw,
    empty,
    valid: check.ok,
    code: check.ok ? '' : check.code,
    error,
    showError: !check.ok && showError,
    tooShort: !check.ok && check.code === 'length' && raw.length < 3,
    over: raw.length > 16,
    canSubmit: check.ok,
  };
}

export function createNameGate({ claim = null, accept = null } = {}) {
  let value = '';
  let error = '';
  let busy = false;
  let done = false;
  let accepted = null;
  let claimCalls = 0;

  function snapshot() {
    const input = evaluateNameInput(value);
    return {
      value,
      error: error || (input.showError ? input.error : ''),
      busy,
      done,
      accepted: !!accepted,
      canSubmit: input.valid && !busy && !done,
      input,
    };
  }

  function setValue(next) {
    if (busy || done) return snapshot();
    value = typeof next === 'string' ? next.slice(0, 64) : '';
    const input = evaluateNameInput(value);
    error = input.showError ? input.error : '';
    return snapshot();
  }

  function finish(name, offline, data) {
    accepted = { name, offline: !!offline };
    done = true;
    error = '';
    if (typeof accept === 'function') accept({ name, offline: !!offline, data: data || null });
  }

  async function submit() {
    if (busy || done) return snapshot();
    const input = evaluateNameInput(value);
    if (!input.valid) {
      error = input.error || NAME_MESSAGES.length;
      return snapshot();
    }
    error = '';
    busy = true;
    let result = null;
    if (typeof claim === 'function') {
      claimCalls += 1;
      try {
        result = await claim(value);
      } catch {
        result = { ok: false, offline: true };
      }
    } else {
      result = { ok: true, offline: true };
    }
    busy = false;
    if (result && result.ok) {
      finish(value, !!result.offline, result.data);
      return snapshot();
    }
    if (result && result.offline) {
      finish(value, true, null);
      return snapshot();
    }
    const code = result && result.code;
    if (code === 'taken') error = NAME_MESSAGES.taken;
    else if (code === 'clean') error = NAME_MESSAGES.clean;
    else if (code && NAME_MESSAGES[code]) error = NAME_MESSAGES[code];
    else error = 'Could not save that name. Try again.';
    return snapshot();
  }

  return {
    get state() {
      return snapshot();
    },
    get claimCalls() {
      return claimCalls;
    },
    setValue,
    submit,
  };
}
