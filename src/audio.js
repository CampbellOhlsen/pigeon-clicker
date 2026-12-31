// Licensed audio engine: plays the OGG files in assets/audio/.
// Sounds are pooled so fast pecking and mini-games do not cut each other off.
// If a file fails to load, effects fall back to the soft click; music stays silent.
import musicUrl from '../assets/audio/music-napping-on-a-cloud.ogg?url';
import peckUrl from '../assets/audio/sfx-peck.ogg?url';
import buyUrl from '../assets/audio/sfx-buy.ogg?url';
import eventUrl from '../assets/audio/sfx-event.ogg?url';
import goldenUrl from '../assets/audio/sfx-golden.ogg?url';
import winUrl from '../assets/audio/sfx-win.ogg?url';
import loseUrl from '../assets/audio/sfx-lose.ogg?url';
import evolutionUrl from '../assets/audio/sfx-evolution.ogg?url';
import achievementUrl from '../assets/audio/sfx-achievement.ogg?url';
import migrateUrl from '../assets/audio/sfx-migrate.ogg?url';
import clickUrl from '../assets/audio/sfx-click.ogg?url';
import { getMusicGain, getSoundGain } from './game.js';

export const MUSIC_FILE = musicUrl;
export const SOUND_FILES = {
  peck: peckUrl,
  buy: buyUrl,
  event: eventUrl,
  golden: goldenUrl,
  win: winUrl,
  lose: loseUrl,
  evolution: evolutionUrl,
  achievement: achievementUrl,
  migrate: migrateUrl,
  click: clickUrl,
};

const FALLBACK_SOUND = 'click';
const VOICE_POOL_SIZE = 3;

export class SoundEngine {
  constructor(state = null) {
    this.settings = {
      soundOn: true,
      musicOn: true,
      musicVolume: 60,
      soundVolume: 80,
    };
    if (state) this.sync(state);
    this.unlocked = false;
    this.music = null;
    this.musicFailed = false;
    this.voices = new Map();
    this.cursors = new Map();
    this.unavailable = new Set();
    this.played = {};
    this.lastPlayed = null;
    this.lastVoiceVolume = 0;
    this.fallbackPlays = 0;
    this.errors = 0;
  }

  // Copy the saved audio settings into the engine and apply them live.
  sync(state) {
    if (!state) return;
    this.settings = {
      soundOn: state.soundOn,
      musicOn: state.musicOn,
      musicVolume: state.musicVolume,
      soundVolume: state.soundVolume,
    };
    if (this.unlocked) this.applyMusic();
  }

  get musicGain() {
    return getMusicGain(this.settings);
  }

  get soundGain() {
    return getSoundGain(this.settings);
  }

  // Browsers block audio until a user gesture. Call this from a click, tap or key press.
  unlock() {
    if (typeof Audio === 'undefined') return;
    const firstUnlock = !this.unlocked;
    this.unlocked = true;
    if (firstUnlock || (this.music && this.music.paused && this.musicGain > 0)) this.applyMusic();
  }

  ensureMusic() {
    if (this.music || this.musicFailed || typeof Audio === 'undefined') return this.music;
    try {
      const audio = new Audio(MUSIC_FILE);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      audio.addEventListener('error', () => {
        if (!this.musicFailed) {
          this.musicFailed = true;
          this.errors += 1;
        }
      });
      this.music = audio;
    } catch {
      this.musicFailed = true;
      this.errors += 1;
    }
    return this.music;
  }

  applyMusic() {
    if (!this.unlocked || typeof Audio === 'undefined') return;
    const gain = this.musicGain;
    if (gain <= 0) {
      if (this.music) {
        this.music.volume = 0;
        if (!this.music.paused) this.music.pause();
      }
      return;
    }
    const music = this.ensureMusic();
    if (!music) return;
    music.volume = Math.max(0, Math.min(1, gain));
    if (music.paused) {
      try {
        const played = music.play();
        if (played && typeof played.catch === 'function') {
          played.catch((err) => {
            if (err && err.name === 'NotAllowedError') return;
            if (err && err.name === 'NotSupportedError' && !this.musicFailed) {
              this.musicFailed = true;
              this.errors += 1;
            }
          });
        }
      } catch {
        this.musicFailed = true;
        this.errors += 1;
      }
    }
  }

  makeVoice(name) {
    const url = SOUND_FILES[name];
    if (!url) return null;
    try {
      const audio = new Audio(url);
      audio.preload = 'auto';
      audio.addEventListener('error', () => this.markUnavailable(name));
      return audio;
    } catch {
      this.markUnavailable(name);
      return null;
    }
  }

  markUnavailable(name) {
    if (!this.unavailable.has(name)) {
      this.unavailable.add(name);
      this.errors += 1;
    }
  }

  // Play a named effect. opts.rate and opts.volume let callers reuse a file with variation.
  play(name, opts = {}, isFallback = false) {
    if (!this.unlocked || typeof Audio === 'undefined') return false;
    const gain = this.soundGain;
    if (gain <= 0) return false;
    const file = SOUND_FILES[name];
    if (!file || this.unavailable.has(name)) {
      if (name !== FALLBACK_SOUND) {
        this.fallbackPlays += 1;
        return this.play(FALLBACK_SOUND, opts, true);
      }
      return false;
    }
    try {
      let pool = this.voices.get(name);
      if (!pool) {
        pool = [];
        this.voices.set(name, pool);
      }
      // Reuse a finished voice; only add voices (up to the pool size) while others are still playing.
      let voice = pool.find((item) => item.paused || item.ended);
      if (!voice && pool.length < VOICE_POOL_SIZE) {
        voice = this.makeVoice(name);
        if (voice) pool.push(voice);
      }
      if (!voice && pool.length) {
        const index = (this.cursors.get(name) || 0) % pool.length;
        this.cursors.set(name, index + 1);
        voice = pool[index];
      }
      if (!voice) {
        if (name !== FALLBACK_SOUND) {
          this.fallbackPlays += 1;
          return this.play(FALLBACK_SOUND, opts, true);
        }
        return false;
      }
      const trim = opts.volume ?? 1;
      const volume = Math.max(0, Math.min(1, gain * trim));
      voice.volume = volume;
      voice.playbackRate = Math.max(0.5, Math.min(2, opts.rate ?? 1));
      try {
        if (voice.currentTime > 0) voice.currentTime = 0;
      } catch {
        // Some browsers refuse currentTime before metadata loads; the play call still works.
      }
      const played = voice.play();
      if (played && typeof played.catch === 'function') {
        played.catch((err) => this.handlePlayError(name, err, opts));
      }
      if (!isFallback) {
        this.played[name] = (this.played[name] || 0) + 1;
        this.lastPlayed = { name, at: Date.now() };
      }
      this.lastVoiceVolume = Number(volume.toFixed(2));
      return true;
    } catch {
      this.markUnavailable(name);
      if (name !== FALLBACK_SOUND) {
        this.fallbackPlays += 1;
        return this.play(FALLBACK_SOUND, opts, true);
      }
      return false;
    }
  }

  handlePlayError(name, err, opts) {
    const errorName = err && err.name;
    if (errorName === 'NotAllowedError' || errorName === 'AbortError') return;
    this.markUnavailable(name);
    if (name !== FALLBACK_SOUND) {
      this.fallbackPlays += 1;
      this.play(FALLBACK_SOUND, opts, true);
    }
  }

  peck(frenzy = 0) {
    this.play('peck', { rate: 0.96 + Math.min(10, frenzy) * 0.025 + Math.random() * 0.05, volume: 0.9 });
  }

  click() {
    this.play('click', { volume: 0.8 });
  }

  buy() {
    this.play('buy');
  }

  error() {
    this.play('click', { rate: 0.65, volume: 0.7 });
  }

  achievement() {
    this.play('achievement');
  }

  evolution() {
    this.play('evolution');
  }

  eventAlert(tone = 'good') {
    this.play('event', { rate: tone === 'bad' ? 0.82 : 1, volume: tone === 'bad' ? 0.85 : 1 });
  }

  golden() {
    this.play('golden');
  }

  truckTap(combo = 0) {
    this.play('peck', { rate: 0.86 + (combo % 6) * 0.06, volume: 0.7 });
  }

  gullShoo() {
    this.play('click', { rate: 1.6, volume: 0.9 });
  }

  win() {
    this.play('win');
  }

  lose() {
    this.play('lose');
  }

  migrate() {
    this.play('migrate');
  }

  ding() {
    this.play('golden', { rate: 1.12, volume: 0.8 });
  }

  // Debug-only summary used by automated live checks. Not linked from the UI.
  getStatus() {
    const files = { music: MUSIC_FILE, ...SOUND_FILES };
    return {
      unlocked: this.unlocked,
      musicStarted: !!(this.music && !this.music.paused && this.music.currentTime > 0),
      musicPaused: !this.music || this.music.paused,
      musicCurrentTime: this.music ? Number(this.music.currentTime.toFixed(2)) : 0,
      musicLoop: !!(this.music && this.music.loop),
      musicVolume: this.music ? Number(this.music.volume.toFixed(2)) : 0,
      musicGain: this.musicGain,
      soundGain: this.soundGain,
      lastVoiceVolume: this.lastVoiceVolume,
      played: { ...this.played },
      lastPlayed: this.lastPlayed ? { ...this.lastPlayed } : null,
      fallbackPlays: this.fallbackPlays,
      unavailable: [...this.unavailable],
      errors: this.errors,
      musicFailed: this.musicFailed,
      files,
    };
  }
}
