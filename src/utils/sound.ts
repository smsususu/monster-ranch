import type { BattleEffectElement } from '../types/game';

// Procedural 8-bit chiptune Web Audio API engine (BGM + SFX, zero external files)

export type BgmTrack = 'none' | 'calm' | 'battle';

const MUTE_STORAGE_KEY = 'monster_ranch_kizuna_muted_v1';

export function loadSavedMutePreference(fallback = false): boolean {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(MUTE_STORAGE_KEY);
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // Ignore restricted storage environments
  }
  return fallback;
}

export function saveMutePreference(muted: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore restricted storage environments
  }
}

// MIDI note number to frequency (Hz)
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface BgmStep {
  lead?: number; // MIDI note
  leadLen?: number; // in steps
  bass?: number; // MIDI note
  arp?: number; // subtle chord chime MIDI note
  hat?: boolean; // light noise percussion
}

interface BgmTrackData {
  stepSec: number; // duration of one 16th/8th step
  steps: BgmStep[];
}

// Track 1: Calm pastoral chiptune loop (Title / Customize / Ranch / Walk) — ~104 BPM, gentle C-major
const CALM_BGM: BgmTrackData = {
  stepSec: 0.285, // gentle 8th-note pace
  steps: [
    // Bar 1: C major (cozy sunny motif)
    { lead: 72, leadLen: 1.4, bass: 48, arp: 64 },
    { lead: 76, leadLen: 0.9 },
    { lead: 79, leadLen: 1.8, bass: 55, arp: 67 },
    {},
    { lead: 76, leadLen: 0.9, bass: 52, arp: 64 },
    { lead: 74, leadLen: 0.9 },
    { lead: 72, leadLen: 1.7, bass: 55 },
    {},
    // Bar 2: F major
    { lead: 77, leadLen: 1.4, bass: 53, arp: 69 },
    { lead: 76, leadLen: 0.9 },
    { lead: 74, leadLen: 1.6, bass: 57, arp: 65 },
    {},
    { lead: 72, leadLen: 1.4, bass: 53 },
    {},
    { lead: 69, leadLen: 1.6, bass: 57, arp: 65 },
    {},
    // Bar 3: Dm7 -> G7
    { lead: 74, leadLen: 1.4, bass: 50, arp: 65 },
    { lead: 76, leadLen: 0.9 },
    { lead: 77, leadLen: 1.4, bass: 57, arp: 69 },
    { lead: 74, leadLen: 0.9 },
    { lead: 79, leadLen: 1.7, bass: 55, arp: 71 },
    {},
    { lead: 76, leadLen: 1.2, bass: 50 },
    { lead: 74, leadLen: 0.9 },
    // Bar 4: C -> G turnaround
    { lead: 72, leadLen: 2.2, bass: 48, arp: 64 },
    {},
    { bass: 55, arp: 67 },
    { lead: 67, leadLen: 0.9 },
    { lead: 72, leadLen: 1.4, bass: 52, arp: 64 },
    { lead: 74, leadLen: 0.9 },
    { lead: 76, leadLen: 1.4, bass: 55 },
    {},
    // Bar 5: Am7 -> Em
    { lead: 81, leadLen: 1.4, bass: 57, arp: 72 },
    { lead: 79, leadLen: 0.9 },
    { lead: 76, leadLen: 1.6, bass: 52, arp: 67 },
    {},
    { lead: 79, leadLen: 1.4, bass: 52, arp: 71 },
    { lead: 76, leadLen: 0.9 },
    { lead: 74, leadLen: 1.6, bass: 55 },
    {},
    // Bar 6: F -> C
    { lead: 72, leadLen: 1.4, bass: 53, arp: 69 },
    { lead: 74, leadLen: 0.9 },
    { lead: 76, leadLen: 1.6, bass: 57, arp: 65 },
    {},
    { lead: 79, leadLen: 1.4, bass: 48, arp: 64 },
    { lead: 76, leadLen: 0.9 },
    { lead: 72, leadLen: 1.6, bass: 55 },
    {},
    // Bar 7: Dm7 -> G7 gentle lift
    { lead: 74, leadLen: 1.4, bass: 50, arp: 65 },
    { lead: 77, leadLen: 0.9 },
    { lead: 76, leadLen: 1.4, bass: 53, arp: 69 },
    { lead: 74, leadLen: 0.9 },
    { lead: 72, leadLen: 1.4, bass: 55, arp: 71 },
    { lead: 74, leadLen: 0.9 },
    { lead: 71, leadLen: 1.4, bass: 50 },
    {},
    // Bar 8: C cozy resolution
    { lead: 72, leadLen: 2.6, bass: 48, arp: 64 },
    {},
    { bass: 52, arp: 67 },
    {},
    { bass: 55, arp: 72 },
    {},
    { lead: 67, leadLen: 1.0, bass: 55 },
    {},
  ],
};

// Track 2: Upbeat tense battle arena chiptune loop — ~148 BPM, D-minor heroic drive
const BATTLE_BGM: BgmTrackData = {
  stepSec: 0.195, // snappy driving 8th-note pace
  steps: [
    // Bar 1: Dm driving motif
    { lead: 74, leadLen: 0.9, bass: 50, hat: true },
    { lead: 74, leadLen: 0.8, bass: 50 },
    { lead: 77, leadLen: 1.0, bass: 57, hat: true },
    { lead: 76, leadLen: 0.8, bass: 50 },
    { lead: 74, leadLen: 0.9, bass: 53, hat: true },
    { lead: 72, leadLen: 0.9, bass: 50 },
    { lead: 74, leadLen: 1.4, bass: 57, hat: true },
    { bass: 55 },
    // Bar 2: Bb -> C tension
    { lead: 77, leadLen: 0.9, bass: 46, hat: true },
    { lead: 77, leadLen: 0.8, bass: 46 },
    { lead: 81, leadLen: 1.0, bass: 53, hat: true },
    { lead: 79, leadLen: 0.8, bass: 46 },
    { lead: 76, leadLen: 0.9, bass: 48, hat: true },
    { lead: 79, leadLen: 0.9, bass: 48 },
    { lead: 81, leadLen: 1.4, bass: 55, hat: true },
    { bass: 52 },
    // Bar 3: Dm high push
    { lead: 86, leadLen: 1.1, bass: 50, hat: true },
    { bass: 50 },
    { lead: 84, leadLen: 0.9, bass: 57, hat: true },
    { lead: 81, leadLen: 0.9, bass: 50 },
    { lead: 79, leadLen: 1.0, bass: 53, hat: true },
    { lead: 77, leadLen: 0.9, bass: 50 },
    { lead: 76, leadLen: 1.3, bass: 57, hat: true },
    { lead: 74, leadLen: 0.8, bass: 53 },
    // Bar 4: A7 turnaround
    { lead: 76, leadLen: 1.0, bass: 45, hat: true },
    { lead: 79, leadLen: 0.9, bass: 45 },
    { lead: 81, leadLen: 1.2, bass: 52, hat: true },
    { bass: 45 },
    { lead: 79, leadLen: 0.9, bass: 45, hat: true },
    { lead: 76, leadLen: 0.9, bass: 52 },
    { lead: 73, leadLen: 1.3, bass: 49, hat: true },
    { bass: 45 },
    // Bar 5: F major heroic lift
    { lead: 77, leadLen: 1.1, bass: 53, arp: 69, hat: true },
    { bass: 53 },
    { lead: 79, leadLen: 0.9, bass: 60, hat: true },
    { lead: 81, leadLen: 0.9, bass: 53 },
    { lead: 84, leadLen: 1.1, bass: 55, arp: 72, hat: true },
    { lead: 81, leadLen: 0.9, bass: 55 },
    { lead: 79, leadLen: 1.3, bass: 62, hat: true },
    { bass: 55 },
    // Bar 6: Gm -> A7
    { lead: 82, leadLen: 1.1, bass: 55, arp: 70, hat: true },
    { bass: 55 },
    { lead: 81, leadLen: 0.9, bass: 62, hat: true },
    { lead: 79, leadLen: 0.9, bass: 55 },
    { lead: 81, leadLen: 1.0, bass: 57, arp: 73, hat: true },
    { lead: 79, leadLen: 0.9, bass: 57 },
    { lead: 76, leadLen: 1.3, bass: 52, hat: true },
    { bass: 57 },
    // Bar 7: Bb -> C climb
    { lead: 77, leadLen: 0.9, bass: 46, hat: true },
    { lead: 79, leadLen: 0.9, bass: 46 },
    { lead: 81, leadLen: 0.9, bass: 53, hat: true },
    { lead: 82, leadLen: 0.9, bass: 46 },
    { lead: 84, leadLen: 1.0, bass: 48, hat: true },
    { lead: 81, leadLen: 0.9, bass: 48 },
    { lead: 79, leadLen: 1.2, bass: 55, hat: true },
    { lead: 76, leadLen: 0.8, bass: 52 },
    // Bar 8: Dm -> A7 loop back
    { lead: 74, leadLen: 1.5, bass: 50, hat: true },
    { bass: 50 },
    { lead: 77, leadLen: 0.9, bass: 57, hat: true },
    { lead: 76, leadLen: 0.9, bass: 50 },
    { lead: 73, leadLen: 1.1, bass: 45, hat: true },
    { bass: 45 },
    { lead: 76, leadLen: 0.9, bass: 52, hat: true },
    { lead: 73, leadLen: 0.8, bass: 49 },
  ],
};

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private _muted = false;
  private unlocked = false;
  private hiddenPaused = false;

  private desiredTrack: BgmTrack = 'none';
  private activeTrack: BgmTrack = 'none';
  private bgmTimerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;

  get muted(): boolean {
    return this._muted;
  }

  set muted(val: boolean) {
    this.setMuted(val);
  }

  public setMuted(val: boolean): void {
    this._muted = val;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(val ? 0 : 1, now, 0.015);
    }
    if (val) {
      this.stopBgmScheduler();
    } else if (this.unlocked && !this.hiddenPaused && this.desiredTrack !== 'none') {
      this.startBgmScheduler(this.desiredTrack);
    }
  }

  public unlock(): void {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this._muted && !this.hiddenPaused && this.desiredTrack !== 'none') {
      this.startBgmScheduler(this.desiredTrack);
    }
  }

  public setVisibilityPaused(paused: boolean): void {
    this.hiddenPaused = paused;
    if (paused) {
      this.stopBgmScheduler();
    } else if (this.unlocked && !this._muted && this.desiredTrack !== 'none') {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.startBgmScheduler(this.desiredTrack);
    }
  }

  public setBgmTrack(track: BgmTrack): void {
    this.desiredTrack = track;
    if (track === 'none' || this._muted || this.hiddenPaused || !this.unlocked) {
      if (track === 'none') {
        this.stopBgmScheduler();
        this.activeTrack = 'none';
      }
      return;
    }
    if (this.activeTrack === track && this.bgmTimerId !== null) return;
    this.startBgmScheduler(track);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this._muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = 0.16; // gentle, non-fatiguing background volume
        this.bgmGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.9;
        this.sfxGain.connect(this.masterGain);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getSfxContext(): AudioContext | null {
    if (this._muted) return null;
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // If BGM was queued awaiting first user gesture, kick it off smoothly
    if (
      !this.hiddenPaused &&
      this.desiredTrack !== 'none' &&
      (this.bgmTimerId === null || this.activeTrack !== this.desiredTrack)
    ) {
      this.startBgmScheduler(this.desiredTrack);
    }
    return ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private startBgmScheduler(track: BgmTrack): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain || track === 'none') return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.stopBgmScheduler();
    this.activeTrack = track;
    this.stepIndex = 0;
    this.nextStepTime = ctx.currentTime + 0.08;

    const now = ctx.currentTime;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setValueAtTime(0.01, now);
    this.bgmGain.gain.linearRampToValueAtTime(track === 'battle' ? 0.17 : 0.15, now + 0.35);

    this.bgmTimerId = window.setInterval(() => this.scheduleBgmLookahead(), 85);
    this.scheduleBgmLookahead();
  }

  private stopBgmScheduler(): void {
    if (this.bgmTimerId !== null) {
      window.clearInterval(this.bgmTimerId);
      this.bgmTimerId = null;
    }
    this.activeTrack = 'none';
  }

  private scheduleBgmLookahead(): void {
    if (this._muted || this.hiddenPaused || !this.ctx || !this.bgmGain) return;
    if (this.activeTrack === 'none') return;

    const data = this.activeTrack === 'battle' ? BATTLE_BGM : CALM_BGM;
    const lookaheadSec = 0.2;
    const now = this.ctx.currentTime;
    if (this.nextStepTime < now - 0.5) {
      this.nextStepTime = now + 0.04;
    }

    while (this.nextStepTime < now + lookaheadSec) {
      const step = data.steps[this.stepIndex % data.steps.length];
      this.playBgmStep(this.ctx, this.bgmGain, step, this.nextStepTime, data.stepSec, this.activeTrack);
      this.nextStepTime += data.stepSec;
      this.stepIndex = (this.stepIndex + 1) % data.steps.length;
    }
  }

  private playBgmStep(
    ctx: AudioContext,
    dest: AudioNode,
    step: BgmStep,
    time: number,
    stepSec: number,
    track: BgmTrack
  ): void {
    try {
      const isBattle = track === 'battle';

      // Lead voice
      if (step.lead !== undefined) {
        const dur = stepSec * (step.leadLen ?? 0.9);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isBattle ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(step.lead), time);

        const peak = isBattle ? 0.18 : 0.26;
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(peak, time + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, time + Math.max(0.05, dur));

        osc.connect(gain);
        gain.connect(dest);
        osc.start(time);
        osc.stop(time + dur + 0.02);
      }

      // Warm bass voice
      if (step.bass !== undefined) {
        const dur = stepSec * (isBattle ? 0.85 : 1.75);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(step.bass), time);

        const peak = isBattle ? 0.28 : 0.24;
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(peak, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(time);
        osc.stop(time + dur + 0.02);
      }

      // Soft chord chime / arpeggio
      if (step.arp !== undefined) {
        const dur = stepSec * 0.75;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToFreq(step.arp), time);

        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(0.11, time + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(time);
        osc.stop(time + dur + 0.02);
      }

      // Crisp short hi-hat tick for battle drive
      if (step.hat) {
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(6500, time);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.06, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.032);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        src.start(time);
        src.stop(time + 0.04);
      }
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  private duckBgm(durationSec: number): void {
    if (!this.ctx || !this.bgmGain || this._muted) return;
    try {
      const now = this.ctx.currentTime;
      const targetVol = this.activeTrack === 'battle' ? 0.17 : 0.15;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(0.03, now, 0.03);
      this.bgmGain.gain.setTargetAtTime(targetVol, now + durationSec, 0.18);
    } catch {
      // Ignore
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.06,
    delay = 0,
    endFreq?: number
  ) {
    try {
      const ctx = this.getSfxContext();
      if (!ctx || !this.sfxGain) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.015);
    } catch {
      // Ignore Web Audio errors in restricted browser environments
    }
  }

  private playNoise(
    duration: number,
    filterType: BiquadFilterType,
    filterFreq: number,
    volume = 0.07,
    delay = 0,
    endFilterFreq?: number
  ) {
    try {
      const ctx = this.getSfxContext();
      if (!ctx || !this.sfxGain) return;
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      if (endFilterFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFilterFreq), now + duration);
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch {
      // Ignore
    }
  }

  // --- 1. UI Tap Sound ---
  select() {
    this.playTone(620, 0.045, 'square', 0.045, 0);
    this.playTone(840, 0.055, 'square', 0.04, 0.035);
  }

  eggWobble() {
    this.playTone(330, 0.05, 'triangle', 0.07, 0);
    this.playTone(392, 0.06, 'triangle', 0.07, 0.06);
  }

  // --- 4d. Hatch / Partner Birth Jingle ---
  hatch() {
    this.duckBgm(0.55);
    this.playTone(523.25, 0.07, 'square', 0.055, 0);
    this.playTone(659.25, 0.07, 'square', 0.055, 0.07);
    this.playTone(783.99, 0.08, 'square', 0.055, 0.14);
    this.playTone(1046.5, 0.1, 'square', 0.06, 0.22);
    this.playTone(1318.5, 0.26, 'triangle', 0.08, 0.31);
  }

  // --- 2. Care SFX ---
  // ごはん（もぐもぐ咀嚼音）
  feed() {
    this.playTone(260, 0.055, 'triangle', 0.085, 0, 180);
    this.playTone(310, 0.055, 'triangle', 0.085, 0.09, 210);
    this.playTone(280, 0.055, 'triangle', 0.085, 0.18, 195);
    this.playTone(587.33, 0.08, 'triangle', 0.065, 0.27, 740);
  }

  // なでなで
  pet() {
    this.playTone(659.25, 0.06, 'triangle', 0.08, 0);
    this.playTone(880, 0.08, 'triangle', 0.08, 0.06);
    this.playTone(1046.5, 0.1, 'triangle', 0.07, 0.12);
  }

  // おふろ（水の音：しぶき＋泡）
  wash() {
    this.playNoise(0.14, 'bandpass', 1800, 0.065, 0, 3400);
    this.playTone(520, 0.06, 'sine', 0.07, 0.03, 860);
    this.playTone(680, 0.06, 'sine', 0.07, 0.11, 1080);
    this.playTone(820, 0.09, 'sine', 0.065, 0.19, 1280);
  }

  // ちりょう
  cure() {
    this.playTone(440, 0.07, 'triangle', 0.07, 0);
    this.playTone(554.37, 0.07, 'triangle', 0.07, 0.07);
    this.playTone(659.25, 0.08, 'triangle', 0.07, 0.14);
    this.playTone(880, 0.16, 'triangle', 0.07, 0.22);
  }

  // あそぶ（ぽよんと跳ねる音）
  playStart() {
    this.playTone(320, 0.09, 'triangle', 0.09, 0, 680);
    this.playTone(460, 0.11, 'triangle', 0.085, 0.11, 920);
  }

  // とっくん（きらきらした上昇音）
  trainStart() {
    this.playTone(523.25, 0.055, 'square', 0.045, 0);
    this.playTone(659.25, 0.055, 'square', 0.045, 0.05);
    this.playTone(783.99, 0.065, 'square', 0.048, 0.1);
    this.playTone(1046.5, 0.1, 'triangle', 0.075, 0.155);
  }

  trainDone() {
    this.playTone(587.33, 0.06, 'square', 0.048, 0);
    this.playTone(739.99, 0.06, 'square', 0.048, 0.06);
    this.playTone(880, 0.07, 'square', 0.05, 0.12);
    this.playTone(1174.66, 0.16, 'triangle', 0.08, 0.19);
  }

  // おやすみ（静かな下降音）
  rest() {
    this.playTone(493.88, 0.14, 'triangle', 0.07, 0);
    this.playTone(440, 0.14, 'triangle', 0.065, 0.13);
    this.playTone(349.23, 0.22, 'sine', 0.065, 0.26);
  }

  // --- 4c. Evolution Sparkle Jingle ---
  growthUp() {
    this.duckBgm(0.85);
    this.playTone(523.25, 0.07, 'square', 0.05, 0);
    this.playTone(659.25, 0.07, 'square', 0.05, 0.07);
    this.playTone(783.99, 0.07, 'square', 0.055, 0.14);
    this.playTone(1046.5, 0.08, 'square', 0.055, 0.21);
    this.playTone(1318.5, 0.1, 'triangle', 0.08, 0.29);
    this.playTone(1567.98, 0.28, 'triangle', 0.085, 0.39);
  }

  // --- 4a. Tournament Victory Fanfare ---
  battleVictory() {
    this.duckBgm(1.0);
    this.playTone(523.25, 0.09, 'square', 0.055, 0);
    this.playTone(659.25, 0.09, 'square', 0.055, 0.09);
    this.playTone(783.99, 0.09, 'square', 0.055, 0.18);
    this.playTone(1046.5, 0.14, 'square', 0.06, 0.27);
    this.playTone(783.99, 0.08, 'square', 0.05, 0.42);
    this.playTone(1046.5, 0.34, 'square', 0.065, 0.51);
    this.playTone(523.25, 0.34, 'triangle', 0.085, 0.51);
  }

  // --- 4b. Tournament Defeat Short Descending Jingle ---
  battleDefeat() {
    this.duckBgm(0.75);
    this.playTone(440, 0.14, 'triangle', 0.075, 0);
    this.playTone(392, 0.14, 'triangle', 0.075, 0.14);
    this.playTone(349.23, 0.15, 'triangle', 0.07, 0.28);
    this.playTone(293.66, 0.26, 'sine', 0.07, 0.43);
  }

  reveal(rank: number) {
    if (rank === 1) {
      this.battleVictory();
    } else {
      const base = 360 + (6 - rank) * 65;
      this.playTone(base, 0.12, 'square', 0.045, 0);
    }
  }

  tournamentStart() {
    this.playTone(392, 0.09, 'square', 0.05, 0);
    this.playTone(493.88, 0.09, 'square', 0.05, 0.09);
    this.playTone(587.33, 0.09, 'square', 0.05, 0.18);
    this.playTone(783.99, 0.2, 'square', 0.055, 0.27);
  }

  // --- 3. Battle SFX ---
  // こうげき（打撃音）
  battleAttack() {
    this.playTone(340, 0.045, 'square', 0.055, 0, 180);
    this.playNoise(0.085, 'bandpass', 1100, 0.08, 0.04, 420);
    this.playTone(165, 0.09, 'triangle', 0.08, 0.045, 85);
  }

  // とくぎ（火・水・草・雷・土・共通）
  battleSkill(element: BattleEffectElement) {
    if (element === 'fire') {
      // 炎：燃え上がるノイズ＋上昇スウィープ
      this.playNoise(0.24, 'lowpass', 700, 0.09, 0, 2200);
      this.playTone(220, 0.09, 'sawtooth', 0.055, 0, 440);
      this.playTone(350, 0.14, 'sawtooth', 0.055, 0.09, 260);
    } else if (element === 'water') {
      // 水：しぶきノイズ＋みずみずしい下降＆跳ね泡
      this.playNoise(0.18, 'bandpass', 2400, 0.075, 0, 950);
      this.playTone(520, 0.06, 'sine', 0.08, 0, 880);
      this.playTone(740, 0.07, 'sine', 0.08, 0.06, 1040);
      this.playTone(620, 0.12, 'triangle', 0.075, 0.13, 460);
    } else if (element === 'grass') {
      // 草：軽やかに舞う葉のアルペジオ
      this.playTone(523.25, 0.055, 'triangle', 0.075, 0);
      this.playTone(659.25, 0.055, 'triangle', 0.075, 0.05);
      this.playTone(783.99, 0.06, 'triangle', 0.075, 0.1);
      this.playTone(987.77, 0.07, 'triangle', 0.075, 0.15);
      this.playTone(1174.66, 0.11, 'sine', 0.07, 0.21);
    } else if (element === 'thunder') {
      // 雷：鋭い高周波スパーク＋電撃クラックル
      this.playNoise(0.12, 'highpass', 3800, 0.075, 0.02);
      this.playTone(1380, 0.04, 'square', 0.055, 0, 740);
      this.playTone(1560, 0.045, 'sawtooth', 0.055, 0.045, 580);
      this.playTone(1120, 0.11, 'square', 0.055, 0.095, 320);
    } else if (element === 'earth') {
      // 土：重厚な低音ロック衝撃＋土煙ノイズ
      this.playNoise(0.22, 'lowpass', 520, 0.1, 0, 200);
      this.playTone(150, 0.1, 'sawtooth', 0.07, 0, 78);
      this.playTone(115, 0.16, 'triangle', 0.095, 0.08, 62);
    } else {
      // 共通：きらめき音
      this.playTone(587.33, 0.06, 'square', 0.05, 0);
      this.playTone(783.99, 0.06, 'square', 0.05, 0.06);
      this.playTone(1046.5, 0.12, 'triangle', 0.07, 0.12);
    }
  }

  // おうえん（回復音）
  battleCheer() {
    this.playTone(523.25, 0.08, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.08, 'triangle', 0.08, 0.075);
    this.playTone(783.99, 0.09, 'triangle', 0.08, 0.15);
    this.playTone(1046.5, 0.18, 'sine', 0.09, 0.23);
  }

  // ダメージを受けた音
  battleDamage(isGreat: boolean) {
    this.playNoise(isGreat ? 0.14 : 0.09, 'lowpass', isGreat ? 1600 : 1000, isGreat ? 0.095 : 0.075, 0, 300);
    if (isGreat) {
      this.playTone(300, 0.06, 'square', 0.065, 0, 140);
      this.playTone(210, 0.09, 'sawtooth', 0.065, 0.05, 95);
    } else {
      this.playTone(220, 0.07, 'square', 0.06, 0, 120);
      this.playTone(140, 0.08, 'triangle', 0.075, 0.045, 90);
    }
  }

  battleEndure() {
    this.playTone(440, 0.08, 'square', 0.055, 0);
    this.playTone(587.33, 0.08, 'square', 0.055, 0.08);
    this.playTone(880, 0.2, 'square', 0.06, 0.16);
  }
}

export const retroSfx = new RetroSoundEngine();
