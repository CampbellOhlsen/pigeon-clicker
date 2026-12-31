import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COSMETICS,
  EVOLUTIONS,
  FEATHERS_PER_MULT,
  FEATHER_BONUS,
  FRENZY_MAX,
  FRENZY_STEP,
  GOLDEN_BONUS,
  MAX_BUY,
  MAX_GAME_VALUE,
  MAX_UPGRADE_LEVEL,
  MIGRATION_MIN_RUN,
  OFFLINE_CAP_SECONDS,
  OFFLINE_EFFICIENCY,
  UPGRADES,
  UPGRADE_MAP,
  addCrumbs,
  buyUpgrade,
  computeOffline,
  createInitialState,
  equipCosmetic,
  getFeatherPercent,
  getFeathersForRunTotal,
  getMigrationGain,
  getNextCosmetic,
  getPurchaseInfo,
  getStageIndex,
  getStats,
  getUpgradeCost,
  getMaxAffordable,
  isCosmeticUnlocked,
  migrate,
  registerPeck,
} from '../src/game.js';

const closeTo = (actual, expected, eps = 1e-9) => {
  assert.ok(Math.abs(actual - expected) <= eps * Math.max(1, Math.abs(expected)), `${actual} should be close to ${expected}`);
};

test('initial state starts with one crumb per click and no idle income', () => {
  const state = createInitialState(1000);
  const stats = getStats(state, 1000, 0);
  assert.equal(stats.clickPower, 1);
  assert.equal(stats.cps, 0);
  assert.equal(stats.stageIndex, 0);
  assert.equal(state.crumbs, 0);
  assert.equal(state.version, 1);
});

test('click power follows (1 + beak) * (1 + 0.12 * speed) * multipliers * frenzy', () => {
  const state = createInitialState(0);
  state.upgrades.beak = 2;
  state.upgrades.speed = 1;
  let stats = getStats(state, 1000, 0);
  closeTo(stats.clickBase, 3 * 1.12);
  closeTo(stats.clickPower, 3 * 1.12);
  closeTo(stats.clickPowerNoFrenzy, 3 * 1.12);

  state.runTotal = 500; // Well-Fed stage x1.25
  state.feathers = 10; // +100%
  state.goldenCrumbs = 5; // +5%
  state.buffs.oldLadyUntil = 5000;
  state.buffs.shopkeeperUntil = 4000;
  const mult = 1.25 * (1 + FEATHER_BONUS * 10) * (1 + GOLDEN_BONUS * 5) * 2 * 0.6;
  stats = getStats(state, 1000, 10);
  closeTo(stats.globalMult, mult);
  closeTo(stats.clickPower, 3 * 1.12 * mult * (1 + FRENZY_STEP * 10));
  closeTo(stats.frenzyMult, 1.5);
});

test('frenzy is clamped to 0..10 and ignores bad values', () => {
  const state = createInitialState(0);
  assert.equal(getStats(state, 0, 99).frenzyMult, 1 + FRENZY_STEP * FRENZY_MAX);
  assert.equal(getStats(state, 0, -4).frenzyMult, 1);
  assert.equal(getStats(state, 0, NaN).frenzyMult, 1);
});

test('crumbs per second sums cps upgrades and applies the global multiplier', () => {
  const state = createInitialState(0);
  const expectedBase = UPGRADES.filter((u) => u.cps).reduce((sum, u) => {
    state.upgrades[u.id] = 2;
    return sum + u.cps * 2;
  }, 0);
  state.upgrades.beak = 5;
  state.upgrades.speed = 3;
  state.runTotal = 5_000; // Fancy x1.6
  state.feathers = 3;
  state.goldenCrumbs = 4;
  const stats = getStats(state, 1000, 0);
  const mult = 1.6 * (1 + FEATHER_BONUS * 3) * (1 + GOLDEN_BONUS * 4);
  assert.equal(stats.cpsBase, expectedBase);
  closeTo(stats.cps, expectedBase * mult);
  closeTo(stats.globalMult, mult);
});

test('events multiply production and expire at their end time', () => {
  const state = createInitialState(0);
  state.upgrades.trail = 10;
  state.buffs.oldLadyUntil = 5000;
  assert.equal(getStats(state, 4999, 0).eventMult, 2);
  assert.equal(getStats(state, 5000, 0).eventMult, 1);
  state.buffs.shopkeeperUntil = 8000;
  closeTo(getStats(state, 4999, 0).eventMult, 2 * 0.6);
  closeTo(getStats(state, 5000, 0).eventMult, 0.6);
  closeTo(getStats(state, 8000, 0).eventMult, 1);
});

test('evolution thresholds and multipliers match the eight tuned stages', () => {
  const thresholds = [0, 500, 5_000, 50_000, 500_000, 4_000_000, 30_000_000, 250_000_000];
  const mults = [1, 1.25, 1.6, 2, 2.6, 3.4, 4.5, 7.5];
  assert.equal(EVOLUTIONS.length, 8);
  assert.deepEqual(EVOLUTIONS.map((e) => e.threshold), thresholds);
  assert.deepEqual(EVOLUTIONS.map((e) => e.mult), mults);
  thresholds.forEach((threshold, index) => {
    assert.equal(getStageIndex({ runTotal: threshold }), index);
    if (threshold > 0) assert.equal(getStageIndex({ runTotal: threshold - 0.01 }), index - 1);
  });
  assert.equal(getStageIndex({ runTotal: 1e12 }), 7);
});

test('upgrade costs use the geometric series for any quantity', () => {
  for (const def of UPGRADES) {
    assert.ok(def.baseCost > 0 && def.costMult > 1);
    assert.equal(getUpgradeCost(def, 0, 0), 0);
    for (const level of [0, 1, 7, 50, 300]) {
      const first = def.baseCost * Math.pow(def.costMult, level);
      const single = Math.ceil(first - 1e-9);
      assert.equal(getUpgradeCost(def, level, 1), single);
      for (const qty of [10, 100]) {
        const expected = Math.ceil((first * (Math.pow(def.costMult, qty) - 1)) / (def.costMult - 1) - 1e-7);
        assert.equal(getUpgradeCost(def, level, qty), expected);
      }
      const ten = getUpgradeCost(def, level, 10);
      const singles = Array.from({ length: 10 }, (_, i) => getUpgradeCost(def, level + i, 1)).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(ten - singles) <= Math.max(10, singles * 1e-9), `x10 matches 10 single costs within rounding (${def.id} lvl ${level})`);
    }
    // Negative levels are treated as level 0; costs grow with level.
    assert.equal(getUpgradeCost(def, -5, 1), Math.ceil(def.baseCost - 1e-9));
    assert.ok(getUpgradeCost(def, 1, 1) > getUpgradeCost(def, 0, 1));
  }
});

test('getMaxAffordable returns the exact largest affordable amount up to the cap', () => {
  const def = UPGRADE_MAP.trail;
  assert.equal(getMaxAffordable(def, 0, 0), 0);
  assert.equal(getMaxAffordable(def, 0, -50), 0);
  assert.equal(getMaxAffordable(def, 0, def.baseCost - 1), 0);
  for (const crumbs of [def.baseCost, 200, 500, 1_000, 12_345.67, 1_000_000]) {
    for (const level of [0, 3, 40]) {
      const n = getMaxAffordable(def, level, crumbs);
      if (crumbs + 1e-9 < getUpgradeCost(def, level, 1)) {
        assert.equal(n, 0);
        continue;
      }
      assert.ok(n >= 1);
      assert.ok(getUpgradeCost(def, level, n) <= crumbs + 1e-9);
      assert.ok(getUpgradeCost(def, level, n + 1) > crumbs + 1e-9);
    }
  }
  assert.equal(getMaxAffordable(def, 0, 1e150, 5), 5);
  assert.equal(getMaxAffordable(def, 0, 1e150), MAX_BUY);
});

test('purchase info and buyUpgrade handle x1, x10 and Max consistently', () => {
  const def = UPGRADE_MAP.trail;
  const state = createInitialState(0);
  state.crumbs = 5_000;

  const one = getPurchaseInfo(state, def, 1);
  assert.equal(one.qty, 1);
  assert.equal(one.cost, getUpgradeCost(def, 0, 1));
  assert.equal(one.canAfford, true);

  const ten = getPurchaseInfo(state, def, 10);
  assert.equal(ten.qty, 10);
  assert.equal(ten.cost, getUpgradeCost(def, 0, 10));
  assert.equal(ten.canAfford, true);

  const max = getPurchaseInfo(state, def, 'max');
  assert.equal(max.qty, getMaxAffordable(def, 0, state.crumbs));
  assert.equal(max.cost, getUpgradeCost(def, 0, max.qty));
  assert.equal(max.canAfford, true);

  let before = state.crumbs;
  let result = buyUpgrade(state, 'trail', ten.qty);
  assert.deepEqual([result.ok, result.qty, result.cost], [true, 10, ten.cost]);
  assert.equal(state.upgrades.trail, 10);
  assert.equal(state.stats.upgradesBought, 10);
  closeTo(state.crumbs, before - ten.cost);

  before = state.crumbs;
  result = buyUpgrade(state, 'trail', 1);
  assert.equal(result.ok, true);
  assert.equal(state.upgrades.trail, 11);
  closeTo(state.crumbs, before - result.cost);

  state.crumbs = 0;
  const poor = getPurchaseInfo(state, def, 'max');
  assert.equal(poor.qty, 1);
  assert.equal(poor.canAfford, false);
  assert.equal(buyUpgrade(state, 'trail', 1).reason, 'poor');
  assert.equal(state.upgrades.trail, 11);
});

test('buyUpgrade rejects bad requests, overflow levels and huge values safely', () => {
  const state = createInitialState(0);
  state.crumbs = 1e150;
  assert.equal(buyUpgrade(state, 'missing', 1).reason, 'bad-request');
  assert.equal(buyUpgrade(state, 'beak', 0).reason, 'bad-request');
  assert.equal(buyUpgrade(state, 'beak', -3).reason, 'bad-request');
  assert.equal(buyUpgrade(state, 'beak', MAX_BUY + 1).reason, 'bad-request');
  assert.equal(buyUpgrade(state, 'beak', Infinity).reason, 'bad-request');
  assert.equal(buyUpgrade(state, 'beak', 1.9).qty, 1);

  state.upgrades.beak = MAX_UPGRADE_LEVEL;
  assert.equal(buyUpgrade(state, 'beak', 1).reason, 'max-level');
  const info = getPurchaseInfo(state, UPGRADE_MAP.beak, 10);
  assert.equal(info.canAfford, false);
  assert.equal(getPurchaseInfo(state, UPGRADE_MAP.beak, 'max').canAfford, false);

  // Even at both caps, costs stay finite so the UI never shows "Infinity" or 0.
  for (const def of UPGRADES) {
    const cost = getUpgradeCost(def, MAX_UPGRADE_LEVEL, MAX_BUY);
    assert.ok(Number.isFinite(cost) && cost > 0);
  }
});

test('addCrumbs and registerPeck track totals and ignore bad amounts', () => {
  const state = createInitialState(0);
  assert.equal(addCrumbs(state, 10, 'click'), 10);
  assert.equal(addCrumbs(state, 5.5, 'idle'), 5.5);
  assert.equal(addCrumbs(state, -10, 'idle'), 0);
  assert.equal(addCrumbs(state, NaN, 'idle'), 0);
  assert.equal(state.crumbs, 15.5);
  assert.equal(state.runTotal, 15.5);
  assert.equal(state.lifetimeTotal, 15.5);
  assert.equal(state.stats.crumbsFromClicks, 10);
  closeTo(state.stats.crumbsFromIdle, 5.5);

  registerPeck(state, 3.2);
  assert.equal(state.peckCount, 1);
  closeTo(state.crumbs, 18.7);
  closeTo(state.stats.crumbsFromClicks, 13.2);

  // Absurd totals are capped instead of overflowing to Infinity.
  const huge = createInitialState(0);
  addCrumbs(huge, 1e308, 'event');
  addCrumbs(huge, 1e308, 'event');
  assert.equal(huge.crumbs, MAX_GAME_VALUE);
  assert.equal(huge.runTotal, MAX_GAME_VALUE);
  assert.equal(huge.lifetimeTotal, MAX_GAME_VALUE);
  assert.ok(Number.isFinite(getStats(huge, 0, 0).clickPower));
});

test('offline earnings pay 50% of idle income, capped at 8 hours', () => {
  assert.equal(OFFLINE_EFFICIENCY, 0.5);
  assert.equal(OFFLINE_CAP_SECONDS, 8 * 60 * 60);
  const state = createInitialState(0);
  state.upgrades.trail = 10; // 10 crumbs/sec
  state.runTotal = 5_000; // Fancy x1.6
  const perSecond = 10 * 1.6;

  const oneHour = computeOffline(state, 3_600_000, 0);
  assert.equal(oneHour.seconds, 3600);
  assert.equal(oneHour.capped, false);
  assert.equal(oneHour.cps, perSecond);
  assert.equal(oneHour.earnings, Math.floor(perSecond * 3600 * 0.5));

  const almostCap = computeOffline(state, (OFFLINE_CAP_SECONDS - 1) * 1000, 0);
  assert.equal(almostCap.capped, false);
  assert.equal(almostCap.seconds, OFFLINE_CAP_SECONDS - 1);

  const exactCap = computeOffline(state, OFFLINE_CAP_SECONDS * 1000, 0);
  assert.equal(exactCap.capped, false);
  assert.equal(exactCap.seconds, OFFLINE_CAP_SECONDS);

  const longAway = computeOffline(state, 30 * 3600 * 1000, 0);
  assert.equal(longAway.rawSeconds, 30 * 3600);
  assert.equal(longAway.seconds, OFFLINE_CAP_SECONDS);
  assert.equal(longAway.capped, true);
  assert.equal(longAway.earnings, Math.floor(perSecond * OFFLINE_CAP_SECONDS * 0.5));
});

test('offline earnings ignore temporary buffs and bad clocks', () => {
  const state = createInitialState(0);
  state.upgrades.trail = 10;
  state.buffs.oldLadyUntil = 1e9;
  state.buffs.shopkeeperUntil = 1e9;
  const report = computeOffline(state, 3600 * 1000, 0);
  assert.equal(report.cps, 10);
  assert.equal(report.earnings, 18_000);

  // Clock moved backwards gives zero, never negative debt.
  const back = computeOffline(state, 1000, 5000);
  assert.equal(back.rawSeconds, 0);
  assert.equal(back.earnings, 0);
  assert.equal(back.capped, false);

  // Bad timestamps do not produce NaN rewards.
  for (const [now, savedAt] of [[NaN, 0], [1000, NaN], [undefined, 0], [Infinity, 0], [1000, -Infinity]]) {
    const edge = computeOffline(state, now, savedAt);
    assert.equal(edge.earnings, 0);
    assert.ok(Number.isFinite(edge.rawSeconds) && Number.isFinite(edge.seconds));
  }

  // Quick reload: a fraction of a second still pays its small share.
  const quick = computeOffline(state, 500, 0);
  assert.equal(quick.earnings, Math.floor(10 * 0.5 * 0.5));

  // Overflowing idle income caps instead of returning Infinity.
  const huge = createInitialState(0);
  huge.feathers = MAX_GAME_VALUE;
  huge.goldenCrumbs = MAX_GAME_VALUE;
  for (const def of UPGRADES) huge.upgrades[def.id] = MAX_UPGRADE_LEVEL;
  const capped = computeOffline(huge, 10 * 3600 * 1000, 0);
  assert.ok(Number.isFinite(capped.earnings));
  assert.ok(capped.earnings <= MAX_GAME_VALUE);
});

test('migration gain is floor(3 * sqrt(runTotal / 1,000,000)) with a 1M minimum', () => {
  assert.equal(MIGRATION_MIN_RUN, 1_000_000);
  assert.equal(FEATHERS_PER_MULT, 3);
  assert.equal(getMigrationGain({ runTotal: 0 }), 0);
  assert.equal(getMigrationGain({ runTotal: 999_999.99 }), 0);
  assert.equal(getMigrationGain({ runTotal: 1_000_000 }), 3);
  assert.equal(getMigrationGain({ runTotal: 4_000_000 }), 6);
  assert.equal(getMigrationGain({ runTotal: 9_000_000 }), 9);
  assert.equal(getMigrationGain({ runTotal: 10_000_000 }), 9);
  assert.equal(getMigrationGain({ runTotal: Infinity }), 0);
  assert.equal(getMigrationGain({ runTotal: NaN }), 0);
  assert.equal(getFeathersForRunTotal(4_000_000), 6);
});

test('migration resets the run, keeps permanent progress and unlocks cosmetics', () => {
  const state = createInitialState(0);
  state.runTotal = 4_000_000;
  state.crumbs = 123_456;
  state.lifetimeTotal = 5_000_000;
  state.upgrades.beak = 12;
  state.upgrades.dimension = 2;
  state.buffs.oldLadyUntil = 9999;
  state.buffs.shopkeeperUntil = 9999;
  state.feathers = 10;
  state.goldenCrumbs = 7;
  state.achievements = ['first_peck', 'crumb_collector'];
  state.migrations = 2;
  state.stats.migrations = 2;
  state.stats.feathersEarned = 10;
  state.peckCount = 70;
  state.maxStage = 5;

  const result = migrate(state, 5000);
  assert.equal(result.ok, true);
  assert.equal(result.gain, 6);
  assert.equal(result.oldRun, 4_000_000);
  assert.deepEqual(result.newCosmetics, ['diamond']);

  assert.equal(state.feathers, 16);
  assert.equal(state.migrations, 3);
  assert.equal(state.stats.migrations, 3);
  assert.equal(state.stats.feathersEarned, 16);
  assert.equal(state.crumbs, 0);
  assert.equal(state.runTotal, 0);
  assert.equal(state.buffs.oldLadyUntil, 0);
  assert.equal(state.buffs.shopkeeperUntil, 0);
  for (const def of UPGRADES) assert.equal(state.upgrades[def.id], 0);

  // Permanent progress survives.
  assert.equal(state.lifetimeTotal, 5_000_000);
  assert.equal(state.goldenCrumbs, 7);
  assert.equal(state.peckCount, 70);
  assert.equal(state.maxStage, 5);
  assert.deepEqual(state.achievements, ['first_peck', 'crumb_collector']);
  assert.equal(getStats(state, 5000, 0).stageIndex, 0);

  // Not enough run crumbs: nothing changes.
  const poor = createInitialState(0);
  poor.runTotal = 500_000;
  poor.crumbs = 77;
  const failed = migrate(poor, 5000);
  assert.deepEqual(failed, { ok: false, gain: 0 });
  assert.equal(poor.crumbs, 77);
  assert.equal(poor.migrations, 0);
});

test('feathers add +10% each and cosmetics unlock at 3/12/25/50', () => {
  assert.equal(FEATHER_BONUS, 0.1);
  assert.deepEqual(COSMETICS.map((c) => c.id), ['scarf', 'diamond', 'halo', 'aura']);
  assert.deepEqual(COSMETICS.map((c) => c.threshold), [3, 12, 25, 50]);
  assert.equal(getFeatherPercent(0), 0);
  assert.equal(getFeatherPercent(3), 30);
  assert.equal(getFeatherPercent(12), 120);

  const state = createInitialState(0);
  assert.equal(isCosmeticUnlocked(state, COSMETICS[0]), false);
  assert.equal(equipCosmetic(state, 'scarf'), false);
  assert.equal(state.activeCosmetic, null);
  assert.equal(getNextCosmetic(state).id, 'scarf');

  state.feathers = 12;
  assert.equal(isCosmeticUnlocked(state, COSMETICS[0]), true);
  assert.equal(isCosmeticUnlocked(state, COSMETICS[1]), true);
  assert.equal(isCosmeticUnlocked(state, COSMETICS[2]), false);
  assert.equal(equipCosmetic(state, 'scarf'), true);
  assert.equal(state.activeCosmetic, 'scarf');
  assert.equal(equipCosmetic(state, 'halo'), false);
  assert.equal(state.activeCosmetic, 'scarf');
  assert.equal(equipCosmetic(state, 'nope'), false);
  assert.equal(equipCosmetic(state, null), true);
  assert.equal(state.activeCosmetic, null);
  assert.equal(getNextCosmetic(state).id, 'halo');

  state.feathers = 50;
  assert.equal(getNextCosmetic(state), null);
  for (const cosmetic of COSMETICS) assert.equal(equipCosmetic(state, cosmetic.id), true);
});
