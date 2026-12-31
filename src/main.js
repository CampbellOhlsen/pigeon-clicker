import './style.css';
import {
  ACHIEVEMENTS,
  AUDIO_DEFAULTS,
  COSMETICS,
  EVENT_DEFS,
  EVOLUTIONS,
  FEATHER_BONUS,
  FRENZY_DECAY_MS,
  FRENZY_KEEP_MS,
  FRENZY_MAX,
  FRENZY_STEP,
  MIGRATION_MIN_RUN,
  OFFLINE_CAP_SECONDS,
  OFFLINE_EFFICIENCY,
  OLD_LADY_BUFF_MS,
  SHOPKEEPER_DEBUFF_MS,
  UPGRADES,
  UPGRADE_MAP,
  addCrumbs,
  buyUpgrade,
  checkAchievements,
  clampAudioVolume,
  claimRewardEvent,
  clearSavedState,
  computeOffline,
  createInitialState,
  equipCosmetic,
  getFeatherPercent,
  getGullShooReward,
  getGullSteal,
  getGullWinBonus,
  getMigrationGain,
  getNextCosmetic,
  getPurchaseInfo,
  getStageIndex,
  getStats,
  getTruckTapReward,
  isAudioAudible,
  migrate,
  pickEventType,
  readSave,
  registerPeck,
  saveState,
  toggleMasterAudio,
} from './game.js';
import {
  formatDuration,
  formatMultiplier,
  formatNumber,
  formatRate,
  formatWhole,
} from './format.js';
import {
  PIGEON_ANCHOR,
  PORTRAIT,
  SCENE_H,
  createPortraitCanvas,
  drawPigeon,
  isPigeonHit,
  preloadPigeonArt,
  renderScene,
} from './art.js';
import { drawUpgradeIcon, makeIconCanvas } from './icons.js';
import { SoundEngine } from './audio.js';
import { clamp } from './pixel.js';
import {
  LIVE_NOTES,
  LIVE_PRESENCE_EVERY_MS,
  LIVE_SCORE_EVERY_MS,
  createLiveClient,
  createNameGate,
} from './live.js';
import {
  NAME_MAX,
  NAME_MESSAGES,
  NAME_RULES_TEXT,
  generateDeviceToken,
  isValidToken,
  nameKey,
} from '../worker/names.js';

const $ = (id) => document.getElementById(id);

const dom = {
  scene: $('scene'),
  sceneFrame: $('scene-frame'),
  brandPigeon: $('brand-pigeon'),
  statCrumbs: $('stat-crumbs'),
  statLifetime: $('stat-lifetime'),
  statClick: $('stat-click'),
  statClickSub: $('stat-click-sub'),
  statCps: $('stat-cps'),
  statCpsSub: $('stat-cps-sub'),
  statMult: $('stat-mult'),
  statMultSub: $('stat-mult-sub'),
  stageChip: $('stage-chip'),
  stageNum: $('stage-num'),
  stageName: $('stage-name'),
  hint: $('peck-hint'),
  frenzyMeter: $('frenzy-meter'),
  frenzyPips: $('frenzy-pips'),
  frenzyValue: $('frenzy-value'),
  eventBanner: $('event-banner'),
  eventOverlay: $('event-overlay'),
  evolveBanner: $('evolve-banner'),
  effectsRow: $('effects-row'),
  evoNextText: $('evo-next-text'),
  evoCount: $('evo-count'),
  evoProgress: $('evo-progress'),
  evoProgressFill: $('evo-progress-fill'),
  evolutionStrip: $('evolution-strip'),
  upgradeList: $('upgrade-list'),
  buyModes: document.querySelector('.buy-modes'),
  saveStatus: $('save-status'),
  saveDot: $('save-dot'),
  btnAchievements: $('btn-achievements'),
  btnMigration: $('btn-migration'),
  btnSound: $('btn-sound'),
  btnSettings: $('btn-settings'),
  achCount: $('ach-count'),
  featherCount: $('feather-count'),
  playerPill: $('player-pill'),
  playerCount: $('player-count'),
  liveTag: $('live-tag'),
  liveList: $('live-list'),
  liveEmpty: $('live-empty'),
  liveSpotWrap: $('live-spot-wrap'),
  liveSpot: $('live-spot'),
  liveNote: $('live-note'),
  btnRename: $('btn-rename'),
  toastStack: $('toast-stack'),
  modalBackdrop: $('modal-backdrop'),
  modal: $('modal'),
  nameForm: null,
  nameInput: null,
  nameSubmit: null,
  nameError: null,
  nameCount: null,
};

const sceneCtx = dom.scene.getContext('2d');
sceneCtx.imageSmoothingEnabled = false;
const brandCtx = dom.brandPigeon.getContext('2d');
brandCtx.imageSmoothingEnabled = false;

function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const storage = getStorage();
const bootNow = Date.now();
const bootSave = readSave(storage, bootNow);
const loadedState = bootSave.state;
// 'corrupt' means a save existed but could not be read; 'blocked'/'unavailable' means storage failed.
const bootSaveProblem = loadedState || bootSave.status === 'empty' ? null : bootSave.status;
let state = loadedState || createInitialState(bootNow);
let offlineReport = null;

if (loadedState) {
  offlineReport = computeOffline(state, bootNow, state.lastSeen);
  if (offlineReport.earnings > 0) addCrumbs(state, offlineReport.earnings, 'idle');
  state.lastSeen = bootNow;
}

const sound = new SoundEngine(state);

const runtime = {
  stageIndex: getStageIndex(state),
  peckStartedAt: -9999,
  peckP: 0,
  shake: 0,
  blink: false,
  nextBlinkAt: performance.now() + 2600,
  frenzy: 0,
  lastPeckAt: 0,
  frenzyDecayAt: 0,
  nextFrenzyDecayAt: 0,
  wasFrenzyMax: false,
  particles: [],
  floaters: [],
  ring: null,
  event: null,
  overlay: null,
  nextEventAt: Date.now() + (loadedState ? 14000 : 16000),
  firstEventDone: false,
  lastEventType: null,
  goldenToken: null,
  modal: null,
  modalData: null,
  modalConfirmUntil: 0,
  resetConfirmUntil: 0,
  previousFocus: null,
  effectsKey: '',
  bannerTimer: 0,
  lastSavedAt: 0,
  saveFailed: false,
  lastAchCheck: 0,
  lastLoopPerf: 0,
  lastUiPerf: 0,
  lastSavePerf: 0,
  hiddenAt: 0,
  lastFrenzyShown: -1,
  evoStageKey: '',
  saveWarned: false,
  reducedMotion: false,
  nameMode: 'first',
  nameForcedError: '',
  live: {
    client: null,
    timer: 0,
    lastPresenceAt: 0,
    lastScoreAt: 0,
    gate: null,
    pendingOffline: null,
    pendingNameRefusal: '',
  },
};

const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
runtime.reducedMotion = !!(motionQuery && motionQuery.matches);
if (motionQuery) {
  const onMotionChange = (event) => {
    runtime.reducedMotion = event.matches;
  };
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);
}
const compactLandscapeQuery = window.matchMedia('(orientation: landscape) and (max-height: 500px) and (max-width: 1000px) and (pointer: coarse)');
if (bootSaveProblem === 'blocked' || bootSaveProblem === 'unavailable') runtime.saveFailed = true;

state.maxStage = Math.max(state.maxStage, runtime.stageIndex);
const upgradeCards = {};
const evoNodes = [];
const frenzyPips = [];

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function formatReward(value) {
  if (!Number.isFinite(value)) return '0';
  if (value > 0 && value < 10 && Math.abs(value - Math.round(value)) > 0.001) {
    return value.toFixed(1);
  }
  return formatNumber(value);
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickOne(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Only write DOM text when it actually changed. This cuts layout work on phones.
function setText(el, text) {
  if (el && el.__shownText !== text) {
    el.__shownText = text;
    el.textContent = text;
  }
}

// Compact landscape phones have room for only one small toast under the scene.
function isCompactLandscape() {
  return compactLandscapeQuery.matches;
}

function hydrateIcons(root) {
  if (!root) return;
  root.querySelectorAll('[data-pixel-icon]').forEach((el) => {
    if (el.dataset.hydrated === '1') return;
    el.appendChild(makeIconCanvas(el.dataset.pixelIcon, 40));
    el.dataset.hydrated = '1';
  });
}

// ---------------------------------------------------------------------------
// Decked-out visuals: particles, floating text, ring, toasts, banners
// ---------------------------------------------------------------------------

function addParticle(particle) {
  if (runtime.reducedMotion) return;
  runtime.particles.push({
    life: 0.7,
    maxLife: 0.7,
    vx: 0,
    vy: 0,
    gravity: 0,
    shape: 'crumb',
    size: 3,
    color: '#f2c66a',
    ...particle,
  });
  if (runtime.particles.length > 280) {
    runtime.particles.splice(0, runtime.particles.length - 280);
  }
}

function addFloater(floater) {
  const item = {
    life: 0.9,
    maxLife: 0.9,
    vx: 0,
    vy: -48,
    gravity: 30,
    size: 15,
    color: '#fff3d6',
    ...floater,
  };
  if (runtime.reducedMotion) {
    item.vx = 0;
    item.vy = 0;
    item.gravity = 0;
  }
  runtime.floaters.push(item);
  if (runtime.floaters.length > 36) {
    runtime.floaters.splice(0, runtime.floaters.length - 36);
  }
}

function spawnSparkles(x, y, count, colors = ['#ffd23f', '#fff8dc', '#7bdcff']) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const speed = randomRange(18, 70);
    addParticle({
      x: x + randomRange(-10, 10),
      y: y + randomRange(-10, 10),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 12,
      gravity: 16,
      life: randomRange(0.45, 0.9),
      maxLife: 0.9,
      shape: 'spark',
      size: Math.random() < 0.35 ? 3 : 2,
      color: pickOne(colors),
    });
  }
}

function spawnConfetti(x, y, count = 46) {
  const colors = ['#ffd23f', '#ff6b5e', '#6fe3c0', '#a78bfa', '#fff1a6', '#ff9edb', '#7bdcff'];
  for (let i = 0; i < count; i += 1) {
    addParticle({
      x: x + randomRange(-46, 46),
      y: y + randomRange(-26, 18),
      vx: randomRange(-85, 85),
      vy: randomRange(-140, -35),
      gravity: 185,
      life: randomRange(0.9, 1.7),
      maxLife: 1.7,
      shape: 'confetti',
      w: pickOne([2, 3, 3, 4]),
      h: pickOne([3, 4, 5]),
      color: pickOne(colors),
    });
  }
}

function spawnDustCloud(x, y, count = 6) {
  for (let i = 0; i < count; i += 1) {
    addParticle({
      x: x + randomRange(-20, 20),
      y: y + randomRange(-6, 2),
      vx: randomRange(-28, 28),
      vy: randomRange(-18, -4),
      gravity: -4,
      life: randomRange(0.3, 0.55),
      maxLife: 0.55,
      shape: 'dust',
      size: pickOne([2, 3, 3, 4]),
      color: 'rgba(255,243,214,0.65)',
    });
  }
}

function spawnPeckEffects(reward) {
  const ax = PIGEON_ANCHOR.x;
  const ay = PIGEON_ANCHOR.y;
  const impactX = ax + 36;
  const impactY = ay - 6;

  for (let i = 0; i < 6; i += 1) {
    addParticle({
      x: impactX + randomRange(-10, 10),
      y: impactY + randomRange(-6, 4),
      vx: randomRange(12, 92),
      vy: randomRange(-112, -34),
      gravity: 290,
      life: randomRange(0.5, 0.85),
      maxLife: 0.85,
      shape: 'crumb',
      size: pickOne([2, 3, 3, 4]),
      color: pickOne(['#e8b45a', '#ffd77e', '#c88a24', '#ffe6a0']),
      highlight: '#fff8dc',
    });
  }
  addParticle({
    x: impactX - 14,
    y: impactY,
    vx: randomRange(-30, 20),
    vy: randomRange(-50, -20),
    gravity: 160,
    life: 0.55,
    maxLife: 0.55,
    shape: 'feather',
    color: '#fff3d6',
  });
  spawnDustCloud(impactX - 4, ay - 3, 4);

  const hot = runtime.frenzy >= 8;
  addFloater({
    x: impactX + randomRange(-5, 5),
    y: ay - 68 + randomRange(-5, 4),
    vx: randomRange(-10, 10),
    vy: -52,
    gravity: 34,
    life: 0.85,
    maxLife: 0.85,
    text: `+${formatReward(reward)}`,
    color: runtime.frenzy >= 10 ? '#ffd23f' : hot ? '#fff1a6' : '#fff3d6',
    size: runtime.frenzy >= 10 ? 18 : hot ? 16 : 15,
  });
}

function spawnBuyEffects() {
  const x = PIGEON_ANCHOR.x;
  const y = PIGEON_ANCHOR.y - 45;
  runtime.ring = { x, y, age: 0, maxAge: 0.55, rx: 46, ry: 42, color: '#ffd23f' };
  spawnSparkles(x, y, 8, ['#ffd23f', '#fff8dc', '#7bdcff']);
  runtime.shake = Math.min(4, runtime.shake + 0.8);
}

function showToast({ kind = 'info', icon = null, title, desc = '', tone = '', duration = 4300 }) {
  const el = document.createElement('div');
  el.className = `toast toast-${kind}${tone ? ` tone-${tone}` : ''}`;
  el.setAttribute('role', 'status');

  if (icon) {
    const iconCanvas = makeIconCanvas(icon, 40);
    iconCanvas.className = 'toast-icon';
    el.appendChild(iconCanvas);
  }

  const copy = document.createElement('div');
  copy.className = 'toast-copy';
  const kicker = document.createElement('span');
  kicker.className = 'toast-kicker';
  kicker.textContent =
    kind === 'achievement'
      ? 'ACHIEVEMENT UNLOCKED'
      : kind === 'event'
        ? 'PARK EVENT'
        : kind === 'cosmetic'
          ? 'COSMETIC UNLOCKED'
          : 'PIGEON NEWS';
  const titleEl = document.createElement('strong');
  titleEl.className = 'toast-title';
  titleEl.textContent = title;
  copy.append(kicker, titleEl);
  if (desc) {
    const descEl = document.createElement('span');
    descEl.className = 'toast-desc';
    descEl.textContent = desc;
    copy.appendChild(descEl);
  }
  el.appendChild(copy);

  const limit = isCompactLandscape() ? 1 : 3;
  const existing = [...dom.toastStack.children];
  if (existing.length >= limit) {
    existing.slice(0, existing.length - limit + 1).forEach((node) => node.remove());
  }
  dom.toastStack.appendChild(el);

  const remove = () => {
    if (!el.isConnected) return;
    el.classList.add('is-leaving');
    window.setTimeout(() => el.remove(), 320);
  };
  el.addEventListener('click', remove);
  window.setTimeout(remove, duration);
}

function showBanner(kicker, title, desc, duration = 3600) {
  dom.evolveBanner.innerHTML = `
    <span class="evolve-kicker">${kicker}</span>
    <strong class="evolve-title">${title}</strong>
    <span class="evolve-desc">${desc}</span>
  `;
  dom.evolveBanner.hidden = false;
  dom.evolveBanner.classList.remove('show');
  void dom.evolveBanner.offsetWidth;
  dom.evolveBanner.classList.add('show');
  window.clearTimeout(runtime.bannerTimer);
  runtime.bannerTimer = window.setTimeout(() => {
    dom.evolveBanner.hidden = true;
    dom.evolveBanner.classList.remove('show');
  }, duration);
}

// ---------------------------------------------------------------------------
// Scene rendering loop pieces
// ---------------------------------------------------------------------------

function peckCurve(t) {
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.32) {
    const u = t / 0.32;
    return 1 - (1 - u) * (1 - u);
  }
  const u = (t - 0.32) / 0.68;
  return 1 - u * u * (3 - 2 * u);
}

function registerFrenzy(perfNow) {
  if (runtime.frenzy > 0 && perfNow - runtime.lastPeckAt <= FRENZY_KEEP_MS) {
    runtime.frenzy = Math.min(FRENZY_MAX, runtime.frenzy + 1);
  } else {
    runtime.frenzy = 1;
  }
  runtime.lastPeckAt = perfNow;
  runtime.frenzyDecayAt = perfNow + FRENZY_KEEP_MS;
  runtime.nextFrenzyDecayAt = 0;
}

function updateFrenzy(perfNow) {
  if (runtime.frenzy <= 0) return;
  if (perfNow <= runtime.frenzyDecayAt) return;
  if (!runtime.nextFrenzyDecayAt) runtime.nextFrenzyDecayAt = runtime.frenzyDecayAt + FRENZY_DECAY_MS;
  let changed = false;
  while (runtime.frenzy > 0 && perfNow >= runtime.nextFrenzyDecayAt) {
    runtime.frenzy -= 1;
    runtime.nextFrenzyDecayAt += FRENZY_DECAY_MS;
    changed = true;
  }
  if (runtime.frenzy === 0) runtime.nextFrenzyDecayAt = 0;
  if (changed) {
    updateFrenzyUI();
    updateStatsUI();
  }
}

function updateParticles(dt) {
  for (const p of runtime.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.gravity) p.vy += p.gravity * dt;
  }
  if (runtime.particles.some((p) => p.life <= 0 || p.y > SCENE_H + 16)) {
    runtime.particles = runtime.particles.filter((p) => p.life > 0 && p.y <= SCENE_H + 16);
  }

  for (const f of runtime.floaters) {
    f.life -= dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.gravity) f.vy += f.gravity * dt;
  }
  if (runtime.floaters.some((f) => f.life <= 0)) {
    runtime.floaters = runtime.floaters.filter((f) => f.life > 0);
  }

  if (runtime.ring) {
    runtime.ring.age += dt;
    if (runtime.ring.age >= runtime.ring.maxAge) runtime.ring = null;
  }
}

function updateGoldenToken(now) {
  const ev = runtime.event;
  if (ev && ev.type === 'golden' && ev.status === 'offered') {
    const total = ev.expiresAt - ev.startedAt;
    const t = clamp((now - ev.startedAt) / total, 0, 1);
    const x = 86 + t * 300;
    const y = 146 + Math.sin(t * Math.PI * 2.4) * 32 - 18 * t;
    runtime.goldenToken = { x, y, ttl: Math.max(0, (ev.expiresAt - now) / 1000), hitR: 34 };
  } else {
    runtime.goldenToken = null;
  }
}

// ---------------------------------------------------------------------------
// Evolution, achievements, migration state changes
// ---------------------------------------------------------------------------

function celebrateEvolution(stage, index) {
  runtime.shake = 6;
  runtime.ring = {
    x: PIGEON_ANCHOR.x,
    y: PIGEON_ANCHOR.y - 42,
    age: 0,
    maxAge: 0.95,
    rx: 82,
    ry: 64,
    color: index === 7 ? '#7bdcff' : '#ffd23f',
  };
  spawnConfetti(PIGEON_ANCHOR.x, 148, 72);
  spawnSparkles(PIGEON_ANCHOR.x, PIGEON_ANCHOR.y - 46, 22, ['#ffd23f', '#fff8dc', '#ff9edb', '#7bdcff']);
  showBanner('EVOLUTION!', stage.name, stage.desc, 3800);
  sound.evolution();
  renderBrand();
  runtime.dirty = true;
}

function updateEvolution(now = Date.now()) {
  const newStage = getStageIndex(state);
  if (newStage > state.maxStage) state.maxStage = newStage;
  if (newStage > runtime.stageIndex) {
    runtime.stageIndex = newStage;
    celebrateEvolution(EVOLUTIONS[newStage], newStage);
    updateEvolutionUI();
    updateStageChip();
    runtime.lastAchCheck = 0;
  } else if (newStage < runtime.stageIndex) {
    runtime.stageIndex = newStage;
    updateEvolutionUI();
    updateStageChip();
  }
}

function processAchievements(now = Date.now()) {
  const unlocked = checkAchievements(state, now);
  if (!unlocked.length) return unlocked;
  unlocked.forEach((ach, index) => {
    showToast({
      kind: 'achievement',
      icon: ach.icon,
      title: ach.name,
      desc: ach.desc,
      tone: 'gold',
      duration: 4800,
    });
    if (index === 0) sound.achievement();
  });
  spawnConfetti(PIGEON_ANCHOR.x, PIGEON_ANCHOR.y - 70, 18 + unlocked.length * 6);
  if (runtime.modal === 'achievements') renderModal();
  updateAchBadge();
  saveGame();
  return unlocked;
}

function afterReward(now = Date.now()) {
  updateEvolution(now);
  processAchievements(now);
  updateAllUI();
  saveGame();
}

// ---------------------------------------------------------------------------
// Pecking the pigeon
// ---------------------------------------------------------------------------

function peck(perfNow = performance.now()) {
  if (runtime.overlay || runtime.modal || document.hidden) return;
  registerFrenzy(perfNow);
  const stats = getStats(state, Date.now(), runtime.frenzy);
  const reward = stats.clickPower;
  registerPeck(state, reward);
  runtime.peckStartedAt = perfNow;
  runtime.peckP = 0;
  runtime.shake = Math.min(4, runtime.shake + 1.3);
  spawnPeckEffects(reward);
  sound.peck(runtime.frenzy);
  dom.hint.classList.add('is-hidden');

  if (runtime.frenzy >= FRENZY_MAX && !runtime.wasFrenzyMax) {
    runtime.wasFrenzyMax = true;
    runtime.ring = { x: PIGEON_ANCHOR.x + 12, y: PIGEON_ANCHOR.y - 44, age: 0, maxAge: 0.6, rx: 52, ry: 46, color: '#ffd23f' };
    addFloater({
      x: PIGEON_ANCHOR.x,
      y: PIGEON_ANCHOR.y - 104,
      vx: 0,
      vy: -22,
      gravity: 6,
      life: 1.1,
      maxLife: 1.1,
      text: 'FEEDING FRENZY!',
      color: '#ffd23f',
      size: 16,
    });
    spawnSparkles(PIGEON_ANCHOR.x + 10, PIGEON_ANCHOR.y - 46, 10, ['#ffd23f', '#fff8dc']);
    sound.ding();
  } else if (runtime.frenzy < FRENZY_MAX) {
    runtime.wasFrenzyMax = false;
  }

  updateFrenzyUI();
  updateStatsUI();
  updateEvolution();
  processAchievements();
  updateUpgradeCards();
  updateEvolutionUI();
  updateEffectsUI();
  runtime.dirty = true;
}

function handleScenePointer(event) {
  if (runtime.overlay || runtime.modal) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  sound.unlock();
  const rect = dom.scene.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 480;
  const y = ((event.clientY - rect.top) / rect.height) * 270;

  if (runtime.goldenToken) {
    const dx = x - runtime.goldenToken.x;
    const dy = y - runtime.goldenToken.y;
    if (dx * dx + dy * dy <= runtime.goldenToken.hitR * runtime.goldenToken.hitR) {
      collectGolden();
      return;
    }
  }
  if (isPigeonHit(x, y)) {
    peck(performance.now());
  }
}

function handleSceneHover(event) {
  if (event.pointerType && event.pointerType !== 'mouse') return;
  const rect = dom.scene.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 480;
  const y = ((event.clientY - rect.top) / rect.height) * 270;
  let hit = isPigeonHit(x, y);
  if (runtime.goldenToken) {
    const dx = x - runtime.goldenToken.x;
    const dy = y - runtime.goldenToken.y;
    if (dx * dx + dy * dy <= runtime.goldenToken.hitR * runtime.goldenToken.hitR) hit = true;
  }
  dom.scene.style.cursor = hit && !runtime.overlay ? 'pointer' : 'default';
}

// ---------------------------------------------------------------------------
// Park events
// ---------------------------------------------------------------------------

function clearEventDom() {
  dom.eventBanner.hidden = true;
  dom.eventBanner.innerHTML = '';
  dom.eventOverlay.hidden = true;
  dom.eventOverlay.innerHTML = '';
  dom.sceneFrame.classList.remove('has-event', 'overlay-open');
}

function renderEventBanner() {
  const ev = runtime.event;
  if (!ev || ev.status !== 'offered') {
    dom.eventBanner.hidden = true;
    dom.eventBanner.innerHTML = '';
    dom.sceneFrame.classList.remove('has-event');
    return;
  }
  const def = EVENT_DEFS[ev.type];
  dom.eventBanner.innerHTML = `
    <div class="event-card tone-${def.tone}">
      <span class="event-icon" data-pixel-icon="${def.icon}" aria-hidden="true"></span>
      <div class="event-copy">
        <span class="event-tag">${def.tag}</span>
        <span class="event-name">${def.name}</span>
        <span class="event-blurb">${def.blurb}</span>
      </div>
      <div class="event-actions">
        <button type="button" class="btn-event" data-action="event-claim">${def.button}</button>
        <span class="event-timer" data-event-timer>${Math.ceil(def.duration / 1000)}s</span>
      </div>
      <span class="event-bar"><i class="event-bar-fill" data-event-fill></i></span>
    </div>
  `;
  hydrateIcons(dom.eventBanner);
  dom.eventBanner.hidden = false;
  dom.sceneFrame.classList.add('has-event');
}

function updateEventTimerUI() {
  const ev = runtime.event;
  if (!ev || ev.status !== 'offered') return;
  const remain = Math.max(0, ev.expiresAt - Date.now());
  const total = Math.max(1, ev.expiresAt - ev.startedAt);
  const timer = dom.eventBanner.querySelector('[data-event-timer]');
  if (timer) timer.textContent = `${Math.ceil(remain / 1000)}s`;
  const fill = dom.eventBanner.querySelector('[data-event-fill]');
  if (fill) fill.style.width = `${clamp(remain / total, 0, 1) * 100}%`;
}

function spawnEvent(now = Date.now(), forcedType = null) {
  if (runtime.event || runtime.overlay) return false;
  let type = forcedType;
  if (!type) type = pickEventType(runtime.firstEventDone, runtime.lastEventType);
  const def = EVENT_DEFS[type];
  if (!def) return false;

  runtime.firstEventDone = true;
  runtime.lastEventType = type;
  runtime.event = { type, startedAt: now, expiresAt: now + def.duration, status: 'offered' };

  if (type === 'shopkeeper') {
    state.buffs.shopkeeperUntil = Math.max(state.buffs.shopkeeperUntil || 0, now + SHOPKEEPER_DEBUFF_MS);
    addFloater({
      x: PIGEON_ANCHOR.x,
      y: PIGEON_ANCHOR.y - 96,
      vx: 0,
      vy: -18,
      gravity: 8,
      life: 1.5,
      maxLife: 1.5,
      text: '-40% PRODUCTION',
      color: '#ff8377',
      size: 16,
    });
    runtime.ring = { x: PIGEON_ANCHOR.x, y: PIGEON_ANCHOR.y - 40, age: 0, maxAge: 0.7, rx: 54, ry: 44, color: '#ff8377' };
    spawnDustCloud(PIGEON_ANCHOR.x, PIGEON_ANCHOR.y - 20, 10);
    sound.eventAlert('bad');
  } else if (type === 'golden') {
    sound.eventAlert('gold');
  } else {
    sound.eventAlert(def.tone === 'gold' ? 'gold' : 'good');
  }

  showToast({ kind: 'event', icon: def.icon, title: def.name, desc: def.blurb, tone: def.tone });
  renderEventBanner();
  updateEventTimerUI();
  updateEffectsUI();
  updateStatsUI();
  runtime.dirty = true;
  return true;
}

function finishEvent(now = Date.now()) {
  const shouldRefocus = dom.eventBanner.contains(document.activeElement) || dom.eventOverlay.contains(document.activeElement);
  runtime.event = null;
  runtime.overlay = null;
  runtime.goldenToken = null;
  clearEventDom();
  runtime.nextEventAt = now + 34000 + Math.random() * 18000;
  runtime.dirty = true;
  if (shouldRefocus && !runtime.modal) dom.scene.focus({ preventScroll: true });
}

function updateEventSystem(now) {
  const overlay = runtime.overlay;
  if (overlay && !overlay.done && now >= overlay.endAt) {
    if (overlay.kind === 'truck') endTruck(now);
    else if (overlay.kind === 'gull') endGull(now);
  }
  if (runtime.event && runtime.event.status === 'offered' && now >= runtime.event.expiresAt) {
    finishEvent(now);
  }
  if (!runtime.event && !runtime.overlay && !runtime.modal && now >= runtime.nextEventAt) {
    spawnEvent(now);
  }
}

function handleEventClaim() {
  const ev = runtime.event;
  if (!ev || ev.status !== 'offered') return;
  const now = Date.now();
  const stats = getStats(state, now, runtime.frenzy);

  if (ev.type === 'sandwich') {
    const { reward } = claimRewardEvent(state, 'sandwich', now, stats);
    sound.win();
    runtime.shake = 5;
    runtime.ring = { x: PIGEON_ANCHOR.x, y: PIGEON_ANCHOR.y - 40, age: 0, maxAge: 0.8, rx: 70, ry: 52, color: '#ffd23f' };
    addFloater({
      x: PIGEON_ANCHOR.x,
      y: PIGEON_ANCHOR.y - 102,
      vx: 0,
      vy: -20,
      gravity: 8,
      life: 1.8,
      maxLife: 1.8,
      text: `+${formatNumber(reward)}`,
      sub: 'DROPPED SANDWICH!',
      color: '#ffd23f',
      size: 20,
    });
    spawnSparkles(PIGEON_ANCHOR.x, PIGEON_ANCHOR.y - 45, 16, ['#ffd23f', '#fff8dc', '#ff9edb', '#7bdcff']);
    spawnConfetti(PIGEON_ANCHOR.x, 150, 44);
    showToast({
      kind: 'info',
      icon: 'sandwich',
      title: `Sandwich secured! +${formatNumber(reward)} crumbs`,
      desc: 'Finders keepers. The five-second rule is for amateurs.',
      tone: 'gold',
    });
    finishEvent(now);
    afterReward(now);
    return;
  }

  if (ev.type === 'oldLady') {
    claimRewardEvent(state, 'oldLady', now, stats);
    sound.ding();
    runtime.ring = { x: PIGEON_ANCHOR.x, y: PIGEON_ANCHOR.y - 42, age: 0, maxAge: 0.8, rx: 62, ry: 50, color: '#6fe3c0' };
    spawnSparkles(PIGEON_ANCHOR.x, PIGEON_ANCHOR.y - 48, 16, ['#6fe3c0', '#ffd23f', '#fff8dc']);
    addFloater({
      x: PIGEON_ANCHOR.x,
      y: PIGEON_ANCHOR.y - 102,
      vx: 0,
      vy: -20,
      gravity: 8,
      life: 1.7,
      maxLife: 1.7,
      text: 'PRODUCTION x2!',
      sub: '30 seconds',
      color: '#6fe3c0',
      size: 18,
    });
    showToast({
      kind: 'info',
      icon: 'granny',
      title: 'The old lady delivers!',
      desc: 'Double production for the next 30 seconds.',
      tone: 'good',
    });
    finishEvent(now);
    afterReward(now);
    return;
  }

  if (ev.type === 'golden') {
    collectGolden(now);
    return;
  }

  if (ev.type === 'shopkeeper') {
    finishEvent(now);
    sound.click();
    updateEffectsUI();
    updateStatsUI();
    return;
  }

  if (ev.type === 'breadTruck') {
    startTruck(now);
    return;
  }

  if (ev.type === 'seagull') {
    startGull(now);
  }
}

function collectGolden(now = Date.now()) {
  const ev = runtime.event;
  if (!ev || ev.type !== 'golden' || ev.status !== 'offered') return;
  const stats = getStats(state, now, runtime.frenzy);
  const gx = runtime.goldenToken ? runtime.goldenToken.x : PIGEON_ANCHOR.x;
  const gy = runtime.goldenToken ? runtime.goldenToken.y : PIGEON_ANCHOR.y - 90;
  const { reward } = claimRewardEvent(state, 'golden', now, stats);

  sound.golden();
  runtime.shake = 4;
  runtime.ring = { x: gx, y: gy, age: 0, maxAge: 0.8, rx: 56, ry: 50, color: '#ffd23f' };
  addFloater({
    x: gx,
    y: gy - 28,
    vx: 0,
    vy: -18,
    gravity: 6,
    life: 1.9,
    maxLife: 1.9,
    text: `+${formatNumber(reward)}`,
    sub: 'GOLDEN CRUMB! +1% FOREVER',
    color: '#ffd23f',
    size: 19,
  });
  spawnSparkles(gx, gy, 20, ['#ffd23f', '#fff8dc', '#fff3d6']);
  spawnConfetti(gx, gy, 28);
  showToast({
    kind: 'info',
    icon: 'golden',
    title: `Golden Crumb! +${formatNumber(reward)} crumbs`,
    desc: `Permanent bonus is now +${state.goldenCrumbs}% production.`,
    tone: 'gold',
  });
  finishEvent(now);
  afterReward(now);
}

// ---------------------------------------------------------------------------
// Event mini-games (Bread Truck + Seagull Invasion)
// ---------------------------------------------------------------------------

function startTruck(now = Date.now()) {
  const ev = runtime.event;
  if (!ev || ev.type !== 'breadTruck') return;
  ev.status = 'active';
  runtime.overlay = {
    kind: 'truck',
    startAt: now,
    endAt: now + 8000,
    durationMs: 8000,
    taps: 0,
    earned: 0,
    done: false,
    result: null,
  };
  dom.eventBanner.hidden = true;
  dom.eventBanner.innerHTML = '';
  dom.sceneFrame.classList.remove('has-event');
  sound.eventAlert('gold');
  renderOverlay();
}

function startGull(now = Date.now()) {
  const ev = runtime.event;
  if (!ev || ev.type !== 'seagull') return;
  ev.status = 'active';
  const spots = [
    { x: 16, y: 27 },
    { x: 48, y: 24 },
    { x: 82, y: 27 },
    { x: 26, y: 73 },
    { x: 72, y: 73 },
  ];
  runtime.overlay = {
    kind: 'gull',
    startAt: now,
    endAt: now + 10000,
    durationMs: 10000,
    shooed: 0,
    earned: 0,
    done: false,
    result: null,
    gulls: spots.map((spot, index) => ({ ...spot, id: index, shooed: false })),
  };
  dom.eventBanner.hidden = true;
  dom.eventBanner.innerHTML = '';
  dom.sceneFrame.classList.remove('has-event');
  sound.eventAlert('bad');
  renderOverlay();
}

function truckActiveHtml(o) {
  return `
    <div class="challenge challenge-truck">
      <div class="challenge-top">
        <span class="challenge-tag">BREAD TRUCK RUSH</span>
        <span class="challenge-timer" data-overlay-timer>8.0s</span>
      </div>
      <div class="challenge-bar"><i class="challenge-bar-fill" data-overlay-fill></i></div>
      <div class="truck-stage">
        <span class="truck-art" data-pixel-icon="truck" aria-hidden="true"></span>
        <div class="truck-stats">
          <span>Loaves unloaded <strong data-truck-taps>0</strong></span>
          <span>Crumbs earned <strong data-truck-earned>+0</strong></span>
        </div>
      </div>
      <button type="button" class="btn-truck" data-action="truck-tap">UNLOAD!<small>Tap as fast as you can!</small></button>
      <div class="tap-floaters" data-tap-floaters aria-hidden="true"></div>
    </div>
  `;
}

function truckResultHtml(o) {
  const won = o.taps > 0;
  return `
    <div class="challenge-result ${won ? 'result-win' : 'result-lose'}">
      <span class="result-kicker">${won ? 'TRUCK UNLOADED!' : 'TRUCK GONE...'}</span>
      <strong class="result-big">${won ? `+${formatNumber(o.earned)} crumbs` : '0 crumbs'}</strong>
      <p class="result-text">${
        won
          ? `You smashed ${formatWhole(o.taps)} taps and unloaded ${formatWhole(o.taps)} ${o.taps === 1 ? 'loaf' : 'loaves'}. The driver has questions.`
          : 'You watched the truck drive away. Bold strategy.'
      }</p>
      <button type="button" class="btn btn-primary" data-action="overlay-close">Back to pecking</button>
    </div>
  `;
}

function gullActiveHtml(o) {
  const gulls = o.gulls
    .map(
      (g) => `
      <button type="button" class="gull${g.shooed ? ' is-shooed' : ''}" data-action="gull-shoo" data-gull="${g.id}"
        style="left:${g.x}%;top:${g.y}%" ${g.shooed ? 'disabled' : ''} aria-label="Shoo seagull ${g.id + 1}">
        <span class="gull-inner" data-pixel-icon="gull" aria-hidden="true"></span>
        <span class="gull-x">SHOO!</span>
      </button>`
    )
    .join('');
  return `
    <div class="challenge challenge-gull">
      <div class="challenge-top">
        <span class="challenge-tag">SEAGULL INVASION</span>
        <span class="challenge-timer" data-overlay-timer>10.0s</span>
      </div>
      <div class="challenge-bar"><i class="challenge-bar-fill" data-overlay-fill></i></div>
      <p class="gull-instruction"><span class="gull-inst-long">Tap every seagull before they steal the bread!</span><span class="gull-inst-short">Tap all the gulls!</span> <strong data-gull-count>${o.shooed} / 5</strong></p>
      <div class="gull-field">${gulls}</div>
      <div class="tap-floaters" data-tap-floaters aria-hidden="true"></div>
    </div>
  `;
}

function gullResultHtml(o) {
  const win = o.result && o.result.win;
  let big;
  let text;
  if (win) {
    big = `+${formatNumber(o.result.bonus)} crumbs`;
    text = 'All five sky-pirates fled. The bread is safe and the pigeons salute you.';
  } else {
    const stolen = o.result ? o.result.stolen : 0;
    big = stolen > 0 ? `-${formatNumber(stolen)} crumbs` : 'No crumbs lost';
    const count = o.result ? o.result.count : 0;
    text =
      stolen > 0
        ? `You shooed ${count} of 5 gulls. They stole ${formatNumber(stolen)} crumbs. The audacity.`
        : `You shooed ${count} of 5 gulls. They found nothing but lint and left.`;
  }
  return `
    <div class="challenge-result ${win ? 'result-win' : 'result-lose'}">
      <span class="result-kicker">${win ? 'SKIES CLEARED!' : 'THEY GOT SOME!'}</span>
      <strong class="result-big">${big}</strong>
      <p class="result-text">${text}</p>
      <button type="button" class="btn btn-primary" data-action="overlay-close">Back to pecking</button>
    </div>
  `;
}

function renderOverlay() {
  const o = runtime.overlay;
  if (!o) {
    dom.eventOverlay.hidden = true;
    dom.eventOverlay.innerHTML = '';
    dom.sceneFrame.classList.remove('overlay-open');
    return;
  }
  let html;
  if (o.kind === 'truck') html = o.done ? truckResultHtml(o) : truckActiveHtml(o);
  else html = o.done ? gullResultHtml(o) : gullActiveHtml(o);
  dom.eventOverlay.className = `event-overlay overlay-${o.kind}`;
  dom.eventOverlay.innerHTML = html;
  dom.eventOverlay.hidden = false;
  dom.sceneFrame.classList.add('overlay-open');
  hydrateIcons(dom.eventOverlay);
  updateOverlayLive();
  // Keep keyboard players inside the mini-game: start on the first control, finish on Back.
  if (!runtime.modal) {
    const selector = o.done ? '[data-action="overlay-close"]' : o.kind === 'truck' ? '[data-action="truck-tap"]' : '.gull:not([disabled])';
    const target = dom.eventOverlay.querySelector(selector);
    if (target) target.focus({ preventScroll: true });
  }
}

function updateOverlayLive() {
  const o = runtime.overlay;
  if (!o || o.done) return;
  const remain = Math.max(0, o.endAt - Date.now());
  const timer = dom.eventOverlay.querySelector('[data-overlay-timer]');
  if (timer) timer.textContent = `${(remain / 1000).toFixed(1)}s`;
  const fill = dom.eventOverlay.querySelector('[data-overlay-fill]');
  if (fill) fill.style.width = `${clamp(remain / o.durationMs, 0, 1) * 100}%`;
  if (o.kind === 'truck') {
    const taps = dom.eventOverlay.querySelector('[data-truck-taps]');
    const earned = dom.eventOverlay.querySelector('[data-truck-earned]');
    if (taps) taps.textContent = formatWhole(o.taps);
    if (earned) earned.textContent = `+${formatNumber(o.earned)}`;
  }
}

function addTapFloater(text, extraClass = '') {
  const layer = dom.eventOverlay.querySelector('[data-tap-floaters]');
  if (!layer) return;
  const el = document.createElement('span');
  el.className = `tap-floater${extraClass ? ` ${extraClass}` : ''}`;
  el.textContent = text;
  el.style.left = `${36 + Math.random() * 28}%`;
  el.style.top = `${38 + Math.random() * 22}%`;
  layer.appendChild(el);
  window.setTimeout(() => el.remove(), 700);
}

function truckTap() {
  const o = runtime.overlay;
  if (!o || o.kind !== 'truck' || o.done) return;
  const now = Date.now();
  if (now >= o.endAt) {
    endTruck(now);
    return;
  }
  const stats = getStats(state, now, runtime.frenzy);
  const reward = getTruckTapReward(stats);
  addCrumbs(state, reward, 'event');
  o.taps += 1;
  o.earned += reward;
  sound.truckTap(o.taps);
  addTapFloater(`+${formatNumber(reward)}`);

  const btn = dom.eventOverlay.querySelector('.btn-truck');
  if (btn) {
    btn.classList.remove('is-tapped');
    void btn.offsetWidth;
    btn.classList.add('is-tapped');
  }
  const art = dom.eventOverlay.querySelector('.truck-art');
  if (art) {
    art.classList.remove('is-bumped');
    void art.offsetWidth;
    art.classList.add('is-bumped');
  }
  updateOverlayLive();
  updateStatsUI();
  updateEvolution(now);
  runtime.dirty = true;
}

function endTruck(now = Date.now()) {
  const o = runtime.overlay;
  if (!o || o.kind !== 'truck' || o.done) return;
  o.done = true;
  o.doneAt = performance.now();
  o.result = { taps: o.taps, earned: o.earned };
  if (o.taps > 0) {
    state.stats.eventsCompleted += 1;
    state.stats.breadTrucks += 1;
    sound.win();
    runtime.shake = 4;
    spawnConfetti(PIGEON_ANCHOR.x, 150, 34);
  } else {
    sound.lose();
  }
  renderOverlay();
  afterReward(now);
}

function shooGull(btn) {
  const o = runtime.overlay;
  if (!o || o.kind !== 'gull' || o.done) return;
  const now = Date.now();
  if (now >= o.endAt) {
    endGull(now);
    return;
  }
  const id = Number(btn.dataset.gull);
  const gull = o.gulls.find((g) => g.id === id);
  if (!gull || gull.shooed) return;
  gull.shooed = true;
  o.shooed += 1;
  state.stats.seagullsShooed += 1;

  const stats = getStats(state, now, runtime.frenzy);
  const reward = getGullShooReward(stats);
  addCrumbs(state, reward, 'event');
  o.earned += reward;

  btn.classList.add('is-shooed');
  btn.disabled = true;
  const countEl = dom.eventOverlay.querySelector('[data-gull-count]');
  if (countEl) countEl.textContent = `${o.shooed} / 5`;
  addTapFloater(`SHOO! +${formatNumber(reward)}`, 'is-shoo');
  sound.gullShoo();
  updateStatsUI();
  updateEvolution(now);

  if (o.shooed >= 5) endGull(now);
}

function endGull(now = Date.now()) {
  const o = runtime.overlay;
  if (!o || o.kind !== 'gull' || o.done) return;
  o.done = true;
  o.doneAt = performance.now();
  const stats = getStats(state, now, runtime.frenzy);
  if (o.shooed >= 5) {
    const bonus = getGullWinBonus(stats);
    addCrumbs(state, bonus, 'event');
    o.earned += bonus;
    o.result = { win: true, bonus, count: 5 };
    state.stats.eventsCompleted += 1;
    sound.win();
    runtime.shake = 5;
    spawnConfetti(PIGEON_ANCHOR.x, 150, 46);
    runtime.ring = { x: PIGEON_ANCHOR.x, y: PIGEON_ANCHOR.y - 42, age: 0, maxAge: 0.8, rx: 64, ry: 52, color: '#7bdcff' };
  } else {
    const steal = getGullSteal(stats, state.crumbs);
    state.crumbs = Math.max(0, state.crumbs - steal);
    o.result = { win: false, stolen: steal, count: o.shooed };
    sound.lose();
    runtime.shake = 4;
    if (steal > 0) {
      addFloater({
        x: PIGEON_ANCHOR.x,
        y: PIGEON_ANCHOR.y - 96,
        vx: 0,
        vy: -18,
        gravity: 8,
        life: 1.5,
        maxLife: 1.5,
        text: `-${formatNumber(steal)} crumbs`,
        color: '#ff8377',
        size: 18,
      });
    }
  }
  renderOverlay();
  afterReward(now);
}

function closeOverlayResult() {
  if (!runtime.overlay || !runtime.overlay.done) return;
  const now = Date.now();
  finishEvent(now);
  sound.click();
  afterReward(now);
}

// ---------------------------------------------------------------------------
// Upgrades UI
// ---------------------------------------------------------------------------

function buildUpgradeList() {
  dom.upgradeList.innerHTML = '';
  for (const def of UPGRADES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'upgrade-card';
    btn.dataset.id = def.id;
    btn.innerHTML = `
      <span class="u-icon" aria-hidden="true"></span>
      <span class="u-info">
        <span class="u-row">
          <span class="u-name">${def.name}</span>
          <span class="u-level">Lv 0</span>
        </span>
        <span class="u-desc">${def.desc}</span>
        <span class="u-effect"></span>
      </span>
      <span class="u-buy">
        <span class="u-qty"></span>
        <span class="u-price"><span class="crumb-dot" aria-hidden="true"></span><span class="u-cost"></span></span>
      </span>
    `;
    const iconBox = btn.querySelector('.u-icon');
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 40;
    drawUpgradeIcon(canvas.getContext('2d'), def.icon);
    iconBox.appendChild(canvas);
    btn.addEventListener('click', () => tryBuy(def.id));
    dom.upgradeList.appendChild(btn);
    upgradeCards[def.id] = {
      btn,
      level: btn.querySelector('.u-level'),
      effect: btn.querySelector('.u-effect'),
      qty: btn.querySelector('.u-qty'),
      cost: btn.querySelector('.u-cost'),
    };
  }
}

function updateUpgradeCards() {
  for (const def of UPGRADES) {
    const refs = upgradeCards[def.id];
    if (!refs) continue;
    const info = getPurchaseInfo(state, def, state.buyMode);
    const level = state.upgrades[def.id] || 0;
    if (refs.shownLevel !== level) {
      refs.shownLevel = level;
      setText(refs.level, `Lv ${formatWhole(level)}`);
      setText(refs.effect, def.effectText(level));
    }
    setText(refs.cost, formatNumber(info.cost));
    setText(refs.qty, `x${formatWhole(info.qty)}`);
    const attrKey = `${info.canAfford ? 1 : 0}|${info.qty}|${info.cost}`;
    if (refs.attrKey !== attrKey) {
      refs.attrKey = attrKey;
      refs.btn.classList.toggle('is-affordable', info.canAfford);
      refs.btn.classList.toggle('is-locked', !info.canAfford);
      refs.btn.setAttribute('aria-disabled', info.canAfford ? 'false' : 'true');
      refs.btn.title = info.canAfford
        ? `Buy ${formatWhole(info.qty)} ${def.name} for ${formatNumber(info.cost)} crumbs`
        : `Need ${formatNumber(info.cost)} crumbs for ${def.name}`;
    }
  }
}

function tryBuy(id) {
  const def = UPGRADE_MAP[id];
  const refs = upgradeCards[id];
  if (!def || !refs) return;
  const info = getPurchaseInfo(state, def, state.buyMode);
  if (!info.canAfford) {
    sound.error();
    refs.btn.classList.remove('shake');
    void refs.btn.offsetWidth;
    refs.btn.classList.add('shake');
    return;
  }
  const previousLevel = state.upgrades[id] || 0;
  const result = buyUpgrade(state, id, info.qty);
  if (!result.ok) {
    sound.error();
    return;
  }
  sound.buy();
  spawnBuyEffects();
  refs.btn.classList.remove('just-bought');
  void refs.btn.offsetWidth;
  refs.btn.classList.add('just-bought');
  if (previousLevel === 0) {
    showToast({
      kind: 'info',
      icon: def.icon,
      title: `${def.name} unlocked!`,
      desc: def.desc,
      tone: 'gold',
    });
  }
  addFloater({
    x: PIGEON_ANCHOR.x,
    y: PIGEON_ANCHOR.y - 92,
    vx: 0,
    vy: -26,
    gravity: 10,
    life: 0.9,
    maxLife: 0.9,
    text: `+${formatWhole(result.qty)} ${def.name}`,
    color: '#ffd23f',
    size: 15,
  });
  afterReward();
}

function updateBuyModeUI() {
  if (!dom.buyModes) return;
  dom.buyModes.querySelectorAll('.buy-mode').forEach((btn) => {
    const qty = btn.dataset.qty;
    const active = String(state.buyMode) === qty;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

// ---------------------------------------------------------------------------
// Evolution strip and top badges
// ---------------------------------------------------------------------------

function buildEvolutionStrip() {
  runtime.evoStageKey = '';
  dom.evolutionStrip.innerHTML = '';
  EVOLUTIONS.forEach((evo, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'evo-node';
    btn.dataset.stage = String(index);
    const portrait = document.createElement('span');
    portrait.className = 'evo-portrait';
    portrait.appendChild(createPortraitCanvas(index, null, 0.9));
    const label = document.createElement('span');
    label.className = 'evo-label';
    label.textContent = evo.short;
    const step = document.createElement('span');
    step.className = 'evo-step';
    step.textContent = String(index + 1);
    btn.append(portrait, label, step);
    btn.addEventListener('click', () => {
      const requirement = index === 0 ? 'Your starting form.' : `Unlocks at ${formatNumber(evo.threshold)} run crumbs.`;
      showToast({
        kind: 'info',
        icon: null,
        title: `Stage ${index + 1}: ${evo.name}`,
        desc: `${evo.desc} ${requirement} Production x${evo.mult}.`,
        duration: 5200,
      });
    });
    dom.evolutionStrip.appendChild(btn);
    evoNodes.push(btn);
  });
}

function updateEvolutionUI() {
  const stageIndex = getStageIndex(state);
  const stage = EVOLUTIONS[stageIndex];
  const next = EVOLUTIONS[stageIndex + 1] || null;

  if (runtime.evoStageKey !== String(stageIndex)) {
    runtime.evoStageKey = String(stageIndex);
    evoNodes.forEach((node, index) => {
      node.classList.toggle('is-unlocked', index <= stageIndex);
      node.classList.toggle('is-current', index === stageIndex);
      node.classList.toggle('is-next', next !== null && index === stageIndex + 1);
      node.classList.toggle('is-locked', index > stageIndex);
      const evo = EVOLUTIONS[index];
      node.setAttribute(
        'aria-label',
        `Stage ${index + 1}: ${evo.name}. ${index <= stageIndex ? 'Unlocked' : 'Locked'}. Production x${evo.mult}.`
      );
    });
    setText(
      dom.evoNextText,
      next
        ? `Next: ${next.name} at ${formatNumber(next.threshold)} run crumbs`
        : 'Final form unlocked. The bread economy is yours.'
    );
    setText(dom.evoCount, `Stage ${stageIndex + 1} of ${EVOLUTIONS.length}`);
    updateStageChip();
  }

  let pct = 1;
  if (next) {
    const span = next.threshold - stage.threshold;
    pct = span > 0 ? clamp((state.runTotal - stage.threshold) / span, 0, 1) : 0;
  }
  const progressWidth = `${(pct * 100).toFixed(2)}%`;
  if (dom.evoProgressFill.style.width !== progressWidth) dom.evoProgressFill.style.width = progressWidth;
  const progressNow = String(Math.round(pct * 100));
  if (dom.evoProgress.getAttribute('aria-valuenow') !== progressNow) {
    dom.evoProgress.setAttribute('aria-valuenow', progressNow);
  }
}

function updateStageChip() {
  const index = getStageIndex(state);
  dom.stageNum.textContent = `STAGE ${index + 1}`;
  dom.stageName.textContent = EVOLUTIONS[index].name;
}

function updateAchBadge() {
  dom.achCount.textContent = `${state.achievements.length}/${ACHIEVEMENTS.length}`;
  dom.featherCount.textContent = formatWhole(state.feathers);
}

// ---------------------------------------------------------------------------
// Stat, buff and save UI
// ---------------------------------------------------------------------------

function buildFrenzyPips() {
  runtime.lastFrenzyShown = -1;
  dom.frenzyPips.innerHTML = '';
  for (let i = 0; i < FRENZY_MAX; i += 1) {
    const pip = document.createElement('i');
    dom.frenzyPips.appendChild(pip);
    frenzyPips.push(pip);
  }
}

function updateFrenzyUI() {
  if (runtime.lastFrenzyShown === runtime.frenzy) return;
  runtime.lastFrenzyShown = runtime.frenzy;
  frenzyPips.forEach((pip, index) => pip.classList.toggle('is-on', index < runtime.frenzy));
  setText(dom.frenzyValue, `x${(1 + FRENZY_STEP * runtime.frenzy).toFixed(2)}`);
  dom.frenzyMeter.setAttribute('aria-valuenow', String(runtime.frenzy));
  dom.frenzyMeter.setAttribute('aria-valuetext', `Frenzy x${(1 + FRENZY_STEP * runtime.frenzy).toFixed(2)}`);
  dom.frenzyMeter.classList.toggle('is-idle', runtime.frenzy === 0);
  dom.frenzyMeter.classList.toggle('is-hot', runtime.frenzy >= 8);
}

function updateStatsUI() {
  const now = Date.now();
  const stats = getStats(state, now, runtime.frenzy);
  const gain = getMigrationGain(state);

  setText(dom.statCrumbs, formatNumber(state.crumbs));
  setText(dom.statLifetime, `Lifetime: ${formatNumber(state.lifetimeTotal)}`);
  setText(dom.statClick, `+${formatReward(stats.clickPower)}`);
  setText(
    dom.statClickSub,
    stats.frenzyMult > 1 ? `Frenzy x${stats.frenzyMult.toFixed(2)}` : 'Peck fast to fill Frenzy'
  );

  setText(dom.statCps, `+${formatRate(stats.cps)}`);
  if (stats.cps > 0) {
    setText(
      dom.statCpsSub,
      Math.abs(stats.eventMult - 1) > 0.001
        ? `Park events x${stats.eventMult.toFixed(2)} active`
        : `${formatRate(stats.cpsBase)} base per second`
    );
  } else {
    setText(dom.statCpsSub, 'Hire some help below');
  }

  setText(dom.statMult, formatMultiplier(stats.globalMult));
  const parts = [`${stats.stage.short} x${stats.stage.mult}`];
  if (state.feathers > 0) parts.push(`Feathers +${getFeatherPercent(state.feathers)}%`);
  if (state.goldenCrumbs > 0) parts.push(`Gold +${state.goldenCrumbs}%`);
  if (Math.abs(stats.eventMult - 1) > 0.001) parts.push(`Events x${stats.eventMult.toFixed(2)}`);
  setText(dom.statMultSub, parts.join(' · '));

  setText(dom.achCount, `${state.achievements.length}/${ACHIEVEMENTS.length}`);
  setText(dom.featherCount, formatWhole(state.feathers));
  dom.btnMigration.classList.toggle('is-ready', gain > 0);
  dom.btnMigration.title =
    gain > 0
      ? `Migration ready: +${formatNumber(gain)} feathers available`
      : 'Migration: reset this run for permanent feathers';
}

function updateEffectsUI() {
  const now = Date.now();
  const active = [];
  if (now < state.buffs.oldLadyUntil) {
    active.push({
      key: `oldLady-${state.buffs.oldLadyUntil}`,
      cls: 'is-good',
      icon: 'granny',
      label: 'Old Lady: x2 crumbs',
      until: state.buffs.oldLadyUntil,
    });
  }
  if (now < state.buffs.shopkeeperUntil) {
    active.push({
      key: `shop-${state.buffs.shopkeeperUntil}`,
      cls: 'is-bad',
      icon: 'broom',
      label: 'Shopkeeper: -40% crumbs',
      until: state.buffs.shopkeeperUntil,
    });
  }
  const key = active.map((item) => item.key).join('|');
  if (key !== runtime.effectsKey) {
    runtime.effectsKey = key;
    if (!active.length) {
      dom.effectsRow.hidden = true;
      dom.effectsRow.innerHTML = '';
      return;
    }
    dom.effectsRow.hidden = false;
    dom.effectsRow.innerHTML = active
      .map(
        (item) => `
        <div class="effect-chip ${item.cls}">
          <span class="effect-icon" data-pixel-icon="${item.icon}" aria-hidden="true"></span>
          <span class="effect-label">${item.label}</span>
          <strong class="effect-time" data-until="${item.until}"></strong>
        </div>`
      )
      .join('');
    hydrateIcons(dom.effectsRow);
  }
  if (active.length) {
    dom.effectsRow.querySelectorAll('[data-until]').forEach((el) => {
      const remain = Math.max(0, (Number(el.dataset.until) - now) / 1000);
      setText(el, formatDuration(Math.ceil(remain)));
    });
  }
}

function updateSaveStatus() {
  if (runtime.saveFailed) {
    setText(dom.saveStatus, 'Save failed: storage blocked or full');
    if (dom.saveDot.className !== 'save-dot is-error') dom.saveDot.className = 'save-dot is-error';
    return;
  }
  if (dom.saveDot.className !== 'save-dot is-on') dom.saveDot.className = 'save-dot is-on';
  if (!runtime.lastSavedAt) {
    setText(dom.saveStatus, 'Auto-save on');
    return;
  }
  const seconds = Math.max(0, Math.floor((Date.now() - runtime.lastSavedAt) / 1000));
  setText(
    dom.saveStatus,
    seconds < 2 ? 'Saved just now' : seconds < 60 ? `Saved ${seconds}s ago` : `Saved ${formatDuration(seconds)} ago`
  );
}

function updateSoundUI() {
  const audible = isAudioAudible(state);
  dom.btnSound.classList.toggle('is-muted', !audible);
  dom.btnSound.setAttribute('aria-label', audible ? 'Mute sound' : 'Turn sound on');
  dom.btnSound.title = audible ? 'Sound on' : 'Sound off';
}

function updateAllUI() {
  updateStatsUI();
  updateFrenzyUI();
  updateEvolutionUI();
  updateUpgradeCards();
  updateEffectsUI();
  updateEventTimerUI();
  updateOverlayLive();
  updateSaveStatus();
  updateLiveSpotValues();
}

function saveGame() {
  const ok = saveState(state, storage, Date.now());
  runtime.saveFailed = !ok;
  if (ok) {
    runtime.lastSavedAt = Date.now();
  }
  updateSaveStatus();
  return ok;
}

// ---------------------------------------------------------------------------
// Live Scores + player name
// ---------------------------------------------------------------------------

// The Worker address comes from the build: VITE_LIVE_API_URL is a full URL or
// a path; unset means "/api" on this site; empty or "off" turns live off.
function liveApiUrl() {
  return import.meta.env ? import.meta.env.VITE_LIVE_API_URL : undefined;
}

const liveClient = createLiveClient({ baseUrl: liveApiUrl() });
runtime.live.client = liveClient;

const LIVE_AVATAR_COLORS = ['#ffd23f', '#6fe3c0', '#7bdcff', '#a78bfa', '#ff6b5e'];
const LIVE_AVATAR_ME = '#c9bfe0';
let liveBoardKey = '';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function ensureDeviceToken() {
  if (isValidToken(state.deviceToken)) return false;
  state.deviceToken = generateDeviceToken();
  return true;
}

function avatarLetter(name) {
  const text = String(name || '').trim();
  return (text[0] || '?').toUpperCase();
}

function fillLiveRow(row, { rank, name, cps, crumbs, you = false, top = false }) {
  row.className = you ? 'live-spot' : 'live-row';
  const rankEl = document.createElement('span');
  rankEl.className = 'live-rank' + (top && !you ? ' is-top' : '');
  if (you) rankEl.id = 'live-spot-rank';
  rankEl.textContent = String(rank);
  const avatar = document.createElement('span');
  avatar.className = 'live-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = avatarLetter(name);
  const rankNumber = Math.max(1, Number(rank) || 1);
  avatar.style.setProperty('--av', you ? LIVE_AVATAR_ME : LIVE_AVATAR_COLORS[(rankNumber - 1) % LIVE_AVATAR_COLORS.length]);
  const nameWrap = document.createElement('span');
  nameWrap.className = 'live-name-wrap';
  const nameEl = document.createElement('span');
  nameEl.className = 'live-name';
  nameEl.textContent = name;
  nameWrap.appendChild(nameEl);
  if (you) {
    const chip = document.createElement('span');
    chip.className = 'you-chip';
    chip.textContent = 'YOU';
    nameWrap.appendChild(chip);
  }
  const cpsEl = document.createElement('span');
  cpsEl.className = 'live-cps';
  if (you) cpsEl.id = 'live-spot-cps';
  cpsEl.textContent = `+${formatRate(cps)}/s`;
  const stashEl = document.createElement('span');
  stashEl.className = 'live-stash';
  if (you) stashEl.id = 'live-spot-stash';
  stashEl.textContent = formatNumber(crumbs);
  row.replaceChildren(rankEl, avatar, nameWrap, cpsEl, stashEl);
  return row;
}

function liveRankLabel(board) {
  if (!board || !state.playerName) return '–';
  if (board.you && board.you.name && nameKey(board.you.name) === nameKey(state.playerName)) return String(board.you.rank);
  return '–';
}

function renderLiveUI(force = false) {
  const view = liveClient.view();
  const online = view.online;
  const isLive = online !== null;

  if (dom.playerPill) {
    dom.playerPill.hidden = !isLive;
    if (isLive && dom.playerCount) setText(dom.playerCount, formatWhole(online));
  }
  if (dom.liveTag) dom.liveTag.hidden = !isLive;
  if (dom.liveNote) {
    let note = LIVE_NOTES.live;
    if (view.offline) note = view.board ? LIVE_NOTES.offlineLast : LIVE_NOTES.offlineFirst;
    setText(dom.liveNote, note);
  }

  const board = view.board;
  const top = board && Array.isArray(board.top) ? board.top.slice(0, 5) : [];
  const boardKey = JSON.stringify([isLive, top]);
  if (force || boardKey !== liveBoardKey) {
    liveBoardKey = boardKey;
    if (dom.liveList) {
      dom.liveList.replaceChildren(
        ...top.map((entry, index) => {
          const rank = Number(entry.rank) || index + 1;
          const row = document.createElement('li');
          return fillLiveRow(row, { rank, name: entry.name, cps: entry.cps, crumbs: entry.crumbs, top: rank === 1 });
        })
      );
    }
    if (dom.liveEmpty) {
      const showEmpty = isLive && top.length === 0;
      dom.liveEmpty.hidden = !showEmpty;
      if (showEmpty) setText(dom.liveEmpty, LIVE_NOTES.empty);
    }
  }

  const hasName = !!state.playerName;
  if (dom.liveSpotWrap) dom.liveSpotWrap.hidden = !hasName;
  if (dom.btnRename) dom.btnRename.hidden = !hasName;
  if (hasName && dom.liveSpot) {
    const rank = liveRankLabel(board);
    const spotKey = JSON.stringify([state.playerName, rank]);
    if (force || dom.liveSpot.dataset.key !== spotKey) {
      dom.liveSpot.dataset.key = spotKey;
      fillLiveRow(dom.liveSpot, { rank, name: state.playerName, cps: 0, crumbs: 0, you: true });
    }
  }
  updateLiveSpotValues();
}

function updateLiveSpotValues() {
  if (!state.playerName || !dom.liveSpot || !dom.liveSpotWrap || dom.liveSpotWrap.hidden) return;
  const stats = getStats(state, Date.now(), 0);
  const cpsEl = dom.liveSpot.querySelector('#live-spot-cps');
  const stashEl = dom.liveSpot.querySelector('#live-spot-stash');
  if (cpsEl) setText(cpsEl, `+${formatRate(stats.cps)}/s`);
  if (stashEl) setText(stashEl, formatNumber(state.crumbs));
}

async function livePing(token) {
  await liveClient.pingPresence(token);
  renderLiveUI();
  updateLiveSpotValues();
}

async function livePostScore() {
  if (!state.playerName) return;
  const stats = getStats(state, Date.now(), runtime.frenzy);
  const result = await liveClient.submitScore({
    token: state.deviceToken,
    name: state.playerName,
    crumbs: Math.floor(state.crumbs),
    cps: stats.cps,
  });
  if (result && result.ok) {
    renderLiveUI(true);
  } else if (result && !result.offline && (result.code === 'taken' || result.code === 'clean')) {
    handleSavedNameRefused(result.code === 'taken' ? NAME_MESSAGES.taken : NAME_MESSAGES.clean);
  } else {
    renderLiveUI();
  }
}

// Ping about every 25 s and post the score about every 10 s while visible.
function liveTick() {
  if (document.hidden) return;
  if (runtime.modal === 'name') return;
  if (!isValidToken(state.deviceToken)) return;
  const now = Date.now();
  if (now - runtime.live.lastPresenceAt >= LIVE_PRESENCE_EVERY_MS) {
    runtime.live.lastPresenceAt = now;
    livePing(state.deviceToken);
  }
  if (state.playerName && now - runtime.live.lastScoreAt >= LIVE_SCORE_EVERY_MS) {
    runtime.live.lastScoreAt = now;
    livePostScore();
  }
}

function startLiveLoop() {
  if (runtime.live.timer) return;
  runtime.live.timer = window.setInterval(liveTick, 1000);
}

// A saved name was refused by the Worker (for example it was taken while the
// player was offline). Clear it from the save and ask for a new one.
function handleSavedNameRefused(message) {
  if (!state.playerName) return;
  state.playerName = '';
  saveGame();
  renderLiveUI(true);
  if (!runtime.modal) {
    openNameModal('first', message);
  } else if (runtime.modal !== 'name') {
    runtime.live.pendingNameRefusal = message;
  }
}

function openNameModal(mode = 'rename', error = '') {
  const mandatory = mode === 'first';
  runtime.nameMode = mandatory ? 'first' : 'rename';
  runtime.nameForcedError = error || '';
  openModal('name', { mandatory, error: error || '' }, { silent: false });
}

function nameModalHtml() {
  const mandatory = runtime.modalData?.mandatory !== false;
  const title = mandatory ? 'Pick your player name' : 'Change your player name';
  const kicker = mandatory ? 'WELCOME TO THE PARK' : 'LIVE SCORES';
  const lead = mandatory
    ? 'Every pigeon needs a name. Pick yours to enter the park and join the <strong>Live Scores</strong> board.'
    : 'Pick a new name for the <strong>Live Scores</strong> board. Your crumbs and progress stay exactly as they are.';
  const close = mandatory
    ? ''
    : '<button type="button" class="modal-close" data-action="close-modal" aria-label="Close window">×</button>';
  const value = mandatory ? '' : state.playerName;
  const submitLabel = mandatory ? 'Start pecking' : 'Save name';
  return `
    <div class="modal-head">
      <div class="modal-heading">
        <span class="modal-hero-icon" data-pixel-icon="friends" aria-hidden="true"></span>
        <div class="modal-heading-copy">
          <span class="modal-kicker">${kicker}</span>
          <h2 id="modal-title">${title}</h2>
        </div>
      </div>
      <div class="modal-head-right">${close}</div>
    </div>
    <p class="modal-lead">${lead}</p>
    <form id="name-form" class="name-form" novalidate autocomplete="off">
      <label class="name-label" for="name-input">Player name</label>
      <div class="name-input-row">
        <input id="name-input" class="name-input" name="playerName" type="text" inputmode="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="e.g. Crumb Lord" value="${escapeHtml(value)}" aria-describedby="name-rules name-error" aria-invalid="false" />
        <span class="name-count" id="name-count" aria-hidden="true">0 / ${NAME_MAX}</span>
      </div>
      <p class="name-rules" id="name-rules">${NAME_RULES_TEXT}</p>
      <p class="name-error" id="name-error" role="alert" hidden></p>
      <div class="name-actions">
        <button type="submit" class="btn btn-primary name-submit" id="name-submit" disabled>${submitLabel}</button>
      </div>
    </form>
  `;
}

function cacheNameDom() {
  dom.nameForm = dom.modal.querySelector('#name-form');
  dom.nameInput = dom.modal.querySelector('#name-input');
  dom.nameSubmit = dom.modal.querySelector('#name-submit');
  dom.nameError = dom.modal.querySelector('#name-error');
  dom.nameCount = dom.modal.querySelector('#name-count');
}

function setupNameGate() {
  const mode = runtime.nameMode === 'first' ? 'first' : 'rename';
  const gate = createNameGate({
    claim: (rawName) =>
      liveClient.submitScore({
        token: state.deviceToken,
        name: rawName,
        crumbs: Math.floor(state.crumbs),
        cps: getStats(state, Date.now(), 0).cps,
      }),
    accept: ({ name, offline }) => acceptPlayerName(name, { offline, mode }),
  });
  gate.setValue(mode === 'rename' ? state.playerName : '');
  runtime.live.gate = gate;
  cacheNameDom();
  syncNameForm();
}

function syncNameForm() {
  dom.nameForm = dom.nameForm || dom.modal.querySelector('#name-form');
  dom.nameInput = dom.nameInput || dom.modal.querySelector('#name-input');
  const gate = runtime.live.gate;
  if (!gate || !dom.nameInput || !dom.nameSubmit) return;
  const snapshot = gate.state;
  const message = runtime.nameForcedError || snapshot.error || '';
  const length = dom.nameInput.value.length;
  if (dom.nameCount) {
    setText(dom.nameCount, `${length} / ${NAME_MAX}`);
    dom.nameCount.classList.toggle('is-over', length > NAME_MAX);
  }
  if (dom.nameError) {
    dom.nameError.hidden = !message;
    setText(dom.nameError, message);
  }
  dom.nameInput.classList.toggle('is-error', !!message);
  dom.nameInput.setAttribute('aria-invalid', message ? 'true' : 'false');
  // A refusal (taken or rude name) keeps the button off until the name changes.
  dom.nameSubmit.disabled = !snapshot.canSubmit || !!snapshot.error;
  setText(dom.nameSubmit, snapshot.busy ? 'Checking...' : runtime.nameMode === 'first' ? 'Start pecking' : 'Save name');
}

function handleNameInput(event) {
  if (!event.target || event.target.id !== 'name-input') return;
  const gate = runtime.live.gate;
  if (!gate) return;
  runtime.nameForcedError = '';
  gate.setValue(event.target.value);
  syncNameForm();
}

async function handleNameSubmit(event) {
  if (!event.target || event.target.id !== 'name-form') return;
  event.preventDefault();
  const gate = runtime.live.gate;
  if (!gate || !dom.nameInput) return;
  runtime.nameForcedError = '';
  if (dom.nameInput.value !== gate.state.value) gate.setValue(dom.nameInput.value);
  const snapshot = gate.state;
  if (!snapshot.canSubmit || snapshot.error) {
    syncNameForm();
    dom.nameInput.focus({ preventScroll: true });
    return;
  }
  const pending = gate.submit();
  syncNameForm();
  const result = await pending;
  if (runtime.live.gate !== gate) return;
  if (!result.done) {
    syncNameForm();
    if (dom.nameInput) dom.nameInput.focus({ preventScroll: true });
    sound.error();
  }
}

function acceptPlayerName(name, { offline = false, mode = 'rename' } = {}) {
  state.playerName = name;
  ensureDeviceToken();
  runtime.nameForcedError = '';
  runtime.live.lastScoreAt = Date.now();
  if (!offline) runtime.live.lastPresenceAt = 0;
  saveGame();
  runtime.live.gate = null;
  closeModal(true);
  renderLiveUI(true);
  sound.click();
  const report = runtime.live.pendingOffline;
  if (report) {
    runtime.live.pendingOffline = null;
    openModal('offline', { report }, { silent: true });
  }
  if (mode === 'first') runtime.live.lastScoreAt = Date.now();
}

// ---------------------------------------------------------------------------
// Brand pigeon + sound
// ---------------------------------------------------------------------------

function renderBrand() {
  dom.brandPigeon.width = PORTRAIT.size;
  dom.brandPigeon.height = PORTRAIT.size;
  brandCtx.imageSmoothingEnabled = false;
  brandCtx.clearRect(0, 0, PORTRAIT.size, PORTRAIT.size);
  drawPigeon(brandCtx, PORTRAIT.ax - 2, PORTRAIT.by - 2, 0.9, {
    stage: runtime.stageIndex,
    peck: 0,
    blink: false,
    cosmetic: state.activeCosmetic,
  });
}

function toggleSoundEffects() {
  state.soundOn = !state.soundOn;
  sound.sync(state);
  updateSoundUI();
  if (state.soundOn) sound.ding();
  if (runtime.modal === 'settings') renderModal();
  saveGame();
}

function toggleMusic() {
  state.musicOn = !state.musicOn;
  sound.sync(state);
  updateSoundUI();
  if (runtime.modal === 'settings') renderModal();
  saveGame();
}

// Top-bar speaker button: mute both channels, or turn both back on.
function toggleMasterSound() {
  toggleMasterAudio(state);
  sound.sync(state);
  if (isAudioAudible(state)) {
    sound.unlock();
    sound.ding();
  }
  updateSoundUI();
  if (runtime.modal === 'settings') renderModal();
  saveGame();
}

function audioSliderTarget(event) {
  const input = event.target && event.target.closest ? event.target.closest('input[data-volume]') : null;
  if (!input) return null;
  return { input, kind: input.dataset.volume === 'music' ? 'music' : 'sound' };
}

function handleAudioSliderInput(event) {
  const target = audioSliderTarget(event);
  if (!target) return;
  const { input, kind } = target;
  const fallback = kind === 'music' ? state.musicVolume : state.soundVolume;
  const value = clampAudioVolume(input.value, fallback);
  if (kind === 'music') state.musicVolume = value;
  else state.soundVolume = value;
  input.setAttribute('aria-valuetext', `${value}%`);
  const output = dom.modal.querySelector(`#${kind}-volume-value`);
  if (output) output.textContent = `${value}%`;
  sound.sync(state);
  updateSoundUI();
  saveGame();
}

function handleAudioSliderChange(event) {
  const target = audioSliderTarget(event);
  if (!target) return;
  sound.sync(state);
  if (target.kind === 'sound') sound.click();
  saveGame();
}

// ---------------------------------------------------------------------------
// Modals
// ---------------------------------------------------------------------------

function openModal(kind, data = {}, opts = {}) {
  if (!runtime.modal) runtime.previousFocus = document.activeElement;
  runtime.modal = kind;
  runtime.modalData = data;
  runtime.modalConfirmUntil = 0;
  runtime.resetConfirmUntil = 0;
  dom.modalBackdrop.hidden = false;
  document.body.classList.add('modal-open');
  renderModal();
  if (!opts.silent) sound.click();
  window.requestAnimationFrame(() => {
    if (!dom.modal || !runtime.modal) return;
    // The name card focuses its own text box.
    if (runtime.modal === 'name') return;
    dom.modal.focus({ preventScroll: true });
  });
}

function closeModal(force = false) {
  if (!runtime.modal) return;
  // The first-play name card cannot be dismissed; the player must pick a name.
  if (runtime.modal === 'name' && !force && runtime.modalData?.mandatory !== false) return;
  const wasName = runtime.modal === 'name';
  runtime.modal = null;
  runtime.modalData = null;
  runtime.modalConfirmUntil = 0;
  runtime.resetConfirmUntil = 0;
  dom.nameForm = null;
  dom.nameInput = null;
  dom.nameSubmit = null;
  dom.nameError = null;
  dom.nameCount = null;
  dom.modalBackdrop.hidden = true;
  dom.modal.innerHTML = '';
  document.body.classList.remove('modal-open');
  if (wasName) {
    runtime.live.gate = null;
    runtime.nameForcedError = '';
  }
  if (runtime.live.pendingNameRefusal && !runtime.modal) {
    const message = runtime.live.pendingNameRefusal;
    runtime.live.pendingNameRefusal = '';
    runtime.nameMode = 'first';
    runtime.nameForcedError = message;
    openModal('name', { mandatory: true, error: message }, { silent: true });
    return;
  }
  const previous = runtime.previousFocus;
  runtime.previousFocus = null;
  if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
    previous.focus({ preventScroll: true });
  }
}

// Keep Tab and Shift+Tab inside the open dialog.
function trapModalFocus(event) {
  if (event.key !== 'Tab') return;
  const focusable = [...dom.modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
    (el) => el.getClientRects().length > 0
  );
  if (!focusable.length) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || active === dom.modal || !dom.modal.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !dom.modal.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

function renderModal() {
  if (!runtime.modal) return;
  if (runtime.modal === 'achievements') dom.modal.innerHTML = achievementsModalHtml();
  else if (runtime.modal === 'migration') dom.modal.innerHTML = migrationModalHtml();
  else if (runtime.modal === 'settings') dom.modal.innerHTML = settingsModalHtml();
  else if (runtime.modal === 'offline') dom.modal.innerHTML = offlineModalHtml(runtime.modalData?.report);
  else if (runtime.modal === 'name') dom.modal.innerHTML = nameModalHtml();
  hydrateIcons(dom.modal);
  dom.modal.scrollTop = 0;
  if (runtime.modal === 'name') {
    setupNameGate();
    window.requestAnimationFrame(() => {
      if (runtime.modal === 'name' && dom.nameInput) dom.nameInput.focus({ preventScroll: true });
    });
  }
}

function modalHeader(kicker, title, extraRight = '', iconId = null) {
  return `
    <div class="modal-head">
      <div class="modal-heading">
        ${iconId ? `<span class="modal-hero-icon" data-pixel-icon="${iconId}" aria-hidden="true"></span>` : ''}
        <div class="modal-heading-copy">
          <span class="modal-kicker">${kicker}</span>
          <h2 id="modal-title">${title}</h2>
        </div>
      </div>
      <div class="modal-head-right">
        ${extraRight}
        <button type="button" class="modal-close" data-action="close-modal" aria-label="Close window">×</button>
      </div>
    </div>
  `;
}

function achievementsModalHtml() {
  const records = [
    ['Lifetime crumbs', formatNumber(state.lifetimeTotal)],
    ['Total pecks', formatWhole(state.peckCount)],
    ['Golden crumbs', formatWhole(state.goldenCrumbs)],
    ['Migrations', formatWhole(state.migrations)],
    ['Time pecking', formatDuration(state.stats.totalTime)],
  ];
  const cards = ACHIEVEMENTS.map((ach) => {
    const unlocked = state.achievements.includes(ach.id);
    const value = Math.min(ach.target, ach.progress(state));
    const pct = clamp(value / ach.target, 0, 1) * 100;
    let foot;
    if (unlocked) {
      foot = '<span class="ach-status is-done">Unlocked</span>';
    } else if (ach.showProgress === false) {
      foot = '<span class="ach-status">Keep playing to unlock</span>';
    } else {
      foot = `
        <div class="ach-progress"><div class="ach-progress-fill" style="width:${pct.toFixed(1)}%"></div></div>
        <span class="ach-status">${formatNumber(value)} / ${formatNumber(ach.target)}</span>`;
    }
    return `
      <article class="ach-card${unlocked ? ' is-unlocked' : ''}">
        <span class="ach-icon" data-pixel-icon="${ach.icon}" aria-hidden="true"></span>
        <div class="ach-copy">
          <strong class="ach-name">${ach.name}</strong>
          <p class="ach-desc">${ach.desc}</p>
          ${foot}
        </div>
      </article>
    `;
  }).join('');

  return `
    ${modalHeader('TROPHY SHELF', 'Achievements', `<span class="modal-count">${state.achievements.length} / ${ACHIEVEMENTS.length}</span>`)}
    <div class="record-strip">
      ${records
        .map(([label, value]) => `<div class="record"><span>${label}</span><strong>${value}</strong></div>`)
        .join('')}
    </div>
    <div class="ach-grid">${cards}</div>
    <p class="modal-note">Achievements are permanent. Even migration cannot take your trophy shelf.</p>
  `;
}

function migrationModalHtml() {
  const gain = getMigrationGain(state);
  const pct = getFeatherPercent(state.feathers);
  const afterPct = getFeatherPercent(state.feathers + gain);
  const nextCos = getNextCosmetic(state);
  const armed = Date.now() <= runtime.modalConfirmUntil;
  const runPct = clamp(state.runTotal / MIGRATION_MIN_RUN, 0, 1) * 100;
  const cosmeticPct = nextCos ? clamp(state.feathers / nextCos.threshold, 0, 1) * 100 : 100;

  const wardrobe = COSMETICS.map((cosmetic) => {
    const unlocked = state.feathers >= cosmetic.threshold;
    const wearing = state.activeCosmetic === cosmetic.id;
    const buttonAction = wearing ? 'none' : cosmetic.id;
    const buttonClass = wearing ? 'btn btn-small btn-ghost' : unlocked ? 'btn btn-small btn-gold' : 'btn btn-small btn-locked';
    const buttonLabel = wearing ? 'Take off' : unlocked ? 'Wear' : 'Locked';
    return `
      <article class="wardrobe-card${unlocked ? ' is-unlocked' : ' is-locked'}${wearing ? ' is-wearing' : ''}">
        <span class="wardrobe-icon" data-pixel-icon="${cosmetic.icon}" aria-hidden="true"></span>
        <div class="wardrobe-copy">
          <div class="wardrobe-top">
            <strong>${cosmetic.name}</strong>
            ${wearing ? '<span class="wearing-tag">Wearing</span>' : ''}
          </div>
          <p>${cosmetic.desc}</p>
          <span class="wardrobe-req">${unlocked ? 'Unlocked forever' : `Unlocks at ${cosmetic.threshold} feathers (you have ${state.feathers})`}</span>
        </div>
        <button type="button" class="${buttonClass}" data-action="equip" data-cosmetic="${buttonAction}" ${unlocked ? '' : 'disabled'}>${buttonLabel}</button>
      </article>
    `;
  }).join('');

  return `
    ${modalHeader('MIGRATION', 'Fly South. Return Stronger.', '', 'feather')}
    <p class="modal-lead">Leave this run behind and return with <strong>Migration Feathers</strong>. Every feather gives <strong>+10% to all clicks and all idle crumbs, forever</strong>.</p>
    <div class="migration-hero">
      <div class="feather-orb" data-pixel-icon="feather" aria-hidden="true"></div>
      <div class="migration-hero-copy">
        <div class="migration-numbers">
          <div><span>Feathers owned</span><strong>${formatWhole(state.feathers)}</strong></div>
          <div><span>Permanent bonus</span><strong>+${pct}%</strong></div>
          <div><span>Migrations</span><strong>${formatWhole(state.migrations)}</strong></div>
        </div>
        <div class="run-progress">
          <div class="run-progress-head">
            <span>This run: ${formatNumber(state.runTotal)} crumbs</span>
            <span>${gain > 0 ? `Ready: +${formatNumber(gain)} feathers` : `Goal: ${formatNumber(MIGRATION_MIN_RUN)} crumbs`}</span>
          </div>
          <div class="run-progress-track"><i style="width:${Math.max(gain > 0 ? 100 : runPct, gain > 0 ? runPct : 0).toFixed(1)}%"></i></div>
        </div>
      </div>
    </div>

    <div class="migrate-box">
      <div class="migrate-copy">
        <h3>${gain > 0 ? `Migrate now for +${formatNumber(gain)} feathers` : 'Migration not ready yet'}</h3>
        <p>${
          gain > 0
            ? `Your permanent bonus climbs from +${pct}% to <strong>+${afterPct}%</strong>. Also unlocks ${gain > 0 ? 'all cosmetic milestones you qualify for' : 'cosmetics'}.`
            : `Earn ${formatNumber(MIGRATION_MIN_RUN)} crumbs in a single run to unlock Migration. You can do it: the current run has ${formatNumber(state.runTotal)}.`
        }</p>
      </div>
      <div class="perk-grid">
        <div class="perk perk-keep">
          <strong>You keep</strong>
          <ul>
            <li>Feathers and their +10% bonuses</li>
            <li>Exclusive cosmetics</li>
            <li>Achievements and lifetime records</li>
            <li>Golden Crumb bonus (+1% each)</li>
          </ul>
        </div>
        <div class="perk perk-reset">
          <strong>You reset</strong>
          <ul>
            <li>Crumb stash and run total</li>
            <li>All 10 upgrade levels</li>
            <li>Evolution stage for this run</li>
            <li>Active park buffs</li>
          </ul>
        </div>
      </div>
      <button type="button" class="btn ${armed ? 'btn-danger' : 'btn-primary'} btn-block" data-action="migrate" ${gain > 0 ? '' : 'disabled'}>
        ${
          gain > 0
            ? armed
              ? 'Tap again to confirm: spread those wings!'
              : `Migrate now for +${formatNumber(gain)} Feathers`
            : `Keep pecking (${formatNumber(state.runTotal)} / ${formatNumber(MIGRATION_MIN_RUN)})`
        }
      </button>
      ${armed ? '<p class="confirm-note">Last chance: this resets your crumbs and upgrades for this run.</p>' : ''}
    </div>

    <div class="cosmetic-progress">
      <div class="run-progress-head">
        <span>Next exclusive cosmetic: ${nextCos ? `${nextCos.name} at ${nextCos.threshold} feathers` : 'all unlocked'}</span>
        <span>${nextCos ? `${formatWhole(state.feathers)} / ${nextCos.threshold}` : `${COSMETICS.length} / ${COSMETICS.length}`}</span>
      </div>
      <div class="run-progress-track"><i style="width:${cosmeticPct.toFixed(1)}%"></i></div>
    </div>

    <section class="modal-section">
      <h3 class="section-title">Exclusive Wardrobe</h3>
      <p class="section-sub">Unlocked with total feathers. Cosmetic only, extremely powerful fashion.</p>
      <div class="wardrobe-grid">${wardrobe}</div>
    </section>
  `;
}

function settingsModalHtml() {
  const armed = Date.now() <= runtime.resetConfirmUntil;
  return `
    ${modalHeader('OPTIONS', 'Settings', '', 'arrow')}
    <section class="modal-section">
      <h3 class="section-title">How to play</h3>
      <ol class="settings-list">
        <li><strong>Peck the pigeon.</strong> Tap it (or press Space / Enter). Fast pecks fill <strong>Frenzy</strong> for up to +50% click power.</li>
        <li><strong>Buy upgrades.</strong> Idle upgrades keep earning for you, even while the game is closed.</li>
        <li><strong>Watch for park events.</strong> Sandwiches, old ladies, bread trucks and golden crumbs are great. The shopkeeper is not.</li>
        <li><strong>Evolve.</strong> Earn run crumbs to unlock 8 pigeon forms. Each form multiplies all crumbs.</li>
        <li><strong>Migrate.</strong> At ${formatNumber(MIGRATION_MIN_RUN)} run crumbs you can reset the run for permanent feathers (+10% each) and exclusive cosmetics.</li>
        <li><strong>Offline earnings.</strong> Up to ${OFFLINE_CAP_SECONDS / 3600} hours away earn crumbs at ${Math.round(OFFLINE_EFFICIENCY * 100)}% speed.</li>
      </ol>
    </section>
    <section class="modal-section audio-settings">
      <h3 class="section-title">Audio</h3>
      <p class="section-sub">Real licensed music and sound effects. Music starts after your first tap or key press.</p>
      <div class="audio-row">
        <div class="audio-row-head">
          <label class="audio-label" for="music-volume">Music</label>
          <button type="button" class="btn audio-toggle ${state.musicOn ? 'btn-gold' : 'btn-ghost'}" data-action="toggle-music" aria-pressed="${state.musicOn ? 'true' : 'false'}">${state.musicOn ? 'Music: ON' : 'Music: OFF'}</button>
        </div>
        <div class="audio-slider-line">
          <input type="range" id="music-volume" class="audio-slider" data-volume="music" min="0" max="100" step="5" value="${clampAudioVolume(state.musicVolume, AUDIO_DEFAULTS.musicVolume)}" aria-label="Music volume" aria-valuetext="${clampAudioVolume(state.musicVolume, AUDIO_DEFAULTS.musicVolume)}%">
          <output id="music-volume-value" class="audio-value" for="music-volume">${clampAudioVolume(state.musicVolume, AUDIO_DEFAULTS.musicVolume)}%</output>
        </div>
      </div>
      <div class="audio-row">
        <div class="audio-row-head">
          <label class="audio-label" for="sound-volume">Sound effects</label>
          <button type="button" class="btn audio-toggle ${state.soundOn ? 'btn-gold' : 'btn-ghost'}" data-action="toggle-sound" aria-pressed="${state.soundOn ? 'true' : 'false'}">${state.soundOn ? 'Sound: ON' : 'Sound: OFF'}</button>
        </div>
        <div class="audio-slider-line">
          <input type="range" id="sound-volume" class="audio-slider" data-volume="sound" min="0" max="100" step="5" value="${clampAudioVolume(state.soundVolume, AUDIO_DEFAULTS.soundVolume)}" aria-label="Sound effects volume" aria-valuetext="${clampAudioVolume(state.soundVolume, AUDIO_DEFAULTS.soundVolume)}%">
          <output id="sound-volume-value" class="audio-value" for="sound-volume">${clampAudioVolume(state.soundVolume, AUDIO_DEFAULTS.soundVolume)}%</output>
        </div>
      </div>
      <p class="audio-credit">Music: &ldquo;Napping on a Cloud&rdquo; by congusbongus, CC0 1.0. Sound effects from OpenGameArt (CC0). Pigeon art (hero and small pigeons): &ldquo;Pigeon (Blue Bird Rework)&rdquo; by Onno Timmerman (Enquest) &amp; Jordan Irwin (AntumDeluge), CC-BY 4.0 (recoloured). Earlier hero art: &ldquo;Bird&rdquo; by rmazanek / inmenus, CC0 1.0. Full credits are in CREDITS.md.</p>
    </section>
    <section class="modal-section danger-zone">
      <h3 class="section-title">Danger zone</h3>
      <p class="section-sub">Reset everything: crumbs, feathers, cosmetics, achievements and records. This cannot be undone.</p>
      <button type="button" class="btn ${armed ? 'btn-danger' : 'btn-outline-danger'} btn-block" data-action="reset">
        ${armed ? 'Tap again to erase ALL progress' : 'Reset all progress'}
      </button>
      ${armed ? '<p class="confirm-note">Really sure? There is no undo button after this one.</p>' : ''}
    </section>
    <p class="modal-note">Pigeon Clicker v1.0 · Saved automatically in this browser · Built with crumbs and questionable decisions.</p>
  `;
}

function offlineModalHtml(report) {
  if (!report) {
    return `${modalHeader('WHILE YOU WERE AWAY', 'Welcome back, pigeon!')}<button type="button" class="btn btn-primary btn-block" data-action="close-modal">Back to the park</button>`;
  }
  return `
    ${modalHeader('WHILE YOU WERE AWAY', 'Welcome back, pigeon!')}
    <p class="modal-lead">The park kept pecking for <strong>${formatDuration(report.seconds)}</strong> at ${Math.round(OFFLINE_EFFICIENCY * 100)}% speed.</p>
    <div class="offline-reward">
      <span class="offline-icon" data-pixel-icon="crumbs" aria-hidden="true"></span>
      <div>
        <span>Offline crumbs collected</span>
        <strong>+${formatNumber(report.earnings)}</strong>
      </div>
    </div>
    <div class="offline-stats">
      <div><span>Time away</span><strong>${formatDuration(report.seconds)}</strong></div>
      <div><span>Idle income</span><strong>${formatRate(report.cps)}/sec</strong></div>
      <div><span>Offline rate</span><strong>${Math.round(OFFLINE_EFFICIENCY * 100)}%</strong></div>
    </div>
    <p class="modal-note">Offline earnings are capped at ${OFFLINE_CAP_SECONDS / 3600} hours.${report.capped ? ' The cap was reached this time.' : ''} Keep an eye on the park for live events!</p>
    <button type="button" class="btn btn-primary btn-block" data-action="close-modal">Take the crumbs</button>
  `;
}

function handleModalAction(event) {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const now = Date.now();

  if (action === 'close-modal') {
    closeModal();
    return;
  }

  if (action === 'migrate') {
    if (getMigrationGain(state) <= 0) return;
    if (now <= runtime.modalConfirmUntil) {
      doMigrate();
    } else {
      runtime.modalConfirmUntil = now + 3600;
      renderModal();
      sound.click();
      window.setTimeout(() => {
        if (runtime.modal === 'migration' && Date.now() >= runtime.modalConfirmUntil) renderModal();
      }, 3700);
    }
    return;
  }

  if (action === 'equip') {
    equipCosmeticAndRefresh(btn.dataset.cosmetic);
    return;
  }

  if (action === 'toggle-sound') {
    toggleSoundEffects();
    return;
  }

  if (action === 'toggle-music') {
    toggleMusic();
    return;
  }

  if (action === 'reset') {
    if (now <= runtime.resetConfirmUntil) {
      resetAllProgress();
    } else {
      runtime.resetConfirmUntil = now + 3600;
      renderModal();
      sound.error();
      window.setTimeout(() => {
        if (runtime.modal === 'settings' && Date.now() >= runtime.resetConfirmUntil) renderModal();
      }, 3700);
    }
  }
}

function equipCosmeticAndRefresh(id) {
  const target = id === 'none' ? null : id;
  if (!equipCosmetic(state, target)) {
    sound.error();
    return;
  }
  sound.click();
  runtime.ring = { x: PIGEON_ANCHOR.x, y: PIGEON_ANCHOR.y - 44, age: 0, maxAge: 0.6, rx: 50, ry: 44, color: '#ffd23f' };
  spawnSparkles(PIGEON_ANCHOR.x, PIGEON_ANCHOR.y - 48, 10, ['#ffd23f', '#fff8dc', '#ff9edb']);
  renderBrand();
  processAchievements();
  updateAllUI();
  saveGame();
  if (runtime.modal === 'migration') {
    runtime.modalConfirmUntil = 0;
    renderModal();
  }
}

function doMigrate() {
  const now = Date.now();
  const result = migrate(state, now);
  if (!result.ok) {
    sound.error();
    return;
  }
  runtime.frenzy = 0;
  runtime.wasFrenzyMax = false;
  runtime.stageIndex = 0;
  runtime.event = null;
  runtime.overlay = null;
  runtime.goldenToken = null;
  runtime.particles = [];
  runtime.floaters = [];
  runtime.ring = null;
  runtime.shake = 0;
  runtime.effectsKey = '';
  runtime.nextEventAt = now + 15000;
  runtime.modalConfirmUntil = 0;
  closeModal();
  clearEventDom();

  sound.migrate();
  showBanner(
    'MIGRATION COMPLETE',
    `+${formatNumber(result.gain)} Feathers`,
    `Permanent production bonus: +${getFeatherPercent(state.feathers)}%`,
    4600
  );
  runtime.ring = { x: PIGEON_ANCHOR.x, y: PIGEON_ANCHOR.y - 44, age: 0, maxAge: 1.1, rx: 88, ry: 68, color: '#7bdcff' };
  runtime.shake = 6;
  spawnConfetti(PIGEON_ANCHOR.x, 148, 84);
  spawnSparkles(PIGEON_ANCHOR.x, PIGEON_ANCHOR.y - 46, 26, ['#ffd23f', '#fff8dc', '#7bdcff', '#ff9edb']);
  renderBrand();
  updateStageChip();

  const newCosmetics = result.newCosmetics
    .map((id) => COSMETICS.find((c) => c.id === id))
    .filter(Boolean);
  if (newCosmetics.length) {
    showToast({
      kind: 'cosmetic',
      icon: newCosmetics[0].icon,
      title: newCosmetics.length === 1 ? `${newCosmetics[0].name} unlocked!` : `${newCosmetics.length} new cosmetics unlocked!`,
      desc: `${newCosmetics.map((c) => c.name).join(', ')}. Open Migration any time to put them on.`,
      tone: 'gold',
      duration: 5400,
    });
  }

  afterReward(now);
}

function resetAllProgress() {
  const keepAudio = {
    soundOn: state.soundOn,
    musicOn: state.musicOn,
    musicVolume: state.musicVolume,
    soundVolume: state.soundVolume,
  };
  // The device token stays on this device; the old name is released when the
  // next name is claimed (the Worker keeps one name per device).
  const keepToken = isValidToken(state.deviceToken) ? state.deviceToken : '';
  clearSavedState(storage);
  const now = Date.now();
  state = createInitialState(now);
  Object.assign(state, keepAudio);
  state.deviceToken = keepToken;
  runtime.live.lastPresenceAt = 0;
  runtime.live.lastScoreAt = 0;
  runtime.live.pendingOffline = null;
  runtime.live.pendingNameRefusal = '';
  runtime.live.gate = null;

  window.clearTimeout(runtime.bannerTimer);
  runtime.stageIndex = 0;
  runtime.frenzy = 0;
  runtime.wasFrenzyMax = false;
  runtime.nextFrenzyDecayAt = 0;
  runtime.particles = [];
  runtime.floaters = [];
  runtime.ring = null;
  runtime.shake = 0;
  runtime.event = null;
  runtime.overlay = null;
  runtime.goldenToken = null;
  runtime.effectsKey = '';
  runtime.nextEventAt = now + 14000;
  runtime.firstEventDone = false;
  runtime.lastEventType = null;
  runtime.lastSavedAt = 0;
  runtime.lastAchCheck = 0;
  runtime.evoStageKey = '';
  runtime.modalConfirmUntil = 0;
  runtime.resetConfirmUntil = 0;
  runtime.peckStartedAt = -9999;
  runtime.peckP = 0;

  closeModal();
  clearEventDom();
  dom.evolveBanner.hidden = true;
  dom.evolveBanner.innerHTML = '';
  dom.hint.classList.remove('is-hidden');
  sound.sync(state);
  updateSoundUI();
  updateBuyModeUI();
  renderBrand();
  updateStageChip();
  updateAllUI();
  saveGame();
  renderLiveUI(true);
  showToast({
    kind: 'info',
    icon: 'beak',
    title: 'Fresh start!',
    desc: 'A scruffy pigeon wakes up hungry again. The crumbs await.',
  });
  openNameModal('first');
}

// ---------------------------------------------------------------------------
// Visibility + save lifecycle
// ---------------------------------------------------------------------------

function handleVisibilityChange() {
  if (document.hidden) {
    runtime.hiddenAt = Date.now();
    // Ping and post straight away when the tab is visible again.
    runtime.live.lastPresenceAt = 0;
    runtime.live.lastScoreAt = 0;
    saveGame();
    if (runtime.event || runtime.overlay) finishEvent(Date.now());
    runtime.frenzy = 0;
    runtime.wasFrenzyMax = false;
    runtime.nextFrenzyDecayAt = 0;
    return;
  }

  const now = Date.now();
  const awayMs = runtime.hiddenAt ? now - runtime.hiddenAt : 0;
  runtime.hiddenAt = 0;
  runtime.lastLoopPerf = performance.now();
  runtime.lastUiPerf = 0;

  if (awayMs > 3000) {
    const rawSeconds = awayMs / 1000;
    const seconds = Math.min(rawSeconds, OFFLINE_CAP_SECONDS);
    const report = computeOffline(state, now, now - awayMs);
    if (report.earnings > 0) {
      addCrumbs(state, report.earnings, 'idle');
      processAchievements(now);
      updateEvolution(now);
      updateAllUI();
      saveGame();
      if (awayMs >= 60000 && !runtime.modal) {
        openModal('offline', { report: { ...report, rawSeconds, seconds, capped: rawSeconds > OFFLINE_CAP_SECONDS } }, { silent: true });
      } else {
        showToast({
          kind: 'info',
          icon: 'crumbs',
          title: `Welcome back! +${formatNumber(report.earnings)} crumbs`,
          desc: 'The park kept pecking while you were away.',
        });
      }
    }
  }
  runtime.nextEventAt = Math.max(runtime.nextEventAt, now + 4000);
}

// ---------------------------------------------------------------------------
// Debug helper for automated checks (not linked from the UI)
// ---------------------------------------------------------------------------

// Freeze a detached copy, so callers can read diagnostics but never reach live
// game objects or tuning tables.
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}

function snapshot(value) {
  return deepFreeze(JSON.parse(JSON.stringify(value)));
}

function exposeDebugApi() {
  const diagnostics = {
    readOnly: true,
    getState: () => snapshot(state),
    getStats: () => snapshot(getStats(state, Date.now(), runtime.frenzy)),
    goldenPos: () => (runtime.goldenToken ? snapshot(runtime.goldenToken) : null),
    getAudioStatus: () => snapshot(sound.getStatus()),
  };

  // Production builds expose read-only diagnostics only. The mutating helpers
  // below let a console user grant crumbs, gold or events, so they exist only
  // in the local dev server for automated checks.
  if (!import.meta.env.DEV) {
    window.__PIGEON__ = diagnostics;
    return;
  }

  window.__PIGEON__ = {
    ...diagnostics,
    get state() {
      return state;
    },
    get runtime() {
      return runtime;
    },
    getStats: () => getStats(state, Date.now(), runtime.frenzy),
    peck: () => peck(performance.now()),
    buy: (id, qty = 1) => {
      const result = buyUpgrade(state, id, qty);
      if (result.ok) afterReward();
      return result;
    },
    addCrumbs: (amount) => {
      const added = addCrumbs(state, amount, 'event');
      afterReward();
      return added;
    },
    forceEvent: (type) => {
      if (!EVENT_DEFS[type]) return false;
      if (runtime.event || runtime.overlay) {
        runtime.event = null;
        runtime.overlay = null;
        runtime.goldenToken = null;
        clearEventDom();
      }
      return spawnEvent(Date.now(), type);
    },
    claimEvent: () => handleEventClaim(),
    save: saveGame,
    openModal,
    closeModal,
    migrateNow: doMigrate,
    reset: resetAllProgress,
    finishEvent,
  };
}

// ---------------------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------------------

function bindEvents() {
  dom.scene.addEventListener('pointerdown', handleScenePointer);
  dom.scene.addEventListener('contextmenu', (event) => event.preventDefault());
  dom.scene.addEventListener('pointermove', handleSceneHover);
  dom.scene.addEventListener('pointerleave', () => {
    dom.scene.style.cursor = 'default';
  });
  dom.scene.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      sound.unlock();
      if (runtime.goldenToken) collectGolden();
      else peck(performance.now());
    }
  });

  dom.btnAchievements.addEventListener('click', () => openModal('achievements'));
  dom.btnMigration.addEventListener('click', () => openModal('migration'));
  dom.btnSettings.addEventListener('click', () => openModal('settings'));
  dom.btnSound.addEventListener('click', toggleMasterSound);
  if (dom.btnRename) dom.btnRename.addEventListener('click', () => openNameModal('rename'));

  dom.buyModes.querySelectorAll('.buy-mode').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qty = btn.dataset.qty;
      state.buyMode = qty === 'max' ? 'max' : Number(qty);
      updateBuyModeUI();
      updateUpgradeCards();
      sound.click();
      saveGame();
    });
  });

  dom.eventBanner.addEventListener('click', (event) => {
    if (event.target.closest('[data-action="event-claim"]')) {
      sound.unlock();
      handleEventClaim();
    }
  });

  // Mini-game taps react on touch-down, so phones feel instant and multi-touch works.
  dom.eventOverlay.addEventListener('pointerdown', (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn || runtime.overlay?.done) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const action = btn.dataset.action;
    if (action === 'truck-tap') {
      event.preventDefault();
      truckTap();
    } else if (action === 'gull-shoo') {
      event.preventDefault();
      shooGull(btn);
    }
  });

  dom.eventOverlay.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'truck-tap' || action === 'gull-shoo') {
      // Pointer taps already fired on pointerdown; keep keyboard activation (detail 0).
      if (event.detail !== 0) return;
      event.preventDefault();
      if (action === 'truck-tap') truckTap();
      else shooGull(btn);
    } else if (action === 'overlay-close') {
      // The tap that ends a mini-game can fire a click on the new result button.
      // Ignore closes for a moment so the result screen stays readable.
      if (runtime.overlay?.done && performance.now() - (runtime.overlay.doneAt || 0) > 350) {
        closeOverlayResult();
      }
    }
  });

  dom.modal.addEventListener('click', handleModalAction);
  dom.modal.addEventListener('input', handleAudioSliderInput);
  dom.modal.addEventListener('input', handleNameInput);
  dom.modal.addEventListener('change', handleAudioSliderChange);
  dom.modal.addEventListener('submit', handleNameSubmit);
  dom.modal.addEventListener('keydown', trapModalFocus);
  dom.modalBackdrop.addEventListener('pointerdown', (event) => {
    if (event.target === dom.modalBackdrop) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && runtime.modal) closeModal();
  });

  document.addEventListener(
    'pointerdown',
    (event) => {
      // The master mute button handles unlock itself, so muting as the very first tap stays silent.
      if (event.target && event.target.closest && event.target.closest('#btn-sound')) return;
      sound.unlock();
    },
    { passive: true }
  );
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', () => saveGame());
}

// ---------------------------------------------------------------------------
// Main loop + boot
// ---------------------------------------------------------------------------

function gameLoop(perfNow) {
  try {
    if (!runtime.lastLoopPerf) runtime.lastLoopPerf = perfNow;
    const dtMs = Math.min(120, perfNow - runtime.lastLoopPerf);
    runtime.lastLoopPerf = perfNow;
    const dt = dtMs / 1000;
    const now = Date.now();

    if (!document.hidden) {
      // The park waits for a player name on first play before it counts.
      const waitingForName = runtime.modal === 'name' && (!runtime.modalData || runtime.modalData.mandatory !== false);
      if (!waitingForName) {
      const peckT = (perfNow - runtime.peckStartedAt) / 200;
      runtime.peckP = peckCurve(peckT);

      if (!runtime.reducedMotion && perfNow >= runtime.nextBlinkAt) {
        if (!runtime.blink) {
          runtime.blink = true;
        } else if (perfNow >= runtime.nextBlinkAt + 130) {
          runtime.blink = false;
          runtime.nextBlinkAt = perfNow + 2400 + Math.random() * 2800;
        }
      } else if (runtime.reducedMotion) {
        runtime.blink = false;
      }

      const stats = getStats(state, now, runtime.frenzy);
      if (stats.cps > 0) addCrumbs(state, stats.cps * dt, 'idle');
      state.stats.totalTime += dt;

      runtime.shake = runtime.reducedMotion ? 0 : Math.max(0, runtime.shake - dt * 15);
      updateFrenzy(perfNow);
      updateParticles(dt);
      updateGoldenToken(now);
      updateEventSystem(now);
      updateEvolution(now);

      if (perfNow - runtime.lastAchCheck > 600) {
        runtime.lastAchCheck = perfNow;
        processAchievements(now);
      }

      if (perfNow - runtime.lastSavePerf > 4000) {
        runtime.lastSavePerf = perfNow;
        saveGame();
      }

      // Menus and mini-games cover the park, so skip canvas drawing while they are open.
      if (!runtime.modal && !runtime.overlay) {
        renderScene(sceneCtx, state, stats, runtime, runtime.reducedMotion ? 0 : perfNow / 1000);
      }

      if (!runtime.modal && perfNow - runtime.lastUiPerf > 90) {
        runtime.lastUiPerf = perfNow;
        updateAllUI();
      }
      }
    }
  } finally {
    // Always schedule the next frame, even if one update throws, so the game never freezes.
    window.requestAnimationFrame(gameLoop);
  }
}

function init() {
  if (!dom.scene) return;
  dom.brandPigeon.width = PORTRAIT.size;
  dom.brandPigeon.height = PORTRAIT.size;

  if (state.peckCount > 0) dom.hint.classList.add('is-hidden');
  buildFrenzyPips();
  buildEvolutionStrip();
  buildUpgradeList();
  bindEvents();
  renderBrand();
  updateSoundUI();
  updateBuyModeUI();
  updateFrenzyUI();
  updateAllUI();
  updateStageChip();
  exposeDebugApi();

  // Live Scores: one device token per save, a saved name skips the name card.
  const tokenAdded = ensureDeviceToken();
  if (tokenAdded && state.playerName) saveGame();
  renderLiveUI(true);
  startLiveLoop();

  // Unlock achievements that loading or offline earnings may have completed.
  const now = Date.now();
  processAchievements(now);
  updateAllUI();

  if (bootSaveProblem === 'corrupt' || bootSaveProblem === 'tampered') {
    const tampered = bootSaveProblem === 'tampered';
    showToast({
      kind: 'info',
      title: tampered ? 'Save data was changed outside the game' : 'Save data was damaged',
      desc: tampered
        ? 'The saved values did not match the game record. The old save was not loaded, so a fresh park has started.'
        : 'The old save could not be read. A fresh park has started and will be saved from now on.',
      duration: 6500,
    });
    saveGame();
  } else if (bootSaveProblem) {
    runtime.saveFailed = true;
    runtime.saveWarned = true;
    updateSaveStatus();
    showToast({
      kind: 'info',
      title: 'Saving unavailable',
      desc: 'Browser storage is blocked or full. You can play, but progress may be lost when the tab closes.',
      duration: 6500,
    });
  }

  // Quick reloads still collect their crumbs silently; the welcome-back
  // report is only shown when the pigeon was actually away for a while.
  const welcomeBack = offlineReport && offlineReport.earnings > 0 && offlineReport.rawSeconds >= 60;
  if (!state.playerName) {
    // First play (or a save from before names): pick a name before the park counts.
    runtime.live.pendingOffline = welcomeBack ? offlineReport : null;
    openNameModal('first');
  } else if (welcomeBack) {
    openModal('offline', { report: offlineReport }, { silent: true });
  }

  runtime.lastLoopPerf = performance.now();
  runtime.lastUiPerf = 0;
  runtime.lastSavePerf = performance.now();
  window.requestAnimationFrame(gameLoop);
}

// Wait for the licensed sprites (or their load failure) before the first UI
// render, so stage portraits and the brand pigeon use the art right away.
preloadPigeonArt().then(init);
