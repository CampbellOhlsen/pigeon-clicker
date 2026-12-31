import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_MAP,
  COSMETICS,
  EVOLUTIONS,
  UPGRADES,
  checkAchievements,
  createInitialState,
  migrate,
} from '../src/game.js';

function collect(state, now = 5000) {
  return checkAchievements(state, now).map((ach) => ach.id);
}

test('the trophy shelf has 13 unique achievements with valid targets', () => {
  assert.equal(ACHIEVEMENTS.length, 13);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 13);
  for (const ach of ACHIEVEMENTS) {
    assert.ok(ach.name && ach.desc && ach.icon);
    assert.ok(ach.target > 0);
    assert.equal(typeof ach.progress, 'function');
    assert.equal(ACHIEVEMENT_MAP[ach.id], ach);
  }
});

test('each achievement unlocks at its real condition and not before', () => {
  const cases = [
    ['first_peck', (s) => { s.peckCount = 1; }, (s) => { s.peckCount = 0; }],
    ['crumb_collector', (s) => { s.lifetimeTotal = 1_000; }, (s) => { s.lifetimeTotal = 999.99; }],
    ['local_menace', (s) => { s.lifetimeTotal = 100_000; }, (s) => { s.lifetimeTotal = 99_999; }],
    ['bread_baron', (s) => { s.lifetimeTotal = 10_000_000; }, (s) => { s.lifetimeTotal = 9_999_999; }],
    ['public_enemy', (s) => { s.maxStage = 5; }, (s) => { s.maxStage = 4; }],
    ['feathered_billionaire', (s) => { s.lifetimeTotal = 1_000_000_000; }, (s) => { s.lifetimeTotal = 999_999_999; }],
    ['peck_enthusiast', (s) => { s.peckCount = 250; }, (s) => { s.peckCount = 249; }],
    ['golden_tongue', (s) => { s.goldenCrumbs = 5; }, (s) => { s.goldenCrumbs = 4; }],
    ['upgrade_addict', (s) => { s.stats.upgradesBought = 50; }, (s) => { s.stats.upgradesBought = 49; }],
    [
      'empire_builder',
      (s) => { for (const u of UPGRADES) s.upgrades[u.id] = 1; },
      (s) => { for (const u of UPGRADES) s.upgrades[u.id] = 1; s.upgrades[UPGRADES[UPGRADES.length - 1].id] = 0; },
    ],
    ['migration_season', (s) => { s.migrations = 1; }, (s) => { s.migrations = 0; }],
    ['fashion_icon', (s) => { s.feathers = COSMETICS[0].threshold; }, (s) => { s.feathers = COSMETICS[0].threshold - 1; }],
    ['cosmic_authority', (s) => { s.maxStage = EVOLUTIONS.length - 1; }, (s) => { s.maxStage = EVOLUTIONS.length - 2; }],
  ];
  assert.deepEqual(cases.map(([id]) => id).sort(), ACHIEVEMENTS.map((a) => a.id).sort());

  for (const [id, pass, fail] of cases) {
    const no = createInitialState(0);
    fail(no);
    const unlockedBefore = collect(no);
    assert.equal(unlockedBefore.includes(id), false, `${id} must not unlock before its condition`);
    assert.equal(no.achievements.includes(id), false);

    const yes = createInitialState(0);
    pass(yes);
    const unlocked = collect(yes, 7777);
    assert.ok(unlocked.includes(id), `${id} should unlock at its condition`);
    assert.ok(yes.achievements.includes(id));
    assert.equal(yes.unlockedAt[id], 7777);
  }
});

test('achievements only unlock once and record the unlock time', () => {
  const state = createInitialState(0);
  state.peckCount = 300;
  const first = checkAchievements(state, 1111);
  assert.deepEqual(first.map((a) => a.id).sort(), ['first_peck', 'peck_enthusiast']);
  assert.equal(state.achievements.length, 2);
  assert.equal(state.unlockedAt.first_peck, 1111);
  assert.equal(state.unlockedAt.peck_enthusiast, 1111);

  // A later check with a new timestamp returns nothing and keeps the first time.
  const second = checkAchievements(state, 9999);
  assert.deepEqual(second, []);
  assert.equal(state.unlockedAt.first_peck, 1111);
  assert.equal(state.achievements.length, 2);

  // Checking again after more progress unlocks only the new one.
  state.goldenCrumbs = 5;
  const third = checkAchievements(state, 12345);
  assert.deepEqual(third.map((a) => a.id), ['golden_tongue']);
  assert.equal(state.unlockedAt.golden_tongue, 12345);
  assert.equal(state.unlockedAt.first_peck, 1111);
});

test('progress functions show sensible values for the trophy shelf', () => {
  const state = createInitialState(0);
  state.peckCount = 40;
  state.lifetimeTotal = 12_345;
  state.goldenCrumbs = 3;
  state.stats.upgradesBought = 20;
  state.upgrades.beak = 2;
  state.upgrades.trail = 1;
  state.maxStage = 5;
  state.migrations = 1;
  state.feathers = 12;
  assert.equal(ACHIEVEMENT_MAP.first_peck.progress(state), 40);
  assert.equal(ACHIEVEMENT_MAP.crumb_collector.progress(state), 12_345);
  assert.equal(ACHIEVEMENT_MAP.golden_tongue.progress(state), 3);
  assert.equal(ACHIEVEMENT_MAP.upgrade_addict.progress(state), 20);
  assert.equal(ACHIEVEMENT_MAP.empire_builder.progress(state), 2);
  assert.equal(ACHIEVEMENT_MAP.public_enemy.progress(state), 1);
  assert.equal(ACHIEVEMENT_MAP.fashion_icon.progress(state), 1);
  assert.equal(ACHIEVEMENT_MAP.migration_season.progress(state), 1);
  assert.equal(ACHIEVEMENT_MAP.cosmic_authority.progress(state), 0);
  assert.equal(ACHIEVEMENT_MAP.empire_builder.target, UPGRADES.length);
  assert.equal(ACHIEVEMENT_MAP.cosmic_authority.showProgress, false);
  assert.equal(ACHIEVEMENT_MAP.public_enemy.showProgress, false);
  assert.equal(ACHIEVEMENT_MAP.fashion_icon.showProgress, false);
});

test('a full playthrough can unlock all 13 achievements', () => {
  const state = createInitialState(0);
  state.peckCount = 250;
  state.lifetimeTotal = 1_000_000_000;
  state.goldenCrumbs = 5;
  state.stats.upgradesBought = 50;
  for (const u of UPGRADES) state.upgrades[u.id] = 1;
  state.maxStage = 7;
  state.migrations = 1;
  state.feathers = COSMETICS[0].threshold;
  const unlocked = checkAchievements(state, 4242);
  assert.equal(unlocked.length, 13);
  assert.equal(state.achievements.length, 13);
  assert.equal(new Set(state.achievements).size, 13);
  assert.equal(checkAchievements(state, 5000).length, 0);
});

test('achievements survive migration and only migration achievements unlock from it', () => {
  const state = createInitialState(0);
  state.runTotal = 4_000_000;
  state.lifetimeTotal = 1_000;
  state.peckCount = 1;
  checkAchievements(state, 100);
  assert.deepEqual([...state.achievements].sort(), ['crumb_collector', 'first_peck']);

  const result = migrate(state, 200);
  assert.equal(result.ok, true);
  assert.equal(result.gain, 6);
  assert.equal(state.feathers, 6);
  assert.equal(state.migrations, 1);
  assert.deepEqual([...state.achievements].sort(), ['crumb_collector', 'first_peck']);
  const after = checkAchievements(state, 300).map((a) => a.id).sort();
  assert.deepEqual(after, ['fashion_icon', 'migration_season']);
  assert.equal(state.unlockedAt.migration_season, 300);
  assert.equal(state.unlockedAt.fashion_icon, 300);
});

test('maxStage achievements stay unlocked after a later reset or migration', () => {
  const state = createInitialState(0);
  state.maxStage = 7;
  checkAchievements(state, 100);
  assert.equal(state.achievements.includes('public_enemy'), true);
  assert.equal(state.achievements.includes('cosmic_authority'), true);
  migrate(state, 200);
  assert.equal(state.achievements.includes('public_enemy'), true);
  assert.equal(state.achievements.includes('cosmic_authority'), true);
  assert.equal(state.maxStage, 7);
});

test('reset clears achievements and unlock times', () => {
  const old = createInitialState(0);
  old.peckCount = 5;
  old.achievements = ['first_peck'];
  old.unlockedAt.first_peck = 100;
  const fresh = createInitialState(500);
  assert.deepEqual(fresh.achievements, []);
  assert.deepEqual(fresh.unlockedAt, {});
  assert.equal(fresh.peckCount, 0);
  assert.equal(fresh.unlockedAt.first_peck, undefined);
});
