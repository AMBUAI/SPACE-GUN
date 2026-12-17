import { GameSettings } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private masterVolume = 0.75;
  private musicVolume = 0.45;
  private sfxVolume = 0.85;

  // Gentle ambient deep-space pad nodes
  private ambienceGain: GainNode | null = null;
  private ambienceOscA: OscillatorNode | null = null;
  private ambienceOscB: OscillatorNode | null = null;
  private ambienceMuted = false;

  // Subtle filtered radio static bed during Commander wrist-comm briefings
  private radioBedSource: AudioBufferSourceNode | null = null;
  private radioBedGain: GainNode | null = null;

  private get effectiveSfxVolume(): number {
    if (!this.enabled) return 0;
    return Math.max(0, Math.min(1, this.masterVolume * this.sfxVolume));
  }

  private get effectiveMusicVolume(): number {
    if (!this.enabled) return 0;
    return Math.max(0, Math.min(1, this.masterVolume * this.musicVolume));
  }

  public configure(settings: GameSettings): void {
    this.enabled = settings.soundEnabled;
    this.masterVolume = Math.max(0, Math.min(1, settings.masterVolume ?? settings.soundVolume));
    this.musicVolume = Math.max(0, Math.min(1, settings.musicVolume ?? 0.45));
    this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume ?? 0.85));
    this.syncAmbienceVolume();
  }

  public setAmbienceMuted(muted: boolean): void {
    this.ambienceMuted = muted;
    this.syncAmbienceVolume();
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public ensureAmbience(): void {
    const musicGainVal = this.ambienceMuted ? 0 : this.effectiveMusicVolume * 0.055;
    if (musicGainVal <= 0.0005) {
      this.syncAmbienceVolume();
      return;
    }

    const ctx = this.getContext();
    if (!ctx) return;

    if (!this.ambienceGain || !this.ambienceOscA || !this.ambienceOscB) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(musicGainVal, ctx.currentTime + 1.2);

      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(55, ctx.currentTime);

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(82.41, ctx.currentTime);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start();
      oscB.start();

      this.ambienceGain = gain;
      this.ambienceOscA = oscA;
      this.ambienceOscB = oscB;
    } else {
      this.syncAmbienceVolume();
    }
  }

  private syncAmbienceVolume(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const target = this.ambienceMuted ? 0 : this.effectiveMusicVolume * 0.055;
    const now = this.ctx.currentTime;
    this.ambienceGain.gain.cancelScheduledValues(now);
    this.ambienceGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.15);
  }

  public playMenuHover(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.032);
    gain.gain.setValueAtTime(vol * 0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playMenuSelect(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.ensureAmbience();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.07);
    gain.gain.setValueAtTime(vol * 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playMenuBack(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.075);
    gain.gain.setValueAtTime(vol * 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playShoot(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);

    gain.gain.setValueAtTime(vol * 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playEmptyClick(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    gain.gain.setValueAtTime(vol * 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playPickup(kind: 'AMMO' | 'HEALTH' | 'OXYGEN'): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = kind === 'AMMO' ? 520 : kind === 'HEALTH' ? 620 : 700;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.14);

    gain.gain.setValueAtTime(vol * 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playEnemyHit(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
    gain.gain.setValueAtTime(vol * 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playBubblePop(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.07);
    gain.gain.setValueAtTime(vol * 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playPlayerHurt(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.19);
    gain.gain.setValueAtTime(vol * 0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playDeathSignalLost(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.85);
    gain.gain.setValueAtTime(vol * 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  public playBossTrigger(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(62, now + 0.65);
    gain.gain.setValueAtTime(vol * 0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  public playVictory(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    });
  }

  public playCinematicCue(tone: 'calm' | 'ominous' | 'triumph' = 'calm'): void {
    const vol = Math.max(this.effectiveSfxVolume, this.effectiveMusicVolume);
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (tone === 'ominous') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(78, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.9);
    } else if (tone === 'triumph') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(330, now + 0.75);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(196, now + 0.65);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.16, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.96);
  }

  public playDispatchChime(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  public playTrainingStageClear(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    [440, 587.33, 880].forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * 0.17, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    });
  }

  public playRadioSquelchOpen(urgent = false): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const freqs = urgent ? [980, 1280, 980] : [740, 1080];
    freqs.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    });
    this.playRadioStaticBurst(0.11, urgent ? 0.14 : 0.09);
  }

  public playRadioSquelchClose(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;
    [880, 520].forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    });
    this.playRadioStaticBurst(0.09, 0.08);
  }

  public playRadioStaticBurst(durationSec = 0.14, level = 0.09): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.65;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1650, ctx.currentTime);
    bandpass.Q.setValueAtTime(1.4, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(vol * level, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);

    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + durationSec + 0.01);
  }

  public startRadioStaticBed(): void {
    const vol = this.effectiveSfxVolume;
    if (vol <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.stopRadioStaticBed();

    const bufferSec = 1.5;
    const sampleCount = Math.floor(ctx.sampleRate * bufferSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, ctx.currentTime);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol * 0.018, ctx.currentTime + 0.25);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.radioBedSource = src;
    this.radioBedGain = gain;
  }

  public stopRadioStaticBed(): void {
    if (this.radioBedSource) {
      try {
        this.radioBedSource.stop();
        this.radioBedSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.radioBedSource = null;
    }
    if (this.radioBedGain) {
      try {
        this.radioBedGain.disconnect();
      } catch {
        // Ignore disconnect failure
      }
      this.radioBedGain = null;
    }
  }
}

export const soundEngine = new SoundEngine();
