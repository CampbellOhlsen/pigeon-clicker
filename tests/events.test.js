import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EVENT_DEFS,
  EVENT_KEYS,
  FIRST_EVENT_KEYS,
  OLD_LADY_BUFF_MS,
  SHOPKEEPER_DEBUFF_MS,
  addCrumbs,
  claimRewardEvent,
  createInitialState,
  getGoldenReward,
  getGullShooReward,
  getGullSteal,
  getGullWinBonus,
  getSandwichReward,
  getStats,
  getTruckTapReward,
  pickEventType,
} from '../src/game.js';

test('event definitions cover all six tuned events', () => {
  assert.deepEqual([...EVENT_KEYS].sort(), ['breadTruck', 'golden', 'oldLady', 'sandwich', 'seagull', 'shopkeeper']);
  for (const key of EVENT_KEYS) {
    const def = EVENT_DEFS[key];
    assert.ok(def.name.length > 0);
    assert.ok(def.weight > 0);
    assert.ok(def.duration > 0);
    assert.ok(['good', 'bad', 'gold'].includes(def.tone));
  }
  assert.equal(OLD_LADY_BUFF_MS, 30_000);
  assert.equal(SHOPKEEPER_DEBUFF_MS, 18_000);
  assert.deepEqual(FIRST_EVENT_KEYS, ['sandwich', 'oldLady', 'golden', 'breadTruck']);
});

test('the first event never rolls the shopkeeper or seagulls', () => {
  const seen = new Set();
  for (let i = 0; i < 400; i += 1) {
    const type = pickEventType(false, null, () => i / 400);
    assert.ok(FIRST_EVENT_KEYS.includes(type));
    seen.add(type);
  }
  assert.equal(seen.has('shopkeeper'), false);
  assert.equal(seen.has('seagull'), false);
  assert.deepEqual([...seen].sort(), [...FIRST_EVENT_KEYS].sort());

  // In the first-event pool the previous event is skipped when another exists.
  assert.notEqual(pickEventType(false, 'sandwich', () => 0), 'sandwich');
  // With only one possible key left it falls back to that key.
  assert.equal(pickEventType(false, 'sandwich', () => 0), 'oldLady');
});

test('regular events can roll all six types and never repeat back to back', () => {
  const seen = new Set();
  const rngValues = [0, 0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 0.999];
  for (let i = 0; i < 300; i += 1) {
    const rng = () => rngValues[(i * 7 + 3) % rngValues.length];
    const type = pickEventType(true, null, rng);
    seen.add(type);
  }
  assert.deepEqual([...seen].sort(), [...EVENT_KEYS].sort());

  for (const last of EVENT_KEYS) {
    for (let i = 0; i < 60; i += 1) {
      const type = pickEventType(true, last, () => (i + 0.5) / 60);
      assert.notEqual(type, last);
      assert.ok(EVENT_KEYS.includes(type));
    }
  }
  // Deterministic rng: 0 always returns the first valid key.
  assert.equal(pickEventType(true, null, () => 0), 'sandwich');
  assert.equal(pickEventType(true, 'sandwich', () => 0), 'oldLady');
});

test('event rewards scale with production and keep their minimums', () => {
  const fresh = createInitialState(0);
  const weak = getStats(fresh, 0, 0); // click 1, cps 0
  assert.equal(getSandwichReward(weak), 40);
  assert.equal(getGoldenReward(weak), 50);
  assert.equal(getTruckTapReward(weak), 3);
  assert.equal(getGullShooReward(weak), 2);
  assert.equal(getGullWinBonus(weak), 50);
  assert.equal(getGullSteal(weak, 1000), 12);
  assert.equal(getGullSteal(weak, 3), 3);
  assert.equal(getGullSteal(weak, -50), 0);

  const strong = createInitialState(0);
  strong.upgrades.beak = 9; // click base 10
  strong.upgrades.trail = 100; // cps 100
  const stats = getStats(strong, 0, 0);
  assert.equal(getSandwichReward(stats), Math.max(10 * 35, 100 * 45, 40));
  assert.equal(getGoldenReward(stats), Math.max(10 * 50, 100 * 60, 25));
  assert.equal(getTruckTapReward(stats), 10 * 3 + 100 * 0.2);
  assert.equal(getGullShooReward(stats), 10 * 2 + 100 * 0.06);
  assert.equal(getGullWinBonus(stats), 10 * 35 + 100 * 35);
  assert.equal(getGullSteal(stats, 1000), 800);
  assert.equal(getGullSteal(stats, 250), 250);
  assert.equal(getGullSteal(stats, 123.9), 123);

  // Stage, feathers, and golden crumbs increase event rewards through stats.
  const boosted = createInitialState(0);
  boosted.runTotal = 500; // x1.25
  boosted.feathers = 10; // x2
  boosted.goldenCrumbs = 5; // x1.05
  boosted.goldenCrumbs = 20; // x1.2
  const boostedStats = getStats(boosted, 0, 0);
  // clickPowerNoFrenzy = 1 * 1.25 * 2 * 1.2 = 3, so the sandwich pays 3 * 35 = 105.
  assert.equal(getSandwichReward(boostedStats), 105);
});

test('claimRewardEvent applies sandwich rewards and counters', () => {
  const state = createInitialState(0);
  state.upgrades.trail = 10; // cps 10
  const stats = getStats(state, 1000, 0);
  const result = claimRewardEvent(state, 'sandwich', 1000, stats);
  assert.equal(result.ok, true);
  assert.equal(result.type, 'sandwich');
  assert.equal(result.reward, 450);
  assert.equal(state.crumbs, 450);
  assert.equal(state.runTotal, 450);
  assert.equal(state.lifetimeTotal, 450);
  assert.equal(state.stats.sandwich, 1);
  assert.equal(state.stats.eventsCompleted, 1);
  assert.equal(state.stats.crumbsFromIdle, 450);
});

test('claimRewardEvent applies the old-lady buff without shortening a longer one', () => {
  const state = createInitialState(0);
  state.stats.eventsCompleted = 0;
  const stats = getStats(state, 1000, 0);
  const first = claimRewardEvent(state, 'oldLady', 1000, stats);
  assert.equal(first.ok, true);
  assert.equal(first.buffMs, 30_000);
  assert.equal(state.buffs.oldLadyUntil, 31_000);
  assert.equal(state.stats.eventsCompleted, 1);
  assert.equal(getStats(state, 1000, 0).cps, 0);
  state.upgrades.trail = 10;
  assert.equal(getStats(state, 30_999, 0).eventMult, 2);
  assert.equal(getStats(state, 31_000, 0).eventMult, 1);

  // Claiming again while a longer buff is running keeps the longer end time.
  state.buffs.oldLadyUntil = 90_000;
  claimRewardEvent(state, 'oldLady', 2000, stats);
  assert.equal(state.buffs.oldLadyUntil, 90_000);
  assert.equal(state.stats.eventsCompleted, 2);

  // An older short buff is extended to the full 30 seconds.
  state.buffs.oldLadyUntil = 3000;
  claimRewardEvent(state, 'oldLady', 2000, stats);
  assert.equal(state.buffs.oldLadyUntil, 32_000);
});

test('claimRewardEvent applies golden crumb rewards and the permanent bonus', () => {
  const state = createInitialState(0);
  state.upgrades.trail = 10;
  const stats = getStats(state, 1000, 0);
  const result = claimRewardEvent(state, 'golden', 1000, stats);
  assert.equal(result.ok, true);
  assert.equal(result.reward, 600);
  assert.equal(state.crumbs, 600);
  assert.equal(state.goldenCrumbs, 1);
  assert.equal(state.stats.goldenFound, 1);
  assert.equal(state.stats.eventsCompleted, 1);
  // Bonus is +1% forever after collecting it.
  assert.equal(getStats(state, 1000, 0).goldenMult, 1.01);
  // The reward itself used the pre-collection multiplier (1.0), not 1.01.
  assert.equal(result.reward, Math.max(1 * 50, 10 * 60, 25));

  const secondStats = getStats(state, 1000, 0);
  assert.equal(secondStats.stageIndex, 1, 'the first reward evolved the pigeon to x1.25');
  const second = claimRewardEvent(state, 'golden', 1000, secondStats);
  assert.equal(second.reward, getGoldenReward(secondStats));
  assert.equal(second.reward, Math.max(1.25 * 1.01 * 50, 10 * 1.25 * 1.01 * 60, 25));
  assert.equal(state.goldenCrumbs, 2);
});

test('claimRewardEvent ignores events that are handled by the UI or mini-games', () => {
  const state = createInitialState(0);
  const before = JSON.stringify(state);
  for (const type of ['shopkeeper', 'breadTruck', 'seagull', 'nope', undefined]) {
    const result = claimRewardEvent(state, type, 1000, getStats(state, 1000, 0));
    assert.equal(result.ok, false);
  }
  assert.equal(JSON.stringify(state), before);
});

test('shopkeeper debuff cuts production by 40% and stacks with the old-lady x2', () => {
  const state = createInitialState(0);
  state.upgrades.trail = 10;
  state.buffs.shopkeeperUntil = 5000;
  assert.ok(Math.abs(getStats(state, 1000, 0).cps - 6) < 1e-12);
  state.buffs.oldLadyUntil = 5000;
  assert.ok(Math.abs(getStats(state, 1000, 0).cps - 12) < 1e-12);
  assert.equal(getStats(state, 5000, 0).cps, 10);
  // Event rewards use the same debuffed stats.
  assert.ok(Math.abs(getSandwichReward(getStats(state, 1000, 0)) - 45 * 12) < 1e-9);
});

test('bread truck rush rewards every tap and counts loaves from one', () => {
  const state = createInitialState(0);
  state.upgrades.trail = 10;
  const stats = getStats(state, 1000, 0);
  const perTap = getTruckTapReward(stats);
  let earned = 0;
  for (let i = 0; i < 40; i += 1) {
    addCrumbs(state, perTap, 'event');
    earned += perTap;
  }
  assert.equal(earned, 40 * (3 + 2));
  assert.equal(state.crumbs, earned);
  assert.equal(state.stats.eventsCompleted, 0, 'completion is recorded by the mini-game flow');
});

test('seagull invasion: five shoos win the bonus; a loss steals at most the crumb stash', () => {
  const state = createInitialState(0);
  state.upgrades.trail = 10;
  state.crumbs = 5000;
  const stats = getStats(state, 1000, 0);
  let earned = 0;
  for (let i = 0; i < 5; i += 1) {
    const reward = getGullShooReward(stats);
    addCrumbs(state, reward, 'event');
    earned += reward;
  }
  const bonus = getGullWinBonus(stats);
  addCrumbs(state, bonus, 'event');
  assert.equal(bonus, 385);
  assert.ok(Math.abs(earned + bonus - (5 * 2.6 + 385)) < 1e-9);
  assert.ok(Math.abs(state.crumbs - (5000 + 398)) < 1e-9);

  // On a loss, the stolen amount is floored and capped by the current stash.
  const poor = createInitialState(0);
  poor.upgrades.trail = 10;
  poor.crumbs = 30.9;
  const steal = getGullSteal(getStats(poor, 1000, 0), poor.crumbs);
  assert.equal(steal, 30);
  poor.crumbs = Math.max(0, poor.crumbs - steal);
  assert.ok(poor.crumbs >= 0 && poor.crumbs < 1);

  const empty = createInitialState(0);
  assert.equal(getGullSteal(getStats(empty, 1000, 0), 0), 0);
});
