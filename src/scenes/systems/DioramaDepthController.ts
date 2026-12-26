import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { PHYSICS } from '../../physics/constants';
import type { DirectionalBumper } from '../../types';
import type { MaquettePlatformVisual } from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export interface DioramaUpdateInput {
  heroX: number;
  heroY: number;
  heroVx?: number;
  heroVy?: number;
  viewCenterX: number;
  viewCenterY: number;
  viewWidth: number;
  viewHeight: number;
  scrollX?: number;
  scrollY?: number;
  tiltX?: number;
  tiltY?: number;
  reducedMotion?: boolean;
}

export interface HeroContactShadow {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  alpha: number;
}

export interface HeroMaterialBounce {
  color: number;
  strength: number;
  dirX: number;
  dirY: number;
}

export interface HeroProximityEffects {
  contactShadow: HeroContactShadow | null;
  materialBounce: HeroMaterialBounce | null;
}

export const PROXIMITY_SHADOW_MAX_DIST_PX = 28;
export const PROXIMITY_SHADOW_MAX_ALPHA = 0.24;
export const MATERIAL_BOUNCE_MAX_DIST_PX = 36;
export const MATERIAL_BOUNCE_MAX_STRENGTH = 0.18;

/**
 * Computes tight proximity contact shadow (< 28 px -> alpha 0..0.24) and local
 * matte material bounce (< 36 px from cyan wall-kick or ochre bumper, max 0.18 mix)
 * purely from visual/collider bounds without mutating physics state (Section 8.6).
 */
export function computeHeroProximityEffects(
  hero: {
    x: number;
    y: number;
    upsideDown?: number;
    isDiving?: boolean;
    halfW?: number;
    halfH?: number;
  },
  platforms: ReadonlyArray<
    Pick<
      MaquettePlatformVisual,
      'x' | 'y' | 'width' | 'height' | 'extrude' | 'matterState' | 'isWallKick'
    > &
      Partial<Pick<MaquettePlatformVisual, 'rect'>>
  >,
  bumpers: ReadonlyArray<Pick<DirectionalBumper, 'x' | 'y' | 'radius'>> = []
): HeroProximityEffects {
  const halfW = hero.halfW ?? PHYSICS.HERO_HITBOX_HALF_W;
  const halfH = hero.halfH ?? PHYSICS.HERO_HITBOX_HALF_H;
  const hx0 = hero.x - halfW;
  const hx1 = hero.x + halfW;
  const hy0 = hero.y - halfH;
  const hy1 = hero.y + halfH;

  let bestShadow: HeroContactShadow | null = null;
  let bestShadowDist = PROXIMITY_SHADOW_MAX_DIST_PX;

  let bestBounce: HeroMaterialBounce | null = null;
  let bestBounceDist = MATERIAL_BOUNCE_MAX_DIST_PX;

  for (const p of platforms) {
    if (p.matterState === 'gas' || p.matterState === 'liquid') continue;
    if (p.extrude <= 0.2) continue;
    if (p.rect && p.rect.visible === false) continue;

    const px = p.rect ? p.rect.x - p.width / 2 : p.x;
    const py = p.rect ? p.rect.y - p.height / 2 : p.y;
    const px1 = px + p.width;
    const py1 = py + p.height;

    const closestX = clamp(hero.x, px, px1);
    const closestY = clamp(hero.y, py, py1);

    // Horizontal & vertical AABB gap (0 when touching)
    const gapX = Math.max(0, Math.max(px - hx1, hx0 - px1));
    const gapY = Math.max(0, Math.max(py - hy1, hy0 - py1));
    const dist = Math.hypot(gapX, gapY);

    if (dist < bestShadowDist) {
      const ratio = 1 - dist / PROXIMITY_SHADOW_MAX_DIST_PX;
      const alpha = clamp(PROXIMITY_SHADOW_MAX_ALPHA * ratio, 0, PROXIMITY_SHADOW_MAX_ALPHA);
      const isHorizontalSurface =
        gapX <= gapY &&
        hero.x >= px - halfW * 0.6 &&
        hero.x <= px1 + halfW * 0.6 &&
        (hero.y <= py + 4 || hero.y >= py1 - 4);

      if (isHorizontalSurface) {
        const contactY = hero.y <= py + 4 ? py : py1;
        bestShadow = {
          x: clamp(hero.x, px + 6, Math.max(px + 6, px1 - 6)),
          y: contactY,
          rx: 13 * (0.72 + 0.28 * ratio),
          ry: 3.1,
          angle: 0,
          alpha
        };
      } else {
        const onRightOfWall = hero.x >= closestX;
        bestShadow = {
          x: onRightOfWall ? px1 + 1.5 : px - 1.5,
          y: clamp(hero.y, py + 6, Math.max(py + 6, py1 - 6)),
          rx: 3.1,
          ry: 13 * (0.72 + 0.28 * ratio),
          angle: 0,
          alpha
        };
      }
      bestShadowDist = dist;
    }

    if (p.isWallKick && dist < bestBounceDist) {
      const dx = closestX - hero.x;
      const dy = closestY - hero.y;
      const len = Math.hypot(dx, dy) || 1;
      const strength = clamp(
        MATERIAL_BOUNCE_MAX_STRENGTH * (1 - dist / MATERIAL_BOUNCE_MAX_DIST_PX),
        0,
        MATERIAL_BOUNCE_MAX_STRENGTH
      );
      bestBounce = {
        color: 0x52c4d6,
        strength,
        dirX: dx / len,
        dirY: dy / len
      };
      bestBounceDist = dist;
    }
  }

  for (const b of bumpers) {
    const dx = b.x - hero.x;
    const dy = b.y - hero.y;
    const centerDist = Math.hypot(dx, dy);
    const surfaceDist = Math.max(0, centerDist - b.radius - halfW * 0.9);
    if (surfaceDist < bestBounceDist) {
      const len = centerDist || 1;
      const strength = clamp(
        MATERIAL_BOUNCE_MAX_STRENGTH * (1 - surfaceDist / MATERIAL_BOUNCE_MAX_DIST_PX),
        0,
        MATERIAL_BOUNCE_MAX_STRENGTH
      );
      bestBounce = {
        color: 0xd9a13b,
        strength,
        dirX: dx / len,
        dirY: dy / len
      };
      bestBounceDist = surfaceDist;
    }
  }

  return {
    contactShadow: bestShadow,
    materialBounce: bestBounce
  };
}

/**
 * Manages the normalized 2.5D diorama parallax vector (px, py) in [-1, 1],
 * damped via ~0.08 lerp and active across fit, tower, and follow modes (Section 8.6).
 */
export class DioramaDepthController {
  private px = 0;
  private py = 0;
  private lastScrollX: number | null = null;
  private lastScrollY: number | null = null;

  public reset(): void {
    this.px = 0;
    this.py = 0;
    this.lastScrollX = null;
    this.lastScrollY = null;
  }

  public update(deltaMs: number, input: DioramaUpdateInput): { px: number; py: number } {
    if (isReducedMotionActive(input.reducedMotion)) {
      this.px = 0;
      this.py = 0;
      this.lastScrollX = input.scrollX ?? this.lastScrollX;
      this.lastScrollY = input.scrollY ?? this.lastScrollY;
      return { px: 0, py: 0 };
    }

    const dtMs = clamp(deltaMs, 1, 50);
    const dtSec = dtMs / 1000;
    const halfW = Math.max(1, input.viewWidth * 0.5);
    const halfH = Math.max(1, input.viewHeight * 0.5);

    const heroNormX = clamp((input.heroX - input.viewCenterX) / halfW, -1, 1);
    const heroNormY = clamp((input.heroY - input.viewCenterY) / halfH, -1, 1);

    let camVelNormX = 0;
    let camVelNormY = 0;
    if (input.scrollX !== undefined && this.lastScrollX !== null) {
      camVelNormX = clamp((input.scrollX - this.lastScrollX) / dtSec / 360, -1, 1);
    }
    if (input.scrollY !== undefined && this.lastScrollY !== null) {
      camVelNormY = clamp((input.scrollY - this.lastScrollY) / dtSec / 360, -1, 1);
    }
    if (input.scrollX !== undefined) this.lastScrollX = input.scrollX;
    if (input.scrollY !== undefined) this.lastScrollY = input.scrollY;

    const velNormX = clamp((input.heroVx ?? 0) / 360, -1, 1);
    const velNormY = clamp((input.heroVy ?? 0) / 480, -1, 1);

    const tiltX = clamp(input.tiltX ?? 0, -0.25, 0.25);
    const tiltY = clamp(input.tiltY ?? 0, -0.25, 0.25);
    const targetX = clamp(
      heroNormX * 0.85 + camVelNormX * 0.4 + velNormX * 0.4 + tiltX * 0.6,
      -1,
      1
    );
    const targetY = clamp(
      heroNormY * 0.85 + camVelNormY * 0.4 + velNormY * 0.35 + tiltY * 0.6,
      -1,
      1
    );

    const lerpFactor = 1 - (1 - 0.1) ** Math.min(3, dtMs / 16.6667);
    this.px = clamp(this.px + (targetX - this.px) * lerpFactor, -1, 1);
    this.py = clamp(this.py + (targetY - this.py) * lerpFactor, -1, 1);

    return { px: this.px, py: this.py };
  }

  public getVector(): { px: number; py: number } {
    return { px: this.px, py: this.py };
  }

  public getLayerOffset(amplitudePx: number): { dx: number; dy: number } {
    return {
      dx: -this.px * amplitudePx,
      dy: -this.py * amplitudePx
    };
  }

  public getZ25ShadowOffset(): { dx: number; dy: number } {
    return {
      dx: 6 - this.px * 4,
      dy: 8 - this.py * 4
    };
  }

  public getHeroFarShadowOffset(): { dx: number; dy: number } {
    return {
      dx: 11 - this.px * 4.5,
      dy: 16 - this.py * 4.5
    };
  }

  public getLightAzimuthDeg(vx = 0, _vy = 0, reducedMotion?: boolean): number {
    if (isReducedMotionActive(reducedMotion)) {
      return 315;
    }
    const delta = clamp(this.px * 7 - this.py * 4 + clamp(vx / 450, -1, 1) * 3, -10, 10);
    return 315 + delta;
  }
}
