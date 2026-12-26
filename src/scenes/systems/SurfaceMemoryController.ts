import type Phaser from 'phaser';
import { isReducedMotionActive } from '../../audio/BeatPulseTracker';

interface FrostMark {
  active: boolean;
  x: number;
  y: number;
  w: number;
  createdAtMs: number;
  lifeMs: number;
  alpha: number;
}

interface WetDroplet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  createdAtMs: number;
  lifeMs: number;
}

interface DampPuddle {
  active: boolean;
  x: number;
  y: number;
  w: number;
  createdAtMs: number;
  lifeMs: number;
}

interface ScorchMark {
  active: boolean;
  x: number;
  y: number;
  w: number;
  createdAtMs: number;
  lifeMs: number;
  isVertical: boolean;
}

interface VaporWisp {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  r: number;
  createdAtMs: number;
  lifeMs: number;
}

export const FROST_POOL_SIZE = 64;
export const DROPLET_POOL_SIZE = 48;
export const PUDDLE_POOL_SIZE = 32;
export const SCORCH_POOL_SIZE = 32;
export const WISP_POOL_SIZE = 24;

export const FROST_LIFE_MS = 8000;
export const DROPLET_LIFE_MS = 650;
export const PUDDLE_LIFE_MS = 5000;
export const SCORCH_LIFE_MS = 4000;
export const WISP_LIFE_MS = 900;

/**
 * Zero-GC fixed-pool persistent attempt surface memory renderer (depth 12.5).
 * Remembers the player's passage across the maquette:
 * - Cryo frost/skid marks (~8s fade)
 * - Wet Hero dripping droplets & damp landing puddles (~5s evaporation)
 * - Laser / plasma thermal scorch marks & cooling vapor wisps (~4s fade)
 *
 * Strictly cosmetic: never mutates physics state and honors `isReducedMotionActive()`.
 */
export class SurfaceMemoryController {
  private graphics: Phaser.GameObjects.Graphics | null = null;
  private readonly frostPool: FrostMark[];
  private readonly dropletPool: WetDroplet[];
  private readonly puddlePool: DampPuddle[];
  private readonly scorchPool: ScorchMark[];
  private readonly wispPool: VaporWisp[];

  private frostCursor = 0;
  private dropletCursor = 0;
  private puddleCursor = 0;
  private scorchCursor = 0;
  private wispCursor = 0;

  private lastFrostX = Number.NaN;
  private lastFrostY = Number.NaN;
  private lastFrostAtMs = -1000;
  private lastDripAtMs = -1000;
  private lastScorchX = Number.NaN;
  private lastScorchY = Number.NaN;
  private lastScorchAtMs = -1000;

  private hasActiveItems = false;

  constructor(scene: Phaser.Scene) {
    this.frostPool = Array.from({ length: FROST_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      w: 0,
      createdAtMs: 0,
      lifeMs: FROST_LIFE_MS,
      alpha: 0
    }));
    this.dropletPool = Array.from({ length: DROPLET_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 0,
      createdAtMs: 0,
      lifeMs: DROPLET_LIFE_MS
    }));
    this.puddlePool = Array.from({ length: PUDDLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      w: 0,
      createdAtMs: 0,
      lifeMs: PUDDLE_LIFE_MS
    }));
    this.scorchPool = Array.from({ length: SCORCH_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      w: 0,
      createdAtMs: 0,
      lifeMs: SCORCH_LIFE_MS,
      isVertical: false
    }));
    this.wispPool = Array.from({ length: WISP_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: 0,
      r: 0,
      createdAtMs: 0,
      lifeMs: WISP_LIFE_MS
    }));

    if (scene?.add && typeof scene.add.graphics === 'function') {
      const g = scene.add.graphics();
      g.setDepth?.(12.5);
      g.setScrollFactor?.(1);
      this.graphics = g;
    }
  }

  public addFrostMark(
    x: number,
    y: number,
    nowMs: number,
    width = 12,
    alpha = 0.55,
    reducedOverride?: boolean
  ): boolean {
    if (isReducedMotionActive(reducedOverride)) return false;
    const distSq =
      (x - this.lastFrostX) * (x - this.lastFrostX) + (y - this.lastFrostY) * (y - this.lastFrostY);
    if (nowMs - this.lastFrostAtMs < 48 && distSq < 64) {
      return false;
    }
    this.lastFrostX = x;
    this.lastFrostY = y;
    this.lastFrostAtMs = nowMs;

    const slot = this.frostPool[this.frostCursor];
    this.frostCursor = (this.frostCursor + 1) % FROST_POOL_SIZE;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.w = Math.max(4, Math.min(28, width));
    slot.createdAtMs = nowMs;
    slot.lifeMs = FROST_LIFE_MS;
    slot.alpha = Math.max(0.15, Math.min(0.85, alpha));
    this.hasActiveItems = true;
    return true;
  }

  public addWetDroplet(
    x: number,
    y: number,
    nowMs: number,
    vx = 0,
    vy = 45,
    force = false,
    reducedOverride?: boolean
  ): boolean {
    if (isReducedMotionActive(reducedOverride)) return false;
    if (!force && nowMs - this.lastDripAtMs < 85) {
      return false;
    }
    this.lastDripAtMs = nowMs;

    const slot = this.dropletPool[this.dropletCursor];
    this.dropletCursor = (this.dropletCursor + 1) % DROPLET_POOL_SIZE;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.r = 1.6 + (this.dropletCursor % 3) * 0.45;
    slot.createdAtMs = nowMs;
    slot.lifeMs = DROPLET_LIFE_MS;
    this.hasActiveItems = true;
    return true;
  }

  public addDampPuddle(
    x: number,
    y: number,
    nowMs: number,
    width = 18,
    reducedOverride?: boolean
  ): boolean {
    if (isReducedMotionActive(reducedOverride)) return false;
    const slot = this.puddlePool[this.puddleCursor];
    this.puddleCursor = (this.puddleCursor + 1) % PUDDLE_POOL_SIZE;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.w = Math.max(8, Math.min(34, width));
    slot.createdAtMs = nowMs;
    slot.lifeMs = PUDDLE_LIFE_MS;
    this.hasActiveItems = true;
    return true;
  }

  public addScorchMark(
    x: number,
    y: number,
    nowMs: number,
    width = 16,
    isVertical = false,
    reducedOverride?: boolean
  ): boolean {
    if (isReducedMotionActive(reducedOverride)) return false;
    const distSq =
      (x - this.lastScorchX) * (x - this.lastScorchX) +
      (y - this.lastScorchY) * (y - this.lastScorchY);
    if (nowMs - this.lastScorchAtMs < 110 && distSq < 100) {
      return false;
    }
    this.lastScorchX = x;
    this.lastScorchY = y;
    this.lastScorchAtMs = nowMs;

    const slot = this.scorchPool[this.scorchCursor];
    this.scorchCursor = (this.scorchCursor + 1) % SCORCH_POOL_SIZE;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.w = Math.max(6, Math.min(32, width));
    slot.createdAtMs = nowMs;
    slot.lifeMs = SCORCH_LIFE_MS;
    slot.isVertical = isVertical;

    const wisp = this.wispPool[this.wispCursor];
    this.wispCursor = (this.wispCursor + 1) % WISP_POOL_SIZE;
    wisp.active = true;
    wisp.x = x;
    wisp.y = y - 2;
    wisp.vy = -22 - (this.wispCursor % 3) * 6;
    wisp.r = 3 + (this.wispCursor % 2) * 1.4;
    wisp.createdAtMs = nowMs;
    wisp.lifeMs = WISP_LIFE_MS;

    this.hasActiveItems = true;
    return true;
  }

  public getActiveCounts(): {
    frost: number;
    droplets: number;
    puddles: number;
    scorches: number;
    wisps: number;
  } {
    let frost = 0;
    let droplets = 0;
    let puddles = 0;
    let scorches = 0;
    let wisps = 0;
    for (let i = 0; i < FROST_POOL_SIZE; i++) if (this.frostPool[i].active) frost++;
    for (let i = 0; i < DROPLET_POOL_SIZE; i++) if (this.dropletPool[i].active) droplets++;
    for (let i = 0; i < PUDDLE_POOL_SIZE; i++) if (this.puddlePool[i].active) puddles++;
    for (let i = 0; i < SCORCH_POOL_SIZE; i++) if (this.scorchPool[i].active) scorches++;
    for (let i = 0; i < WISP_POOL_SIZE; i++) if (this.wispPool[i].active) wisps++;
    return { frost, droplets, puddles, scorches, wisps };
  }

  public update(nowMs: number, deltaMs: number, reducedOverride?: boolean): void {
    const g = this.graphics;
    if (isReducedMotionActive(reducedOverride)) {
      if (this.hasActiveItems) {
        this.reset();
      }
      return;
    }
    if (!this.hasActiveItems) return;

    const dtSec = Math.min(0.05, Math.max(0, deltaMs) * 0.001);
    let anyActive = false;

    if (g) {
      g.clear();
    }

    // 1. Cryo frost/skid marks (crisp pale alabaster-ice streaks)
    for (let i = 0; i < FROST_POOL_SIZE; i++) {
      const m = this.frostPool[i];
      if (!m.active) continue;
      const age = nowMs - m.createdAtMs;
      if (age >= m.lifeMs || age < 0) {
        m.active = false;
        continue;
      }
      anyActive = true;
      if (g) {
        const t = 1 - age / m.lifeMs;
        const a = m.alpha * t * t;
        g.fillStyle(0xedf9ff, a);
        g.fillRect(m.x - m.w * 0.5, m.y - 1.5, m.w, 2.5);
        g.fillStyle(0x8ed3ed, a * 0.6);
        g.fillRect(m.x - m.w * 0.35, m.y + 0.8, m.w * 0.7, 1);
      }
    }

    // 2. Damp puddles on dry blocks
    for (let i = 0; i < PUDDLE_POOL_SIZE; i++) {
      const p = this.puddlePool[i];
      if (!p.active) continue;
      const age = nowMs - p.createdAtMs;
      if (age >= p.lifeMs || age < 0) {
        p.active = false;
        continue;
      }
      anyActive = true;
      if (g) {
        const t = 1 - age / p.lifeMs;
        const currW = p.w * (0.45 + 0.55 * t);
        g.fillStyle(0x262a36, 0.2 * t);
        g.fillRect(p.x - currW * 0.5, p.y - 1.2, currW, 2.8);
        g.fillStyle(0x76cdd9, 0.34 * t);
        g.fillRect(p.x - currW * 0.35, p.y - 1.8, currW * 0.7, 1.4);
      }
    }

    // 3. Thermal scorch marks (charcoal-vermilion cooling to soot)
    for (let i = 0; i < SCORCH_POOL_SIZE; i++) {
      const s = this.scorchPool[i];
      if (!s.active) continue;
      const age = nowMs - s.createdAtMs;
      if (age >= s.lifeMs || age < 0) {
        s.active = false;
        continue;
      }
      anyActive = true;
      if (g) {
        const t = 1 - age / s.lifeMs;
        const ember = Math.max(0, 1 - age / 550);
        const w = s.isVertical ? 3.5 : s.w;
        const h = s.isVertical ? s.w : 3.5;
        g.fillStyle(0x262a36, 0.42 * t);
        g.fillRect(s.x - w * 0.5, s.y - h * 0.5, w, h);
        if (ember > 0.02) {
          g.fillStyle(0xe68a1e, 0.65 * ember);
          g.fillRect(s.x - w * 0.3, s.y - h * 0.3, w * 0.6, h * 0.6);
        }
      }
    }

    // 4. Wet Hero falling droplets
    for (let i = 0; i < DROPLET_POOL_SIZE; i++) {
      const d = this.dropletPool[i];
      if (!d.active) continue;
      const age = nowMs - d.createdAtMs;
      if (age >= d.lifeMs || age < 0) {
        d.active = false;
        continue;
      }
      anyActive = true;
      d.vy += 420 * dtSec;
      d.x += d.vx * dtSec;
      d.y += d.vy * dtSec;
      if (g) {
        const t = 1 - age / d.lifeMs;
        g.fillStyle(0x52c4d6, 0.72 * t);
        g.fillCircle(d.x, d.y, d.r);
      }
    }

    // 5. Cooling vapor wisps
    for (let i = 0; i < WISP_POOL_SIZE; i++) {
      const w = this.wispPool[i];
      if (!w.active) continue;
      const age = nowMs - w.createdAtMs;
      if (age >= w.lifeMs || age < 0) {
        w.active = false;
        continue;
      }
      anyActive = true;
      w.y += w.vy * dtSec;
      if (g) {
        const t = 1 - age / w.lifeMs;
        g.fillStyle(0xe5dfd3, 0.32 * t);
        g.fillCircle(w.x, w.y, w.r * (1 + (1 - t) * 0.6));
      }
    }

    this.hasActiveItems = anyActive;
  }

  public reset(): void {
    for (let i = 0; i < FROST_POOL_SIZE; i++) this.frostPool[i].active = false;
    for (let i = 0; i < DROPLET_POOL_SIZE; i++) this.dropletPool[i].active = false;
    for (let i = 0; i < PUDDLE_POOL_SIZE; i++) this.puddlePool[i].active = false;
    for (let i = 0; i < SCORCH_POOL_SIZE; i++) this.scorchPool[i].active = false;
    for (let i = 0; i < WISP_POOL_SIZE; i++) this.wispPool[i].active = false;
    this.frostCursor = 0;
    this.dropletCursor = 0;
    this.puddleCursor = 0;
    this.scorchCursor = 0;
    this.wispCursor = 0;
    this.lastFrostX = Number.NaN;
    this.lastFrostY = Number.NaN;
    this.lastFrostAtMs = -1000;
    this.lastDripAtMs = -1000;
    this.lastScorchX = Number.NaN;
    this.lastScorchY = Number.NaN;
    this.lastScorchAtMs = -1000;
    this.hasActiveItems = false;
    this.graphics?.clear();
  }

  public destroy(): void {
    this.reset();
    this.graphics?.destroy?.();
    this.graphics = null;
  }
}
