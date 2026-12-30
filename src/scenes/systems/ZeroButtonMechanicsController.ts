import type Phaser from 'phaser';
import { beatPulseTracker, isReducedMotionActive } from '../../audio/BeatPulseTracker';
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
import { isGodMode } from '../../tools/godMode';
import type {
  CosmicCloneConfig,
  DirectionalBumper,
  GravityWell,
  LevelData,
  LocalGravityZone,
  RhythmLaser
} from '../../types';
import type Hero from '../Hero';
import {
  BUMPER_EDGE,
  BUMPER_FACE,
  BUMPER_SHADOW,
  DANGER_EDGE,
  DANGER_FACE,
  DANGER_SHADOW,
  INDIGO_LAB_HEX,
  IVORY_CARD_HEX,
  SHADOW_TINT,
  SLATE_DARK_HEX,
  WALL_KICK_FACE,
  hexToNumber
} from './MaquetteRenderer';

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
const BUMPER_COMPRESS_MS = 160;
const BUMPER_TELEGRAPH_DIST_PX = 115;
const LASER_IGNITION_FLASH_MS = 75;

/**
 * Phaser controller for the 5 "Zero Extra Button" portrait mechanics (Spec-04B):
 * 1. BPM-synced Rhythm Lasers (`rhythmLasers`)
 * 2. Attract / Repel Gravity Wells (`gravityWells`)
 * 3. Local Gravity Zones (`localGravityZones`)
 * 4. Cosmic Clone Hunter (`cosmicClone`)
 * 5. Brass Piston Directional Bumpers (`directionalBumpers`)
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
  private laserActivatedAtMs = new Map<string, number>();
  private heroBaseUpsideDown = new Map<Hero, 1 | -1>();
  private cloneHistory: CosmicCloneSample[] = [];
  private cosmicClonePos: CosmicClonePosition = { x: 0, y: 0, active: false };
  private bumperCooldowns = new Map<string, number>();
  private bumperFlashUntil: number[] = [];
  private bumperMinHeroDist: number[] = [];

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

  private activeHeroesScratch: Hero[] = [];
  private laserPhasesScratch: RhythmLaserPhase[] = [];

  public update(
    deltaMs: number,
    elapsedMs: number,
    bpm: number,
    heroes: Hero[],
    callbacks: ZeroButtonMechanicsCallbacks,
    lightAzimuthDeg = 315
  ): void {
    if (!this.hasAnyMechanic()) {
      this.graphics?.clear();
      return;
    }

    const dtSec = Math.max(0, deltaMs) / 1000;
    const reducedEffects = isReducedMotionActive();
    const activeHeroes = this.activeHeroesScratch;
    activeHeroes.length = 0;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      if (h?.active && !h.enteredPortal) {
        activeHeroes.push(h);
      }
    }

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
    this.render(elapsedMs, laserStates, reducedEffects, lightAzimuthDeg);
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
    this.laserActivatedAtMs.clear();
    this.cloneHistory = [];
    this.cosmicClonePos = { x: 0, y: 0, active: false };
    this.bumperCooldowns.clear();
    this.bumperFlashUntil = this.directionalBumpers.map(() => 0);
    this.bumperMinHeroDist = this.directionalBumpers.map(() => Number.POSITIVE_INFINITY);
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
    if (isGodMode()) return true;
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
      let minDist = Number.POSITIVE_INFINITY;

      for (let hIdx = 0; hIdx < heroes.length; hIdx++) {
        const hero = heroes[hIdx];
        const dist = Math.hypot(hero.x - bumper.x, hero.y - bumper.y);
        if (dist < minDist) minDist = dist;
        if (dist > hitRadius) continue;

        const key = `${i}:${hero.id ?? hIdx}`;
        const cooldownUntil = this.bumperCooldowns.get(key) ?? Number.NEGATIVE_INFINITY;
        if (elapsedMs < cooldownUntil) continue;

        this.bumperCooldowns.set(key, elapsedMs + BUMPER_COOLDOWN_MS);
        this.bumperFlashUntil[i] = elapsedMs + BUMPER_COMPRESS_MS;

        const { vx, vy } = computeBumperImpulse(bumper);
        this.setHeroVelocity(hero, vx, vy);
        hero.hasJumpedSinceGrounded = false;
        hero.isDiving = false;

        callbacks.onBumperHit(hero, bumper, vx, vy);
      }
      this.bumperMinHeroDist[i] = minDist;
    }
  }

  private updateRhythmLasers(
    heroes: Hero[],
    elapsedMs: number,
    bpm: number,
    callbacks: ZeroButtonMechanicsCallbacks
  ): RhythmLaserPhase[] {
    const phases = this.laserPhasesScratch;
    phases.length = 0;

    for (const laser of this.rhythmLasers) {
      const state = isRhythmLaserActive(laser, elapsedMs, bpm);
      phases.push(state.state);

      const prevPhase = this.laserPhases.get(laser.id);
      if (state.telegraph && prevPhase !== 'telegraph') {
        callbacks.onLaserTelegraphTick?.(laser);
      }
      if (state.active && prevPhase !== 'active') {
        this.laserActivatedAtMs.set(laser.id, elapsedMs);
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
    reducedEffects: boolean,
    lightAzimuthDeg = 315
  ): void {
    const g = this.graphics;
    if (!g) return;

    g.clear();

    this.renderLocalGravityZones(g, elapsedMs, reducedEffects);
    this.renderGravityWells(g, elapsedMs, reducedEffects);
    this.renderDirectionalBumpers(g, elapsedMs, reducedEffects, lightAzimuthDeg);
    this.renderRhythmLasers(g, elapsedMs, laserStates, reducedEffects);
    this.renderCosmicClone(g, elapsedMs, reducedEffects);
  }

  private renderLocalGravityZones(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    reducedEffects: boolean
  ): void {
    const indigo = hexToNumber(INDIGO_LAB_HEX);
    for (const zone of this.localGravityZones) {
      const isInverted = zone.gravitySign === -1;
      const color = isInverted ? indigo : WALL_KICK_FACE;

      g.fillStyle(color, 0.1);
      g.fillRect(zone.x, zone.y, zone.width, zone.height);
      g.lineStyle(1.5, color, 0.5);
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
    const slateDark = hexToNumber(SLATE_DARK_HEX);
    for (const well of this.gravityWells) {
      const isAttract = well.polarity === 'attract';
      const color = isAttract ? WALL_KICK_FACE : BUMPER_FACE;
      const ringCount = reducedEffects ? 2 : 3;
      const absStrength = Math.abs(well.strength ?? 1);
      const strengthSpeed =
        absStrength > 20
          ? Math.max(0.6, Math.min(2.2, absStrength / 400))
          : Math.max(0.6, Math.min(2.2, absStrength));

      // Engraved outer field ring
      g.lineStyle(1.5, color, 0.35);
      g.strokeCircle(well.x, well.y, well.radius);

      // Engraved concentric rings (converging for attract, diverging for repel)
      for (let i = 0; i < ringCount; i++) {
        const baseT = i / ringCount;
        const animT = reducedEffects
          ? baseT
          : (((elapsedMs * 0.00075 * strengthSpeed + baseT) % 1) + 1) % 1;
        const frac = isAttract ? 1 - animT : animT;
        const r = Math.max(12, frac * well.radius);
        const alpha = 0.2 + Math.sin(frac * Math.PI) * 0.45;
        g.lineStyle(1.5, color, alpha);
        g.strokeCircle(well.x, well.y, r);
      }

      // Matte #2F3A4D mechanical core
      g.fillStyle(slateDark, 0.96);
      g.fillCircle(well.x, well.y, 10);
      g.lineStyle(2, color, 0.92);
      g.strokeCircle(well.x, well.y, 10);
      g.fillStyle(color, 0.9);
      g.fillCircle(well.x, well.y, 3.5);
    }
  }

  private renderDirectionalBumpers(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    reducedEffects: boolean,
    lightAzimuthDeg = 315
  ): void {
    const ivory = hexToNumber(IVORY_CARD_HEX);
    let isMuted = false;
    try {
      isMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      isMuted = false;
    }
    const tier = beatPulseTracker.getCoherenceTier();
    const isHighTier = tier === 'x3' || tier === 'HYPER';
    const downbeatImpulse = reducedEffects || isMuted ? 0 : beatPulseTracker.getDownbeatImpulse();
    const azimuthShiftRad = reducedEffects ? 0 : ((lightAzimuthDeg - 315) * Math.PI) / 180;

    for (let i = 0; i < this.directionalBumpers.length; i++) {
      const bumper = this.directionalBumpers[i];
      const rad = (bumper.angleDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const hitRemaining = (this.bumperFlashUntil[i] ?? 0) - elapsedMs;
      const firing = hitRemaining > 0;
      const progress = firing ? 1 - Math.max(0, Math.min(1, hitRemaining / BUMPER_COMPRESS_MS)) : 1;
      // Elastic recoil-then-thrust piston curve (recoil -4.5px -> overshoot +5.5px -> settle 0)
      const pistonOffset =
        firing && !reducedEffects
          ? progress < 0.28
            ? -Math.sin((progress / 0.28) * Math.PI * 0.5) * 4.5
            : Math.sin(((progress - 0.28) / 0.72) * Math.PI * 1.35) *
              5.5 *
              (1 - (progress - 0.28) / 0.72)
          : 0;
      const r = Math.max(8, bumper.radius);
      const brassMuted = 0xb89652;
      const slateInk = 0x2f3a4d;
      const alabasterCore = 0xf6f3ec;
      const harmonicCyan = 0x52c4d6;
      const harmonicGold = 0xd9a13b;
      void ivory;

      // Delicate brass approach telegraph chevrons in impulse axis (< 115 px)
      const heroDist = this.bumperMinHeroDist[i] ?? Number.POSITIVE_INFINITY;
      const approach = Math.max(0, Math.min(1, 1 - heroDist / BUMPER_TELEGRAPH_DIST_PX));
      if (approach > 0.05 || firing) {
        const chevAlpha = Math.min(
          0.75,
          Math.max(approach * 0.56, firing ? (1 - progress) * 0.85 : 0)
        );
        const chevPulse = reducedEffects ? 0 : Math.sin(elapsedMs * 0.01) * 1.8;
        g.lineStyle(1.2, brassMuted, chevAlpha);
        for (let c = 0; c < 3; c++) {
          const distAhead = r + 9 + c * 8 + chevPulse;
          const cx = bumper.x + cos * distAhead;
          const cy = bumper.y + sin * distAhead;
          const span = 4.6 - c * 0.65;
          g.beginPath();
          g.moveTo(cx - Math.cos(rad - 0.72) * span, cy - Math.sin(rad - 0.72) * span);
          g.lineTo(cx, cy);
          g.lineTo(cx - Math.cos(rad + 0.72) * span, cy - Math.sin(rad + 0.72) * span);
          g.strokePath();
        }
      }

      // Soft ambient mounting shadow + faint drafting reticle on alabaster wall
      g.fillStyle(SHADOW_TINT, 0.12);
      g.fillCircle(bumper.x + 1.5, bumper.y + 2.5, r + 1.5);
      g.lineStyle(0.9, brassMuted, 0.28);
      g.strokeCircle(bumper.x, bumper.y, r + 4);

      // Harmonic cyan/brass ring pulse on thrust
      if (firing && !reducedEffects) {
        const ringAlpha = (1 - progress) * 0.68;
        const pulseColor = progress < 0.45 ? harmonicCyan : harmonicGold;
        g.lineStyle(1.5, pulseColor, ringAlpha);
        g.strokeCircle(bumper.x, bumper.y, r + 2 + progress * 18);
        if (typeof g.strokeEllipse === 'function') {
          g.lineStyle(1.2, brassMuted, ringAlpha * 0.7);
          g.strokeEllipse(
            bumper.x + cos * (r * 0.7 + progress * 16),
            bumper.y + sin * (r * 0.7 + progress * 16),
            12 + progress * 20,
            5 + progress * 8
          );
        }
      }

      // Translucent alabaster core disc with fine double-engraved brass bezel
      const px = bumper.x + cos * pistonOffset;
      const py = bumper.y + sin * pistonOffset;
      g.fillStyle(alabasterCore, 0.86);
      g.fillCircle(px, py, r);
      g.lineStyle(1.4, brassMuted, firing ? 1 : 0.85);
      g.strokeCircle(px, py, r);
      g.lineStyle(0.9, brassMuted, isHighTier && downbeatImpulse > 0.05 ? 0.72 : 0.45);
      g.strokeCircle(px, py, Math.max(4, r - 4));

      // Subtle directional specular arc aligned with key light
      if (typeof g.arc === 'function') {
        g.lineStyle(1.1, alabasterCore, 0.9);
        g.beginPath();
        g.arc(
          px,
          py,
          Math.max(4, r - 2),
          Math.PI * 0.95 + azimuthShiftRad,
          Math.PI * 1.58 + azimuthShiftRad,
          false
        );
        g.strokePath();
      }

      // Delicate architectural slate vector needle + open chevron
      const arrowLen = Math.max(8, r * 0.54);
      const tipX = px + cos * arrowLen;
      const tipY = py + sin * arrowLen;
      const tailX = px - cos * (arrowLen * 0.56);
      const tailY = py - sin * (arrowLen * 0.56);
      const headSize = 5.4;

      g.lineStyle(1.8, slateInk, 0.9);
      g.beginPath();
      g.moveTo(tailX, tailY);
      g.lineTo(tipX, tipY);
      g.strokePath();

      g.beginPath();
      g.moveTo(tipX - Math.cos(rad - 0.62) * headSize, tipY - Math.sin(rad - 0.62) * headSize);
      g.lineTo(tipX, tipY);
      g.lineTo(tipX - Math.cos(rad + 0.62) * headSize, tipY - Math.sin(rad + 0.62) * headSize);
      g.strokePath();

      // Tiny brass pivot dot anchoring the needle tail
      g.fillStyle(brassMuted, 0.88);
      g.fillCircle(tailX, tailY, 1.8);
    }
  }

  private renderRhythmLasers(
    g: Phaser.GameObjects.Graphics,
    elapsedMs: number,
    laserStates: RhythmLaserPhase[],
    reducedEffects: boolean
  ): void {
    const slateDark = hexToNumber(SLATE_DARK_HEX);
    const ivory = hexToNumber(IVORY_CARD_HEX);
    for (let i = 0; i < this.rhythmLasers.length; i++) {
      const laser = this.rhythmLasers[i];
      const phase = laserStates[i] ?? 'off';
      const horizontal = laser.width >= laser.height;
      const activatedAt = this.laserActivatedAtMs.get(laser.id) ?? Number.NEGATIVE_INFINITY;
      const ignitionElapsed = Math.max(0, elapsedMs - activatedAt);
      const ignitionRatio =
        phase === 'active' && !reducedEffects && ignitionElapsed < LASER_IGNITION_FLASH_MS
          ? 1 - ignitionElapsed / LASER_IGNITION_FLASH_MS
          : 0;
      const recoilPx = ignitionRatio * 2.5;
      const tremor =
        phase === 'telegraph' && !reducedEffects ? Math.sin(elapsedMs * 0.08 + i) * 1 : 0;

      // Beveled #2F3A4D emitter housings with charging brass/terracotta lens
      g.fillStyle(slateDark, 0.98);
      if (horizontal) {
        const cy = laser.y + laser.height / 2 + tremor;
        g.fillStyle(SHADOW_TINT, 0.22);
        g.fillRect(laser.x - 5 - recoilPx + 2, cy - 6, 12, 16);
        g.fillRect(laser.x + laser.width - 5 + recoilPx + 2, cy - 6, 12, 16);
        g.fillStyle(slateDark, 0.98);
        g.fillRect(laser.x - 6 - recoilPx, cy - 8, 12, 16);
        g.fillRect(laser.x + laser.width - 6 + recoilPx, cy - 8, 12, 16);
        g.fillStyle(0x4b5970, 0.85);
        g.fillRect(laser.x - 6 - recoilPx, cy - 8, 12, 2);
        g.fillRect(laser.x + laser.width - 6 + recoilPx, cy - 8, 12, 2);
        if (phase !== 'off') {
          const lensR = phase === 'telegraph' ? 4 + (Math.sin(elapsedMs * 0.02) + 1) * 1.2 : 5.5;
          g.fillStyle(phase === 'active' ? DANGER_FACE : BUMPER_FACE, 0.98);
          g.fillCircle(laser.x + 2 - recoilPx, cy, lensR);
          g.fillCircle(laser.x + laser.width - 2 + recoilPx, cy, lensR);
        }
      } else {
        const cx = laser.x + laser.width / 2 + tremor;
        g.fillStyle(SHADOW_TINT, 0.22);
        g.fillRect(cx - 6, laser.y - 5 - recoilPx + 2, 16, 12);
        g.fillRect(cx - 6, laser.y + laser.height - 5 + recoilPx + 2, 16, 12);
        g.fillStyle(slateDark, 0.98);
        g.fillRect(cx - 8, laser.y - 6 - recoilPx, 16, 12);
        g.fillRect(cx - 8, laser.y + laser.height - 6 + recoilPx, 16, 12);
        g.fillStyle(0x4b5970, 0.85);
        g.fillRect(cx - 8, laser.y - 6 - recoilPx, 2, 12);
        g.fillRect(cx - 8, laser.y + laser.height - 6 + recoilPx, 2, 12);
        if (phase !== 'off') {
          const lensR = phase === 'telegraph' ? 4 + (Math.sin(elapsedMs * 0.02) + 1) * 1.2 : 5.5;
          g.fillStyle(phase === 'active' ? DANGER_FACE : BUMPER_FACE, 0.98);
          g.fillCircle(cx, laser.y + 2 - recoilPx, lensR);
          g.fillCircle(cx, laser.y + laser.height - 2 + recoilPx, lensR);
        }
      }

      if (phase === 'off') {
        // Inactive alignment hairline in dark slate
        g.fillStyle(slateDark, 0.2);
        if (horizontal) {
          g.fillRect(
            laser.x + 5,
            laser.y + laser.height / 2 - 0.5,
            Math.max(0, laser.width - 10),
            1
          );
        } else {
          g.fillRect(
            laser.x + laser.width / 2 - 0.5,
            laser.y + 5,
            1,
            Math.max(0, laser.height - 10)
          );
        }
      } else if (phase === 'telegraph') {
        const pulseAlpha = reducedEffects
          ? 0.85
          : 0.6 + 0.35 * Math.abs(Math.sin(elapsedMs * 0.025));
        g.lineStyle(2, BUMPER_FACE, pulseAlpha);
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
        // 2-frame ignition flash (1.5x thickness contracting cleanly to crisp lethal #C94B32 beam)
        const thickMult = 1 + ignitionRatio * 0.5;
        g.fillStyle(ignitionRatio > 0.35 ? BUMPER_EDGE : DANGER_FACE, reducedEffects ? 0.82 : 0.96);
        if (horizontal) {
          const bh = laser.height * thickMult;
          g.fillRect(laser.x, laser.y + (laser.height - bh) / 2, laser.width, bh);
        } else {
          const bw = laser.width * thickMult;
          g.fillRect(laser.x + (laser.width - bw) / 2, laser.y, bw, laser.height);
        }

        g.fillStyle(ivory, 0.96);
        if (horizontal) {
          const coreH = Math.max(2, laser.height * (0.28 + ignitionRatio * 0.25));
          g.fillRect(laser.x, laser.y + (laser.height - coreH) / 2, laser.width, coreH);
        } else {
          const coreW = Math.max(2, laser.width * (0.28 + ignitionRatio * 0.25));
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
    if (!this.cosmicClonePos.active || !this.cosmicClone) return;

    const { x, y } = this.cosmicClonePos;
    const slateDark = hexToNumber(SLATE_DARK_HEX);

    // Matte #C94B32 trail (alpha <= 0.4)
    if (!reducedEffects && this.cloneHistory.length > 0) {
      const targetT = elapsedMs - this.cosmicClone.delayMs;
      const trailWindowMs = 340;
      let count = 0;
      for (let i = this.cloneHistory.length - 1; i >= 0 && count < 6; i -= 3) {
        const s = this.cloneHistory[i];
        const age = targetT - s.t;
        if (age <= 20 || age > trailWindowMs) continue;
        const life = 1 - age / trailWindowMs;
        g.fillStyle(DANGER_FACE, 0.4 * life);
        g.fillCircle(s.x, s.y, 4 + 3 * life);
        count += 1;
      }
    }

    // Antagonistic faceted #C94B32 polyhedron (#9E3520 shaded, #E26A50 lit)
    const r = 13;
    if (typeof g.fillTriangle === 'function') {
      g.fillStyle(DANGER_SHADOW, 0.96);
      g.fillTriangle(x, y - r, x + r, y, x, y + r);
      g.fillStyle(DANGER_FACE, 0.96);
      g.fillTriangle(x, y - r, x - r, y, x, y + r);
      g.fillStyle(DANGER_EDGE, 0.92);
      g.fillTriangle(x, y - r, x - r * 0.72, y - r * 0.12, x, y);
    } else {
      g.fillStyle(DANGER_FACE, 0.96);
      g.fillCircle(x, y, r * 0.85);
    }

    g.lineStyle(1.5, DANGER_EDGE, 0.95);
    g.beginPath();
    g.moveTo(x, y - r);
    g.lineTo(x + r, y);
    g.lineTo(x, y + r);
    g.lineTo(x - r, y);
    g.lineTo(x, y - r);
    g.strokePath();

    // Matte slate danger core
    g.fillStyle(slateDark, 0.95);
    g.fillCircle(x, y, 4);
  }
}
