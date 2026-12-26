export const NEAR_MISS_MAX_DIST_PX = 14;
export const NEAR_MISS_EXTREME_DIST_PX = 6;
export const NEAR_MISS_COOLDOWN_MS = 900;
export const NEAR_MISS_HITSTOP_MS = 25;

export interface NearMissHazardRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  active?: boolean;
}

export interface NearMissHeroBounds {
  x: number;
  y: number;
  halfW: number;
  halfH: number;
}

export interface NearMissResult {
  hazardId: string;
  distPx: number;
  extreme: boolean;
  /** Normalized direction pointing away from the hazard toward the hero */
  dirX: number;
  dirY: number;
  sparkX: number;
  sparkY: number;
}

/**
 * Computes exact AABB-to-AABB separation distance between a hero box and a hazard box.
 * Returns 0 if overlapping (which is a hit, not a near-miss).
 */
export function computeAabbGapDistance(
  hx0: number,
  hy0: number,
  hx1: number,
  hy1: number,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number
): { dist: number; sparkX: number; sparkY: number; dirX: number; dirY: number } {
  const dx = rx0 > hx1 ? rx0 - hx1 : hx0 > rx1 ? hx0 - rx1 : 0;
  const dy = ry0 > hy1 ? ry0 - hy1 : hy0 > ry1 ? hy0 - ry1 : 0;
  const dist = Math.hypot(dx, dy);

  const heroCx = (hx0 + hx1) * 0.5;
  const heroCy = (hy0 + hy1) * 0.5;
  const closestX = Math.max(rx0, Math.min(rx1, heroCx));
  const closestY = Math.max(ry0, Math.min(ry1, heroCy));
  const vx = heroCx - closestX;
  const vy = heroCy - closestY;
  const vLen = Math.hypot(vx, vy) || 1;

  return {
    dist,
    sparkX: closestX,
    sparkY: closestY,
    dirX: vx / vLen,
    dirY: vy / vLen
  };
}

/**
 * Zero-GC near-miss detector tracking per-hazard cooldowns.
 * Strictly cosmetic + coherence reward: never mutates physics or trajectories.
 */
export class NearMissTracker {
  private readonly cooldowns = new Map<string, number>();

  public reset(): void {
    this.cooldowns.clear();
  }

  public evaluate(
    hero: NearMissHeroBounds,
    hazards: ReadonlyArray<NearMissHazardRect>,
    nowMs: number,
    out?: NearMissResult
  ): NearMissResult | null {
    const hx0 = hero.x - hero.halfW;
    const hy0 = hero.y - hero.halfH;
    const hx1 = hero.x + hero.halfW;
    const hy1 = hero.y + hero.halfH;

    let bestDist = NEAR_MISS_MAX_DIST_PX + 0.001;
    let found = false;
    const target: NearMissResult = out ?? {
      hazardId: '',
      distPx: 0,
      extreme: false,
      dirX: 0,
      dirY: -1,
      sparkX: hero.x,
      sparkY: hero.y
    };

    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (h.active === false || h.width <= 0 || h.height <= 0) continue;
      const readyAt = this.cooldowns.get(h.id);
      if (readyAt !== undefined && nowMs < readyAt) continue;

      const rx0 = h.x - h.width * 0.5;
      const ry0 = h.y - h.height * 0.5;
      const rx1 = h.x + h.width * 0.5;
      const ry1 = h.y + h.height * 0.5;

      const gap = computeAabbGapDistance(hx0, hy0, hx1, hy1, rx0, ry0, rx1, ry1);
      if (gap.dist > 0 && gap.dist < bestDist) {
        bestDist = gap.dist;
        found = true;
        target.hazardId = h.id;
        target.distPx = gap.dist;
        target.extreme = gap.dist < NEAR_MISS_EXTREME_DIST_PX;
        target.dirX = gap.dirX;
        target.dirY = gap.dirY;
        target.sparkX = gap.sparkX;
        target.sparkY = gap.sparkY;
      }
    }

    if (!found) return null;
    this.cooldowns.set(target.hazardId, nowMs + NEAR_MISS_COOLDOWN_MS);
    return target;
  }
}
