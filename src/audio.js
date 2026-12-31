// Tiny synthesized sound engine. No audio files, no network: just WebAudio blips.

export class SoundEngine {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
    this.master = null;
    this.failed = false;
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    if (this.enabled) this.unlock();
  }

  unlock() {
    if (this.failed) return null;
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) {
          this.failed = true;
          return null;
        }
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ctx.destination);
      } catch {
        this.failed = true;
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, duration = 0.08, opts = {}) {
    if (!this.enabled) return;
    const ctx = this.unlock();
    if (!ctx) return;
    const when = opts.when || 0;
    const type = opts.type || 'square';
    const vol = opts.volume ?? 0.05;
    const slideTo = opts.slideTo || null;
    const t0 = ctx.currentTime + when;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freq), t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + duration);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.04);
    } catch {
      // Sound is a nice-to-have; never let it break gameplay.
    }
  }

  sequence(notes, opts = {}) {
    if (!this.enabled) return;
    const gap = opts.gap ?? 0.08;
    const type = opts.type || 'square';
    const volume = opts.volume ?? 0.05;
    notes.forEach((note, i) => {
      const [freq, dur] = Array.isArray(note) ? note : [note, gap * 1.3];
      this.tone(freq, dur, { type, volume, when: i * gap });
    });
  }

  peck(frenzy = 0) {
    const base = 330 + Math.min(10, frenzy) * 16 + Math.random() * 35;
    this.tone(base, 0.055, { type: 'square', volume: 0.045, slideTo: base * 0.55 });
    this.tone(110, 0.045, { type: 'triangle', volume: 0.045, when: 0.01, slideTo: 70 });
  }

  click() {
    this.tone(520, 0.035, { type: 'triangle', volume: 0.035, slideTo: 380 });
  }

  buy() {
    this.tone(560, 0.07, { type: 'triangle', volume: 0.055 });
    this.tone(840, 0.1, { type: 'triangle', volume: 0.055, when: 0.07 });
  }

  error() {
    this.tone(150, 0.11, { type: 'sawtooth', volume: 0.035, slideTo: 105 });
  }

  achievement() {
    this.sequence([660, 880, 1100, 1320], { gap: 0.075, type: 'triangle', volume: 0.055 });
  }

  evolution() {
    const notes = [
      [523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.18],
      [988, 0.1], [1047, 0.1], [1319, 0.3],
    ];
    this.sequence(notes, { gap: 0.11, type: 'square', volume: 0.048 });
    this.sequence([[262, 0.3], [330, 0.3], [523, 0.5]], { gap: 0.22, type: 'triangle', volume: 0.055 });
  }

  eventAlert(tone = 'good') {
    if (tone === 'bad') {
      this.tone(190, 0.14, { type: 'sawtooth', volume: 0.045, slideTo: 120 });
      this.tone(150, 0.18, { type: 'sawtooth', volume: 0.04, when: 0.14, slideTo: 95 });
    } else if (tone === 'gold') {
      this.sequence([988, 1319, 1568], { gap: 0.07, type: 'triangle', volume: 0.05 });
    } else {
      this.sequence([784, 1047], { gap: 0.09, type: 'triangle', volume: 0.05 });
    }
  }

  golden() {
    this.sequence([1047, 1319, 1568, 2093], { gap: 0.06, type: 'triangle', volume: 0.05 });
  }

  truckTap(combo = 0) {
    const base = 420 + (combo % 8) * 35 + Math.random() * 25;
    this.tone(base, 0.045, { type: 'square', volume: 0.04, slideTo: base * 1.35 });
  }

  gullShoo() {
    this.tone(720, 0.08, { type: 'sawtooth', volume: 0.035, slideTo: 260 });
    this.tone(900, 0.06, { type: 'square', volume: 0.025, when: 0.03, slideTo: 500 });
  }

  win() {
    this.sequence([523, 659, 784, 1047, 1319], { gap: 0.085, type: 'triangle', volume: 0.055 });
  }

  lose() {
    this.sequence([[392, 0.13], [330, 0.13], [262, 0.24]], { gap: 0.13, type: 'triangle', volume: 0.05 });
  }

  migrate() {
    this.sequence([392, 523, 659, 784, 1047, 1319, 1568], { gap: 0.085, type: 'triangle', volume: 0.052 });
    this.tone(196, 0.55, { type: 'sine', volume: 0.06, slideTo: 784 });
  }

  ding() {
    this.sequence([880, 1175], { gap: 0.07, type: 'triangle', volume: 0.045 });
  }
}
