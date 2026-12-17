// 100% Procedural Web Audio API Sound Effects & Traditional Thai Pentatonic Music Synthesizer

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private volume = 0.55;
  private stepIndex = 0;

  // Thai pentatonic / Ranat-inspired scale (D4, E4, G4, A4, B4, D5, E5, G5)
  private readonly melodyNotes = [
    293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0,
    392.0, 440.0, 329.63, 293.66, 392.0, 440.0, 587.33, 440.0,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
    if (this.musicEnabled && this.musicTimer === null) {
      this.startMusic();
    }
  }

  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public startMusic() {
    if (!this.musicEnabled || this.musicTimer !== null) return;
    const playStep = () => {
      if (!this.musicEnabled) return;
      const ctx = this.ensureContext();
      if (ctx && this.masterGain && ctx.state === 'running') {
        const now = ctx.currentTime;
        const freq = this.melodyNotes[this.stepIndex % this.melodyNotes.length];
        this.stepIndex++;

        // Ranat Ek wooden xylophone / bronze chime timbre
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 0.45);
        overtone.stop(now + 0.45);

        // Soft Klong (drum) pulse every 4 beats
        if (this.stepIndex % 4 === 1) {
          const drumOsc = ctx.createOscillator();
          const drumGain = ctx.createGain();
          drumOsc.type = 'sine';
          drumOsc.frequency.setValueAtTime(110, now);
          drumOsc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
          drumGain.gain.setValueAtTime(0.055, now);
          drumGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          drumOsc.connect(drumGain);
          drumGain.connect(this.masterGain);
          drumOsc.start(now);
          drumOsc.stop(now + 0.2);
        }
      }
      this.musicTimer = window.setTimeout(playStep, 460);
    };
    this.musicTimer = window.setTimeout(playStep, 300);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    peakGain = 0.2,
    delay = 0,
  ) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep() {
    this.playTone(130, 65, 0.08, 'triangle', 0.1);
  }

  public playSlash() {
    this.playTone(460, 140, 0.16, 'sawtooth', 0.16);
    this.playTone(260, 90, 0.14, 'triangle', 0.14, 0.02);
  }

  public playSkillBlast() {
    this.playTone(220, 620, 0.18, 'sawtooth', 0.15);
    this.playTone(540, 110, 0.28, 'square', 0.14, 0.08);
  }

  public playEnemyHit() {
    this.playTone(180, 60, 0.19, 'sawtooth', 0.22);
  }

  public playBlock() {
    this.playTone(520, 380, 0.14, 'triangle', 0.18);
    this.playTone(760, 520, 0.12, 'sine', 0.14, 0.03);
  }

  public playCoinPickup() {
    this.playTone(880, 880, 0.09, 'sine', 0.18);
    this.playTone(1318.5, 1318.5, 0.18, 'sine', 0.18, 0.07);
  }

  public playHeal() {
    this.playTone(440, 587, 0.15, 'sine', 0.16);
    this.playTone(587, 880, 0.22, 'sine', 0.16, 0.1);
  }

  public playQuestComplete() {
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.18, 0);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.18, 0.11);
    this.playTone(783.99, 783.99, 0.16, 'triangle', 0.18, 0.22);
    this.playTone(1046.5, 1046.5, 0.3, 'sine', 0.2, 0.34);
  }

  public playLevelUp() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.18, 'triangle', 0.18, idx * 0.09);
    });
  }

  public playVictory() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.24, 'triangle', 0.2, idx * 0.11);
    });
  }

  public playDefeat() {
    const notes = [349.23, 311.13, 277.18, 220];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.28, 'sawtooth', 0.14, idx * 0.16);
    });
  }
}

export const soundEngine = new SoundEngine();
