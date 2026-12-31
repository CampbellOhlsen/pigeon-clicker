import test from 'node:test';
import assert from 'node:assert/strict';
import { createLiveHandler, createMemoryStore } from '../worker/live.js';
import { NAME_MESSAGES, generateDeviceToken } from '../worker/names.js';
import {
  LIVE_NOTES,
  createLiveClient,
  createNameGate,
  evaluateNameInput,
  postJson,
  resolveLiveBase,
} from '../src/live.js';

const TOKEN_A = 'token-aaaaaaaaaaaaaaaaaaaa';
const TOKEN_B = 'token-bbbbbbbbbbbbbbbbbbbb';
const TOKEN_C = 'token-cccccccccccccccccccc';
const DAY = 24 * 60 * 60 * 1000;

function setup(options = {}) {
  let clock = 1_000_000;
  const store = createMemoryStore();
  const handler = createLiveHandler({ store, now: () => clock, limits: options.limits || {} });
  return {
    store,
    handler,
    get now() {
      return clock;
    },
    set now(value) {
      clock = value;
    },
    advance(ms) {
      clock += ms;
    },
  };
}

function post(handler, path, body, { ip = '203.0.113.5', raw = null, method = 'POST', headers = {} } = {}) {
  const request = new Request(`https://live.test${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: method === 'POST' || method === 'PUT' ? (raw !== null ? raw : JSON.stringify(body)) : undefined,
  });
  return handler.handle(request, ip);
}

async function json(res) {
  return { status: res.status, data: await res.json(), headers: res.headers };
}

function scoreBody(token, name, crumbs, cps = 5) {
  return { token, name, crumbs, cps };
}

test('presence counts distinct tokens seen in the last 60 seconds', async () => {
  const env = setup();
  let res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }));
  assert.equal(res.status, 200);
  assert.deepEqual(res.data, { ok: true, online: 1 });

  // The same tab pinging again is not counted twice.
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }));
  assert.equal(res.data.online, 1);

  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_B }));
  assert.equal(res.data.online, 2);

  // 59s later both tabs are still inside the one-minute window.
  env.advance(59_000);
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }));
  assert.equal(res.data.online, 2);

  // 60s after B's ping, B drops out; A's fresh ping keeps A in.
  env.advance(1_000);
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }));
  assert.equal(res.data.online, 1);

  // A new tab arrives and is counted with A.
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_C }));
  assert.equal(res.data.online, 2);

  // After everyone is gone the count returns to zero.
  env.advance(61_000);
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_C }));
  assert.equal(res.data.online, 1);
});

test('the first score claim returns your rank, top list and online count', async () => {
  const env = setup();
  await post(env.handler, '/api/presence', { token: TOKEN_A });
  const res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Crumb Lord', 87, 0)));
  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.name, 'Crumb Lord');
  assert.equal(res.data.rank, 1);
  assert.deepEqual(res.data.you, { rank: 1, name: 'Crumb Lord', crumbs: 87, cps: 0 });
  assert.equal(res.data.top.length, 1);
  assert.deepEqual(res.data.top[0], { rank: 1, name: 'Crumb Lord', crumbs: 87, cps: 0 });
  assert.equal(res.data.online, 1);
});

test('the board keeps the best stash per name and the latest rate', async () => {
  const env = setup();
  await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Crumb Lord', 500, 12));
  let res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Crumb Lord', 200, 7)));
  assert.equal(res.data.you.crumbs, 500, 'a lower stash does not replace the best stash');
  assert.equal(res.data.you.cps, 7, 'the rate follows the latest post');
  assert.equal(res.data.top[0].crumbs, 500);
  res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Crumb Lord', 900, 20)));
  assert.equal(res.data.you.crumbs, 900);
  assert.equal(res.data.you.cps, 20);
  assert.equal(env.store.scores.size, 1, 'one row per name');
});

test('top 5 and rank follow the stash order with a stable tie-break', async () => {
  const env = setup();
  const players = [
    ['Alpha', 100],
    ['Bravo', 900],
    ['Charley', 500],
    ['Delta', 700],
    ['Echo', 300],
    ['Foxtrot', 900],
    ['Golf', 50],
  ];
  for (let i = 0; i < players.length; i += 1) {
    const token = `token-player-${String(i).padStart(8, '0')}`;
    await post(env.handler, '/api/scores', scoreBody(token, players[i][0], players[i][1], i));
  }
  // Golf (50) is the lowest; check the top 5 from Golf's own response.
  const token = 'token-player-00000007';
  const res = await json(await post(env.handler, '/api/scores', scoreBody(token, 'Hotel', 50, 1)));
  assert.equal(res.data.rank, 8, 'rank counts every player above');
  assert.equal(res.data.top.length, 5);
  assert.deepEqual(
    res.data.top.map((row) => [row.rank, row.name, row.crumbs]),
    [
      [1, 'Bravo', 900],
      [2, 'Foxtrot', 900],
      [3, 'Delta', 700],
      [4, 'Charley', 500],
      [5, 'Echo', 300],
    ]
  );
  assert.equal(res.data.top[0].key, undefined, 'internal store keys are not exposed');
  assert.equal(env.store.scores.size, 8);
});

test('a taken name is refused case-insensitively for another device, exact message', async () => {
  const env = setup();
  await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Crumb Lord', 100, 5));
  for (const attempt of ['Crumb Lord', 'crumb lord', 'CRUMB LORD', 'cRuMb LoRd']) {
    const res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_B, attempt, 999, 50)));
    assert.equal(res.status, 409, `${attempt} is refused`);
    assert.equal(res.data.ok, false);
    assert.equal(res.data.code, 'taken');
    assert.equal(res.data.error, 'That name is taken. Pick another.');
    assert.equal(res.data.error, NAME_MESSAGES.taken);
  }
  assert.equal(env.store.scores.get('crumb lord').ownerToken, TOKEN_A);
  assert.equal(env.store.scores.get('crumb lord').bestCrumbs, 100);
  assert.equal(env.store.scores.size, 1, 'the refused device did not get a row');
});

test('the same device keeps its name, including casing updates', async () => {
  const env = setup();
  await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Crumb Lord', 10, 1));
  const res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'CRUMB LORD', 20, 2)));
  assert.equal(res.status, 200);
  assert.equal(res.data.name, 'CRUMB LORD');
  assert.equal(res.data.you.crumbs, 20);
  assert.equal(env.store.scores.size, 1);
  const taken = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_B, 'Crumb Lord', 50, 1)));
  assert.equal(taken.status, 409);
});

test('a name untouched for 60 days can be released to a new device', async () => {
  const env = setup();
  await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Old Timer', 5_000, 40));
  env.advance(59 * DAY);
  let res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_B, 'Old Timer', 10, 1)));
  assert.equal(res.status, 409, 'still owned after 59 days');

  env.advance(1 * DAY); // 60 days exactly since the last touch
  res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_B, 'Old Timer', 10, 1)));
  assert.equal(res.status, 200, 'released after 60 untouched days');
  assert.equal(res.data.name, 'Old Timer');
  assert.equal(res.data.you.crumbs, 10, 'the new owner starts a fresh stash');
  assert.equal(env.store.scores.get('old timer').ownerToken, TOKEN_B);

  // The old device now has to pick another name.
  const old = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Old Timer', 9_000, 99)));
  assert.equal(old.status, 409);
});

test('the same device keeps its name after more than 60 days away', async () => {
  const env = setup();
  await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Loyal Pigeon', 400, 9));
  env.advance(90 * DAY);
  const res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Loyal Pigeon', 50, 3)));
  assert.equal(res.status, 200);
  assert.equal(res.data.you.crumbs, 400, 'best stash is kept for the same device');
  assert.equal(res.data.name, 'Loyal Pigeon');
});

test('one device owns one name: claiming a new name releases the old one', async () => {
  const env = setup();
  await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'First Name', 100, 2));
  const res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Second Name', 100, 2)));
  assert.equal(res.status, 200);
  const names = [...env.store.scores.keys()].sort();
  assert.deepEqual(names, ['second name']);
  const other = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_B, 'First Name', 7, 1)));
  assert.equal(other.status, 200, 'the released name can be claimed by another device');
});

test('the Worker validates names again and refused names never reach the board', async () => {
  const env = setup();
  const cases = [
    ['ab', 400, 'length'],
    ['a'.repeat(17), 400, 'length'],
    ['Crumb_Lord', 400, 'charset'],
    ['Crumb!', 400, 'charset'],
    [' Crumb Lord', 400, 'spaces'],
    ['Crumb Lord ', 400, 'spaces'],
    ['sh1t', 400, 'clean'],
    ['F.U.C.K', 400, 'clean'],
    ['@$$', 400, 'clean'],
    ['b!tch', 400, 'clean'],
  ];
  for (const [name, status, code] of cases) {
    const res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, name, 10, 1)));
    assert.equal(res.status, status, `${name} status`);
    assert.equal(res.data.ok, false);
    assert.equal(res.data.code, code, `${name} code`);
    if (code === 'clean') assert.equal(res.data.error, 'Pick a cleaner name.');
  }
  assert.equal(env.store.scores.size, 0, 'no refused name got a board row');
  const lonely = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_A, 'Clean Pigeon', 1, 0)));
  assert.equal(lonely.status, 200);
  assert.equal(lonely.data.top.length, 1);
});

test('rate limits apply per IP and per device token, then reset', async () => {
  const env = setup({ limits: { ipMax: 5, tokenMax: 2, ipWindowMs: 60_000, tokenWindowMs: 60_000 } });
  let res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }, { ip: '198.51.100.1' }));
  assert.equal(res.status, 200);
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }, { ip: '198.51.100.1' }));
  assert.equal(res.status, 200);
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }, { ip: '198.51.100.1' }));
  assert.equal(res.status, 429, 'third request for the same token in a minute is limited');
  assert.equal(res.data.code, 'rate');

  // Another device from the same address still has IP budget left (3 of 5 used).
  res = await json(await post(env.handler, '/api/scores', scoreBody(TOKEN_B, 'Second Tab', 5, 1), { ip: '198.51.100.1' }));
  assert.equal(res.status, 200);
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_C }, { ip: '198.51.100.1' }));
  assert.equal(res.status, 200);
  res = await json(await post(env.handler, '/api/scores', scoreBody('token-dddddddddddddddddddd', 'Sixth Call', 5, 1), { ip: '198.51.100.1' }));
  assert.equal(res.status, 429, 'sixth call from one address is limited');

  // A different address with a fresh device is unaffected.
  res = await json(await post(env.handler, '/api/presence', { token: 'token-eeeeeeeeeeeeeeeeeeee' }, { ip: '198.51.100.2' }));
  assert.equal(res.status, 200);

  // After the window the same token and address work again.
  env.advance(61_000);
  res = await json(await post(env.handler, '/api/presence', { token: TOKEN_A }, { ip: '198.51.100.1' }));
  assert.equal(res.status, 200);
});

test('both endpoints cap request size and validate the request shape', async () => {
  const env = setup();
  const huge = JSON.stringify({ token: TOKEN_A, name: 'Big Name', crumbs: 1, cps: 1, junk: 'x'.repeat(3000) });
  let res = await json(await post(env.handler, '/api/scores', null, { raw: huge }));
  assert.equal(res.status, 413);
  assert.equal(res.data.code, 'too_large');

  const hugePresence = JSON.stringify({ token: TOKEN_A, junk: 'x'.repeat(3000) });
  res = await json(await post(env.handler, '/api/presence', null, { raw: hugePresence }));
  assert.equal(res.status, 413);

  res = await json(await post(env.handler, '/api/scores', null, { raw: '{not json' }));
  assert.equal(res.status, 400);
  assert.equal(res.data.code, 'bad_json');

  res = await json(await post(env.handler, '/api/scores', null, { raw: '[1,2,3]' }));
  assert.equal(res.status, 400);

  res = await json(await post(env.handler, '/api/presence', { token: 'short' }));
  assert.equal(res.status, 400);
  assert.equal(res.data.code, 'token');

  res = await json(await post(env.handler, '/api/scores', scoreBody('bad token', 'Crumb Lord', 1, 1)));
  assert.equal(res.status, 400);
  assert.equal(res.data.code, 'token');

  for (const badScore of [
    { token: TOKEN_A, name: 'Crumb Lord', crumbs: '100', cps: 1 },
    { token: TOKEN_A, name: 'Crumb Lord', crumbs: -5, cps: 1 },
    { token: TOKEN_A, name: 'Crumb Lord', crumbs: 5, cps: null },
    { token: TOKEN_A, name: 'Crumb Lord', crumbs: 5 },
  ]) {
    res = await json(await post(env.handler, '/api/scores', badScore));
    assert.equal(res.status, 400);
    assert.equal(res.data.code, 'score');
  }
  assert.equal(env.store.scores.size, 0);

  res = await json(await post(env.handler, '/api/scores', null, { method: 'GET' }));
  assert.equal(res.status, 405);
  res = await json(await post(env.handler, '/nope', {}));
  assert.equal(res.status, 404);
});

test('preflight requests get CORS headers and POST replies are not cached', async () => {
  const env = setup();
  const preflight = await env.handler.handle(new Request('https://live.test/api/scores', { method: 'OPTIONS' }), '1.2.3.4');
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), '*');
  assert.match(preflight.headers.get('Access-Control-Allow-Methods'), /POST/);

  const res = await post(env.handler, '/api/presence', { token: TOKEN_A });
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
  assert.match(res.headers.get('Content-Type'), /application\/json/);
});

test('the client keeps the last board when the live service goes offline', async () => {
  const board = {
    ok: true,
    name: 'Crumb Lord',
    rank: 3,
    you: { rank: 3, name: 'Crumb Lord', crumbs: 87, cps: 2 },
    top: [
      { rank: 1, name: 'Breadlord', crumbs: 4_880_000, cps: 1234 },
      { rank: 2, name: 'Crumb Queen', crumbs: 3_100_000, cps: 860 },
    ],
    online: 12,
  };
  let working = true;
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    if (!working) throw new Error('offline');
    return new Response(JSON.stringify(url.endsWith('/presence') ? { ok: true, online: 12 } : board), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  const client = createLiveClient({ baseUrl: 'https://live.example/api', fetchImpl: fakeFetch });
  assert.equal(client.configured, true);
  let result = await client.submitScore({ token: TOKEN_A, name: 'Crumb Lord', crumbs: 87, cps: 2 });
  assert.equal(result.ok, true);
  assert.equal(client.view().online, 12);
  assert.equal(client.view().offline, false);
  assert.equal(client.view().board.top.length, 2);
  assert.equal(calls[0].url, 'https://live.example/api/scores');

  working = false;
  result = await client.submitScore({ token: TOKEN_A, name: 'Crumb Lord', crumbs: 90, cps: 3 });
  assert.equal(result.ok, false);
  assert.equal(result.offline, true);
  assert.equal(client.view().offline, true);
  assert.equal(client.view().online, null);
  assert.equal(client.view().board.top[0].name, 'Breadlord', 'the last list is kept');
  assert.equal(client.view().board.rank, 3);

  result = await client.pingPresence(TOKEN_A);
  assert.equal(result.offline, true);
  assert.equal(client.view().online, null);

  // A later good ping brings the pill and LIVE tag back.
  working = true;
  result = await client.pingPresence(TOKEN_A);
  assert.equal(result.ok, true);
  assert.equal(client.view().online, 12);
  assert.equal(client.view().offline, false);

  assert.equal(LIVE_NOTES.live, 'Scores update live while you play.');
  assert.match(LIVE_NOTES.offlineLast, /offline/i);
});

test('the client handles a taken name, a rate limit and a missing live URL', async () => {
  const takenFetch = async () =>
    new Response(JSON.stringify({ ok: false, code: 'taken', error: NAME_MESSAGES.taken }), {
      status: 409,
      headers: { 'Content-Type': 'application/json' },
    });
  const client = createLiveClient({ baseUrl: '/api', fetchImpl: takenFetch });
  const taken = await client.submitScore({ token: TOKEN_A, name: 'Crumb Lord', crumbs: 1, cps: 0 });
  assert.equal(taken.ok, false);
  assert.equal(taken.offline, false);
  assert.equal(taken.code, 'taken');
  assert.equal(client.state.lastError, 'taken');

  const limitedFetch = async () =>
    new Response(JSON.stringify({ ok: false, code: 'rate', error: 'Too many requests. Slow down.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  const limited = createLiveClient({ baseUrl: '/api', fetchImpl: limitedFetch });
  const rate = await limited.pingPresence(TOKEN_A);
  assert.equal(rate.ok, false);
  assert.equal(rate.offline, false);
  assert.equal(rate.code, 'rate');

  // No Worker configured: every call resolves to a quiet offline result.
  const off = createLiveClient({ baseUrl: 'off', fetchImpl: async () => { throw new Error('must not be called'); } });
  assert.equal(off.configured, false);
  assert.equal(off.view().offline, true);
  assert.equal((await off.pingPresence(TOKEN_A)).disabled, true);
  assert.equal((await off.submitScore({ token: TOKEN_A, name: 'Crumb Lord', crumbs: 1, cps: 0 })).disabled, true);
  assert.equal(resolveLiveBase(undefined), '/api');
  assert.equal(resolveLiveBase('https://live.example/api///'), 'https://live.example/api');
  assert.equal(resolveLiveBase('off'), '');
  assert.equal(resolveLiveBase(''), '');
});

test('postJson never throws on network errors or timeouts', async () => {
  const offline = await postJson('/api/presence', { token: TOKEN_A }, { fetchImpl: async () => { throw new TypeError('failed'); }, timeoutMs: 0 });
  assert.equal(offline.ok, false);
  assert.equal(offline.offline, true);

  const slow = (url, init) =>
    new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new Error('aborted')));
    });
  const timedOut = await postJson('/api/presence', { token: TOKEN_A }, { fetchImpl: slow, timeoutMs: 25 });
  assert.equal(timedOut.ok, false);
  assert.equal(timedOut.offline, true);
  assert.equal(timedOut.timedOut, true);

  const badBody = await postJson('/api/presence', { token: TOKEN_A }, { fetchImpl: async () => new Response('<html>oops</html>', { status: 502 }), timeoutMs: 0 });
  assert.equal(badBody.offline, true);

  const unconfigured = await createLiveClient({ baseUrl: '' }).submitScore({ token: TOKEN_A, name: 'Crumb Lord', crumbs: 1, cps: 0 });
  assert.equal(unconfigured.offline, true);
});

test('name card button state follows the input rules', () => {
  let state = evaluateNameInput('');
  assert.equal(state.canSubmit, false);
  assert.equal(state.error, '');

  state = evaluateNameInput('ab');
  assert.equal(state.canSubmit, false, 'too short');
  assert.equal(state.code, 'length');
  assert.equal(state.showError, false, 'no nagging before 3 characters');

  state = evaluateNameInput('abc');
  assert.equal(state.canSubmit, true);
  assert.equal(state.tooShort, false);

  state = evaluateNameInput('a'.repeat(17));
  assert.equal(state.canSubmit, false);
  assert.equal(state.over, true);
  assert.equal(state.showError, true);

  state = evaluateNameInput(' Crumb');
  assert.equal(state.canSubmit, false);
  assert.equal(state.error, 'Remove the space at the start or end.');
  assert.equal(state.showError, true);

  state = evaluateNameInput('Crumb!');
  assert.equal(state.canSubmit, false);
  assert.equal(state.error, 'Use only letters, numbers and spaces.');

  state = evaluateNameInput('sh1t');
  assert.equal(state.canSubmit, false);
  assert.equal(state.error, 'Pick a cleaner name.');
  assert.equal(state.showError, true);

  state = evaluateNameInput('Crumb Lord');
  assert.equal(state.canSubmit, true);
  assert.equal(state.error, '');
});

test('name gate: a refused name never calls accept and keeps the typed name', async () => {
  const accepted = [];
  let claimResult = { ok: false, code: 'taken' };
  const gate = createNameGate({
    claim: async () => claimResult,
    accept: (value) => accepted.push(value),
  });

  let state = gate.setValue('ab');
  assert.equal(state.canSubmit, false);
  assert.equal(state.error, '');

  // Submitting an invalid name (simulated Enter) calls neither claim nor accept.
  state = await gate.submit();
  assert.equal(gate.claimCalls, 0);
  assert.equal(accepted.length, 0);
  assert.equal(state.done, false);
  assert.equal(state.error, 'Names must be 3 to 16 characters.');

  // Bad words are stopped in the browser before the Worker is asked.
  state = gate.setValue('sh1t');
  assert.equal(state.error, 'Pick a cleaner name.');
  assert.equal(state.canSubmit, false);
  state = await gate.submit();
  assert.equal(gate.claimCalls, 0, 'the Worker is not even asked for a rude word');
  assert.equal(accepted.length, 0);

  // A taken name is refused with the exact message; the box keeps its value
  // and the button works again so the player can try another name.
  state = gate.setValue('Crumb Lord');
  assert.equal(state.canSubmit, true);
  state = await gate.submit();
  assert.equal(gate.claimCalls, 1);
  assert.equal(state.error, 'That name is taken. Pick another.');
  assert.equal(state.value, 'Crumb Lord');
  assert.equal(state.busy, false);
  assert.equal(state.canSubmit, true);
  assert.equal(state.done, false);
  assert.equal(accepted.length, 0, 'a refused name is never accepted or saved');

  // Typing again clears the error and leads to a clean accept.
  state = gate.setValue('Crumb Lord 2');
  assert.equal(state.error, '');
  claimResult = { ok: true, data: { rank: 4 } };
  state = await gate.submit();
  assert.equal(state.done, true);
  assert.equal(accepted.length, 1);
  assert.deepEqual(accepted[0].name, 'Crumb Lord 2');
  assert.equal(accepted[0].offline, false);
  assert.equal(gate.claimCalls, 2);

  // A completed gate ignores extra submits and edits.
  await gate.submit();
  gate.setValue('Other');
  assert.equal(accepted.length, 1);
  assert.equal(gate.state.value, 'Crumb Lord 2');
});

test('name gate: accepts locally when the live service is unreachable', async () => {
  const accepted = [];
  const gate = createNameGate({
    claim: async () => ({ ok: false, offline: true }),
    accept: (value) => accepted.push(value),
  });
  gate.setValue('Offline Pigeon');
  const state = await gate.submit();
  assert.equal(state.done, true);
  assert.equal(accepted.length, 1);
  assert.equal(accepted[0].name, 'Offline Pigeon');
  assert.equal(accepted[0].offline, true);

  const throwing = [];
  const gate2 = createNameGate({
    claim: async () => {
      throw new Error('network down');
    },
    accept: (value) => throwing.push(value),
  });
  gate2.setValue('Offline Pigeon');
  const state2 = await gate2.submit();
  assert.equal(state2.done, true);
  assert.equal(throwing[0].offline, true);

  // With no claim function at all (live service off) the name is still saved locally.
  const plain = [];
  const gate3 = createNameGate({ accept: (value) => plain.push(value) });
  gate3.setValue('No Worker');
  await gate3.submit();
  assert.equal(plain.length, 1);
  assert.equal(plain[0].offline, true);
});

test('end to end: refused names never reach the Worker board once either', async () => {
  const env = setup();
  // A tiny fetch that sends the client's request straight into the Worker handler.
  const fetchImpl = async (url, init) => {
    const request = new Request(url, init);
    return env.handler.handle(request, '203.0.113.9');
  };
  const client = createLiveClient({ baseUrl: 'https://live.test/api', fetchImpl });
  const accepted = [];
  const saveCalls = [];
  const makeGate = (token) =>
    createNameGate({
      claim: (name) => client.submitScore({ token, name, crumbs: 10, cps: 1 }),
      accept: (value) => {
        accepted.push(value);
        saveCalls.push({ name: value.name, token });
      },
    });

  const first = makeGate(TOKEN_A);
  first.setValue('sh1t');
  await first.submit();
  first.setValue('ab');
  await first.submit();
  assert.equal(env.store.scores.size, 0, 'refused names never reach the board');
  assert.equal(saveCalls.length, 0, 'refused names never reach the save');

  first.setValue('Bread Baron');
  let state = await first.submit();
  assert.equal(state.done, true);
  assert.equal(saveCalls.length, 1);
  assert.equal(env.store.scores.size, 1);

  const second = makeGate(TOKEN_B);
  second.setValue('bread baron');
  state = await second.submit();
  assert.equal(state.done, false);
  assert.equal(state.error, 'That name is taken. Pick another.');
  assert.equal(state.value, 'bread baron', 'the box keeps what the player typed');
  assert.equal(saveCalls.length, 1, 'the refused duplicate was not saved');
  assert.equal(env.store.scores.size, 1, 'the refused duplicate is not on the board');
  assert.equal([...env.store.scores.values()][0].ownerToken, TOKEN_A);

  second.setValue('Crumb Thief');
  state = await second.submit();
  assert.equal(state.done, true);
  assert.equal(saveCalls.length, 2);
  assert.equal(env.store.scores.size, 2);
  const view = client.view();
  assert.equal(view.online, 2);
  assert.equal(view.board.top.length, 2);
  assert.equal(view.board.you.rank, 2);
});

test('device tokens from the generator work with the Worker', async () => {
  const env = setup();
  const token = generateDeviceToken();
  const res = await json(await post(env.handler, '/api/scores', scoreBody(token, 'Token Test', 3, 0)));
  assert.equal(res.status, 200);
  assert.equal(res.data.rank, 1);
});
