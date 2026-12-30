import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { gameEvents } from '../../tools/gameEvents';

export type JuiceShakeAxis = 'radial' | 'vertical' | 'velocity' | 'exit';

export interface JuicePreset {
  hitStopMs: number;
  shakeIntensity: number;
  shakeDurationMs: number;
  axis: JuiceShakeAxis;
  particleCount: number;
  color: number;
  ringRadius: number;
}

export interface JuiceGraphicsLike {
  clear(): unknown;
  setDepth?(depth: number): unknown;
  fillStyle(color: number, alpha?: number): unknown;
  fillRect(x: number, y: number, width: number, height: number): unknown;
  fillTriangle?(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): unknown;
  beginPath?(): unknown;
  moveTo?(x: number, y: number): unknown;
  lineTo?(x: number, y: number): unknown;
  closePath?(): unknown;
  fillPath?(): unknown;
  lineStyle(lineWidth: number, color: number, alpha?: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
  destroy?(): unknown;
}

export interface JuiceCameraLike {
  shake?(duration?: number, intensity?: number): unknown;
  flash?(duration?: number, red?: number, green?: number, blue?: number, force?: boolean): unknown;
  midPoint?: { x: number; y: number };
}

export interface JuiceSceneLike {
  add?: {
    graphics?(): JuiceGraphicsLike;
  };
  cameras?: {
    main?: JuiceCameraLike | null;
  };
}

type BurstShape = 'shard' | 'diamond' | 'droplet' | 'tile';

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
  gravity: number;
  angle: number;
  angularVel: number;
  drag: number;
  shape: BurstShape;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
  lineWidth: number;
}

export const MAX_HIT_STOP_MS = 60;
export const REDUCED_EFFECTS_MAX_HIT_STOP_MS = 15;

export const JUICE_PRESETS = {
  'pauli:blast': {
    hitStopMs: 40,
    shakeIntensity: 0.012,
    shakeDurationMs: 140,
    axis: 'radial',
    particleCount: 14,
    color: 0x7e4e88,
    ringRadius: 56
  },
  'tunnel:use': {
    hitStopMs: 28,
    shakeIntensity: 0.006,
    shakeDurationMs: 80,
    axis: 'velocity',
    particleCount: 6,
    color: 0x52c4d6,
    ringRadius: 0
  },
  'hero:wormhole': {
    hitStopMs: 25,
    shakeIntensity: 0.007,
    shakeDurationMs: 90,
    axis: 'exit',
    particleCount: 8,
    color: 0x5d5499,
    ringRadius: 40
  },
  'platform:shatter': {
    hitStopMs: 35,
    shakeIntensity: 0.01,
    shakeDurationMs: 120,
    axis: 'vertical',
    particleCount: 10,
    color: 0xd9a13b,
    ringRadius: 0
  },
  'liquid:bounce': {
    hitStopMs: 25,
    shakeIntensity: 0.006,
    shakeDurationMs: 80,
    axis: 'vertical',
    particleCount: 8,
    color: 0x2b7a9b,
    ringRadius: 0
  },
  'plasma:bounce': {
    hitStopMs: 25,
    shakeIntensity: 0.006,
    shakeDurationMs: 80,
    axis: 'vertical',
    particleCount: 8,
    color: 0xe68a1e,
    ringRadius: 0
  },
  'hero:death': {
    hitStopMs: 45,
    shakeIntensity: 0.014,
    shakeDurationMs: 150,
    axis: 'radial',
    particleCount: 12,
    color: 0xc94b32,
    ringRadius: 48
  },
  'bumper:hit': {
    hitStopMs: 25,
    shakeIntensity: 0.007,
    shakeDurationMs: 80,
    axis: 'radial',
    particleCount: 8,
    color: 0xd9a13b,
    ringRadius: 34
  },
  'hero:fusion': {
    hitStopMs: 28,
    shakeIntensity: 0.008,
    shakeDurationMs: 90,
    axis: 'radial',
    particleCount: 10,
    color: 0xd9a13b,
    ringRadius: 42
  },
  'hero:fission': {
    hitStopMs: 22,
    shakeIntensity: 0.006,
    shakeDurationMs: 75,
    axis: 'radial',
    particleCount: 8,
    color: 0x52c4d6,
    ringRadius: 36
  },
  'wavefunction:collapse': {
    hitStopMs: 20,
    shakeIntensity: 0.006,
    shakeDurationMs: 75,
    axis: 'radial',
    particleCount: 8,
    color: 0x5d5499,
    ringRadius: 38
  },
  'hero:ghost_surf': {
    hitStopMs: 0,
    shakeIntensity: 0.004,
    shakeDurationMs: 55,
    axis: 'vertical',
    particleCount: 5,
    color: 0x52c4d6,
    ringRadius: 24
  },
  'hero:screen_wrap': {
    hitStopMs: 0,
    shakeIntensity: 0.003,
    shakeDurationMs: 45,
    axis: 'velocity',
    particleCount: 6,
    color: 0x7e4e88,
    ringRadius: 26
  },
  'hero:broglie_crystallize': {
    hitStopMs: 0,
    shakeIntensity: 0.004,
    shakeDurationMs: 60,
    axis: 'vertical',
    particleCount: 6,
    color: 0x76cdd9,
    ringRadius: 28
  }
} as const satisfies Record<string, JuicePreset>;

export type JuicePresetKey = keyof typeof JUICE_PRESETS;

/**
 * Spec-03: Visceral Juice Controller (Hit-Stop, Directional Micro-Shake & Burst Particles).
 *
 * Subscribes to `gameEvents` and manages a bounded hit-stop timer that pauses physics
 * without mutating `delta` passed to `stepHeroPhysics`, while keeping camera shake and
 * lightweight burst particles responsive.
 */
export class JuiceController {
  private scene: JuiceSceneLike | null;
  private camera: JuiceCameraLike | null;
  private graphics: JuiceGraphicsLike | null = null;
  private hitStopRemainingMs = 0;
  private particles: BurstParticle[] = [];
  private rings: ShockwaveRing[] = [];
  private unsubEvents: Array<() => void> = [];
  private destroyed = false;

  constructor(scene: JuiceSceneLike | null, camera?: JuiceCameraLike | null) {
    this.scene = scene;
    this.camera = camera !== undefined ? camera : (scene?.cameras?.main ?? null);
    this.initGraphics();
    this.subscribeEvents();
  }

  /**
   * Re-binds scene camera, graphics layer, and event listeners once Phaser has
   * initialized scene subsystems (`create()`). Fixes silent null camera/graphics
   * when instantiated in a Scene constructor.
   */
  public attach(scene?: JuiceSceneLike | null, camera?: JuiceCameraLike | null): void {
    if (scene !== undefined) {
      this.scene = scene;
    }
    this.destroyed = false;
    this.camera = camera !== undefined ? camera : (this.scene?.cameras?.main ?? this.camera);
    const gfxActive = (this.graphics as { active?: boolean } | null)?.active;
    if (!this.graphics || gfxActive === false) {
      this.graphics = null;
      this.initGraphics();
    }
    if (this.unsubEvents.length === 0) {
      this.subscribeEvents();
    }
  }

  private initGraphics(): void {
    if (!this.scene?.add?.graphics) return;
    try {
      this.graphics = this.scene.add.graphics();
      this.graphics.setDepth?.(95);
    } catch {
      this.graphics = null;
    }
  }

  private resolveOrigin(payload?: { x?: number; y?: number }): { x: number; y: number } {
    if (
      payload &&
      typeof payload.x === 'number' &&
      Number.isFinite(payload.x) &&
      typeof payload.y === 'number' &&
      Number.isFinite(payload.y)
    ) {
      return { x: payload.x, y: payload.y };
    }
    return this.getDefaultOrigin();
  }

  private subscribeEvents(): void {
    this.unsubEvents.push(
      gameEvents.on('pauli:blast', (payload) => {
        this.applyPreset('pauli:blast', this.resolveOrigin(payload));
      }),
      gameEvents.on('tunnel:use', (payload) => {
        this.applyPreset('tunnel:use', this.resolveOrigin(payload));
      }),
      gameEvents.on('hero:wormhole', ({ outX, outY }) => {
        this.applyPreset('hero:wormhole', { x: outX, y: outY });
      }),
      gameEvents.on('platform:shatter', ({ x, y }) => {
        this.applyPreset('platform:shatter', { x, y });
      }),
      gameEvents.on('platform:cracked_break', ({ x, y }) => {
        this.applyPreset('platform:shatter', { x, y });
      }),
      gameEvents.on('liquid:bounce', ({ x, y }) => {
        this.applyPreset('liquid:bounce', { x, y });
      }),
      gameEvents.on('plasma:bounce', ({ x, y }) => {
        this.applyPreset('plasma:bounce', { x, y });
      }),
      gameEvents.on('platform:plasma_bounce', ({ x, y }) => {
        this.applyPreset('plasma:bounce', { x, y });
      }),
      gameEvents.on('hero:death', (payload) => {
        this.applyPreset('hero:death', this.resolveOrigin(payload));
      }),
      gameEvents.on('bumper:hit', ({ x, y }) => {
        this.applyPreset('bumper:hit', { x, y });
      }),
      gameEvents.on('hero:fusion', ({ x, y }) => {
        this.applyPreset('hero:fusion', { x, y });
      }),
      gameEvents.on('hero:fission', ({ x, y }) => {
        this.applyPreset('hero:fission', { x, y });
      }),
      gameEvents.on('wavefunction:collapse', ({ x, y }) => {
        this.applyPreset('wavefunction:collapse', { x, y });
      }),
      gameEvents.on('hero:ghost_surf', ({ x, y }) => {
        this.applyPreset('hero:ghost_surf', { x, y });
      }),
      gameEvents.on('hero:screen_wrap', ({ x, y }) => {
        this.applyPreset('hero:screen_wrap', { x, y });
      }),
      gameEvents.on('hero:broglie_crystallize', () => {
        this.applyPreset('hero:broglie_crystallize', this.getDefaultOrigin());
      }),
      gameEvents.on('level:complete', () => {
        this.reset();
      })
    );
  }

  private getDefaultOrigin(): { x: number; y: number } {
    const mid = this.camera?.midPoint;
    if (mid && Number.isFinite(mid.x) && Number.isFinite(mid.y)) {
      return { x: mid.x, y: mid.y };
    }
    return { x: 0, y: 0 };
  }

  private isReducedEffects(): boolean {
    return isReducedMotionActive();
  }

  private applyPreset(key: JuicePresetKey, origin: { x: number; y: number }): void {
    if (this.destroyed) return;
    const preset = JUICE_PRESETS[key];
    const reduced = this.isReducedEffects();

    this.triggerHitStop(preset.hitStopMs);

    if (reduced) {
      // Accessibility: never shake camera and spawn 0 burst particles/rings in reducedEffects mode.
      return;
    }

    if (this.camera && typeof this.camera.shake === 'function') {
      try {
        this.camera.shake(preset.shakeDurationMs, preset.shakeIntensity);
      } catch {
        // safe fallback
      }
    }

    if (key === 'hero:death' && this.camera && typeof this.camera.flash === 'function') {
      try {
        this.camera.flash(80, 201, 75, 50, false);
      } catch {
        // safe fallback
      }
    }

    this.spawnBurst(origin.x, origin.y, preset, key);
  }

  /**
   * Spawns directional brass sparks and a crisp graze ring on hazard near-miss.
   * Honors `isReducedMotionActive()` and never alters physics timing.
   */
  public spawnNearMissSparks(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    extreme: boolean
  ): void {
    if (this.destroyed || this.isReducedEffects()) return;
    const baseAngle = Math.atan2(dirY, dirX);
    const count = extreme ? 7 : 4;
    this.rings.push({
      x,
      y,
      radius: 4,
      maxRadius: extreme ? 26 : 18,
      color: extreme ? 0xd9a13b : 0xe5dfd3,
      lifeMs: 0,
      maxLifeMs: extreme ? 190 : 145,
      lineWidth: extreme ? 2.2 : 1.4
    });
    for (let i = 0; i < count; i++) {
      const spread = (i / Math.max(1, count - 1) - 0.5) * 1.1;
      const angle = baseAngle + spread;
      const speed = (extreme ? 135 : 95) + (i % 2) * 35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: extreme ? 3.8 : 2.8,
        color: i % 2 === 0 ? 0xd9a13b : 0xf6f3ec,
        lifeMs: 0,
        maxLifeMs: extreme ? 240 : 180,
        gravity: 160,
        drag: 2.8,
        angle: 0,
        angularVel: 0,
        shape: 'diamond'
      });
    }
  }

  private spawnBurst(x: number, y: number, preset: JuicePreset, key: JuicePresetKey): void {
    if (preset.ringRadius > 0) {
      this.rings.push({
        x,
        y,
        radius: 6,
        maxRadius: preset.ringRadius,
        color: preset.color,
        lifeMs: 0,
        maxLifeMs: 220,
        lineWidth: key === 'pauli:blast' ? 3 : 2
      });
    }

    const count = preset.particleCount;
    for (let i = 0; i < count; i++) {
      const ratio = count > 0 ? i / count : 0;
      const jitter = Math.sin((i + 1) * 12.9898 + x * 0.013 + y * 0.017);
      const jitter2 = Math.cos((i + 1) * 78.233 + x * 0.019);
      let vx: number;
      let vy: number;
      let gravity = 0;
      let shape: BurstShape = 'shard';
      let drag = 1.8;

      if (key === 'platform:shatter') {
        const spread = (ratio - 0.5) * 190 + jitter * 28;
        vx = spread;
        vy = 50 + (i % 4) * 32 + jitter2 * 18;
        gravity = 460;
        shape = 'tile';
        drag = 0.8;
      } else if (key === 'liquid:bounce' || key === 'plasma:bounce') {
        const angle = -Math.PI * (0.18 + ratio * 0.64) + jitter * 0.16;
        const speed = 95 + (i % 3) * 36 + jitter2 * 18;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        gravity = 340;
        shape = 'droplet';
        drag = 1.0;
      } else if (key === 'tunnel:use') {
        vx = (i % 2 === 0 ? 1 : -1) * (115 + i * 18 + Math.abs(jitter) * 24);
        vy = (ratio - 0.5) * 46 + jitter2 * 14;
        shape = 'diamond';
        drag = 2.6;
      } else {
        const angle = ratio * Math.PI * 2 + jitter * 0.24;
        const speed = 105 + (i % 3) * 48 + jitter2 * 22;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        shape = i % 2 === 0 ? 'shard' : 'diamond';
        drag = 2.2;
      }

      this.particles.push({
        x,
        y,
        vx,
        vy,
        size: key === 'platform:shatter' ? 5.5 : 4 + (i % 2) * 1.4,
        color: preset.color,
        lifeMs: 0,
        maxLifeMs: 210 + (i % 3) * 50,
        gravity,
        angle: jitter * Math.PI,
        angularVel: (i % 2 === 0 ? 1 : -1) * (4 + Math.abs(jitter2) * 6),
        drag,
        shape
      });
    }
  }

  /**
   * Triggers a hit-stop freeze clamped strictly to [0, 60] ms (or [0, 15] ms when reducedEffects is active).
   */
  public triggerHitStop(ms: number): void {
    if (this.destroyed || !Number.isFinite(ms) || ms <= 0) return;
    const maxAllowed = this.isReducedEffects() ? REDUCED_EFFECTS_MAX_HIT_STOP_MS : MAX_HIT_STOP_MS;
    const clamped = Math.max(0, Math.min(maxAllowed, ms));
    this.hitStopRemainingMs = Math.min(maxAllowed, Math.max(this.hitStopRemainingMs, clamped));
  }

  public getHitStopRemainingMs(): number {
    return this.hitStopRemainingMs;
  }

  public isFrozen(): boolean {
    return this.hitStopRemainingMs > 0;
  }

  public getActiveParticleCount(): number {
    return this.particles.length;
  }

  public getActiveRingCount(): number {
    return this.rings.length;
  }

  /**
   * Advances hit-stop timer and burst visuals.
   * Returns `true` while physics should remain frozen for the current frame.
   */
  public update(deltaMs: number): boolean {
    if (this.destroyed) return false;
    const safeDelta = Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;

    this.updateVisuals(safeDelta);

    if (this.hitStopRemainingMs > 0) {
      this.hitStopRemainingMs = Math.max(0, this.hitStopRemainingMs - safeDelta);
      return true;
    }

    return false;
  }

  private updateVisuals(deltaMs: number): void {
    const dtSec = deltaMs / 1000;

    if (this.particles.length > 0) {
      let writeIdx = 0;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.lifeMs += deltaMs;
        if (p.lifeMs < p.maxLifeMs) {
          const damp = Math.exp(-p.drag * dtSec);
          p.vx *= damp;
          p.vy = p.vy * damp + p.gravity * dtSec;
          p.x += p.vx * dtSec;
          p.y += p.vy * dtSec;
          p.angle += p.angularVel * dtSec;
          this.particles[writeIdx++] = p;
        }
      }
      this.particles.length = writeIdx;
    }

    if (this.rings.length > 0) {
      let writeIdx = 0;
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i];
        r.lifeMs += deltaMs;
        if (r.lifeMs < r.maxLifeMs) {
          const t = r.lifeMs / r.maxLifeMs;
          const eased = 1 - (1 - t) ** 2;
          r.radius = 6 + (r.maxRadius - 6) * eased;
          this.rings[writeIdx++] = r;
        }
      }
      this.rings.length = writeIdx;
    }

    if (!this.graphics) return;
    try {
      this.graphics.clear();
      for (const r of this.rings) {
        const alpha = Math.max(0, 1 - r.lifeMs / r.maxLifeMs);
        this.graphics.lineStyle(r.lineWidth, r.color, alpha);
        this.graphics.strokeCircle(r.x, r.y, r.radius);
      }
      const g = this.graphics;
      const canPoly =
        typeof g.beginPath === 'function' &&
        typeof g.moveTo === 'function' &&
        typeof g.lineTo === 'function' &&
        typeof g.closePath === 'function' &&
        typeof g.fillPath === 'function';
      for (const p of this.particles) {
        const lifeT = p.lifeMs / p.maxLifeMs;
        const alpha = Math.max(0, 1 - lifeT);
        const s = p.size * (1 - lifeT * 0.55);
        g.fillStyle(p.color, alpha);
        if (canPoly && p.shape !== 'tile') {
          const cos = Math.cos(p.angle);
          const sin = Math.sin(p.angle);
          const len = p.shape === 'diamond' ? s * 1.15 : s * 1.25;
          const wid = p.shape === 'droplet' ? s * 0.52 : s * 0.62;
          g.beginPath?.();
          g.moveTo?.(p.x + cos * len, p.y + sin * len);
          g.lineTo?.(p.x - sin * wid, p.y + cos * wid);
          g.lineTo?.(p.x - cos * (len * 0.72), p.y - sin * (len * 0.72));
          g.lineTo?.(p.x + sin * wid, p.y - cos * wid);
          g.closePath?.();
          g.fillPath?.();
        } else if (typeof g.fillTriangle === 'function' && p.shape === 'shard') {
          const cos = Math.cos(p.angle);
          const sin = Math.sin(p.angle);
          g.fillTriangle(
            p.x + cos * s,
            p.y + sin * s,
            p.x - sin * s * 0.7,
            p.y + cos * s * 0.7,
            p.x - cos * s * 0.8,
            p.y - sin * s * 0.8
          );
        } else {
          g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
      }
    } catch {
      // safe fallback
    }
  }

  /**
   * Immediately clears hit-stop freeze and active burst visuals (e.g. on quickRespawn or level end).
   */
  public reset(): void {
    this.hitStopRemainingMs = 0;
    this.particles = [];
    this.rings = [];
    try {
      this.graphics?.clear();
    } catch {
      // safe fallback
    }
  }

  public destroy(): void {
    this.destroyed = true;
    for (const unsub of this.unsubEvents) {
      unsub();
    }
    this.unsubEvents = [];
    this.hitStopRemainingMs = 0;
    this.particles = [];
    this.rings = [];
    try {
      this.graphics?.destroy?.();
    } catch {
      // safe fallback
    }
    this.graphics = null;
  }
}

export default JuiceController;
