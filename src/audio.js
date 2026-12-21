// Procedural Web Audio API synthesizer for NEON RUSH
// Unlocks safely after the first user interaction.

export class SoundEngine {
  constructor(settings) {
    this.settings = { ...settings };
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.initialized = false;
    this.isUnlocked = false;

    // Continuous nodes
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;

    this.nitroNoiseGain = null;
    this.nitroFilter = null;

    this.ambientGain = null;
    this.ambientOscs = [];
    this.pulseTimer = null;
    this.pulseStep = 0;

    this.racingActive = false;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.isUnlocked = true;
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      this.setupEngineNodes();
      this.setupNitroNodes();
      this.setupAmbientBed();

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      this.initialized = true;
      this.isUnlocked = true;
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  updateSettings(settings) {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume, now, 0.04);
  }

  createNoiseBuffer(duration = 2.0) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setupEngineNodes() {
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 320;
    this.engineFilter.Q.value = 3.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 65;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 130;

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.4;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(osc2Gain);
    osc2Gain.connect(this.engineFilter);

    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  setupNitroNodes() {
    const noiseBuffer = this.createNoiseBuffer(2.0);
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.value = 950;
    this.nitroFilter.Q.value = 0.9;

    this.nitroNoiseGain = this.ctx.createGain();
    this.nitroNoiseGain.gain.value = 0.0;

    noiseSrc.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroNoiseGain);
    this.nitroNoiseGain.connect(this.sfxGain);
    noiseSrc.start();
  }

  setupAmbientBed() {
    // Deep cyberpunk drone + subtle bass pulse
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.16;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;
    lp.Q.value = 2.0;

    const freqs = [55, 82.41, 110.2]; // A1, E2, A2 subtle detune
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.12 : 0.08;
      osc.connect(g);
      g.connect(lp);
      osc.start();
      this.ambientOscs.push(osc);
    });

    lp.connect(this.ambientGain);
    this.ambientGain.connect(this.musicGain);

    // Subtle synthwave bassline pulse
    const bassNotes = [55, 55, 65.41, 55, 49, 49, 61.74, 55]; // A1, C2, G1, B1
    this.pulseTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (this.settings.muted || this.settings.musicVolume <= 0.01) return;

      const freq = bassNotes[this.pulseStep % bassNotes.length];
      this.pulseStep++;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(this.racingActive ? freq : freq * 0.5, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.racingActive ? 680 : 280, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.19);

      const peak = this.racingActive ? 0.14 : 0.06;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }, 235);
  }

  setRacingState(active) {
    this.racingActive = active;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      this.nitroNoiseGain.gain.setTargetAtTime(0, now, 0.08);
      this.ambientGain.gain.setTargetAtTime(0.14, now, 0.2);
    } else {
      this.ambientGain.gain.setTargetAtTime(0.19, now, 0.2);
    }
  }

  updateDriving(speedNorm, isNitro, paused) {
    if (!this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (!this.racingActive || paused) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.nitroNoiseGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const clamped = Math.max(0, Math.min(1.8, speedNorm));
    const baseFreq = 58 + clamped * 112 + (isNitro ? 36 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(280 + clamped * 760 + (isNitro ? 600 : 0), now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.055 + Math.min(0.06, clamped * 0.045), now, 0.06);

    const nitroLevel = isNitro ? 0.16 : 0.0;
    this.nitroNoiseGain.gain.setTargetAtTime(nitroLevel, now, 0.05);
    this.nitroFilter.frequency.setTargetAtTime(isNitro ? 1400 + Math.sin(now * 16) * 280 : 700, now, 0.06);
  }

  playCoin(combo = 1) {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const pitchBoost = Math.min(1.6, 1 + (combo - 1) * 0.06);
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880 * pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(1320 * pitchBoost, now + 0.08);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1760 * pitchBoost, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.2);
    osc2.stop(now + 0.2);
  }

  playPowerup(kind) {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes =
      kind === 'shield' ? [440, 554.37, 659.25, 880] :
      kind === 'magnet' ? [523.25, 659.25, 783.99, 1046.5] :
      [392, 523.25, 659.25, 784];

    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.048;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  playNitroBurst() {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.25);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  playNearMiss() {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const noiseBuffer = this.createNoiseBuffer(0.3);
    const src = this.ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    filter.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.25);
  }

  playShieldBreak() {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    // Metallic shimmer + drop
    [1200, 920, 620, 310].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.03;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.22);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  playCollision() {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;

    // Low impact boom
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.52);

    // Metallic crunch burst
    const noiseBuffer = this.createNoiseBuffer(0.45);
    const src = this.ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.4);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.44);
  }

  playLevelUp() {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  playClick() {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.05);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playHover() {
    if (!this.isUnlocked || !this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    g.gain.setValueAtTime(0.03, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  dispose() {
    if (this.pulseTimer) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
