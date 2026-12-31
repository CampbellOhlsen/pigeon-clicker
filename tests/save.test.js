import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  EVOLUTIONS,
  MAX_GAME_VALUE,
  MAX_SAVE_LENGTH,
  MAX_UPGRADE_LEVEL,
  SAVE_KEY,
  SAVE_VERSION,
  clearSavedState,
  computeOffline,
  computeSaveSeal,
  createInitialState,
  loadState,
  migrateSave,
  normalizeState,
  readSave,
  saveState,
} from '../src/game.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map);
    },
  };
}

const blockedStorage = {
  getItem() {
    throw new Error('blocked');
  },
  setItem() {
    throw new Error('blocked');
  },
  removeItem() {
    throw new Error('blocked');
  },
};

test('save and load round-trip preserves every field', () => {
  const storage = memoryStorage();
  const state = createInitialState(1000);
  state.crumbs = 1234.5;
  state.runTotal = 2000;
  state.lifetimeTotal = 9000;
  state.feathers = 15;
  state.goldenCrumbs = 4;
  state.migrations = 2;
  state.upgrades.beak = 7;
  state.upgrades.trail = 3;
  state.peckCount = 42;
  state.maxStage = 3;
  state.achievements = ['first_peck', 'crumb_collector'];
  state.unlockedAt = { first_peck: 100, crumb_collector: 500 };
  state.activeCosmetic = 'diamond';
  state.soundOn = false;
  state.buyMode = 'max';
  state.stats.upgradesBought = 11;
  state.buffs.oldLadyUntil = 2000;
  state.lastSeen = 1500;

  assert.equal(saveState(state, storage, 2000), true);
  assert.equal(state.lastSeen, 2000);
  const text = storage.getItem(SAVE_KEY);
  assert.ok(text.length < 2000, 'a full save stays small');
  assert.equal(readSave(storage, 2500).status, 'ok');

  const loaded = loadState(storage, 2500);
  assert.equal(loaded.crumbs, 1234.5);
  assert.equal(loaded.runTotal, 2000);
  assert.equal(loaded.lifetimeTotal, 9000);
  assert.equal(loaded.feathers, 15);
  assert.equal(loaded.goldenCrumbs, 4);
  assert.equal(loaded.migrations, 2);
  assert.equal(loaded.upgrades.beak, 7);
  assert.equal(loaded.upgrades.trail, 3);
  assert.equal(loaded.peckCount, 42);
  assert.equal(loaded.maxStage, 3);
  assert.deepEqual(loaded.achievements, ['first_peck', 'crumb_collector']);
  assert.deepEqual(loaded.unlockedAt, { first_peck: 100, crumb_collector: 500 });
  assert.equal(loaded.activeCosmetic, 'diamond');
  assert.equal(loaded.soundOn, false);
  assert.equal(loaded.buyMode, 'max');
  assert.equal(loaded.stats.upgradesBought, 11);
  assert.equal(loaded.buffs.oldLadyUntil, 2000);
  assert.equal(loaded.lastSeen, 2000);
  assert.equal(loaded.version, SAVE_VERSION);
});

test('saves carry an integrity seal and reject edited values', () => {
  const storage = memoryStorage();
  const state = createInitialState(1000);
  state.crumbs = 25;
  state.feathers = 3;
  state.goldenCrumbs = 2;
  state.upgrades.beak = 4;
  state.achievements = ['first_peck'];
  state.lastSeen = 1000;
  assert.equal(saveState(state, storage, 2000), true);

  const savedText = storage.getItem(SAVE_KEY);
  const saved = JSON.parse(savedText);
  assert.equal(typeof saved._seal, 'string');
  assert.equal(saved._seal, computeSaveSeal(saved));
  const loaded = readSave(storage, 2500);
  assert.equal(loaded.status, 'ok');
  assert.equal(loaded.state.crumbs, 25);
  assert.equal(Object.hasOwn(loaded.state, '_seal'), false, 'the seal never leaks into game state');

  const edits = {
    crumbs: (s) => { s.crumbs = 1e12; },
    feathers: (s) => { s.feathers = 999; },
    goldenCrumbs: (s) => { s.goldenCrumbs = 999; },
    upgrades: (s) => { s.upgrades.beak = 999; },
    achievements: (s) => { s.achievements.push('bread_baron'); },
    cosmetic: (s) => { s.activeCosmetic = 'aura'; },
    stats: (s) => { s.stats.upgradesBought = 999; },
    lastSeen: (s) => { s.lastSeen = 0; },
    version: (s) => { s.version = 0; },
    extraField: (s) => { s.injected = 1; },
  };
  for (const [name, edit] of Object.entries(edits)) {
    const forged = JSON.parse(savedText);
    edit(forged);
    storage.setItem(SAVE_KEY, JSON.stringify(forged));
    assert.deepEqual(readSave(storage, 2500), { state: null, status: 'tampered' }, `editing ${name} must be rejected`);
    assert.equal(loadState(storage, 2500), null);
  }

  for (const seal of ['', 'v1.0000000000000000', 7, null]) {
    const forged = JSON.parse(savedText);
    forged._seal = seal;
    storage.setItem(SAVE_KEY, JSON.stringify(forged));
    assert.equal(readSave(storage, 2500).status, 'tampered', `a seal of ${String(seal)} must be rejected`);
  }

  // Reordering keys does not break a valid seal.
  const reordered = Object.fromEntries(Object.entries(saved).reverse());
  storage.setItem(SAVE_KEY, JSON.stringify(reordered));
  assert.equal(readSave(storage, 2500).status, 'ok');

  // A save inside the game still survives a normal round-trip after the rejection checks.
  saveState(loaded.state, storage, 3000);
  assert.equal(readSave(storage, 3500).state.crumbs, 25);
});

test('legacy saves without a seal still load and are sealed on the next save', () => {
  const storage = memoryStorage();
  const legacy = createInitialState(1000);
  legacy.crumbs = 500;
  legacy.upgrades.beak = 2;
  legacy.lastSeen = 1000;
  storage.setItem(SAVE_KEY, JSON.stringify(legacy));
  assert.equal(Object.hasOwn(JSON.parse(storage.getItem(SAVE_KEY)), '_seal'), false);

  const first = readSave(storage, 2000);
  assert.equal(first.status, 'ok');
  assert.equal(first.state.crumbs, 500);
  assert.equal(first.state.upgrades.beak, 2);

  assert.equal(saveState(first.state, storage, 2000), true);
  const raw = JSON.parse(storage.getItem(SAVE_KEY));
  assert.equal(raw._seal, computeSaveSeal(raw));
  assert.equal(readSave(storage, 2500).state.crumbs, 500);
});

test('save size does not grow with repeated achievements or cosmetics', () => {
  const storage = memoryStorage();
  const state = createInitialState(0);
  state.achievements = ACHIEVEMENTS.map((a) => a.id);
  state.unlockedAt = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, 10]));
  state.feathers = 50;
  state.activeCosmetic = 'aura';
  saveState(state, storage, 100);
  const firstSize = storage.getItem(SAVE_KEY).length;
  for (let i = 0; i < 200; i += 1) {
    state.achievements.push(...ACHIEVEMENTS.map((a) => a.id));
    state.extraDynamicField = 'x'.repeat(50);
    saveState(state, storage, 100 + i);
  }
  const normalized = readSave(storage, 500).state;
  saveState(normalized, storage, 500);
  const finalSize = storage.getItem(SAVE_KEY).length;
  assert.equal(finalSize, firstSize);
  assert.ok(finalSize < 2000);
  assert.equal(Object.hasOwn(normalized, 'extraDynamicField'), false);
});

test('missing save reports empty and keeps no state', () => {
  const storage = memoryStorage();
  assert.deepEqual(readSave(storage, 1000), { state: null, status: 'empty' });
  assert.equal(readSave(null, 1000).status, 'unavailable');
  assert.equal(loadState(storage, 1000), null);
});

test('corrupt saves are reported instead of silently trusted', () => {
  const badPayloads = [
    '{broken',
    '',
    'null',
    '[]',
    '"just a string"',
    '42',
    'true',
    '{"crumbs":',
    'x'.repeat(MAX_SAVE_LENGTH + 1),
  ];
  for (const payload of badPayloads) {
    const storage = memoryStorage({ [SAVE_KEY]: payload });
    const result = readSave(storage, 1000);
    assert.equal(result.status, 'corrupt', `payload ${payload.slice(0, 12)} should be corrupt`);
    assert.equal(result.state, null);
    assert.equal(loadState(storage, 1000), null);
  }
  // A valid save at the size bound still loads.
  const state = createInitialState(0);
  const text = JSON.stringify({ ...state, padding: 'x'.repeat(MAX_SAVE_LENGTH - JSON.stringify(state).length - 20) });
  assert.ok(text.length <= MAX_SAVE_LENGTH);
  assert.equal(readSave(memoryStorage({ [SAVE_KEY]: text }), 1000).status, 'ok');
});

test('blocked storage never throws and reports failure', () => {
  const state = createInitialState(0);
  assert.equal(readSave(blockedStorage, 1000).status, 'blocked');
  assert.equal(loadState(blockedStorage, 1000), null);
  assert.equal(saveState(state, blockedStorage, 1000), false);
  assert.equal(clearSavedState(blockedStorage), false);
  assert.equal(saveState(state, null, 1000), false);
  assert.equal(clearSavedState(null), true);
});

test('normalizeState rejects non-object saves', () => {
  for (const raw of [null, undefined, 0, 'x', true, [], [1, 2], () => {}]) {
    assert.equal(normalizeState(raw, 1000), null);
  }
});

test('hostile values are clamped, filtered and kept finite', () => {
  const raw = {
    version: 99,
    crumbs: 1e308,
    runTotal: -5,
    lifetimeTotal: '1e999',
    feathers: 1e309,
    goldenCrumbs: 1e9,
    migrations: -12,
    peckCount: 1.5e30,
    maxStage: 999,
    upgrades: { beak: 1e200, speed: 'fast', trail: -3, friends: 2.9, bin: Infinity },
    stats: { upgradesBought: 1e300, totalTime: -10, crumbsFromClicks: 'NaN', injected: 50 },
    buffs: { oldLadyUntil: 1e300, shopkeeperUntil: 700 },
    achievements: ['first_peck', 'not_real', 'first_peck', null, 7, { id: 'first_peck' }],
    unlockedAt: { first_peck: 1e300, not_real: 5, crumb_collector: 10 },
    activeCosmetic: 'halo',
    soundOn: 'no',
    buyMode: 99,
    lastSeen: 0,
    createdAt: 1e300,
    evil: 'ignored',
  };
  const state = normalizeState(raw, 5000);
  assert.equal(state.version, SAVE_VERSION);
  assert.equal(state.crumbs, MAX_GAME_VALUE);
  assert.equal(state.runTotal, 0);
  assert.equal(state.lifetimeTotal, 0);
  assert.equal(state.feathers, 0);
  assert.equal(state.goldenCrumbs, 1e9);
  assert.equal(state.migrations, 0);
  assert.equal(state.peckCount, 1.5e30);
  assert.equal(state.maxStage, EVOLUTIONS.length - 1, 'maxStage is clamped to the last stage');
  assert.equal(state.upgrades.beak, MAX_UPGRADE_LEVEL);
  assert.equal(state.upgrades.speed, 0);
  assert.equal(state.upgrades.trail, 0);
  assert.equal(state.upgrades.friends, 2);
  assert.equal(state.upgrades.bin, 0);
  assert.equal(state.stats.upgradesBought, MAX_GAME_VALUE);
  assert.equal(state.stats.totalTime, 0);
  assert.equal(state.stats.crumbsFromClicks, 0);
  assert.equal(Object.hasOwn(state.stats, 'injected'), false);
  assert.equal(state.buffs.oldLadyUntil, 5000 + 60_000);
  assert.equal(state.buffs.shopkeeperUntil, 700);
  assert.deepEqual(state.achievements, ['first_peck']);
  assert.equal(state.unlockedAt.first_peck, 5000);
  assert.equal(state.unlockedAt.not_real, undefined);
  assert.equal(state.activeCosmetic, null, 'halo is locked without 25 feathers');
  assert.equal(state.soundOn, true);
  assert.equal(state.buyMode, 1);
  assert.equal(state.lastSeen, 5000);
  assert.equal(state.createdAt, 5000);
  assert.equal(Object.hasOwn(state, 'evil'), false);

  // An editable save can unlock a cosmetic it qualifies for but never an unknown one.
  const qualified = normalizeState({ feathers: 30, activeCosmetic: 'halo' }, 5000);
  assert.equal(qualified.activeCosmetic, 'halo');
  assert.equal(normalizeState({ feathers: 30, activeCosmetic: 'crown' }, 5000).activeCosmetic, null);
  assert.equal(normalizeState({ feathers: 30, activeCosmetic: '__proto__' }, 5000).activeCosmetic, null);
});

test('prototype pollution attempts do not touch Object.prototype', () => {
  const raw = JSON.parse(
    '{"__proto__":{"polluted":true},"crumbs":10,"upgrades":{"__proto__":{"beak":99}},"stats":{"__proto__":{"totalTime":999}},"constructor":{"prototype":{"polluted2":true}}}'
  );
  const state = normalizeState(raw, 1000);
  assert.equal(state.crumbs, 10);
  assert.equal(state.upgrades.beak, 0);
  assert.equal(state.stats.totalTime, 0);
  assert.equal({}.polluted, undefined);
  assert.equal({}.polluted2, undefined);
  assert.equal(Object.hasOwn(state, 'polluted'), false);
});

test('version 0 and future-version saves migrate into the current shape', () => {
  const legacy = migrateSave({ crumbs: 42, upgrages: { beak: 5 } });
  assert.equal(legacy.version, SAVE_VERSION);
  assert.deepEqual(legacy.buffs, {});
  assert.deepEqual(legacy.stats, {});
  const state = normalizeState({ crumbs: 42, upgrades: { beak: 2 } }, 1000);
  assert.equal(state.version, SAVE_VERSION);
  assert.equal(state.crumbs, 42);
  assert.equal(state.upgrades.beak, 2);
  assert.equal(state.upgrades.speed, 0);
  assert.equal(state.soundOn, true);
  assert.equal(state.buyMode, 1);
  assert.deepEqual(state.stats, createInitialState(1000).stats);

  const future = normalizeState({ version: 42, crumbs: 7, futureField: true }, 1000);
  assert.equal(future.version, SAVE_VERSION);
  assert.equal(future.crumbs, 7);
  assert.equal(Object.hasOwn(future, 'futureField'), false);
  assert.equal(migrateSave(null), null);
  assert.equal(migrateSave([]), null);
});

test('a save inside the future or with no timestamp earns no offline crumbs', () => {
  const base = { version: 1, crumbs: 0, upgrades: { trail: 10 } };
  for (const lastSeen of [0, -5, 9999, 5001, null, 'never']) {
    const state = normalizeState({ ...base, lastSeen }, 5000);
    assert.equal(state.lastSeen, 5000);
    assert.equal(computeOffline(state, 5000, state.lastSeen).earnings, 0);
  }
  const later = 10_000_000;
  const past = normalizeState({ ...base, lastSeen: later - 3600e3 }, later);
  assert.equal(past.lastSeen, later - 3600e3);
  assert.equal(computeOffline(past, later, past.lastSeen).earnings, Math.floor(10 * 3600 * 0.5));
});

test('offline earnings after reload use saved lastSeen, including the cap', () => {
  const storage = memoryStorage();
  const state = createInitialState(0);
  state.upgrades.trail = 10;
  saveState(state, storage, 1_000_000);
  const loaded = readSave(storage, 1_000_000 + 2 * 3600 * 1000).state;
  const report = computeOffline(loaded, 1_000_000 + 2 * 3600 * 1000, loaded.lastSeen);
  assert.equal(report.earnings, 36_000);

  const cappedLoaded = readSave(storage, 1_000_000 + 48 * 3600 * 1000).state;
  const capped = computeOffline(cappedLoaded, 1_000_000 + 48 * 3600 * 1000, cappedLoaded.lastSeen);
  assert.equal(capped.capped, true);
  assert.equal(capped.earnings, 144_000);

  // Quick reload 0.5 seconds later still pays the tiny share.
  const quickLoaded = readSave(storage, 1_000_500).state;
  assert.equal(computeOffline(quickLoaded, 1_000_500, quickLoaded.lastSeen).earnings, 2);
});

test('crash recovery: orphaned event state is dropped and expired or offline buffs do not leak', () => {
  // Simulate a save written while a shopkeeper debuff and an old-lady buff were running.
  const now = 10_000_000;
  const crashSave = {
    version: 1,
    crumbs: 500,
    runTotal: 500,
    upgrades: { trail: 5 },
    buffs: { oldLadyUntil: now + 20_000, shopkeeperUntil: now + 5_000 },
    event: { type: 'breadTruck', status: 'active', taps: 40 },
    overlay: { kind: 'truck', done: false },
    lastSeen: now - 60_000,
  };
  const storage = memoryStorage({ [SAVE_KEY]: JSON.stringify(crashSave) });
  const result = readSave(storage, now);
  assert.equal(result.status, 'ok');
  const state = result.state;
  assert.equal(Object.hasOwn(state, 'event'), false);
  assert.equal(Object.hasOwn(state, 'overlay'), false);
  assert.equal(state.upgrades.trail, 5);

  // Offline earnings ignore both buffs even though one end time is still in the future.
  // runTotal 500 puts this save in the Well-Fed stage (x1.25), so idle income is 6.25/sec.
  const report = computeOffline(state, now, state.lastSeen);
  assert.equal(report.cps, 6.25);
  assert.equal(report.earnings, Math.floor(6.25 * 60 * 0.5));

  // After the buff times pass, neither buff affects production.
  const stateAfter = normalizeState({ ...state, lastSeen: now }, now + 30_000);
  assert.equal(stateAfter.buffs.oldLadyUntil, now + 20_000);
  assert.equal(stateAfter.buffs.shopkeeperUntil, now + 5_000);
  // normalizeState clamps a saved end time to at most 60 seconds after load, never longer.
  assert.ok(stateAfter.buffs.oldLadyUntil <= now + 30_000 + 60_000);
});

test('reset removes the save and starts from a clean initial state', () => {
  const storage = memoryStorage();
  const state = createInitialState(0);
  state.crumbs = 999;
  state.feathers = 50;
  state.achievements = ['first_peck'];
  saveState(state, storage, 100);
  assert.equal(readSave(storage, 100).status, 'ok');

  assert.equal(clearSavedState(storage), true);
  assert.equal(readSave(storage, 100).status, 'empty');
  const fresh = createInitialState(200);
  assert.equal(fresh.crumbs, 0);
  assert.equal(fresh.feathers, 0);
  assert.deepEqual(fresh.achievements, []);
  assert.equal(fresh.activeCosmetic, null);
  assert.equal(saveState(fresh, storage, 200), true);
  assert.equal(readSave(storage, 200).state.achievements.length, 0);
});
