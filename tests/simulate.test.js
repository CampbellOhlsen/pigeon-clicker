import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateRun } from '../scripts/simulate.mjs';
import { EVOLUTIONS, UPGRADES, createInitialState, getStageIndex, normalizeState, MAX_GAME_VALUE } from '../src/game.js';

test('tuning simulation uses the game economy and reaches every stage', () => {
  const { s, stageTimes, log } = simulateRun({ clicksPerSec: 5, maxSeconds: 1800 });
  for (let i = 0; i < EVOLUTIONS.length; i += 1) {
    assert.ok(stageTimes[i] !== undefined, `stage ${i + 1} should be reached`);
    if (i > 0) assert.ok(stageTimes[i] > stageTimes[i - 1], 'stages must unlock in order');
  }
  assert.equal(stageTimes[0], 0);
  assert.equal(stageTimes[1], 12, 'Well-Fed Pigeon is reached in 12s at 5 clicks/sec');
  assert.ok(stageTimes[1] <= 60);
  assert.equal(getStageIndex(s), EVOLUTIONS.length - 1);
  assert.equal(log.length, EVOLUTIONS.length - 1);
  assert.ok(s.runTotal >= EVOLUTIONS[EVOLUTIONS.length - 1].threshold);
});

test('simulation stays finite and consistent with purchase and save validation', () => {
  const { s } = simulateRun({ clicksPerSec: 2, maxSeconds: 3600 });
  for (const key of ['crumbs', 'runTotal', 'lifetimeTotal']) {
    assert.ok(Number.isFinite(s[key]) && s[key] >= 0 && s[key] <= MAX_GAME_VALUE);
  }
  let levels = 0;
  for (const def of UPGRADES) {
    assert.ok(Number.isInteger(s.upgrades[def.id]) && s.upgrades[def.id] >= 0);
    levels += s.upgrades[def.id];
  }
  assert.equal(s.stats.upgradesBought, levels);
  assert.equal(s.peckCount, 0);
  assert.ok(s.stats.crumbsFromIdle > 0);
  assert.ok(s.stats.crumbsFromClicks > 0);

  // The simulated end state is a valid save.
  const normalized = normalizeState(JSON.parse(JSON.stringify(s)), 0);
  assert.equal(normalized.lifetimeTotal, Math.min(MAX_GAME_VALUE, s.lifetimeTotal));
  assert.equal(normalized.upgrades.beak, s.upgrades.beak);
  const fresh = createInitialState(0);
  assert.equal(fresh.crumbs, 0);
});

test('simulation with no clicks buys nothing and earns nothing', () => {
  const { s, log } = simulateRun({ clicksPerSec: 0, maxSeconds: 60 });
  assert.equal(s.crumbs, 0);
  assert.equal(s.runTotal, 0);
  assert.equal(Object.values(s.upgrades).every((level) => level === 0), true);
  assert.deepEqual(log, []);
});
