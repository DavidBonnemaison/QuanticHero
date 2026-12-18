import Phaser from 'phaser';
import { isReducedMotionActive } from '../audio/BeatPulseTracker';
import type Hero from '../scenes/Hero';
import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';

export interface VortexParticle {
  angle: number;
  radius: number;
  speed: number;
  angularSpeed: number;
  size: number;
  color: number;
  alpha: number;
}

interface DiveStreakEffect {
  x: number;
  y: number;
  elapsedMs: number;
  durationMs: number;
}

interface WaveDashShockwave {
  x: number;
  y: number;
  elapsedMs: number;
  durationMs: number;
}

interface CollectWaveEffect {
  x: number;
  y: number;
  color: number;
  maxRadius: number;
  elapsedMs: number;
  durationMs: number;
}

interface TrailDot {
  x: number;
  y: number;
  ageMs: number;
}

interface HeroTrailState {
  lastX: number;
  lastY: number;
  distAccum: number;
  dots: TrailDot[];
}

export class QuantumEffectsManager {
  private static readonly TRAIL_DOT_SPACING_PX = 12;
  private static readonly MAX_TRAIL_DOTS = 22;
  private static readonly TRAIL_DOT_MAX_AGE_MS = 650;
  private static readonly TRAIL_TELEPORT_RESET_PX = 160;

  private scene: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics;
  private vortexParticles: VortexParticle[] = [];
  private diveStreaks: DiveStreakEffect[] = [];
  private waveDashRings: WaveDashShockwave[] = [];
  private collectWaves: CollectWaveEffect[] = [];
  private heroTrails = new Map<Hero, HeroTrailState>();
  private maxParticles = 24;
  private reducedParticles = 6;
  private elementAccentColors: number[] = [];

  private isReducedEffects = false;
  private isAutoThrottleActive = false;
  private lowFpsCounter = 0;
  private normalFpsCounter = 0;
  private unsubStore: (() => void) | null = null;
  private unsubEvents: Array<() => void> = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    // Maquette Épurée pipeline: strictly normal blending (zero additive glow)
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(15);
    this.graphics.setBlendMode(Phaser.BlendModes.NORMAL);

    // Initial state from store
    this.isReducedEffects = useGameStore.getState().reducedEffects ?? false;
    this.unsubStore = useGameStore.subscribe((state) => {
      this.isReducedEffects = state.reducedEffects;
    });

    this.unsubEvents.push(
      gameEvents.on('hero:dive', ({ x, y }) => {
        this.diveStreaks.push({ x, y, elapsedMs: 0, durationMs: 180 });
      }),
      gameEvents.on('hero:wavedash', ({ x, y }) => {
        this.waveDashRings.push({ x, y, elapsedMs: 0, durationMs: 240 });
      })
    );

    this.initVortexParticles();
  }

  private initVortexParticles(): void {
    this.vortexParticles = [];
    const colors =
      this.elementAccentColors.length > 0
        ? [...this.elementAccentColors, 0x52c4d6, 0xd9a13b, 0x2f3a4d]
        : [0x52c4d6, 0x7e4e88, 0xd9a13b, 0x2f3a4d, 0x6b7685];

    for (let i = 0; i < this.maxParticles; i++) {
      this.vortexParticles.push({
        angle: Phaser.Math.FloatBetween(0, Math.PI * 2),
        radius: Phaser.Math.FloatBetween(15, 78),
        speed: Phaser.Math.FloatBetween(0.35, 0.9),
        angularSpeed: Phaser.Math.FloatBetween(0.025, 0.055),
        size: Phaser.Math.FloatBetween(1.4, 2.2),
        color: colors[i % colors.length],
        alpha: Phaser.Math.FloatBetween(0.32, 0.62)
      });
    }
  }

  public setElementAccentColors(colors: number[]): void {
    this.elementAccentColors = colors.filter((c) => Number.isFinite(c));
    this.initVortexParticles();
  }

  public getIsReduced(): boolean {
    return isReducedMotionActive(this.isReducedEffects) || this.isAutoThrottleActive;
  }

  public spawnCollectWave(
    x: number,
    y: number,
    color = 0x52c4d6,
    maxRadius = 34,
    durationMs = 160
  ): void {
    if (this.getIsReduced()) return;
    this.collectWaves.push({ x, y, color, maxRadius, elapsedMs: 0, durationMs });
  }

  public getIsAutoThrottled(): boolean {
    return this.isAutoThrottleActive;
  }

  public setReducedEffects(reduced: boolean): void {
    this.isReducedEffects = reduced;
  }

  /**
   * Monitor frame rate performance and automatically activate reduced effects
   * if FPS drops below 50 FPS for several consecutive frames.
   */
  private checkPerformance(): void {
    const fps = this.scene.game?.loop?.actualFps ?? 60;
    if (fps > 0 && fps < 50) {
      this.lowFpsCounter++;
      this.normalFpsCounter = 0;
      if (this.lowFpsCounter > 60 && !this.isAutoThrottleActive) {
        this.isAutoThrottleActive = true;
      }
    } else if (fps >= 56) {
      this.normalFpsCounter++;
      this.lowFpsCounter = 0;
      if (this.normalFpsCounter > 90 && this.isAutoThrottleActive) {
        this.isAutoThrottleActive = false;
      }
    }
  }

  /**
   * Main render loop called from Scene update
   */
  public update(
    time: number,
    delta: number,
    heroes: Hero[],
    portal?: Phaser.GameObjects.Sprite | Phaser.Physics.Arcade.Sprite,
    isTimeDilationActive = false,
    coherence = 0
  ): void {
    this.checkPerformance();
    this.graphics.clear();

    const isReduced = this.getIsReduced();

    // 1. Render 14px dotted trajectory & subtle matte coherence/motion geometry
    this.renderDeBroglieWaves(time, delta, heroes, isReduced, isTimeDilationActive, coherence);

    // 2. Render Dive geometric lines & Wave-Dash matte ripples
    this.renderDiveAndWaveDashVfx(delta, isReduced);

    // 3. Render subtle matte portal rings & inward orbital specks
    if (portal?.active) {
      this.renderSpacetimeDistortion(time, delta, portal, isReduced);
    }
  }

  private renderDiveAndWaveDashVfx(delta: number, isReduced: boolean): void {
    const dtMs = Math.max(0, delta);

    for (let i = this.diveStreaks.length - 1; i >= 0; i--) {
      const fx = this.diveStreaks[i];
      fx.elapsedMs += dtMs;
      if (fx.elapsedMs >= fx.durationMs) {
        this.diveStreaks.splice(i, 1);
        continue;
      }
      const progress = fx.elapsedMs / fx.durationMs;
      const alpha = (1 - progress) * 0.6;
      const len = 30 + progress * 30;
      this.graphics.lineStyle(isReduced ? 1.5 : 2.5, 0x52c4d6, alpha);
      this.graphics.lineBetween(fx.x, fx.y - 10, fx.x, fx.y + len);
      if (!isReduced) {
        this.graphics.lineStyle(1, 0x2f3a4d, alpha * 0.75);
        this.graphics.lineBetween(fx.x - 8, fx.y, fx.x - 8, fx.y + len * 0.65);
        this.graphics.lineBetween(fx.x + 8, fx.y, fx.x + 8, fx.y + len * 0.65);
      }
    }

    for (let i = this.waveDashRings.length - 1; i >= 0; i--) {
      const ring = this.waveDashRings[i];
      ring.elapsedMs += dtMs;
      if (ring.elapsedMs >= ring.durationMs) {
        this.waveDashRings.splice(i, 1);
        continue;
      }
      const progress = ring.elapsedMs / ring.durationMs;
      const alpha = (1 - progress) * 0.65;
      const radiusX = 16 + progress * 44;
      const radiusY = 7 + progress * 16;
      this.graphics.lineStyle(isReduced ? 1.5 : 2, 0x52c4d6, alpha);
      this.graphics.strokeEllipse(ring.x, ring.y + 16, radiusX * 2, radiusY * 2);
      if (!isReduced) {
        this.graphics.lineStyle(1.5, 0xd9a13b, alpha * 0.75);
        this.graphics.strokeCircle(ring.x, ring.y + 14, 12 + progress * 30);
      }
    }

    for (let i = this.collectWaves.length - 1; i >= 0; i--) {
      const wave = this.collectWaves[i];
      wave.elapsedMs += dtMs;
      if (wave.elapsedMs >= wave.durationMs) {
        this.collectWaves.splice(i, 1);
        continue;
      }
      const progress = wave.elapsedMs / wave.durationMs;
      const alpha = (1 - progress) * 0.65;
      const radius = 8 + progress * wave.maxRadius;
      this.graphics.lineStyle(2, wave.color, alpha);
      this.graphics.strokeCircle(wave.x, wave.y, radius);
    }
  }

  /**
   * Render distance-driven 14px #6B7685 dotted trajectory & subtle matte coherence/motion marks.
   */
  private renderDeBroglieWaves(
    time: number,
    delta: number,
    heroes: Hero[],
    isReduced: boolean,
    isTimeDilationActive = false,
    coherence = 0
  ): void {
    const clampedCoherence = Math.max(0, Math.min(1, coherence));
    const dtMs = Math.max(0, delta);

    // Prune destroyed or inactive hero trail buffers
    for (const [trackedHero] of this.heroTrails) {
      if (!heroes.includes(trackedHero) || !trackedHero.active) {
        this.heroTrails.delete(trackedHero);
      }
    }

    if (isReduced) {
      // Minimal single matte geometric mark only in FX:LO mode
      if (clampedCoherence >= 0.55) {
        const ringColor = clampedCoherence >= 0.85 ? 0xd9a13b : 0x7e4e88;
        const ringAlpha = clampedCoherence >= 0.85 ? 0.48 : 0.35;
        for (const hero of heroes) {
          if (!hero || !hero.active) continue;
          this.graphics.lineStyle(1.5, ringColor, ringAlpha);
          this.graphics.strokeCircle(hero.x, hero.y, 20);
        }
      }
      return;
    }

    for (const hero of heroes) {
      if (!hero || !hero.active) continue;

      // 1. Update & render 14 px distance-driven #6B7685 breadcrumb dots
      let trail = this.heroTrails.get(hero);
      if (!trail) {
        trail = { lastX: hero.x, lastY: hero.y, distAccum: 0, dots: [] };
        this.heroTrails.set(hero, trail);
      } else {
        const dx = hero.x - trail.lastX;
        const dy = hero.y - trail.lastY;
        const dist = Math.hypot(dx, dy);
        if (dist > QuantumEffectsManager.TRAIL_TELEPORT_RESET_PX) {
          // Teleport / respawn / screen-wrap jump: reset breadcrumb buffer cleanly
          trail.dots = [];
          trail.distAccum = 0;
          trail.lastX = hero.x;
          trail.lastY = hero.y;
        } else if (dist > 0) {
          let remaining = trail.distAccum + dist;
          const stepX = dx / dist;
          const stepY = dy / dist;
          let emitCursor = QuantumEffectsManager.TRAIL_DOT_SPACING_PX - trail.distAccum;
          while (remaining >= QuantumEffectsManager.TRAIL_DOT_SPACING_PX) {
            const dotX = trail.lastX + stepX * emitCursor;
            const dotY = trail.lastY + stepY * emitCursor;
            trail.dots.push({ x: dotX, y: dotY, ageMs: 0 });
            if (trail.dots.length > QuantumEffectsManager.MAX_TRAIL_DOTS) {
              trail.dots.shift();
            }
            remaining -= QuantumEffectsManager.TRAIL_DOT_SPACING_PX;
            emitCursor += QuantumEffectsManager.TRAIL_DOT_SPACING_PX;
          }
          trail.distAccum = remaining;
          trail.lastX = hero.x;
          trail.lastY = hero.y;
        }
      }

      for (let i = trail.dots.length - 1; i >= 0; i--) {
        const dot = trail.dots[i];
        dot.ageMs += dtMs;
        if (dot.ageMs >= QuantumEffectsManager.TRAIL_DOT_MAX_AGE_MS) {
          trail.dots.splice(i, 1);
        }
      }

      const dotCount = trail.dots.length;
      for (let i = 1; i < dotCount; i++) {
        const prev = trail.dots[i - 1];
        const curr = trail.dots[i];
        const recency = i / Math.max(1, dotCount - 1);
        const life = Math.max(0, 1 - curr.ageMs / QuantumEffectsManager.TRAIL_DOT_MAX_AGE_MS);
        const alpha = 0.72 * recency * life;
        if (alpha > 0.03) {
          this.graphics.lineStyle(1.6, 0x6b7685, alpha);
          const midX = prev.x + (curr.x - prev.x) * 0.5;
          const midY = prev.y + (curr.y - prev.y) * 0.5;
          this.graphics.lineBetween(prev.x, prev.y, midX, midY);
        }
      }

      const vx = hero.body?.velocity.x ?? 0;
      const vy = hero.body?.velocity.y ?? 0;
      const speed = Math.sqrt(vx * vx + vy * vy);

      // 2. Crisp matte coherence halo (zero neon bloom)
      if (clampedCoherence >= 0.55) {
        const isHyper = clampedCoherence >= 0.85;
        const haloColor = isHyper ? 0xd9a13b : 0x7e4e88;
        const pulse = Math.sin(time * (isHyper ? 0.01 : 0.007));
        const haloRadius = (isHyper ? 25 : 22) + pulse * 2;
        this.graphics.lineStyle(isHyper ? 2 : 1.5, haloColor, isHyper ? 0.52 : 0.36);
        this.graphics.strokeCircle(hero.x, hero.y, haloRadius);
        if (isHyper) {
          this.graphics.lineStyle(1, 0x52c4d6, 0.42);
          this.graphics.strokeCircle(hero.x, hero.y, haloRadius + 4.5 - pulse * 1.5);
        }
      }

      // 3. Subtle cyan matte ring under Time Dilation
      if (isTimeDilationActive && speed >= 10) {
        this.graphics.lineStyle(1.5, 0x52c4d6, 0.32);
        this.graphics.strokeCircle(hero.x, hero.y, 24);
      }

      // 4. Clean matte architectural motion contour + expanding de Broglie phase waves
      if (speed > 90) {
        const waveAccent = this.elementAccentColors[0] ?? 0x52c4d6;
        const invSpeed = 1 / speed;
        const nVx = vx * invSpeed;
        const nVy = vy * invSpeed;
        for (let w = 0; w < 2; w++) {
          const wavePhase = (((time * 0.0024 + w * 0.5) % 1) + 1) % 1;
          const waveRadius = 13 + wavePhase * 15;
          const waveAlpha = (1 - wavePhase) * 0.28;
          this.graphics.lineStyle(1.3, waveAccent, waveAlpha);
          this.graphics.strokeCircle(
            hero.x - nVx * (6 + wavePhase * 16),
            hero.y - nVy * (6 + wavePhase * 16),
            waveRadius
          );
        }
      }

      if (speed >= 20) {
        const ringColor = hero.isFocused ? 0x52c4d6 : 0x7e4e88;
        const alpha = Math.min(0.28, 0.14 + (speed / 350) * 0.14);
        this.graphics.lineStyle(1.25, ringColor, alpha);
        this.graphics.strokeCircle(hero.x, hero.y, 19);
      }
    }
  }

  /**
   * Render clean matte geometric rings, beacon ripple & inward orbital vortex particles around Portal
   */
  private renderSpacetimeDistortion(
    time: number,
    delta: number,
    portal: Phaser.GameObjects.Sprite | Phaser.Physics.Arcade.Sprite,
    isReduced: boolean
  ): void {
    const portalCenterX = portal.x;
    const portalCenterY = portal.y;
    const accentPalette = this.elementAccentColors;

    // 1. Concentric matte orbital ellipses tinted by spectroscopic accents
    const distortionRings = isReduced ? 1 : 4;
    for (let r = 0; r < distortionRings; r++) {
      const angleOffset = time * 0.0016 * (r % 2 === 0 ? 1 : -1) + r * 1.15;
      const ringRadius = 22 + r * 11 + Math.sin(time * 0.0028 + r) * 2.2;
      const ringAlpha = (0.34 - r * 0.055) * (isReduced ? 0.65 : 1);
      const fallbackColor = r % 2 === 0 ? 0x52c4d6 : 0xd9a13b;
      const ringColor =
        accentPalette.length > 0 && r % 2 === 0
          ? accentPalette[(r >> 1) % accentPalette.length]
          : fallbackColor;

      this.graphics.lineStyle(1.35, ringColor, ringAlpha);
      this.graphics.strokeEllipse(
        portalCenterX,
        portalCenterY,
        ringRadius * 1.35,
        ringRadius * 0.85
      );

      if (!isReduced) {
        const spiralX = portalCenterX + Math.cos(angleOffset) * (ringRadius * 0.675);
        const spiralY = portalCenterY + Math.sin(angleOffset) * (ringRadius * 0.425);
        const nodeColor =
          accentPalette.length > 0 ? accentPalette[r % accentPalette.length] : 0xd9a13b;
        this.graphics.fillStyle(nodeColor, Math.min(0.85, ringAlpha * 1.45));
        this.graphics.fillCircle(spiralX, spiralY, 2.0);
      }
    }

    // 2. Continuous expanding matte beacon ripple every 1.3 s (BlendModes.NORMAL)
    if (!isReduced) {
      const rippleT = (((time % 1300) + 1300) % 1300) / 1300;
      const rippleRadius = 18 + rippleT * 52;
      const rippleAlpha = (1 - rippleT) * 0.42;
      const beaconColor = accentPalette[0] ?? 0x52c4d6;
      this.graphics.lineStyle(1.6, beaconColor, rippleAlpha);
      this.graphics.strokeCircle(portalCenterX, portalCenterY, rippleRadius);
    }

    // 3. Inward-spiraling vortex particles with directional tail streaks
    const activeCount = isReduced ? this.reducedParticles : this.maxParticles;
    const stepMultiplier = Math.min(delta / 16.6, 2.5);

    for (let i = 0; i < activeCount; i++) {
      const p = this.vortexParticles[i];
      if (!p) continue;
      const radialAccel = 1 + 20 / (p.radius + 6);
      const radStep = p.speed * stepMultiplier * radialAccel;
      p.radius -= radStep;
      const angularAccel = 1 + 14 / (p.radius + 5);
      const angStep = p.angularSpeed * stepMultiplier * angularAccel;
      p.angle += angStep;

      let wrapped = false;
      if (p.radius < 8) {
        p.radius = Phaser.Math.FloatBetween(58, 78);
        p.angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        wrapped = true;
      }

      const px = portalCenterX + Math.cos(p.angle) * p.radius;
      const py = portalCenterY + Math.sin(p.angle) * (p.radius * 0.68);
      const proximity = Math.min(1, 1 - p.radius / 80);
      const currentAlpha = p.alpha * (0.28 + proximity * 0.5);

      if (!isReduced && !wrapped && typeof this.graphics.lineBetween === 'function') {
        const tailAngle = p.angle - Math.max(0.09, angStep * 2.6);
        const tailRadius = Math.min(78, p.radius + Math.max(3, radStep * 2.8));
        const tailX = portalCenterX + Math.cos(tailAngle) * tailRadius;
        const tailY = portalCenterY + Math.sin(tailAngle) * (tailRadius * 0.68);
        this.graphics.lineStyle(Math.max(1, p.size * 0.72), p.color, currentAlpha * 0.75);
        this.graphics.lineBetween(tailX, tailY, px, py);
      }

      this.graphics.fillStyle(p.color, currentAlpha);
      this.graphics.fillCircle(px, py, Math.min(2.3, p.size));
    }
  }

  /**
   * Clean up graphics object and subscriptions
   */
  public destroy(): void {
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }
    for (const unsub of this.unsubEvents) {
      unsub();
    }
    this.unsubEvents = [];
    if (this.graphics) {
      this.graphics.destroy();
    }
    this.vortexParticles = [];
    this.diveStreaks = [];
    this.waveDashRings = [];
    this.collectWaves = [];
    this.heroTrails.clear();
  }
}

export default QuantumEffectsManager;
