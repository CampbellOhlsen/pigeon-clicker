import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_DEFAULTS,
  SAVE_KEY,
  clampAudioVolume,
  createInitialState,
  getMusicGain,
  getSoundGain,
  isAudioAudible,
  normalizeState,
  readSave,
  saveState,
  toggleMasterAudio,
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
  };
}

test('new saves start with music on and sensible default volumes', () => {
  const state = createInitialState(1000);
  assert.equal(state.soundOn, true);
  assert.equal(state.musicOn, true);
  assert.equal(state.musicVolume, AUDIO_DEFAULTS.musicVolume);
  assert.equal(state.soundVolume, AUDIO_DEFAULTS.soundVolume);
  assert.equal(state.musicVolume, 60);
  assert.equal(state.soundVolume, 80);
  assert.equal(getMusicGain(state), 0.6);
  assert.equal(getSoundGain(state), 0.8);
  assert.equal(isAudioAudible(state), true);
});

test('audio settings survive a save and load round-trip', () => {
  const storage = memoryStorage();
  const state = createInitialState(1000);
  state.soundOn = false;
  state.musicOn = true;
  state.musicVolume = 35;
  state.soundVolume = 0;
  assert.equal(saveState(state, storage, 2000), true);
  assert.ok(storage.getItem(SAVE_KEY).length < 2000, 'a full save stays small');
  assert.equal(readSave(storage, 2500).status, 'ok');

  const loaded = readSave(storage, 2500).state;
  assert.equal(loaded.soundOn, false);
  assert.equal(loaded.musicOn, true);
  assert.equal(loaded.musicVolume, 35);
  assert.equal(loaded.soundVolume, 0);
  assert.equal(getMusicGain(loaded), 0.35);
  assert.equal(getSoundGain(loaded), 0);
});

test('missing audio fields get defaults and old muted saves keep music muted', () => {
  const plain = normalizeState({ crumbs: 10 }, 1000);
  assert.equal(plain.soundOn, true);
  assert.equal(plain.musicOn, true);
  assert.equal(plain.musicVolume, 60);
  assert.equal(plain.soundVolume, 80);

  const oldMuted = normalizeState({ crumbs: 10, soundOn: false }, 1000);
  assert.equal(oldMuted.soundOn, false);
  assert.equal(oldMuted.musicOn, false, 'old saves used soundOn as the master mute');
  assert.equal(isAudioAudible(oldMuted), false);

  const oldAudible = normalizeState({ crumbs: 10, soundOn: true }, 1000);
  assert.equal(oldAudible.musicOn, true);
});

test('hostile or invalid audio values are clamped and rounded', () => {
  assert.equal(clampAudioVolume(150, 60), 100);
  assert.equal(clampAudioVolume(-25, 60), 0);
  assert.equal(clampAudioVolume(33.6, 60), 34);
  assert.equal(clampAudioVolume('loud', 60), 60);
  assert.equal(clampAudioVolume(NaN, 80), 80);
  assert.equal(clampAudioVolume(Infinity, 80), 80);
  assert.equal(clampAudioVolume('45', 80), 45);

  const high = normalizeState({ musicOn: 'no', musicVolume: 1e9, soundVolume: 99.7 }, 1000);
  assert.equal(high.musicOn, true, 'non-boolean musicOn falls back to soundOn');
  assert.equal(high.musicVolume, 100);
  assert.equal(high.soundVolume, 100);

  const low = normalizeState({ soundOn: true, musicOn: false, musicVolume: -10, soundVolume: '1e999' }, 1000);
  assert.equal(low.musicOn, false);
  assert.equal(low.musicVolume, 0);
  assert.equal(low.soundVolume, 80);
});

test('mute and volume rules compute the right channel gains', () => {
  const state = createInitialState(0);
  state.musicVolume = 45;
  state.soundVolume = 30;
  assert.equal(getMusicGain(state), 0.45);
  assert.equal(getSoundGain(state), 0.3);

  state.musicOn = false;
  assert.equal(getMusicGain(state), 0);
  assert.equal(getSoundGain(state), 0.3);
  assert.equal(isAudioAudible(state), true);

  state.soundOn = false;
  assert.equal(getSoundGain(state), 0);
  assert.equal(isAudioAudible(state), false);

  state.musicOn = true;
  state.soundOn = true;
  state.musicVolume = 0;
  state.soundVolume = 0;
  assert.equal(getMusicGain(state), 0);
  assert.equal(getSoundGain(state), 0);
  assert.equal(isAudioAudible(state), false, 'zero volume counts as muted');

  // Old saves with no musicOn follow the old master soundOn switch.
  assert.equal(getMusicGain({ soundOn: false, musicVolume: 80 }), 0);
  assert.equal(getMusicGain({ soundOn: true, musicVolume: 80 }), 0.8);
});

test('top-bar master mute turns both channels off and back on without losing volumes', () => {
  const state = createInitialState(0);
  state.musicVolume = 35;
  state.soundVolume = 55;

  toggleMasterAudio(state);
  assert.equal(state.soundOn, false);
  assert.equal(state.musicOn, false);
  assert.equal(isAudioAudible(state), false);
  assert.equal(state.musicVolume, 35);
  assert.equal(state.soundVolume, 55);

  toggleMasterAudio(state);
  assert.equal(state.soundOn, true);
  assert.equal(state.musicOn, true);
  assert.equal(state.musicVolume, 35);
  assert.equal(state.soundVolume, 55);
  assert.equal(isAudioAudible(state), true);

  // If only one channel is on, the master button mutes both.
  state.musicOn = false;
  toggleMasterAudio(state);
  assert.equal(state.musicOn, false);
  assert.equal(state.soundOn, false);
});

test('master unmute restores default volumes when both were zero', () => {
  const state = createInitialState(0);
  state.musicOn = true;
  state.soundOn = true;
  state.musicVolume = 0;
  state.soundVolume = 0;
  assert.equal(isAudioAudible(state), false);

  toggleMasterAudio(state);
  assert.equal(state.musicOn, true);
  assert.equal(state.soundOn, true);
  assert.equal(state.musicVolume, AUDIO_DEFAULTS.musicVolume);
  assert.equal(state.soundVolume, AUDIO_DEFAULTS.soundVolume);
  assert.equal(isAudioAudible(state), true);
});
