import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';
import type { CoherenceTier } from '../types';

export const COHERENCE_TIER_WEIGHTS: Record<CoherenceTier, number> = {
  x1: 0.35,
  x2: 0.6,
  x3: 0.85,
  HYPER: 1.0
};

export const BEAT_DECAY_RATE = 8.5;
export const AMBIENT_BREATH_PERIOD_S = 4.2;

const TIER_ORDER: Record<CoherenceTier, number> = {
  x1: 0,
  x2: 1,
  x3: 2,
  HYPER: 3
};

/**
 * Checks OS prefers-reduced-motion media query safely across headless/browser environments.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

/**
 * Combined motion-reduction guard honoring both store.reducedEffects and OS prefers-reduced-motion.
 */
export function isReducedMotionActive(storeReducedOverride?: boolean): boolean {
  if (storeReducedOverride !== undefined) {
    return storeReducedOverride || prefersReducedMotion();
  }
  let storeReduced = false;
  try {
    storeReduced = Boolean(useGameStore.getState?.()?.reducedEffects);
  } catch {
    storeReduced = false;
  }
  return storeReduced || prefersReducedMotion();
}

export interface BeatPulseUpdateOptions {
  isMuted?: boolean;
  isBgmPlaying?: boolean;
  reducedEffects?: boolean;
  syncCssVars?: boolean;
}

/**
 * Shared audio-visual rhythm envelope (Section 8.2):
 * - Exponential beatEnvelope in [0, 1] scaled by CoherenceTier (0.35 / 0.60 / 0.85 / 1.00)
 * - Autonomous 4.2 s sinusoidal ambientBreath fallback when muted or off-BGM
 * - Zero-re-render CSS custom property synchronization (--qh-beat-pulse, --qh-ambient-breath)
 */
export class BeatPulseTracker {
  private beatEnvelope = 0;
  private downbeatImpulse = 0;
  private ambientBreath = 0.5;
  private tierUpPulse = 0;
  private bpm = 120;
  private coherenceTier: CoherenceTier = 'x1';
  private chordIndex = 0;
  private isMuted = false;
  private isReduced = false;
  private lastBeatAtMs = 0;

  private lastSyncedBeatCss = -1;
  private lastSyncedBreathCss = -1;
  private lastSyncedBpmCss = -1;
  private unsubBeat: (() => void) | null = null;
  private unsubCoherence: (() => void) | null = null;

  constructor(autoAttach = true) {
    if (autoAttach) {
      this.attach();
    }
  }

  public attach(): void {
    if (!this.unsubBeat) {
      this.unsubBeat = gameEvents.on('bgm:beat', (payload) => {
        this.handleBeat(payload);
      });
    }
    if (!this.unsubCoherence) {
      this.unsubCoherence = gameEvents.on('coherence:changed', (payload) => {
        this.handleCoherenceChanged(payload.tier);
      });
    }
  }

  public handleBeat(payload: {
    step: number;
    bpm: number;
    isDownbeat?: boolean;
    coherenceTier?: CoherenceTier;
    chordIndex?: number;
  }): void {
    const isDownbeat = payload.isDownbeat ?? payload.step === 0;
    const tier = payload.coherenceTier ?? this.coherenceTier;
    this.coherenceTier = tier;
    this.bpm = payload.bpm > 0 ? payload.bpm : 120;
    this.chordIndex = payload.chordIndex ?? Math.floor(payload.step / 4);

    if (this.isMuted || this.isReduced || isReducedMotionActive()) {
      return;
    }

    const weight = COHERENCE_TIER_WEIGHTS[tier] ?? COHERENCE_TIER_WEIGHTS.x1;
    const impulse = (isDownbeat ? 1.0 : 0.65) * weight;
    this.beatEnvelope = Math.min(1, Math.max(this.beatEnvelope, impulse));
    if (isDownbeat) {
      this.downbeatImpulse = 1.0;
    }
    this.lastBeatAtMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  public handleCoherenceChanged(nextTier: CoherenceTier): void {
    const prevRank = TIER_ORDER[this.coherenceTier] ?? 0;
    const nextRank = TIER_ORDER[nextTier] ?? 0;
    this.coherenceTier = nextTier;
    if (nextRank > prevRank && !this.isReduced && !isReducedMotionActive()) {
      this.tierUpPulse = 1.0;
    }
  }

  public update(timeMs: number, deltaMs: number, opts: BeatPulseUpdateOptions = {}): void {
    const dtSec = Math.min(0.1, Math.max(0, deltaMs) / 1000);
    const reduced = isReducedMotionActive(opts.reducedEffects);
    let storeMuted = false;
    try {
      storeMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      storeMuted = false;
    }
    const muted = opts.isMuted ?? storeMuted;
    const bgmActive = opts.isBgmPlaying ?? true;

    this.isMuted = muted;
    this.isReduced = reduced;
    this.ambientBreath =
      0.5 + 0.5 * Math.sin((2 * Math.PI * (timeMs / 1000)) / AMBIENT_BREATH_PERIOD_S);

    if (reduced || muted || !bgmActive) {
      this.beatEnvelope = 0;
      this.downbeatImpulse = 0;
    } else if (dtSec > 0) {
      const decay = Math.exp(-dtSec * BEAT_DECAY_RATE);
      this.beatEnvelope *= decay;
      if (this.beatEnvelope < 0.001) this.beatEnvelope = 0;
      this.downbeatImpulse *= decay;
      if (this.downbeatImpulse < 0.001) this.downbeatImpulse = 0;
    }

    if (reduced) {
      this.tierUpPulse = 0;
    } else if (this.tierUpPulse > 0 && dtSec > 0) {
      this.tierUpPulse = Math.max(0, this.tierUpPulse - dtSec / 0.28);
    }

    if (opts.syncCssVars !== false) {
      this.syncCssVariables(reduced);
    }
  }

  private syncCssVariables(reduced: boolean): void {
    if (typeof document === 'undefined' || !document.documentElement?.style) return;
    const style = document.documentElement.style;
    const targetBeat = reduced ? 0 : Number(this.beatEnvelope.toFixed(3));
    const targetBreath = reduced ? 0.5 : Number(this.ambientBreath.toFixed(3));
    const targetBpm = Math.round(this.bpm);

    if (Math.abs(targetBeat - this.lastSyncedBeatCss) >= 0.005) {
      style.setProperty('--qh-beat-pulse', String(targetBeat));
      this.lastSyncedBeatCss = targetBeat;
    }
    if (Math.abs(targetBreath - this.lastSyncedBreathCss) >= 0.005) {
      style.setProperty('--qh-ambient-breath', String(targetBreath));
      this.lastSyncedBreathCss = targetBreath;
    }
    if (targetBpm !== this.lastSyncedBpmCss) {
      style.setProperty('--qh-beat-bpm', String(targetBpm));
      this.lastSyncedBpmCss = targetBpm;
    }
  }

  public getBeatEnvelope(): number {
    return this.beatEnvelope;
  }

  public getDownbeatImpulse(): number {
    return this.downbeatImpulse;
  }

  public getAmbientBreath(): number {
    return this.ambientBreath;
  }

  public getTierUpPulse(): number {
    return this.tierUpPulse;
  }

  public getBpm(): number {
    return this.bpm;
  }

  public getCoherenceTier(): CoherenceTier {
    return this.coherenceTier;
  }

  public getChordIndex(): number {
    return this.chordIndex;
  }

  public getLastBeatAtMs(): number {
    return this.lastBeatAtMs;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public reset(): void {
    this.beatEnvelope = 0;
    this.downbeatImpulse = 0;
    this.tierUpPulse = 0;
    this.coherenceTier = 'x1';
    this.chordIndex = 0;
    this.syncCssVariables(isReducedMotionActive());
  }

  public destroy(): void {
    if (this.unsubBeat) {
      this.unsubBeat();
      this.unsubBeat = null;
    }
    if (this.unsubCoherence) {
      this.unsubCoherence();
      this.unsubCoherence = null;
    }
  }
}

export const beatPulseTracker = new BeatPulseTracker(true);
export default beatPulseTracker;
