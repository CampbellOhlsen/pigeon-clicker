import { formatNumber } from './format.js';
import { isValidToken, validateName } from '../worker/names.js';

export const SAVE_KEY = 'pigeon-clicker-save-v1';
export const SAVE_VERSION = 1;
export const MAX_BUY = 1000;
// Costs grow exponentially; these caps keep every value finite even with hostile saves.
export const MAX_UPGRADE_LEVEL = 3000;
export const MAX_GAME_VALUE = 1e150;
export const MAX_SAVE_LENGTH = 64 * 1024;

// Saved audio preferences. Volumes are whole percentages from 0 to 100.
export const AUDIO_DEFAULTS = Object.freeze({ musicVolume: 60, soundVolume: 80 });

export const OFFLINE_CAP_SECONDS = 8 * 60 * 60;
export const OFFLINE_EFFICIENCY = 0.5;

export const MIGRATION_MIN_RUN = 1_000_000;
export const FEATHERS_PER_MULT = 3;
export const FEATHER_BONUS = 0.1;
export const GOLDEN_BONUS = 0.01;

export const FRENZY_MAX = 10;
export const FRENZY_STEP = 0.05;
export const FRENZY_KEEP_MS = 1500;
export const FRENZY_DECAY_MS = 190;

export const OLD_LADY_BUFF_MS = 30_000;
export const SHOPKEEPER_DEBUFF_MS = 18_000;
const MAX_SAVED_BUFF_MS = 60_000;

export const EVOLUTIONS = [
  {
    name: 'Scruffy Street Pigeon',
    short: 'Street',
    threshold: 0,
    mult: 1,
    desc: 'Survives on stale fries and pure spite.',
  },
  {
    name: 'Well-Fed Pigeon',
    short: 'Well-Fed',
    threshold: 500,
    mult: 1.25,
    desc: 'Finally knows what a full crop feels like.',
  },
  {
    name: 'Fancy Pigeon',
    short: 'Fancy',
    threshold: 5_000,
    mult: 1.6,
    desc: 'Dripping in gold. The bread respects you now.',
  },
  {
    name: 'Business Pigeon',
    short: 'Business',
    threshold: 50_000,
    mult: 2,
    desc: 'Meetings could have been an email. This one is a baguette.',
  },
  {
    name: 'Rich Pigeon',
    short: 'Rich',
    threshold: 500_000,
    mult: 2.6,
    desc: 'Too rich to look at crumbs directly.',
  },
  {
    name: 'Mafia Pigeon',
    short: 'Mafia',
    threshold: 4_000_000,
    mult: 3.4,
    desc: 'Makes other pigeons an offer they cannot refuse. It is bread.',
  },
  {
    name: 'Royal Pigeon',
    short: 'Royal',
    threshold: 30_000_000,
    mult: 4.5,
    desc: 'By royal decree, all croissants are now yours.',
  },
  {
    name: 'Intergalactic Bread Emperor',
    short: 'Emperor',
    threshold: 250_000_000,
    mult: 7.5,
    desc: 'Ruler of every loaf in every galaxy. Hail the Crumb.',
  },
];

export const UPGRADES = [
  {
    id: 'beak',
    name: 'Stronger Beak',
    icon: 'beak',
    baseCost: 15,
    costMult: 1.17,
    desc: 'Pecks like a tiny, furious jackhammer.',
    effectText: (lvl) => `Now +${formatNumber(lvl)} per peck (+1 each level)`,
  },
  {
    id: 'speed',
    name: 'Faster Pecking',
    icon: 'speed',
    baseCost: 120,
    costMult: 1.45,
    desc: 'Neck day is every day. No rest for the hungry.',
    effectText: (lvl) => `Now +${Math.round(lvl * 12)}% click power (+12% each level)`,
  },
  {
    id: 'trail',
    name: 'Breadcrumb Trail',
    icon: 'trail',
    baseCost: 60,
    costMult: 1.15,
    cps: 1,
    desc: 'A suspiciously convenient trail of crumbs leads to you.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 1)}/sec (+1 each level)`,
  },
  {
    id: 'friends',
    name: 'Pigeon Friends',
    icon: 'friends',
    baseCost: 350,
    costMult: 1.16,
    cps: 6,
    desc: 'They heard you had crumbs. They brought appetites.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 6)}/sec (+6 each level)`,
  },
  {
    id: 'dealer',
    name: 'Bread Dealer',
    icon: 'dealer',
    baseCost: 2_200,
    costMult: 1.16,
    cps: 36,
    desc: 'Psst. First slice is free. The rest is very reasonably priced.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 36)}/sec (+36 each level)`,
  },
  {
    id: 'bin',
    name: 'Public Bin',
    icon: 'bin',
    baseCost: 14_000,
    costMult: 1.16,
    cps: 190,
    desc: 'A buffet with a lid. The lid rarely survives.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 190)}/sec (+190 each level)`,
  },
  {
    id: 'army',
    name: 'Pigeon Army',
    icon: 'army',
    baseCost: 90_000,
    costMult: 1.16,
    cps: 1_100,
    desc: 'Disciplined. Ruthless. Surprisingly good at marching.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 1_100)}/sec (+1.10K each level)`,
  },
  {
    id: 'park',
    name: 'Park Takeover',
    icon: 'park',
    baseCost: 600_000,
    costMult: 1.16,
    cps: 6_500,
    desc: 'New park rules: no humans, free baguettes for card holders.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 6_500)}/sec (+6.50K each level)`,
  },
  {
    id: 'network',
    name: 'Citywide Network',
    icon: 'network',
    baseCost: 4_500_000,
    costMult: 1.16,
    cps: 40_000,
    desc: 'Every rooftop, every bin, every bakery. All under one wing.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 40_000)}/sec (+40.0K each level)`,
  },
  {
    id: 'dimension',
    name: 'Bread Dimension',
    icon: 'dimension',
    baseCost: 35_000_000,
    costMult: 1.17,
    cps: 270_000,
    desc: 'A portal to a universe made entirely of gluten. Do not ask.',
    effectText: (lvl) => `Now +${formatNumber(lvl * 270_000)}/sec (+270K each level)`,
  },
];

export const UPGRADE_MAP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

export const COSMETICS = [
  {
    id: 'scarf',
    name: 'Crimson Scarf',
    icon: 'scarf',
    threshold: 3,
    desc: 'A dashing red scarf. Warm neck, cold heart.',
  },
  {
    id: 'diamond',
    name: 'Diamond Chain',
    icon: 'diamond',
    threshold: 12,
    desc: 'A chain so icy it makes the gold look nervous.',
  },
  {
    id: 'halo',
    name: 'Golden Halo',
    icon: 'halo',
    threshold: 25,
    desc: 'Proof that even street pigeons can be saints.',
  },
  {
    id: 'aura',
    name: 'Star Aura',
    icon: 'aura',
    threshold: 50,
    desc: 'Orbiting stars. Subtlety is for sparrows.',
  },
];

export const EVENT_DEFS = {
  sandwich: {
    name: 'Dropped Sandwich',
    icon: 'sandwich',
    tone: 'good',
    tag: 'JACKPOT',
    blurb: 'A whole sandwich! On the ground! For us!',
    button: 'Grab it!',
    duration: 12_000,
    weight: 22,
  },
  oldLady: {
    name: 'Old Lady Feeding Pigeons',
    icon: 'granny',
    tone: 'good',
    tag: 'PRODUCTION x2',
    blurb: 'A kind human with a bread bag. Double production for 30s.',
    button: 'Crumbs, please!',
    duration: 12_000,
    weight: 22,
  },
  shopkeeper: {
    name: 'Angry Shopkeeper',
    icon: 'broom',
    tone: 'bad',
    tag: 'OUCH -40%',
    blurb: '“OI! NOT ON MY FOOTPATH!” Production -40% for 18s.',
    button: 'Lie low',
    duration: 10_000,
    weight: 15,
  },
  breadTruck: {
    name: 'Bread Truck',
    icon: 'truck',
    tone: 'gold',
    tag: 'MINI-GAME',
    blurb: 'A delivery truck tipped its load. Rapid-click for 8s!',
    button: 'Unload it!',
    duration: 12_000,
    weight: 16,
  },
  seagull: {
    name: 'Seagull Invasion',
    icon: 'gull',
    tone: 'bad',
    tag: 'CHALLENGE',
    blurb: 'Five sky-pirates want your crumbs. Shoo 5 gulls in 10s!',
    button: 'Defend!',
    duration: 12_000,
    weight: 12,
  },
  golden: {
    name: 'Golden Crumb',
    icon: 'golden',
    tone: 'gold',
    tag: 'RARE +1% FOREVER',
    blurb: 'A shiny legend drifts by. Tap it before it escapes!',
    button: 'Catch it!',
    duration: 11_000,
    weight: 14,
  },
};

export const EVENT_KEYS = Object.keys(EVENT_DEFS);
export const FIRST_EVENT_KEYS = ['sandwich', 'oldLady', 'golden', 'breadTruck'];

export const ACHIEVEMENTS = [
  {
    id: 'first_peck',
    name: 'First Peck',
    icon: 'beak',
    desc: 'Peck the pigeon once. Everyone starts somewhere.',
    target: 1,
    progress: (s) => s.peckCount,
  },
  {
    id: 'crumb_collector',
    name: 'Crumb Collector',
    icon: 'crumbs',
    desc: 'Earn 1,000 crumbs in total.',
    target: 1_000,
    progress: (s) => s.lifetimeTotal,
  },
  {
    id: 'local_menace',
    name: 'Local Menace',
    icon: 'menace',
    desc: 'Earn 100,000 crumbs. The park is talking.',
    target: 100_000,
    progress: (s) => s.lifetimeTotal,
  },
  {
    id: 'bread_baron',
    name: 'Bread Baron',
    icon: 'baron',
    desc: 'Earn 10,000,000 crumbs. Own a piece of every loaf.',
    target: 10_000_000,
    progress: (s) => s.lifetimeTotal,
  },
  {
    id: 'public_enemy',
    name: 'Public Enemy',
    icon: 'fedora',
    desc: 'Evolve into the Mafia Pigeon. Wear the little hat with pride.',
    target: 1,
    progress: (s) => (s.maxStage >= 5 ? 1 : 0),
    showProgress: false,
  },
  {
    id: 'feathered_billionaire',
    name: 'Feathered Billionaire',
    icon: 'billionaire',
    desc: 'Earn 1,000,000,000 crumbs. Billion with a B.',
    target: 1_000_000_000,
    progress: (s) => s.lifetimeTotal,
  },
  {
    id: 'peck_enthusiast',
    name: 'Peck Enthusiast',
    icon: 'speed',
    desc: 'Deliver 250 pecks. Your beak deserves a raise.',
    target: 250,
    progress: (s) => s.peckCount,
  },
  {
    id: 'golden_tongue',
    name: 'Golden Tongue',
    icon: 'golden',
    desc: 'Collect 5 Golden Crumbs.',
    target: 5,
    progress: (s) => s.goldenCrumbs,
  },
  {
    id: 'upgrade_addict',
    name: 'Upgrade Addict',
    icon: 'arrow',
    desc: 'Buy 50 upgrade levels.',
    target: 50,
    progress: (s) => s.stats.upgradesBought,
  },
  {
    id: 'empire_builder',
    name: 'Empire Builder',
    icon: 'city',
    desc: 'Own at least one of every upgrade type.',
    target: UPGRADES.length,
    progress: (s) => UPGRADES.filter((u) => (s.upgrades[u.id] || 0) > 0).length,
  },
  {
    id: 'migration_season',
    name: 'Migration Season',
    icon: 'feather',
    desc: 'Complete a Migration.',
    target: 1,
    progress: (s) => s.migrations,
  },
  {
    id: 'fashion_icon',
    name: 'Fashion Icon',
    icon: 'scarf',
    desc: 'Unlock a Migration cosmetic.',
    target: 1,
    progress: (s) => (s.feathers >= COSMETICS[0].threshold ? 1 : 0),
    showProgress: false,
  },
  {
    id: 'cosmic_authority',
    name: 'Cosmic Authority',
    icon: 'dimension',
    desc: 'Evolve into the Intergalactic Bread Emperor.',
    target: 1,
    progress: (s) => (s.maxStage >= 7 ? 1 : 0),
    showProgress: false,
  },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

function finiteNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function nonNegative(value, fallback = 0) {
  return Math.min(MAX_GAME_VALUE, Math.max(0, finiteNumber(value, fallback)));
}

/** Clamp an audio volume to a whole percentage from 0 to 100. */
export function clampAudioVolume(value, fallback = 50) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Music gain from 0 to 1, after mute and volume rules. */
export function getMusicGain(state) {
  const on = state.musicOn === undefined ? state.soundOn !== false : state.musicOn !== false;
  return on ? clampAudioVolume(state.musicVolume, AUDIO_DEFAULTS.musicVolume) / 100 : 0;
}

/** Sound effect gain from 0 to 1, after mute and volume rules. */
export function getSoundGain(state) {
  return state.soundOn !== false ? clampAudioVolume(state.soundVolume, AUDIO_DEFAULTS.soundVolume) / 100 : 0;
}

/** True when at least one audio channel can be heard. */
export function isAudioAudible(state) {
  return getMusicGain(state) > 0 || getSoundGain(state) > 0;
}

/** Top-bar mute button: mute both channels, or turn both back on. */
export function toggleMasterAudio(state) {
  if (isAudioAudible(state)) {
    state.soundOn = false;
    state.musicOn = false;
    return state;
  }
  state.soundOn = true;
  state.musicOn = true;
  if (clampAudioVolume(state.musicVolume, AUDIO_DEFAULTS.musicVolume) === 0) state.musicVolume = AUDIO_DEFAULTS.musicVolume;
  if (clampAudioVolume(state.soundVolume, AUDIO_DEFAULTS.soundVolume) === 0) state.soundVolume = AUDIO_DEFAULTS.soundVolume;
  return state;
}

export function createInitialState(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    crumbs: 0,
    runTotal: 0,
    lifetimeTotal: 0,
    feathers: 0,
    goldenCrumbs: 0,
    migrations: 0,
    upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, 0])),
    peckCount: 0,
    maxStage: 0,
    achievements: [],
    unlockedAt: {},
    activeCosmetic: null,
    soundOn: true,
    musicOn: true,
    musicVolume: AUDIO_DEFAULTS.musicVolume,
    soundVolume: AUDIO_DEFAULTS.soundVolume,
    buyMode: 1,
    playerName: '',
    deviceToken: '',
    stats: {
      totalTime: 0,
      crumbsFromClicks: 0,
      crumbsFromIdle: 0,
      upgradesBought: 0,
      feathersEarned: 0,
      eventsCompleted: 0,
      goldenFound: 0,
      sandwich: 0,
      breadTrucks: 0,
      seagullsShooed: 0,
      migrations: 0,
    },
    buffs: {
      oldLadyUntil: 0,
      shopkeeperUntil: 0,
    },
    lastSeen: now,
    createdAt: now,
  };
}

export function getStageIndex(state) {
  let index = 0;
  for (let i = 0; i < EVOLUTIONS.length; i += 1) {
    if (state.runTotal >= EVOLUTIONS[i].threshold) index = i;
  }
  return index;
}

export function getStage(state) {
  return EVOLUTIONS[getStageIndex(state)];
}

export function getTotalUpgradeLevels(state) {
  return UPGRADES.reduce((sum, u) => sum + (state.upgrades[u.id] || 0), 0);
}

/**
 * Central production calculation. Every income source goes through here so the
 * numbers on screen always match the rewards the player receives.
 */
export function getStats(state, now = Date.now(), frenzy = 0) {
  const stageIndex = getStageIndex(state);
  const stage = EVOLUTIONS[stageIndex];
  const safeFrenzy = Math.max(0, Math.min(FRENZY_MAX, finiteNumber(frenzy, 0)));

  const featherMult = 1 + FEATHER_BONUS * state.feathers;
  const goldenMult = 1 + GOLDEN_BONUS * state.goldenCrumbs;
  const oldLadyActive = now < state.buffs.oldLadyUntil;
  const shopkeeperActive = now < state.buffs.shopkeeperUntil;
  const eventMult = (oldLadyActive ? 2 : 1) * (shopkeeperActive ? 0.6 : 1);
  const globalMult = stage.mult * featherMult * goldenMult * eventMult;

  const beakLevel = state.upgrades.beak || 0;
  const speedLevel = state.upgrades.speed || 0;
  const clickBase = (1 + beakLevel) * (1 + speedLevel * 0.12);
  const frenzyMult = 1 + FRENZY_STEP * safeFrenzy;
  const clickPowerNoFrenzy = clickBase * globalMult;
  const clickPower = clickPowerNoFrenzy * frenzyMult;

  let cpsBase = 0;
  for (const upgrade of UPGRADES) {
    if (upgrade.cps) cpsBase += (state.upgrades[upgrade.id] || 0) * upgrade.cps;
  }
  const cps = cpsBase * globalMult;

  return {
    stageIndex,
    stage,
    featherMult,
    goldenMult,
    eventMult,
    oldLadyActive,
    shopkeeperActive,
    globalMult,
    clickBase,
    clickPower,
    clickPowerNoFrenzy,
    cpsBase,
    cps,
    frenzyMult,
  };
}

export function addCrumbs(state, amount, source = 'idle') {
  const value = Math.min(MAX_GAME_VALUE, finiteNumber(amount, 0));
  if (value <= 0) return 0;
  state.crumbs = Math.min(MAX_GAME_VALUE, state.crumbs + value);
  state.runTotal = Math.min(MAX_GAME_VALUE, state.runTotal + value);
  state.lifetimeTotal = Math.min(MAX_GAME_VALUE, state.lifetimeTotal + value);
  if (source === 'click') state.stats.crumbsFromClicks += value;
  else state.stats.crumbsFromIdle += value;
  return value;
}

export function registerPeck(state, reward) {
  addCrumbs(state, reward, 'click');
  state.peckCount += 1;
}

export function getUpgradeCost(def, level, qty = 1) {
  const safeLevel = Math.max(0, Math.floor(level || 0));
  const safeQty = Math.max(0, Math.floor(qty || 0));
  if (safeQty <= 0) return 0;
  const first = def.baseCost * Math.pow(def.costMult, safeLevel);
  if (safeQty === 1) {
    const single = Math.ceil(first - 1e-9);
    return Number.isFinite(single) ? single : Number.MAX_VALUE;
  }
  const total = first * (Math.pow(def.costMult, safeQty) - 1) / (def.costMult - 1);
  const rounded = Math.ceil(total - 1e-7);
  return Number.isFinite(rounded) ? rounded : Number.MAX_VALUE;
}

export function getMaxAffordable(def, level, crumbs, cap = MAX_BUY) {
  if (crumbs <= 0) return 0;
  if (crumbs + 1e-9 < getUpgradeCost(def, level, 1)) return 0;
  const mult = def.costMult;
  const first = def.baseCost * Math.pow(mult, Math.max(0, Math.floor(level || 0)));
  let n = Math.floor(Math.log(1 + (crumbs * (mult - 1)) / first) / Math.log(mult));
  n = Math.max(0, Math.min(cap, n));
  while (n > 0 && getUpgradeCost(def, level, n) > crumbs + 1e-9) n -= 1;
  while (n < cap && getUpgradeCost(def, level, n + 1) <= crumbs + 1e-9) n += 1;
  return n;
}

export function getPurchaseInfo(state, def, buyMode) {
  const level = state.upgrades[def.id] || 0;
  const remaining = Math.max(0, MAX_UPGRADE_LEVEL - level);
  if (buyMode === 'max') {
    const affordable = Math.min(remaining, getMaxAffordable(def, level, state.crumbs));
    const qty = Math.max(1, affordable);
    const cost = getUpgradeCost(def, level, qty);
    return {
      qty,
      cost,
      canAfford: affordable > 0 && state.crumbs + 1e-9 >= cost,
      level,
    };
  }
  const qty = buyMode === 10 ? 10 : 1;
  const cost = getUpgradeCost(def, level, qty);
  return {
    qty,
    cost,
    canAfford: qty <= remaining && state.crumbs + 1e-9 >= cost,
    level,
  };
}

export function buyUpgrade(state, id, qty) {
  const def = UPGRADE_MAP[id];
  const safeQty = Math.floor(finiteNumber(qty, 0));
  if (!def || safeQty < 1 || safeQty > MAX_BUY) return { ok: false, reason: 'bad-request' };
  const level = state.upgrades[id] || 0;
  if (level + safeQty > MAX_UPGRADE_LEVEL) return { ok: false, reason: 'max-level' };
  const cost = getUpgradeCost(def, level, safeQty);
  if (!Number.isFinite(cost) || state.crumbs + 1e-9 < cost) return { ok: false, reason: 'poor', cost, qty: safeQty };
  state.crumbs = Math.max(0, state.crumbs - cost);
  state.upgrades[id] = level + safeQty;
  state.stats.upgradesBought += safeQty;
  return { ok: true, qty: safeQty, cost, level: state.upgrades[id] };
}

export function computeOffline(state, now, savedAt) {
  // A clock moved backwards (or a missing timestamp) gives zero, never negative debt.
  const elapsedMs = Number.isFinite(now) && Number.isFinite(savedAt) ? now - savedAt : 0;
  const rawSeconds = Math.max(0, elapsedMs / 1000);
  const seconds = Math.min(rawSeconds, OFFLINE_CAP_SECONDS);
  // Infinity makes temporary buffs (which use wall-clock end times) inactive.
  const stats = getStats(state, Infinity, 0);
  const rawEarnings = stats.cps * seconds * OFFLINE_EFFICIENCY;
  const earnings = Number.isNaN(rawEarnings)
    ? 0
    : rawEarnings === Infinity
      ? MAX_GAME_VALUE
      : Math.floor(Math.min(MAX_GAME_VALUE, rawEarnings));
  return {
    rawSeconds,
    seconds,
    capped: rawSeconds > OFFLINE_CAP_SECONDS,
    earnings,
    cps: stats.cps,
  };
}

function feathersForRun(runTotal) {
  if (!Number.isFinite(runTotal) || runTotal < MIGRATION_MIN_RUN) return 0;
  return Math.min(MAX_GAME_VALUE, Math.floor(FEATHERS_PER_MULT * Math.sqrt(runTotal / 1_000_000) + 1e-9));
}

export function getMigrationGain(state) {
  return feathersForRun(state.runTotal);
}

export function getFeathersForRunTotal(runTotal) {
  return feathersForRun(runTotal);
}

export function migrate(state, now = Date.now()) {
  const gain = getMigrationGain(state);
  if (gain <= 0) return { ok: false, gain: 0 };
  const previousFeathers = state.feathers;
  const oldRun = state.runTotal;
  state.feathers += gain;
  state.migrations += 1;
  state.stats.migrations += 1;
  state.stats.feathersEarned += gain;
  state.crumbs = 0;
  state.runTotal = 0;
  for (const upgrade of UPGRADES) state.upgrades[upgrade.id] = 0;
  state.buffs.oldLadyUntil = 0;
  state.buffs.shopkeeperUntil = 0;
  const newCosmetics = COSMETICS.filter(
    (c) => previousFeathers < c.threshold && state.feathers >= c.threshold
  ).map((c) => c.id);
  return { ok: true, gain, oldRun, newCosmetics };
}

export function isCosmeticUnlocked(state, cosmetic) {
  return state.feathers >= cosmetic.threshold;
}

// ---------------------------------------------------------------------------
// Park events and mini-game rewards (pure math, shared with the DOM layer)
// ---------------------------------------------------------------------------

function pickWeighted(keys, rng = Math.random) {
  const total = keys.reduce((sum, key) => sum + EVENT_DEFS[key].weight, 0);
  let roll = rng() * total;
  for (const key of keys) {
    roll -= EVENT_DEFS[key].weight;
    if (roll <= 0) return key;
  }
  return keys[keys.length - 1];
}

export function pickEventType(firstEventDone, lastEventType = null, rng = Math.random) {
  const baseKeys = firstEventDone ? EVENT_KEYS : FIRST_EVENT_KEYS;
  let pool = baseKeys.filter((key) => key !== lastEventType);
  if (!pool.length) pool = baseKeys;
  return pickWeighted(pool, rng);
}

export function getSandwichReward(stats) {
  return Math.max(stats.clickPowerNoFrenzy * 35, stats.cps * 45, 40);
}

export function getGoldenReward(stats) {
  return Math.max(stats.clickPowerNoFrenzy * 50, stats.cps * 60, 25);
}

export function getTruckTapReward(stats) {
  return Math.max(1, stats.clickPowerNoFrenzy * 3 + stats.cps * 0.2);
}

export function getGullShooReward(stats) {
  return Math.max(1, stats.clickPowerNoFrenzy * 2 + stats.cps * 0.06);
}

export function getGullWinBonus(stats) {
  return Math.max(stats.clickPowerNoFrenzy * 35 + stats.cps * 35, 50);
}

export function getGullSteal(stats, crumbs) {
  const pool = Math.max(0, finiteNumber(crumbs, 0));
  return Math.floor(Math.min(pool, Math.max(stats.clickPowerNoFrenzy * 12, stats.cps * 8, 5)));
}

/**
 * Apply the instant part of a claimable event (sandwich, old lady, golden crumb).
 * The caller shows the matching toast, sound and particles.
 */
export function claimRewardEvent(state, type, now = Date.now(), stats = getStats(state, now, 0)) {
  if (type === 'sandwich') {
    const reward = getSandwichReward(stats);
    addCrumbs(state, reward, 'event');
    state.stats.sandwich += 1;
    state.stats.eventsCompleted += 1;
    return { ok: true, type, reward };
  }
  if (type === 'oldLady') {
    state.buffs.oldLadyUntil = Math.max(state.buffs.oldLadyUntil || 0, now + OLD_LADY_BUFF_MS);
    state.stats.eventsCompleted += 1;
    return { ok: true, type, buffMs: OLD_LADY_BUFF_MS };
  }
  if (type === 'golden') {
    const reward = getGoldenReward(stats);
    addCrumbs(state, reward, 'event');
    state.goldenCrumbs += 1;
    state.stats.goldenFound += 1;
    state.stats.eventsCompleted += 1;
    return { ok: true, type, reward };
  }
  return { ok: false, type };
}

export function equipCosmetic(state, id) {
  if (id === null || id === undefined) {
    state.activeCosmetic = null;
    return true;
  }
  const cosmetic = COSMETICS.find((c) => c.id === id);
  if (!cosmetic || !isCosmeticUnlocked(state, cosmetic)) return false;
  state.activeCosmetic = id;
  return true;
}

export function getNextCosmetic(state) {
  return COSMETICS.find((c) => state.feathers < c.threshold) || null;
}

export function checkAchievements(state, now = Date.now()) {
  const unlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (state.achievements.includes(ach.id)) continue;
    if (ach.progress(state) >= ach.target) {
      state.achievements.push(ach.id);
      state.unlockedAt[ach.id] = now;
      unlocked.push(ach);
    }
  }
  return unlocked;
}

const ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));
const COSMETIC_IDS = new Set(COSMETICS.map((c) => c.id));

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// ---------------------------------------------------------------------------
// Save integrity seal
// ---------------------------------------------------------------------------

const SAVE_SEAL_FIELD = '_seal';
const SAVE_SEAL_SALT = 'pigeon-clicker-integrity-v1:';

// Fixed key order, so harmless key reordering still verifies. Skips keys that
// JSON.stringify would drop, so the written text and the rehashed text match.
function canonicalSaveText(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalSaveText).join(',')}]`;
  if (isPlainObject(value)) {
    const keys = Object.keys(value)
      .filter((key) => key !== SAVE_SEAL_FIELD && value[key] !== undefined)
      .sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalSaveText(value[key])}`).join(',')}}`;
  }
  const text = JSON.stringify(value);
  return text === undefined ? 'null' : text;
}

function fnv1a64(text) {
  let hash = 0xcbf29ce484222325n;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= BigInt(text.charCodeAt(i));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, '0');
}

/**
 * Integrity seal for a save object. It covers every stored field except the
 * seal itself, so any edited value (crumbs, feathers, achievements, upgrades,
 * timestamps) changes the seal. It is a checksum, not a secret: it stops
 * casual save editing and accidental damage, not a player who reads the code.
 */
export function computeSaveSeal(raw) {
  if (!isPlainObject(raw)) return '';
  return `v1.${fnv1a64(SAVE_SEAL_SALT + canonicalSaveText(raw))}`;
}

/**
 * Upgrade an older or unversioned save to the current shape before validation.
 * Version 0 (no version field) used the same field names, so migration fills
 * missing sections; normalizeState then clamps and validates every field.
 * Unknown future versions are still normalized field by field, never trusted.
 */
export function migrateSave(raw) {
  if (!isPlainObject(raw)) return null;
  const version = Number.isFinite(Number(raw.version)) ? Math.floor(Number(raw.version)) : 0;
  const migrated = { ...raw };
  if (version < 1) {
    migrated.buffs = isPlainObject(raw.buffs) ? { ...raw.buffs } : {};
    migrated.stats = isPlainObject(raw.stats) ? { ...raw.stats } : {};
  }
  migrated.version = SAVE_VERSION;
  return migrated;
}

export function normalizeState(raw, now = Date.now()) {
  const source = migrateSave(raw);
  if (!source) return null;
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const state = createInitialState(safeNow);

  state.createdAt = Math.min(safeNow, nonNegative(source.createdAt, safeNow));
  state.crumbs = nonNegative(source.crumbs, 0);
  state.runTotal = nonNegative(source.runTotal, 0);
  state.lifetimeTotal = Math.max(nonNegative(source.lifetimeTotal, 0), state.runTotal);
  state.feathers = Math.floor(nonNegative(source.feathers, 0));
  state.goldenCrumbs = Math.floor(nonNegative(source.goldenCrumbs, 0));
  state.migrations = Math.floor(nonNegative(source.migrations, 0));
  state.peckCount = Math.floor(nonNegative(source.peckCount, 0));
  state.maxStage = Math.max(0, Math.min(EVOLUTIONS.length - 1, Math.floor(nonNegative(source.maxStage, 0))));
  state.maxStage = Math.max(state.maxStage, getStageIndex(state));

  if (isPlainObject(source.upgrades)) {
    for (const upgrade of UPGRADES) {
      const level = Math.floor(nonNegative(source.upgrades[upgrade.id], 0));
      state.upgrades[upgrade.id] = Math.min(MAX_UPGRADE_LEVEL, level);
    }
  }

  if (Array.isArray(source.achievements)) {
    state.achievements = [...new Set(source.achievements.filter((id) => ACHIEVEMENT_IDS.has(id)))];
  }

  if (isPlainObject(source.unlockedAt)) {
    for (const id of state.achievements) {
      state.unlockedAt[id] = Math.min(safeNow, nonNegative(source.unlockedAt[id], safeNow));
    }
  }

  state.soundOn = source.soundOn !== false;
  // Older saves only had soundOn as a master mute, so keep music muted for them.
  state.musicOn = typeof source.musicOn === 'boolean' ? source.musicOn : state.soundOn;
  state.musicVolume = clampAudioVolume(source.musicVolume, AUDIO_DEFAULTS.musicVolume);
  state.soundVolume = clampAudioVolume(source.soundVolume, AUDIO_DEFAULTS.soundVolume);
  if (typeof source.buyMode === 'string' && source.buyMode === 'max') state.buyMode = 'max';
  else if (source.buyMode === 10 || source.buyMode === 1) state.buyMode = source.buyMode;

  // Live Scores identity: the display name must still pass every rule, and the
  // device token must look like a token this game made.
  if (typeof source.playerName === 'string') {
    const checkedName = validateName(source.playerName);
    state.playerName = checkedName.ok ? checkedName.name : '';
  }
  if (typeof source.deviceToken === 'string' && isValidToken(source.deviceToken)) {
    state.deviceToken = source.deviceToken;
  } else {
    state.deviceToken = '';
  }

  if (isPlainObject(source.stats)) {
    for (const key of Object.keys(state.stats)) {
      state.stats[key] = nonNegative(source.stats[key], 0);
    }
  }

  if (isPlainObject(source.buffs)) {
    // Temporary buffs last at most a minute, so a hostile timestamp cannot make them permanent.
    state.buffs.oldLadyUntil = Math.min(nonNegative(source.buffs.oldLadyUntil, 0), safeNow + MAX_SAVED_BUFF_MS);
    state.buffs.shopkeeperUntil = Math.min(nonNegative(source.buffs.shopkeeperUntil, 0), safeNow + MAX_SAVED_BUFF_MS);
  }

  state.activeCosmetic = COSMETIC_IDS.has(source.activeCosmetic) && state.feathers >= COSMETICS.find((c) => c.id === source.activeCosmetic).threshold
    ? source.activeCosmetic
    : null;

  // A save inside the future (clock moved back) or with no timestamp gives no offline credit.
  const lastSeen = nonNegative(source.lastSeen, safeNow);
  state.lastSeen = lastSeen > 0 && lastSeen <= safeNow ? lastSeen : safeNow;
  state.version = SAVE_VERSION;
  return state;
}

/**
 * Read a save and report why it failed, so the UI can tell the player when
 * storage is blocked or the save is damaged.
 */
export function readSave(storage, now = Date.now()) {
  if (!storage) return { state: null, status: 'unavailable' };
  let text;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return { state: null, status: 'blocked' };
  }
  if (text === null || text === undefined) return { state: null, status: 'empty' };
  if (typeof text !== 'string' || text.length > MAX_SAVE_LENGTH) return { state: null, status: 'corrupt' };
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return { state: null, status: 'corrupt' };
  }
  // A present but wrong seal means the save was edited outside the game.
  // Saves from before seals were added carry no seal and still load once.
  if (isPlainObject(raw) && Object.hasOwn(raw, SAVE_SEAL_FIELD)) {
    if (typeof raw[SAVE_SEAL_FIELD] !== 'string' || raw[SAVE_SEAL_FIELD] !== computeSaveSeal(raw)) {
      return { state: null, status: 'tampered' };
    }
  }
  const state = normalizeState(raw, now);
  if (!state) return { state: null, status: 'corrupt' };
  return { state, status: 'ok' };
}

export function loadState(storage, now = Date.now()) {
  return readSave(storage, now).state;
}

export function saveState(state, storage, now = Date.now()) {
  try {
    if (!storage) return false;
    state.lastSeen = now;
    const payload = { ...state, [SAVE_SEAL_FIELD]: computeSaveSeal(state) };
    storage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedState(storage) {
  try {
    if (storage) storage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function getFeatherPercent(feathers) {
  return Math.round(feathers * FEATHER_BONUS * 100);
}
