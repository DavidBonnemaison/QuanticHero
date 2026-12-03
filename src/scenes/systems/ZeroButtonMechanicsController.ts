import type Phaser from 'phaser';
import { PHYSICS } from '../../physics/constants';
import {
  BUMPER_COOLDOWN_MS,
  type CosmicClonePosition,
  type CosmicCloneSample,
  type RhythmLaserPhase,
  computeBumperImpulse,
  computeGravityWellAccel,
  isRhythmLaserActive,
  resolveLocalGravity,
  sampleCosmicClonePosition
} from '../../physics/zeroButtonMechanics';
import { useGameStore } from '../../store';
import type {
  CosmicCloneConfig,
  DirectionalBumper,
  GravityWell,
  LevelData,
  LocalGravityZone,
  RhythmLaser
} from '../../types';
import type Hero from '../Hero';

export type ZeroButtonSceneLike = Pick<Phaser.Scene, 'add'> &
  Partial<Pick<Phaser.Scene, 'physics' | 'cameras' | 'time'>>;

export interface ZeroButtonMechanicsCallbacks {
  onKillHero: (hero: Hero) => void;
  onBumperHit: (hero: Hero, bumper: DirectionalBumper, vx: number, vy: number) => void;
  onLaserTelegraphTick?: (laser: RhythmLaser) => void;
}

const COSMIC_CLONE_HIT_RADIUS = 22;
const COSMIC_CLONE_MAX_SAMPLES = 720;
const HERO_BUMPER_PAD = 14;
const BUMPER_FLASH_MS = 180;

/**
 * Phaser controller for the 5 "Zero Extra Button" portrait mechanics (Spec-04B):
 * 1. BPM-synced Rhythm Lasers (`rhythmLasers`)
 * 2. Attract / Repel Gravity Wells (`gravityWells`)
 * 3. Local Gravity Zones (`localGravityZones`)
 * 4. Cosmic Clone Hunter (`cosmicClone`)
 * 5. Neon Directional Bumpers (`directionalBumpers`)
 */
export class ZeroButtonMechanicsController {
  private readonly scene: ZeroButtonSceneLike;
  private graphics: Phaser.GameObjects.Graphics | null = null;

  private rhythmLasers: RhythmLaser[] = [];
  private gravityWells: GravityWell[] = [];
  private localGravityZones: LocalGravityZone[] = [];
  private cosmicClone: CosmicCloneConfig | null = null;
  private directionalBumpers: DirectionalBumper[] = [];

  private laserPhases = new Map<string, RhythmLaserPhase>();
  private heroBaseUpsideDown = new Map<Hero, 1 | -1>();
  private cloneHistory: CosmicCloneSample[] = [];
  private cosmicClonePos: CosmicClonePosition = { x: 0, y: 0, active: false };
  private bumperCooldowns = new Map<string, number>();
  private bumperFlashUntil: number[] = [];

  constructor(scene: ZeroButtonSceneLike) {
    this.scene = scene;
  }

  public setup(levelData: LevelData): void {
    this.rhythmLasers = levelData.rhythmLasers ? [...levelData.rhythmLasers] : [];
    this.gravityWells = levelData.gravityWells ? [...levelData.gravityWells] : [];
    this.localGravityZones = levelData.localGravityZones ? [...levelData.localGravityZones] : [];
    this.cosmicClone = levelData.cosmicClone ? { ...levelData.cosmicClone } : null;
    this.directionalBumpers = levelData.directionalBumpers ? [...levelData.directionalBumpers] : [];

    if (!this.graphics && this.scene.add?.graphics) {
      this.graphics = this.scene.add.graphics();
      this.graphics.setDepth(14);
    }

    this.reset();
  }

  public hasAnyMechanic(): boolean {
    return (
      this.rhythmLasers.length > 0 ||
      this.gravityWells.length > 0 ||
      this.localGravityZones.length > 0 ||
      this.cosmicClone !== null ||
      this.directionalBumpers.length > 0
    );
  }

  public getCosmicClonePosition(): CosmicClonePosition {
    return { ...this.cosmicClonePos };
  }

  public getCloneHistoryLength(): number {
    return this.cloneHistory.length;
  }

  public update(
    deltaMs: number,
    elapsedMs: number,
    bpm: number,
    heroes: Hero[],
    callbacks: ZeroButtonMechanicsCallbacks
  ): void {
    if (!this.hasAnyMechanic()) {
      this.graphics?.clear();
      return;
    }

    const dtSec = Math.max(0, deltaMs) / 1000;
    const reducedEffects = Boolean(useGameStore.getState().reducedEffects);
    const activeHeroes = heroes.filter((h) => h?.active && !h.enteredPortal);

    // 1. Local Gravity Zones
    this.updateLocalGravityZones(activeHeroes, dtSec);

    // 2. Gravity Wells
    this.updateGravityWells(activeHeroes, dtSec);

    // 3. Directional Bumpers
    this.updateDirectionalBumpers(activeHeroes, elapsedMs, callbacks);

    // 4. Rhythm Lasers
    const laserStates = this.updateRhythmLasers(activeHeroes, elapsedMs, bpm, callbacks);

    // 5. Cosmic Clone
    this.updateCosmicClone(activeHeroes, elapsedMs, callbacks);

    // Render all active mechanics
    this.render(elapsedMs, laserStates, reducedEffects);
  }

  public reset(): void {
    // Restore any hero whose gravity was overridden by a local gravity zone
    for (const [hero, baseSign] of this.heroBaseUpsideDown.entries()) {
      if (hero?.active) {
        this.applyHeroGravitySign(hero, baseSign);
      }
    }
    this.heroBaseUpsideDown.clear();
    this.laserPhases.clear();
    this.cloneHistory = [];
    this.cosmicClonePos = { x: 0, y: 0, active: false };
    this.bumperCooldowns.clear();
    this.bumperFlashUntil = this.directionalBumpers.map(() => 0);
    this.graphics?.clear();
  }

  public destroy(): void {
    this.reset();
    this.graphics?.destroy();
    this.graphics = null;
    this.rhythmLasers = [];
    this.gravityWells = [];
    this.localGravityZones = [];
    this.cosmicClone = null;
    this.directionalBumpers = [];
  }

  private applyHeroGravitySign(hero: Hero, sign: 1 | -1): void {
    if (typeof hero.setGravityInverted === 'function') {
      hero.setGravityInverted(sign === -1);
    } else {
      hero.upsideDown = sign;
      if (typeof hero.setFlipY === 'function') {
        hero.setFlipY(sign === -1);
      }
    }
  }

  private isHeroInvulnerable(hero: Hero): boolean {
    return typeof hero.isPhaseDashInvulnerable === 'function' && hero.isPhaseDashInvulnerable();
  }

  private setHeroVelocity(hero: Hero, vx: number, vy: number): void {
    if (typeof hero.setVelocity === 'function') {
      hero.setVelocity(vx, vy);
    } else if (hero.body && 'velocity' in hero.body) {
      hero.body.velocity.x = vx;
      hero.body.velocity.y = vy;
    }
  }

  private updateLocalGravityZones(heroes: Hero[], dtSec: number): void {
    if (this.localGravityZones.length === 0) return;
    const worldGravityAbs = Math.abs(this.scene.physics?.world?.gravity?.y ?? PHYSICS.GRAVITY_Y);

    for (const hero of heroes) {
      const resolved = resolveLocalGravity(hero.x, hero.y, this.localGravityZones);
      if (resolved.active) {
        if (!this.heroBaseUpsideDown.has(hero)) {
          this.heroBaseUpsideDown.set(hero, hero.upsideDown === -1 ? -1 : 1);
        }
        if (hero.upsideDown !== resolved.gravitySign) {
          this.applyHeroGravitySign(hero, resolved.gravitySign);
        }
        if (resolved.gravityScale !== 1 && hero.body && 'velocity' in hero.body && dtSec > 0) {
          const extraVy =
            worldGravityAbs * (resolved.gravityScale - 1) * resolved.gravitySign * dtSec;
          this.setHeroVelocity(hero, hero.body.velocity.x, hero.body.velocity.y + extraVy);
        }
      } else if (this.heroBaseUpsideDown.has(hero)) {
        const baseSign = this.heroBaseUpsideDown.get(hero) ?? 1;
        this.applyHeroGravitySign(hero, baseSign);
        this.heroBaseUpsideDown.delete(hero);
      }
    }
  }

  private updateGravityWells(heroes: Hero[], dtSec: number): void {
    if (this.gravityWells.length === 0 || dtSec <= 0) return;

    for (const hero of heroes) {
      const body = hero.body as Phaser.Physics.Arcade.Body | null | undefined;
      if (!body || !('velocity' in body)) continue;

      let totalAx = 0;
      let totalAy = 0;
      for (const well of this.gravityWells) {
        const { ax, ay } = computeGravityWellAccel(hero.x, hero.y, well);
        totalAx += ax;
        totalAy += ay;
      }

      if (totalAx !== 0 || totalAy !== 0) {
        this.setHeroVelocity(
          hero,
          body.velocity.x + totalAx * dtSec,
          body.velocity.y + totalAy * dtSec
        );
      }
    }
  }

  private updateDirectionalBumpers(
    heroes: Hero[],
    elapsedMs: number,
    callbacks: ZeroButtonMechanicsCallbacks
  ): void {
    if (this.directionalBumpers.length === 0) return;

    for (let i = 0; i < this.directionalBumpers.length; i++) {
      const bumper = this.directionalBumpers[i];
      const hitRadius = bumper.radius + HERO_BUMPER_PAD;

      for (let hIdx = 0; hIdx < heroes.length; hIdx++) {
        const hero = heroes[hIdx];
        const dist = Math.hypot(hero.x - bumper.x, hero.y - bumper.y);
        if (dist > hitRadius) continue;

        const key = `${i}:${hero.id ?? hIdx}`;
        const cooldownUntil = this.bumperCooldowns.get(key) ?? Number.NEGATIVE_INFINITY;
        if (elapsedMs < cooldownUntil) continue;

        this.bumperCooldowns.set(key, elapsedMs + BUMPER_COOLDOWN_MS);
        this.bumperFlashUntil[i] = elapsedMs + BUMPER_FLASH_MS;

        const { vx, vy } = computeBumperImpulse(bumper);
        this.setHeroVelocity(hero, vx, vy);
        hero.hasJumpedSinceGrounded = false;
        hero.isDiving = false;

        callbacks.onBumperHit(hero, bumper, vx, vy);
      }
    }
  }

  private updateRhythmLasers(
    heroes: Hero[],
    elapsedMs: number,
    bpm: number,
    callbacks: ZeroButtonMechanicsCallbacks
  ): RhythmLaserPhase[] {
    const phases: RhythmLaserPhase[] = [];

    for (const laser of this.rhythmLasers) {
      const state = isRhythmLaserActive(laser, elapsedMs, bpm);
      phases.push(state.state);

      const prevPhase = this.laserPhases.get(laser.id);
      if (state.telegraph && prevPhase !== 'telegraph') {
        callbacks.onLaserTelegraphTick?.(laser);
      }
      this.laserPhases.set(laser.id, state.state);

      if (!state.active) continue;

      const left = laser.x;
      const right = laser.x + laser.width;
      const top = laser.y;
      const bottom = laser.y + laser.height;

      for (const hero of heroes) {
        if (this.isHeroInvulnerable(hero)) continue;
        const hLeft = hero.x - PHYSICS.HERO_HITBOX_HALF_W;
        const hRight = hero.x + PHYSICS.HERO_HITBOX_HALF_W;
        const hTop = hero.y - PHYSICS.HERO_HITBOX_HALF_H;
        const hBottom = hero.y + PHYSICS.HERO_HITBOX_HALF_H;

        if (hRight >= left && hLeft <= right && hBottom >= top && hTop <= bottom) {
          callbacks.onKillHero(hero);
        }
      }
    }

    return phases;
  }

  private updateCosmicClone(
    heroes: Hero[],
    elapsedMs: number,
    callbacks: ZeroButtonMechanicsCallbacks
  ): void {
    if (!this.cosmicClone) {
      this.cosmicClonePos = { x: 0, y: 0, active: false };
      return;
    }

    const primary = heroes.find((h) => h.isFocused) ?? heroes[0];
    if (primary) {
      const last = this.cloneHistory[this.cloneHistory.length - 1];
      if (!last || elapsedMs > last.t) {
        this.cloneHistory.push({ t: elapsedMs, x: primary.x, y: primary.y });
      } else if (elapsedMs === last.t) {
        last.x = primary.x;
        last.y = primary.y;
      }

      const pruneBefore = elapsedMs - this.cosmicClone.delayMs - 1000;
      while (
        this.cloneHistory.length > 2 &&
        (this.cloneHistory[0].t < pruneBefore ||
          this.cloneHistory.length > COSMIC_CLONE_MAX_SAMPLES)
      ) {
        this.cloneHistory.shift();
      }
    }

    const pos = sampleCosmicClonePosition(
      this.cloneHistory,
      elapsedMs,
      this.cosmicClone.delayMs,
      this.cosmicClone.startAfterMs ?? 0
    );
    this.cosmicClonePos = pos;

    if (!pos.active) return;

    for (const hero of heroes) {
      if (this.isHeroInvulnerable(hero)) continue;
      const dist = Math.hypot(hero.x - pos.x, hero.y - pos.y);
      if (dist <= COSMIC_CLONE_HIT_RADIUS) {
        callbacks.onKillHero(hero);
      }
    }
  }

  private render(
    elapsedMs: number,
    laserStates: RhythmLaserPhase[],
    reducedEffects: boolean
  ): void {
    const g = this.graphics;
    if (!g) return;

    g.clear();

    this.renderLocalGravityZones(g, elapsedMs, reducedEffects);
    this.renderGravityWells(g, elapsedMs, reducedEffects);
    this.renderDirectionalBumpers(g, elapsedMs, reducedEffects);
    this.renderRhythmLasers(g, elapsedMs, laserStates, reducedEffects);
    this.renderCosmicClone(g, elapsedMs, reducedEffects);
  }

  private renderLocalGravityZones(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    reducedEffects: boolean
  ): void {
    for (const zone of this.localGravityZones) {
      const isInverted = zone.gravitySign === -1;
      const color = isInverted ? 0xa855f7 : 0x38bdf8;

      g.fillStyle(color, 0.14);
      g.fillRect(zone.x, zone.y, zone.width, zone.height);
      g.lineStyle(1.5, color, 0.55);
      g.strokeRect(zone.x, zone.y, zone.width, zone.height);

      // Animated ↑ or ↓ chevrons inside the zone
      const cols = Math.max(1, Math.floor(zone.width / 48));
      const rows = Math.max(1, Math.floor(zone.height / 48));
      const stepX = zone.width / (cols + 1);
      const stepY = zone.height / (rows + 1);
      const scrollPhase = reducedEffects ? 0 : ((elapsedMs * 0.04) % 24) * (isInverted ? -1 : 1);

      g.lineStyle(1.5, color, 0.65);
      for (let c = 1; c <= cols; c++) {
        for (let r = 1; r <= rows; r++) {
          const cx = zone.x + c * stepX;
          let cy = zone.y + r * stepY + scrollPhase;
          if (cy < zone.y + 8) cy += zone.height - 16;
          if (cy > zone.y + zone.height - 8) cy -= zone.height - 16;

          const dir = isInverted ? -1 : 1;
          g.beginPath();
          g.moveTo(cx - 5, cy - dir * 4);
          g.lineTo(cx, cy + dir * 4);
          g.lineTo(cx + 5, cy - dir * 4);
          g.strokePath();
        }
      }
    }
  }

  private renderGravityWells(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    reducedEffects: boolean
  ): void {
    for (const well of this.gravityWells) {
      const isAttract = well.polarity === 'attract';
      const color = isAttract ? 0x00e5ff : 0xf97316;
      const ringCount = reducedEffects ? 2 : 3;

      // Outer field boundary
      g.lineStyle(1.5, color, 0.3);
      g.strokeCircle(well.x, well.y, well.radius);

      // Concentric pulsing rings (converging for attract, diverging for repel)
      for (let i = 0; i < ringCount; i++) {
        const baseT = i / ringCount;
        const animT = reducedEffects ? baseT : (((elapsedMs * 0.0008 + baseT) % 1) + 1) % 1;
        const frac = isAttract ? 1 - animT : animT;
        const r = Math.max(12, frac * well.radius);
        const alpha = Math.sin(frac * Math.PI) * 0.55;
        g.lineStyle(2, color, Math.max(0.12, alpha));
        g.strokeCircle(well.x, well.y, r);
      }

      // Core nucleus
      g.fillStyle(color, 0.85);
      g.fillCircle(well.x, well.y, 10);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(well.x, well.y, 4);
    }
  }

  private renderDirectionalBumpers(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    reducedEffects: boolean
  ): void {
    for (let i = 0; i < this.directionalBumpers.length; i++) {
      const bumper = this.directionalBumpers[i];
      const flashing = elapsedMs < (this.bumperFlashUntil[i] ?? 0);
      const ringColor = flashing ? 0xfef08a : 0x00e5ff;
      const fillAlpha = flashing ? 0.45 : 0.18;
      const pulse = reducedEffects || flashing ? 0 : Math.sin(elapsedMs * 0.008) * 2;

      g.fillStyle(ringColor, fillAlpha);
      g.fillCircle(bumper.x, bumper.y, bumper.radius + pulse);
      g.lineStyle(flashing ? 3.5 : 2.5, ringColor, 0.95);
      g.strokeCircle(bumper.x, bumper.y, bumper.radius + pulse);

      // Directional arrow along angleDeg
      const rad = (bumper.angleDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const arrowLen = Math.max(10, bumper.radius * 0.65);
      const tipX = bumper.x + cos * arrowLen;
      const tipY = bumper.y + sin * arrowLen;
      const tailX = bumper.x - cos * (arrowLen * 0.55);
      const tailY = bumper.y - sin * (arrowLen * 0.55);
      const headSize = 7;

      g.lineStyle(2.5, 0xffffff, 0.95);
      g.beginPath();
      g.moveTo(tailX, tailY);
      g.lineTo(tipX, tipY);
      g.strokePath();

      g.beginPath();
      g.moveTo(tipX - Math.cos(rad - 0.55) * headSize, tipY - Math.sin(rad - 0.55) * headSize);
      g.lineTo(tipX, tipY);
      g.lineTo(tipX - Math.cos(rad + 0.55) * headSize, tipY - Math.sin(rad + 0.55) * headSize);
      g.strokePath();
    }
  }

  private renderRhythmLasers(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    laserStates: RhythmLaserPhase[],
    reducedEffects: boolean
  ): void {
    for (let i = 0; i < this.rhythmLasers.length; i++) {
      const laser = this.rhythmLasers[i];
      const phase = laserStates[i] ?? 'off';
      const horizontal = laser.width >= laser.height;
      const emitterColor =
        phase === 'active' ? 0xff2a5f : phase === 'telegraph' ? 0xfbbf24 : 0x64748b;

      // Emitters at both ends
      g.fillStyle(emitterColor, 0.95);
      if (horizontal) {
        const cy = laser.y + laser.height / 2;
        g.fillRect(laser.x - 4, cy - 6, 8, 12);
        g.fillRect(laser.x + laser.width - 4, cy - 6, 8, 12);
      } else {
        const cx = laser.x + laser.width / 2;
        g.fillRect(cx - 6, laser.y - 4, 12, 8);
        g.fillRect(cx - 6, laser.y + laser.height - 4, 12, 8);
      }

      if (phase === 'telegraph') {
        const pulseAlpha = reducedEffects ? 0.8 : 0.55 + 0.4 * Math.abs(Math.sin(elapsedMs * 0.03));
        g.lineStyle(2, 0xfbbf24, pulseAlpha);
        const dashLen = 10;
        const gapLen = 8;

        if (horizontal) {
          const cy = laser.y + laser.height / 2;
          for (let x = laser.x; x < laser.x + laser.width; x += dashLen + gapLen) {
            const xEnd = Math.min(laser.x + laser.width, x + dashLen);
            g.beginPath();
            g.moveTo(x, cy);
            g.lineTo(xEnd, cy);
            g.strokePath();
          }
        } else {
          const cx = laser.x + laser.width / 2;
          for (let y = laser.y; y < laser.y + laser.height; y += dashLen + gapLen) {
            const yEnd = Math.min(laser.y + laser.height, y + dashLen);
            g.beginPath();
            g.moveTo(cx, y);
            g.lineTo(cx, yEnd);
            g.strokePath();
          }
        }
      } else if (phase === 'active') {
        // Outer lethal glow
        g.fillStyle(0xff1e56, reducedEffects ? 0.55 : 0.78);
        g.fillRect(laser.x, laser.y, laser.width, laser.height);

        // Hot white core
        g.fillStyle(0xffffff, 0.92);
        if (horizontal) {
          const coreH = Math.max(2, laser.height * 0.35);
          g.fillRect(laser.x, laser.y + (laser.height - coreH) / 2, laser.width, coreH);
        } else {
          const coreW = Math.max(2, laser.width * 0.35);
          g.fillRect(laser.x + (laser.width - coreW) / 2, laser.y, coreW, laser.height);
        }
      }
    }
  }

  private renderCosmicClone(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    reducedEffects: boolean
  ): void {
    if (!this.cosmicClonePos.active) return;

    const { x, y } = this.cosmicClonePos;
    const pulse = reducedEffects ? 0 : Math.sin(elapsedMs * 0.015) * 3;

    // Outer magenta/crimson danger halo
    g.fillStyle(0xec4899, 0.25);
    g.fillCircle(x, y, 22 + pulse);
    g.lineStyle(2, 0xf43f5e, 0.9);
    g.strokeCircle(x, y, 16 + pulse * 0.5);

    // Core anti-particle orb
    g.fillStyle(0xf43f5e, 0.9);
    g.fillCircle(x, y, 11);
    g.fillStyle(0x1f0818, 0.95);
    g.fillCircle(x, y, 5);
  }
}
