import type { DirectionalBumper, GravityWell, LocalGravityZone, RhythmLaser } from '../types';

export const RHYTHM_LASER_TELEGRAPH_MS = 250;
export const DEFAULT_RHYTHM_BPM = 120;
export const GRAVITY_WELL_MIN_DIST = 12;
export const GRAVITY_WELL_MAX_ACCEL = 1800;
export const BUMPER_COOLDOWN_MS = 140;

export type RhythmLaserPhase = 'off' | 'telegraph' | 'active';

export interface RhythmLaserState {
  state: RhythmLaserPhase;
  active: boolean;
  telegraph: boolean;
}

export interface GravityWellAccel {
  ax: number;
  ay: number;
}

export interface LocalGravityResolution {
  active: boolean;
  gravitySign: -1 | 1;
  gravityScale: number;
}

export interface CosmicCloneSample {
  t: number;
  x: number;
  y: number;
}

export interface CosmicClonePosition {
  x: number;
  y: number;
  active: boolean;
}

export interface BumperImpulse {
  vx: number;
  vy: number;
}

/**
 * Evaluates a BPM-synchronized rhythm laser at `elapsedMs`.
 *
 * - Falls back to `120 BPM` when `bpm` is invalid or non-positive.
 * - Returns `'active'` during any beat listed in `laser.activeBeats` (mod `periodBeats`).
 * - Returns `'telegraph'` within `250 ms` prior to an active beat transition.
 * - Returns `'off'` otherwise.
 */
const LASER_STATE_OFF: RhythmLaserState = { state: 'off', active: false, telegraph: false };
const LASER_STATE_ACTIVE: RhythmLaserState = { state: 'active', active: true, telegraph: false };
const LASER_STATE_TELEGRAPH: RhythmLaserState = {
  state: 'telegraph',
  active: false,
  telegraph: true
};

function hasActiveBeat(
  activeBeats: readonly number[],
  period: number,
  targetBeat: number
): boolean {
  for (let i = 0; i < activeBeats.length; i++) {
    const beat = activeBeats[i];
    if (Number.isFinite(beat) && ((Math.floor(beat) % period) + period) % period === targetBeat) {
      return true;
    }
  }
  return false;
}

export function isRhythmLaserActive(
  laser: RhythmLaser,
  elapsedMs: number,
  bpm = DEFAULT_RHYTHM_BPM
): RhythmLaserState {
  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? bpm : DEFAULT_RHYTHM_BPM;
  const period = laser.periodBeats > 0 ? laser.periodBeats : 2;
  const activeBeats = laser.activeBeats;

  if (!activeBeats || activeBeats.length === 0) {
    return LASER_STATE_OFF;
  }

  let hasAnyFinite = false;
  for (let i = 0; i < activeBeats.length; i++) {
    if (Number.isFinite(activeBeats[i])) {
      hasAnyFinite = true;
      break;
    }
  }
  if (!hasAnyFinite) {
    return LASER_STATE_OFF;
  }

  const beatDurationMs = 60000 / safeBpm;
  const phaseOffset = Number.isFinite(laser.phaseOffsetBeats) ? (laser.phaseOffsetBeats ?? 0) : 0;
  const safeElapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0);

  const totalBeats = safeElapsed / beatDurationMs + phaseOffset;
  const beatIndex = Math.floor(totalBeats);
  const beatInPeriod = ((beatIndex % period) + period) % period;

  if (hasActiveBeat(activeBeats, period, beatInPeriod)) {
    return LASER_STATE_ACTIVE;
  }

  const beatFraction = totalBeats - beatIndex;
  const msUntilNextBeat = (1 - beatFraction) * beatDurationMs;
  const nextBeatInPeriod = (((beatIndex + 1) % period) + period) % period;

  if (
    msUntilNextBeat <= RHYTHM_LASER_TELEGRAPH_MS &&
    hasActiveBeat(activeBeats, period, nextBeatInPeriod)
  ) {
    return LASER_STATE_TELEGRAPH;
  }

  return LASER_STATE_OFF;
}

/**
 * Computes radial gravitational slingshot acceleration (px/s²) exerted by a GravityWell
 * on a hero at `(heroX, heroY)`.
 *
 * Active only when `12 < d < well.radius`, proportional to `(1 - d / radius) * strength`
 * and clamped to `GRAVITY_WELL_MAX_ACCEL` to prevent unbounded launches.
 * `'attract'` pulls toward the well center; `'repel'` pushes away.
 */
export function computeGravityWellAccel(
  heroX: number,
  heroY: number,
  well: GravityWell
): GravityWellAccel {
  const dx = well.x - heroX;
  const dy = well.y - heroY;
  const d = Math.hypot(dx, dy);

  if (
    !Number.isFinite(d) ||
    well.radius <= GRAVITY_WELL_MIN_DIST ||
    d <= GRAVITY_WELL_MIN_DIST ||
    d >= well.radius ||
    !Number.isFinite(well.strength) ||
    well.strength === 0
  ) {
    return { ax: 0, ay: 0 };
  }

  const falloff = 1 - d / well.radius;
  const magnitude = Math.min(GRAVITY_WELL_MAX_ACCEL, Math.abs(well.strength) * falloff);
  const direction = well.polarity === 'attract' ? 1 : -1;

  return {
    ax: (dx / d) * magnitude * direction,
    ay: (dy / d) * magnitude * direction
  };
}

/**
 * Resolves the local gravity zone containing `(heroX, heroY)`, if any.
 * Outside all zones, immediately restores normal gravity (`active: false, gravitySign: 1, gravityScale: 1`).
 */
export function resolveLocalGravity(
  heroX: number,
  heroY: number,
  zones: readonly LocalGravityZone[]
): LocalGravityResolution {
  for (const zone of zones) {
    if (
      heroX >= zone.x &&
      heroX <= zone.x + zone.width &&
      heroY >= zone.y &&
      heroY <= zone.y + zone.height
    ) {
      const scale =
        typeof zone.gravityScale === 'number' &&
        Number.isFinite(zone.gravityScale) &&
        zone.gravityScale > 0
          ? zone.gravityScale
          : 1;
      return {
        active: true,
        gravitySign: zone.gravitySign === -1 ? -1 : 1,
        gravityScale: scale
      };
    }
  }

  return {
    active: false,
    gravitySign: 1,
    gravityScale: 1
  };
}

/**
 * Samples the Cosmic Clone hunter position from a chronologically ordered hero trajectory
 * ring-buffer at `currentMs - delayMs`, linearly interpolating between bracketing samples.
 *
 * Remains inactive (`active: false`) until `currentMs >= startAfterMs` and at least `delayMs`
 * of trajectory history has elapsed since `history[0].t`.
 */
export function sampleCosmicClonePosition(
  history: readonly CosmicCloneSample[],
  currentMs: number,
  delayMs: number,
  startAfterMs = 0
): CosmicClonePosition {
  if (
    history.length === 0 ||
    !Number.isFinite(currentMs) ||
    !Number.isFinite(delayMs) ||
    delayMs < 0
  ) {
    return { x: 0, y: 0, active: false };
  }

  const safeStartAfter = Number.isFinite(startAfterMs) && startAfterMs > 0 ? startAfterMs : 0;
  const targetT = currentMs - delayMs;
  const first = history[0];

  if (currentMs < safeStartAfter || targetT < first.t) {
    return { x: first.x, y: first.y, active: false };
  }

  const last = history[history.length - 1];
  if (history.length === 1 || targetT >= last.t) {
    return { x: last.x, y: last.y, active: true };
  }

  // Binary search for index `lo` such that history[lo].t <= targetT <= history[lo + 1].t
  let lo = 0;
  let hi = history.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (history[mid].t <= targetT) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = history[lo];
  const b = history[hi];
  const dt = b.t - a.t;
  const alpha = dt > 0 ? (targetT - a.t) / dt : 0;

  return {
    x: a.x + (b.x - a.x) * alpha,
    y: a.y + (b.y - a.y) * alpha,
    active: true
  };
}

/**
 * Computes launch velocity `(vx, vy)` for a directional neon bumper.
 */
export function computeBumperImpulse(bumper: DirectionalBumper): BumperImpulse {
  const rad = (bumper.angleDeg * Math.PI) / 180;
  return {
    vx: Math.cos(rad) * bumper.speed,
    vy: Math.sin(rad) * bumper.speed
  };
}
