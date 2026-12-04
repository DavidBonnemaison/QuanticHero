import type { Locale } from '../i18n/strings';
import type { CoherenceTier, QuantumChallengeSpec, ScoreItem } from '../types';

export type QuantumChallengeLiveStatus = 'pending' | 'active' | 'failed' | 'succeeded';

export interface QuantumChallengeSnapshot {
  jumps: number;
  particlesCollected: number;
  landingsAfterFirstJump: number;
  loopsUsed: number;
  observationsUsed: number;
  switchesUsed: number;
  reachedHyperAtFinish: boolean;
}

/**
 * Pure deterministic tracker for per-level Quantum Challenges (Spec-04).
 * Zero Phaser dependency: can be unit-tested in isolation and driven by GameScene.
 */
export class QuantumChallengeTracker {
  public jumps = 0;
  public particlesCollected = 0;
  public landingsAfterFirstJump = 0;
  public loopsUsed = 0;
  public observationsUsed = 0;
  public switchesUsed = 0;
  public reachedHyperAtFinish = false;

  /**
   * Resets all run counters. Called on every quickRespawn() and level load.
   */
  public reset(): void {
    this.jumps = 0;
    this.particlesCollected = 0;
    this.landingsAfterFirstJump = 0;
    this.loopsUsed = 0;
    this.observationsUsed = 0;
    this.switchesUsed = 0;
    this.reachedHyperAtFinish = false;
  }

  public recordJump(): void {
    this.jumps += 1;
  }

  public recordParticleCollected(): void {
    this.particlesCollected += 1;
  }

  /**
   * Records a landing on a solid platform.
   * Landings before the first jump (e.g. initial spawn drop) do not count.
   * Wall-bounces, liquid, plasma, and wormholes must NOT call this method.
   */
  public recordSolidLanding(): void {
    if (this.jumps > 0) {
      this.landingsAfterFirstJump += 1;
    }
  }

  public recordLoopUsed(): void {
    this.loopsUsed += 1;
  }

  public recordObservationUsed(): void {
    this.observationsUsed += 1;
  }

  public recordSwitchUsed(): void {
    this.switchesUsed += 1;
  }

  public getSnapshot(): QuantumChallengeSnapshot {
    return {
      jumps: this.jumps,
      particlesCollected: this.particlesCollected,
      landingsAfterFirstJump: this.landingsAfterFirstJump,
      loopsUsed: this.loopsUsed,
      observationsUsed: this.observationsUsed,
      switchesUsed: this.switchesUsed,
      reachedHyperAtFinish: this.reachedHyperAtFinish
    };
  }

  /**
   * Computes live HUD status for the current run.
   */
  public getLiveStatus(
    spec: QuantumChallengeSpec | undefined | null,
    currentTier: CoherenceTier = 'x1'
  ): QuantumChallengeLiveStatus {
    if (!spec) {
      return 'pending';
    }

    const target = Math.max(0, spec.target ?? 0);

    switch (spec.kind) {
      case 'max_jumps':
        return this.jumps > target ? 'failed' : 'active';
      case 'zero_jumps':
        return this.jumps > 0 ? 'failed' : 'active';
      case 'hyper_finish':
        return currentTier === 'HYPER' ? 'succeeded' : 'pending';
      case 'no_particles':
        return this.particlesCollected > 0 ? 'failed' : 'active';
      case 'no_ground_after_first_jump':
        if (this.landingsAfterFirstJump > 0) return 'failed';
        return this.jumps > 0 ? 'active' : 'pending';
      case 'max_loops':
        return this.loopsUsed > target ? 'failed' : 'active';
      case 'max_observations':
        return this.observationsUsed > target ? 'failed' : 'active';
      case 'max_switches':
        return this.switchesUsed > target ? 'failed' : 'active';
      default:
        return 'pending';
    }
  }

  /**
   * Final verdict when crossing the exit portal.
   */
  public evaluateAtFinish(
    spec: QuantumChallengeSpec | undefined | null,
    finalTier: CoherenceTier = 'x1'
  ): boolean {
    this.reachedHyperAtFinish = finalTier === 'HYPER';

    if (!spec) {
      return false;
    }

    const target = Math.max(0, spec.target ?? 0);

    switch (spec.kind) {
      case 'max_jumps':
        return this.jumps <= target;
      case 'zero_jumps':
        return this.jumps === 0;
      case 'hyper_finish':
        return this.reachedHyperAtFinish;
      case 'no_particles':
        return this.particlesCollected === 0;
      case 'no_ground_after_first_jump':
        return this.landingsAfterFirstJump === 0;
      case 'max_loops':
        return this.loopsUsed <= target;
      case 'max_observations':
        return this.observationsUsed <= target;
      case 'max_switches':
        return this.switchesUsed <= target;
      default:
        return false;
    }
  }
}

/**
 * Computes the total number of achieved objectives (0..3) from a persisted ScoreItem:
 * 1. Level cleared (`best > 0 || last > 0`)
 * 2. Gold Isotope medal (`medal === 'gold'`)
 * 3. Unique Quantum Challenge cleared (`challengeCleared === true`)
 */
export function computeObjectivesCount(scoreItem?: ScoreItem | null): number {
  if (!scoreItem) {
    return 0;
  }
  const cleared = scoreItem.best > 0 || scoreItem.last > 0 ? 1 : 0;
  const gold = scoreItem.medal === 'gold' ? 1 : 0;
  const challenge = scoreItem.challengeCleared ? 1 : 0;
  return cleared + gold + challenge;
}

/**
 * Returns the localized label (FR/EN) for a QuantumChallengeSpec.
 */
export function getQuantumChallengeLabel(spec: QuantumChallengeSpec, locale: Locale): string {
  return locale === 'fr' ? spec.labelFr : spec.labelEn;
}
