import type { GhostFrame } from '../tools/GhostRecorder';

export const MAX_SWARM_ATTEMPTS = 12;
export const SWARM_VICTORY_MAX_PLAYBACK_MS = 3500;
export const SWARM_LONG_RUN_THRESHOLD_MS = 25000;
export const SWARM_VICTORY_MIN_SPEED = 2.5;
export const SWARM_VICTORY_FAIL_TINT = 0x475569;
export const SWARM_VICTORY_WIN_TINT = 0xd9a13b;

export interface SwarmAttempt {
  frames: GhostFrame[];
  isVictory: boolean;
  durationMs: number;
}

export interface CalibrateSwarmOptions {
  lastCheckpointTimeMs?: number;
  maxPlaybackMs?: number;
  longRunThresholdMs?: number;
  maxAttempts?: number;
  minSpeed?: number;
}

export interface CalibratedSwarmPlayback {
  attempts: SwarmAttempt[];
  playbackSpeed: number;
  effectiveMaxMs: number;
  slicedFromCheckpoint: boolean;
}

/**
 * Buffers up to the last 12 session attempts (failed runs + winning run)
 * for a level so they can be replayed simultaneously as a readable quantum swarm.
 */
export class SessionSwarmBuffer {
  private attempts: SwarmAttempt[] = [];
  private readonly maxAttempts: number;

  constructor(maxAttempts = MAX_SWARM_ATTEMPTS) {
    this.maxAttempts = maxAttempts;
  }

  public addAttempt(frames: GhostFrame[], isVictory = false): void {
    if (!frames || frames.length === 0) return;

    const copied = frames.map((f) => ({ ...f }));
    const durationMs = copied[copied.length - 1].timeMs;

    this.attempts.push({
      frames: copied,
      isVictory,
      durationMs
    });

    while (this.attempts.length > this.maxAttempts) {
      this.attempts.shift();
    }
  }

  public getAttempts(): SwarmAttempt[] {
    return this.attempts;
  }

  public getFramesList(): GhostFrame[][] {
    return this.attempts.map((a) => a.frames);
  }

  public getMaxDurationMs(): number {
    let max = 0;
    for (const attempt of this.attempts) {
      if (attempt.durationMs > max) {
        max = attempt.durationMs;
      }
    }
    return max;
  }

  public get size(): number {
    return this.attempts.length;
  }

  public clear(): void {
    this.attempts = [];
  }
}

/**
 * Returns the ink/brass tint used for calibrated victory swarm ribbons.
 * Failed attempts render as graphite filaments; winning run renders as brass/gold.
 */
export function getVictorySwarmTint(isVictory: boolean): number {
  return isVictory ? SWARM_VICTORY_WIN_TINT : SWARM_VICTORY_FAIL_TINT;
}

/**
 * Calibrates victory swarm replay so it stays crisp, readable, and strictly `<= 3.5 s`:
 * - Retains at most the last `maxAttempts` (default 12), preserving the winning attempt.
 * - For long runs (`> 25 s`) with a reached checkpoint (`lastCheckpointTimeMs > 0`),
 *   slices frames to the final winning checkpoint segment and rebases timestamps to `0`.
 * - Dynamically computes `playbackSpeed` (`>= 2.5x`) so `effectiveMaxMs / playbackSpeed <= maxPlaybackMs`.
 */
export function calibrateSwarmPlayback(
  attempts: SwarmAttempt[],
  options: CalibrateSwarmOptions = {}
): CalibratedSwarmPlayback {
  const maxAttempts = Math.max(1, options.maxAttempts ?? MAX_SWARM_ATTEMPTS);
  const maxPlaybackMs = Math.max(500, options.maxPlaybackMs ?? SWARM_VICTORY_MAX_PLAYBACK_MS);
  const longRunThresholdMs = Math.max(0, options.longRunThresholdMs ?? SWARM_LONG_RUN_THRESHOLD_MS);
  const minSpeed = Math.max(1, options.minSpeed ?? SWARM_VICTORY_MIN_SPEED);
  const lastCheckpointTimeMs = Math.max(0, options.lastCheckpointTimeMs ?? 0);

  if (!attempts || attempts.length === 0) {
    return {
      attempts: [],
      playbackSpeed: minSpeed,
      effectiveMaxMs: 0,
      slicedFromCheckpoint: false
    };
  }

  // Keep the most recent `maxAttempts` while preserving the latest winning attempt if present.
  let capped = attempts.filter((a) => a.frames && a.frames.length > 0);
  if (capped.length > maxAttempts) {
    const tail = capped.slice(-maxAttempts);
    const hasVictoryInTail = tail.some((a) => a.isVictory);
    if (!hasVictoryInTail) {
      let lastVictory: SwarmAttempt | undefined;
      for (let i = capped.length - 1; i >= 0; i--) {
        if (capped[i].isVictory) {
          lastVictory = capped[i];
          break;
        }
      }
      if (lastVictory) {
        capped = [...capped.slice(-(maxAttempts - 1)), lastVictory];
      } else {
        capped = tail;
      }
    } else {
      capped = tail;
    }
  }

  const winningAttempt = [...capped].reverse().find((a) => a.isVictory);
  const maxRawDurationMs = capped.reduce((max, a) => Math.max(max, a.durationMs), 0);
  const referenceDurationMs = winningAttempt?.durationMs ?? maxRawDurationMs;

  const shouldSlice = referenceDurationMs > longRunThresholdMs && lastCheckpointTimeMs > 0;
  let slicedFromCheckpoint = false;

  const normalizedAttempts: SwarmAttempt[] = [];
  if (shouldSlice) {
    for (const attempt of capped) {
      const sliced = attempt.frames.filter((f) => f.timeMs >= lastCheckpointTimeMs);
      if (sliced.length >= 2) {
        const baseTime = sliced[0].timeMs;
        const rebased = sliced.map((f) => ({ ...f, timeMs: Math.max(0, f.timeMs - baseTime) }));
        normalizedAttempts.push({
          frames: rebased,
          isVictory: attempt.isVictory,
          durationMs: rebased[rebased.length - 1].timeMs
        });
        slicedFromCheckpoint = true;
      } else if (attempt.isVictory && attempt.frames.length > 0) {
        const fallbackSlice = attempt.frames.slice(-Math.min(attempt.frames.length, 30));
        const baseTime = fallbackSlice[0].timeMs;
        const rebased = fallbackSlice.map((f) => ({
          ...f,
          timeMs: Math.max(0, f.timeMs - baseTime)
        }));
        normalizedAttempts.push({
          frames: rebased,
          isVictory: true,
          durationMs: rebased[rebased.length - 1].timeMs
        });
        slicedFromCheckpoint = true;
      }
    }
  }

  const finalAttempts =
    normalizedAttempts.length > 0
      ? normalizedAttempts
      : capped.map((a) => ({
          frames: a.frames.map((f) => ({ ...f })),
          isVictory: a.isVictory,
          durationMs: a.durationMs
        }));

  const effectiveMaxMs = finalAttempts.reduce((max, a) => Math.max(max, a.durationMs), 0);
  const playbackSpeed =
    effectiveMaxMs > 0 ? Math.max(minSpeed, effectiveMaxMs / maxPlaybackMs) : minSpeed;

  return {
    attempts: finalAttempts,
    playbackSpeed,
    effectiveMaxMs,
    slicedFromCheckpoint
  };
}

/**
 * Computes a tint color along the atom's emission spectrum for each ghost in the swarm.
 */
export function getSwarmSpectrumTint(
  baseHex: string,
  index: number,
  total: number,
  isVictory: boolean
): number {
  if (isVictory) {
    return 0x38bdf8;
  }

  const cleaned = (baseHex || '#52c4d6').replace('#', '');
  const parsed = Number.parseInt(cleaned, 16);
  const baseColor = Number.isNaN(parsed) ? 0x52c4d6 : parsed;

  const baseR = (baseColor >> 16) & 0xff;
  const baseG = (baseColor >> 8) & 0xff;
  const baseB = baseColor & 0xff;

  const t = total > 1 ? index / (total - 1) : 0.5;
  // Blend between base atom color and complementary spectral shift
  const shiftR = Math.round(baseR * (0.65 + 0.35 * Math.sin(t * Math.PI)));
  const shiftG = Math.round(baseG * (0.65 + 0.35 * Math.cos(t * Math.PI * 0.5)));
  const shiftB = Math.min(255, Math.round(baseB * (0.65 + 0.35 * t) + 40));

  return (shiftR << 16) | (shiftG << 8) | shiftB;
}
