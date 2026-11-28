import type { BattleEffectElement } from '../types/game';

// Lightweight retro 8-bit Web Audio API sound effects (no external audio files)

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.06,
    delay = 0
  ) {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Ignore Web Audio errors in restricted browser environments
    }
  }

  select() {
    this.playTone(587.33, 0.06, 'square', 0.04);
    this.playTone(783.99, 0.07, 'square', 0.04, 0.045);
  }

  eggWobble() {
    this.playTone(330, 0.05, 'triangle', 0.07, 0);
    this.playTone(392, 0.06, 'triangle', 0.07, 0.06);
  }

  hatch() {
    this.playTone(523.25, 0.08, 'square', 0.055, 0);
    this.playTone(659.25, 0.08, 'square', 0.055, 0.08);
    this.playTone(783.99, 0.09, 'square', 0.055, 0.16);
    this.playTone(1046.5, 0.24, 'square', 0.06, 0.25);
  }

  feed() {
    this.playTone(392, 0.07, 'triangle', 0.08, 0);
    this.playTone(523.25, 0.07, 'triangle', 0.08, 0.08);
    this.playTone(659.25, 0.1, 'triangle', 0.08, 0.16);
  }

  pet() {
    this.playTone(659.25, 0.06, 'triangle', 0.08, 0);
    this.playTone(880, 0.08, 'triangle', 0.08, 0.06);
    this.playTone(1046.5, 0.1, 'triangle', 0.07, 0.12);
  }

  wash() {
    this.playTone(587.33, 0.05, 'sine', 0.07, 0);
    this.playTone(783.99, 0.06, 'sine', 0.07, 0.06);
    this.playTone(987.77, 0.09, 'sine', 0.07, 0.12);
  }

  cure() {
    this.playTone(440, 0.07, 'triangle', 0.07, 0);
    this.playTone(554.37, 0.07, 'triangle', 0.07, 0.07);
    this.playTone(659.25, 0.08, 'triangle', 0.07, 0.14);
    this.playTone(880, 0.16, 'triangle', 0.07, 0.22);
  }

  playStart() {
    this.playTone(523.25, 0.06, 'square', 0.045, 0);
    this.playTone(659.25, 0.07, 'square', 0.045, 0.06);
    this.playTone(783.99, 0.08, 'square', 0.045, 0.12);
  }

  trainStart() {
    this.playTone(440, 0.06, 'square', 0.045, 0);
    this.playTone(554.37, 0.08, 'square', 0.045, 0.06);
  }

  trainDone() {
    this.playTone(523.25, 0.08, 'square', 0.05, 0);
    this.playTone(659.25, 0.08, 'square', 0.05, 0.08);
    this.playTone(783.99, 0.1, 'square', 0.05, 0.16);
    this.playTone(1046.5, 0.18, 'square', 0.05, 0.25);
  }

  growthUp() {
    this.playTone(523.25, 0.09, 'square', 0.055, 0);
    this.playTone(659.25, 0.09, 'square', 0.055, 0.09);
    this.playTone(783.99, 0.09, 'square', 0.055, 0.18);
    this.playTone(1046.5, 0.12, 'square', 0.055, 0.27);
    this.playTone(1318.5, 0.26, 'square', 0.06, 0.39);
  }

  rest() {
    this.playTone(392, 0.12, 'triangle', 0.07, 0);
    this.playTone(329.63, 0.16, 'triangle', 0.07, 0.11);
  }

  reveal(rank: number) {
    if (rank === 1) {
      this.playTone(523.25, 0.1, 'square', 0.055, 0);
      this.playTone(659.25, 0.1, 'square', 0.055, 0.1);
      this.playTone(783.99, 0.1, 'square', 0.055, 0.2);
      this.playTone(1046.5, 0.3, 'square', 0.06, 0.3);
    } else {
      const base = 360 + (6 - rank) * 65;
      this.playTone(base, 0.12, 'square', 0.045, 0);
    }
  }

  tournamentStart() {
    this.playTone(392, 0.1, 'square', 0.05, 0);
    this.playTone(493.88, 0.1, 'square', 0.05, 0.1);
    this.playTone(587.33, 0.1, 'square', 0.05, 0.2);
    this.playTone(783.99, 0.22, 'square', 0.055, 0.3);
  }

  battleAttack() {
    this.playTone(330, 0.05, 'square', 0.055, 0);
    this.playTone(220, 0.07, 'sawtooth', 0.06, 0.05);
    this.playTone(145, 0.1, 'square', 0.065, 0.1);
  }

  battleSkill(element: BattleEffectElement) {
    if (element === 'fire') {
      this.playTone(240, 0.07, 'sawtooth', 0.06, 0);
      this.playTone(360, 0.08, 'sawtooth', 0.065, 0.06);
      this.playTone(520, 0.11, 'sawtooth', 0.06, 0.12);
      this.playTone(290, 0.16, 'square', 0.055, 0.2);
    } else if (element === 'water') {
      this.playTone(440, 0.06, 'sine', 0.08, 0);
      this.playTone(587.33, 0.06, 'sine', 0.08, 0.06);
      this.playTone(783.99, 0.08, 'sine', 0.08, 0.12);
      this.playTone(659.25, 0.12, 'triangle', 0.075, 0.19);
    } else if (element === 'grass') {
      this.playTone(523.25, 0.06, 'triangle', 0.075, 0);
      this.playTone(659.25, 0.06, 'triangle', 0.075, 0.06);
      this.playTone(783.99, 0.07, 'triangle', 0.075, 0.12);
      this.playTone(987.77, 0.12, 'triangle', 0.07, 0.18);
    } else if (element === 'thunder') {
      this.playTone(1180, 0.04, 'square', 0.055, 0);
      this.playTone(760, 0.05, 'sawtooth', 0.06, 0.045);
      this.playTone(1360, 0.05, 'square', 0.055, 0.09);
      this.playTone(480, 0.14, 'sawtooth', 0.065, 0.14);
    } else if (element === 'earth') {
      this.playTone(165, 0.09, 'sawtooth', 0.07, 0);
      this.playTone(130, 0.11, 'square', 0.07, 0.08);
      this.playTone(110, 0.18, 'triangle', 0.085, 0.17);
    } else {
      this.playTone(587.33, 0.06, 'square', 0.05, 0);
      this.playTone(783.99, 0.06, 'square', 0.05, 0.06);
      this.playTone(1046.5, 0.12, 'triangle', 0.065, 0.12);
    }
  }

  battleCheer() {
    this.playTone(523.25, 0.08, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.08, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.09, 'triangle', 0.08, 0.16);
    this.playTone(1046.5, 0.18, 'sine', 0.085, 0.24);
  }

  battleDamage(isGreat: boolean) {
    if (isGreat) {
      this.playTone(320, 0.06, 'square', 0.065, 0);
      this.playTone(210, 0.08, 'sawtooth', 0.07, 0.05);
      this.playTone(640, 0.11, 'square', 0.055, 0.11);
    } else {
      this.playTone(210, 0.07, 'square', 0.06, 0);
      this.playTone(140, 0.09, 'triangle', 0.07, 0.05);
    }
  }

  battleEndure() {
    this.playTone(440, 0.08, 'square', 0.055, 0);
    this.playTone(587.33, 0.08, 'square', 0.055, 0.08);
    this.playTone(880, 0.2, 'square', 0.06, 0.16);
  }
}

export const retroSfx = new RetroSoundEngine();
