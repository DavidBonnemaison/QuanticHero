import Phaser from 'phaser';
import { beatPulseTracker, isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { soundManager } from '../../audio/SoundManager';
import { getStrings } from '../../i18n/strings';
import {
  calculateCollapse,
  checkPauliRepulsion,
  checkTunnelObstacle,
  checkVerticalDiveTunnel,
  findReachedCheckpointIndex,
  togglePhase,
  updateDecayPlatform
} from '../../mechanics/quantumMechanics';
import {
  DEFAULT_OBSERVER_CONE_HALF_ANGLE_DEG,
  DEFAULT_OBSERVER_CONE_RANGE,
  OBSERVER_BEAM_HALF_ANGLE_DEG,
  OBSERVER_CONE_FLASH_MS,
  type ObserverCone,
  collapseSuperposition,
  computeObserverBeamAngleDeg,
  computeQuantumNoiseOffset,
  computeSuperpositionProbability,
  createSuperpositionState,
  getSuperposedRectForState,
  isSuperposedObjectAtPoint,
  isSuperposedObjectInCone,
  tickSuperpositionLock
} from '../../mechanics/wavefunctionCollapse';
import { PHYSICS } from '../../physics/constants';
import {
  applyToroidalScreenWrap,
  canFuseClones,
  computeFissionVelocities,
  getScreenWrapAxes,
  getScreenWrapGhostPositions
} from '../../physics/entanglementTether';
import { applyLowGravity, isHeroOnPressurePlate } from '../../physics/stepHeroPhysics';
import { useGameStore } from '../../store';
import { useHudStore } from '../../store/hudBridge';
import { gameEvents } from '../../tools/gameEvents';
import type { ParticleType, PlatformPhase } from '../../types';
import Hero from '../Hero';
import { PARTICLE_VISUAL_SPECS, drawPortalSingularity } from '../ProceduralTextures';
import { EntanglementSystem } from './EntanglementSystem';
import {
  BUMPER_FACE,
  BUMPER_SHADOW,
  DANGER_EDGE,
  DANGER_FACE,
  ENGRAVED_STONE_HEX,
  INDIGO_LAB_HEX,
  INK_PRIMARY_HEX,
  IVORY_CARD_HEX,
  PHASE_TRANSITION_DURATION_MS,
  PLUM_BETA_HEX,
  SAGE_PLATE_HEX,
  SHADOW_TINT,
  SLATE_DARK_HEX,
  WALL_KICK_EDGE,
  WALL_KICK_FACE,
  computeWallKickInlayRects,
  drawCrackedTileBlock,
  drawExtrudedBlock,
  drawRecessedCavity,
  drawTwoFacetSpikes,
  easeOutCubic,
  hexToNumber
} from './MaquetteRenderer';
import { MatterAndFieldController } from './MatterAndFieldController';
import { PRESSURE_PLATE_ACTIVE_COLOR, PRESSURE_PLATE_IDLE_COLOR } from './PlatformFactory';
import { SetPieceController } from './SetPieceController';
import type { GameSceneContext, SuperposedPlatformEntry, SuperposedSpikeEntry } from './types';

/**
 * Synchronizes an Arcade Physics body's position, prev, and prevFrame immediately
 * after an instantaneous hero coordinate teleport (screen-wrap, tunnel, wormhole)
 * so Phaser's postUpdate() delta (position - prevFrame) does not double-apply the jump.
 */
export function syncBodyAfterTeleport(hero: Hero, axis: 'x' | 'y' | 'both' = 'both'): void {
  const b = hero.body as
    | (Phaser.Physics.Arcade.Body & { prevFrame?: { x: number; y: number } })
    | null
    | undefined;
  if (!b) return;
  if ((axis === 'x' || axis === 'both') && 'x' in b) {
    const nextBodyX = hero.x - (b.width || 0) / 2;
    b.x = nextBodyX;
    if ('prev' in b && b.prev) b.prev.x = nextBodyX;
    if (b.prevFrame) b.prevFrame.x = nextBodyX;
  }
  if ((axis === 'y' || axis === 'both') && 'y' in b) {
    const nextBodyY = hero.y - (b.height || 0) / 2;
    b.y = nextBodyY;
    if ('prev' in b && b.prev) b.prev.y = nextBodyY;
    if (b.prevFrame) b.prevFrame.y = nextBodyY;
  }
  b.updateCenter?.();
}

/**
 * Main gameplay mechanics facade: particle power-ups, entanglement & tether,
 * clone fusion/fission, toroidal screen-wrap, matter states, quantum pinning,
 * wormholes, de Broglie crystallization, antigravity bubbles, and set-pieces.
 */
export class QuantumSystems {
  public readonly entanglement: EntanglementSystem;
  public readonly setPieces: SetPieceController;
  public readonly matterAndFields: MatterAndFieldController;
  private lastWavefunctionElapsedMs = 0;
  private z2Dirty = true;
  private lastZ2LevelId: string | null = null;
  private portalSpinAngle = 0;
  private gateExtrudeMap = new WeakMap<Phaser.GameObjects.Rectangle, number>();
  private spikeExtrudeMap = new WeakMap<object, number>();

  constructor(private readonly ctx: GameSceneContext) {
    this.entanglement = new EntanglementSystem(ctx);
    this.setPieces = new SetPieceController(ctx);
    this.matterAndFields = new MatterAndFieldController(ctx);
  }

  public collectParticle(hero: Hero, particle: Phaser.Physics.Arcade.Sprite): void {
    const ctx = this.ctx;
    if (!particle.active) return;
    const type = particle.getData('type') as ParticleType;
    if (typeof particle.disableBody === 'function') {
      particle.disableBody(true, true);
    } else {
      particle.setActive(false);
      particle.setVisible(false);
      if (particle.body) {
        (particle.body as Phaser.Physics.Arcade.Body).enable = false;
      }
    }
    gameEvents.emit('particle:collect', { type });
    const collectColor = PARTICLE_VISUAL_SPECS[type]?.colorInt ?? WALL_KICK_FACE;
    ctx.quantumEffects?.spawnCollectWave?.(particle.x, particle.y, collectColor, 34, 160);
    if (
      !isReducedMotionActive(useGameStore.getState?.()?.reducedEffects) &&
      ctx.tweens?.add &&
      ctx.add?.rectangle
    ) {
      for (let f = 0; f < 5; f++) {
        const ang = (Math.PI * 2 * f) / 5;
        const fx = particle.x + Math.cos(ang) * 14;
        const fy = particle.y + Math.sin(ang) * 14;
        const filament = ctx.add.rectangle(fx, fy, 6, 2, collectColor, 0.92);
        filament.setDepth?.(22);
        filament.setRotation?.(Math.atan2(hero.y - fy, hero.x - fx));
        ctx.tweens.add({
          targets: filament,
          x: hero.x,
          y: hero.y,
          scaleX: 0.2,
          alpha: 0,
          duration: 170 + f * 18,
          ease: 'Cubic.easeIn',
          onComplete: () => filament.destroy?.()
        });
      }
    }

    const toasts = getStrings(useGameStore.getState().locale ?? 'en').hud.toasts;
    const powerUpNames: Record<ParticleType, string> = toasts.powerUps;

    switch (type) {
      case 'condense': {
        ctx.hasCondenseAbility = true;
        break;
      }
      case 'duplicate': {
        const uncertainty = ctx.levelData.uncertainty ?? 3;
        if (ctx.heroes.length < uncertainty) {
          const spawnX = Phaser.Math.Clamp(hero.x - 45, 32, ctx.levelData.width - 32);
          const clonedHero = new Hero(ctx as unknown as Phaser.Scene, spawnX, hero.y - 10, false);
          clonedHero.createdAtMs = ctx.time?.now ?? 0;
          clonedHero.velocityMultiplier = hero.velocityMultiplier;
          clonedHero.setGravityInverted(ctx.physics.world.gravity.y < 0);
          clonedHero.pauliGraceUntil = ctx.time.now + 500;
          ctx.heroes.push(clonedHero);
          ctx.heroGroup.add(clonedHero);
          ctx.updateEdgePips();
          gameEvents.emit('hero:duplicate', { count: ctx.heroes.length });
        }
        break;
      }
      case 'speed': {
        hero.velocityMultiplier = PHYSICS.HERO_SPEED_BOOST;
        break;
      }
      case 'lowGravity': {
        const sign = ctx.physics.world.gravity.y < 0 ? -1 : 1;
        const currentMult = Math.abs(ctx.physics.world.gravity.y) / PHYSICS.GRAVITY_Y;
        const nextMult = applyLowGravity(currentMult);
        ctx.physics.world.gravity.y = sign * PHYSICS.GRAVITY_Y * nextMult;
        break;
      }
      case 'antiGravity': {
        ctx.physics.world.gravity.y *= -1;
        const inverted = ctx.physics.world.gravity.y < 0;
        for (const h of ctx.heroes) {
          h.setGravityInverted(inverted);
        }
        break;
      }
      case 'tunnel': {
        hero.tunnelCharges = 1;
        break;
      }
      case 'pauli': {
        ctx.isPauliActive = true;
        for (const h of ctx.heroes) {
          h.pauliGraceUntil = ctx.time.now + 500;
        }
        break;
      }
      case 'timeDilation': {
        ctx.isTimeDilationActive = true;
        ctx.timeDilationUntil = ctx.time.now + PHYSICS.TIME_DILATION_DURATION_MS;
        gameEvents.emit('time:dilation', {
          active: true,
          durationMs: PHYSICS.TIME_DILATION_DURATION_MS
        });
        break;
      }
    }

    if (particle.getData('restoresEphemeral') === true || ctx.ephemeralPlatforms.length > 0) {
      const restored = this.setPieces.restoreEphemeralPlatforms();
      if (restored > 0) {
        ctx.showRetroToast(toasts.conservationRestored);
      }
    }

    ctx.bohrBackground?.addValenceElectron();
    ctx.showRetroToast(powerUpNames[type] || '');
  }

  public toggleLevelPhase(): void {
    const ctx = this.ctx;
    if (!ctx.hasPhasePlatforms) return;
    ctx.currentPhase = togglePhase(ctx.currentPhase);
    ctx.lastPhaseShiftMs = ctx.time?.now ?? 0;
    this.applyPhase(ctx.currentPhase, true);
    gameEvents.emit('phase:shift', { phase: ctx.currentPhase });
    if (ctx.phaseIndicatorText?.active) {
      const t = getStrings(useGameStore.getState().locale ?? 'en');
      ctx.phaseIndicatorText.setText(t.hud.phase(ctx.currentPhase));
      ctx.phaseIndicatorText.setColor(ctx.currentPhase === 'cyan' ? '#52c4d6' : '#7e4e88');
    }
  }

  public applyPhase(phase: PlatformPhase, animate = false): void {
    const ctx = this.ctx;
    for (const { rect, phase: pPhase } of ctx.phasePlatforms) {
      const isActive = pPhase === phase;
      rect.setAlpha(isActive ? 1.0 : 0.25);
      const body = rect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.checkCollision.none = !isActive;
      }
    }
    for (const { rect, gfx, recessedGfx, plinthImage, phase: sPhase } of ctx.phaseSpikes ?? []) {
      const isActive = sPhase === phase;
      rect.setAlpha(isActive ? 0.25 : 0.04);
      gfx?.setAlpha(isActive ? 1.0 : 0.18);
      gfx?.setVisible?.(isActive);
      recessedGfx?.setVisible?.(!isActive);
      plinthImage?.setVisible?.(isActive);
      const body = rect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.checkCollision.none = !isActive;
        body.enable = isActive;
      }
    }

    const immediate = !animate || Boolean(ctx.isRespawning);
    for (const pv of ctx.maquettePlatforms ?? []) {
      if (!pv.phase) continue;
      const target = pv.phase === phase ? 1 : 0;
      if (immediate) {
        pv.extrude = target;
        pv.animFromExtrude = target;
        pv.animToExtrude = target;
        pv.animElapsedMs = PHASE_TRANSITION_DURATION_MS;
      } else {
        pv.animFromExtrude = pv.extrude;
        pv.animToExtrude = target;
        pv.animElapsedMs = 0;
      }
    }
    this.z2Dirty = true;
    if (immediate) {
      this.syncMaquetteVisuals(ctx.time?.now ?? 0, 0);
    }
  }

  public tryCloneFusion(nowMs = this.ctx.time?.now ?? 0): boolean {
    const ctx = this.ctx;
    if (ctx.heroes.length < 2 || ctx.isEntangled || ctx.isPauliActive) return false;
    if (ctx.levelData.allowCloneFusion === false) return false;

    const focused = ctx.heroes.find((h) => h.isFocused && h.active);
    if (!focused) return false;

    const target = ctx.heroes.find(
      (h) =>
        h !== focused &&
        h.active &&
        !h.onPressurePlate &&
        !(ctx.levelData.pressurePlates ?? []).some(
          (pl) => pl.requireLock && isHeroOnPressurePlate(h.x, h.y, pl)
        ) &&
        canFuseClones(focused, h, nowMs, {
          isEntangled: ctx.isEntangled,
          isPauliActive: ctx.isPauliActive,
          allowCloneFusion: ctx.levelData.allowCloneFusion
        })
    );
    if (!target) return false;

    const nextStack = Math.min(3, focused.fusionStack + target.fusionStack);
    target.destroy();
    ctx.heroes = ctx.heroes.filter((h) => h !== target && h.active);
    focused.setFusionStack(nextStack);
    ctx.updateEdgePips();
    ctx.showRetroToast(getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.superQuanta);
    gameEvents.emit('hero:fusion', {
      x: focused.x,
      y: focused.y,
      fusionStack: focused.fusionStack
    });
    return true;
  }

  public tryInFlightFission(): boolean {
    const ctx = this.ctx;
    if (ctx.isEntangled) return false;
    const focused = ctx.heroes.find((h) => h.isFocused && h.active);
    if (!focused || focused.fusionStack < 2 || !focused.body) return false;

    const touchingGround =
      focused.upsideDown === 1
        ? focused.body.touching.down || focused.body.blocked.down
        : focused.body.touching.up || focused.body.blocked.up;
    if (touchingGround) return false;

    const nowMs = ctx.time?.now ?? 0;
    const { upperVy, lowerVy } = computeFissionVelocities(focused.upsideDown);

    focused.setFusionStack(focused.fusionStack - 1);
    focused.setVelocityY(upperVy);

    const lowerClone = new Hero(
      ctx as unknown as Phaser.Scene,
      focused.x,
      focused.y + 16 * focused.upsideDown,
      false
    );
    lowerClone.createdAtMs = nowMs;
    lowerClone.velocityMultiplier = focused.velocityMultiplier;
    lowerClone.setGravityInverted(focused.upsideDown === -1);
    lowerClone.pauliGraceUntil = nowMs + 500;
    lowerClone.setVelocity(focused.body.velocity.x * 0.5, lowerVy);
    ctx.heroes.push(lowerClone);
    ctx.heroGroup.add(lowerClone);

    ctx.updateEdgePips();
    ctx.showRetroToast(getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.fission);
    gameEvents.emit('hero:fission', { x: focused.x, y: focused.y });
    return true;
  }

  public updateScreenWrap(time: number): void {
    const ctx = this.ctx;
    const wrapAxes = getScreenWrapAxes(ctx.levelData.screenWrap);
    if (!wrapAxes.horizontal && !wrapAxes.vertical) return;

    const w = ctx.levelData.width;
    const h = ctx.levelData.height;

    for (const hero of ctx.heroes) {
      if (!hero.active) continue;
      const wrapped = applyToroidalScreenWrap(
        { x: hero.x, y: hero.y },
        w,
        h,
        ctx.levelData.screenWrap
      );
      if (wrapped.wrappedX) {
        hero.x = wrapped.x;
        syncBodyAfterTeleport(hero, 'x');
        gameEvents.emit('hero:screen_wrap', { axis: 'x', x: hero.x, y: hero.y });
      }
      if (wrapped.wrappedY) {
        hero.y = wrapped.y;
        syncBodyAfterTeleport(hero, 'y');
        gameEvents.emit('hero:screen_wrap', { axis: 'y', x: hero.x, y: hero.y });
      }
    }

    if (ctx.screenWrapGraphics) {
      const g = ctx.screenWrapGraphics;
      g.clear();
      const pulse = 0.55 + 0.2 * Math.sin(time * 0.005);
      const indigo = hexToNumber(INDIGO_LAB_HEX);
      const drawDashedEdge = (x1: number, y1: number, x2: number, y2: number): void => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        const dash = 10;
        const step = 18;
        if (len <= 0) return;
        const dx = (x2 - x1) / len;
        const dy = (y2 - y1) / len;
        for (let d = 0; d < len; d += step) {
          const end = Math.min(len, d + dash);
          g.lineBetween(x1 + dx * d, y1 + dy * d, x1 + dx * end, y1 + dy * end);
        }
      };
      if (wrapAxes.horizontal) {
        g.lineStyle(2, indigo, pulse);
        drawDashedEdge(2, 0, 2, h);
        drawDashedEdge(w - 2, 0, w - 2, h);
        g.lineStyle(1.5, WALL_KICK_FACE, pulse * 0.85);
        drawDashedEdge(5, 0, 5, h);
        drawDashedEdge(w - 5, 0, w - 5, h);
      }
      if (wrapAxes.vertical) {
        g.lineStyle(2, indigo, pulse);
        drawDashedEdge(0, 2, w, 2);
        drawDashedEdge(0, h - 2, w, h - 2);
        g.lineStyle(1.5, WALL_KICK_FACE, pulse * 0.85);
        drawDashedEdge(0, 5, w, 5);
        drawDashedEdge(0, h - 5, w, h - 5);
      }
    }

    if (ctx.add?.sprite) {
      const ghostCoords: Array<{ pos: { x: number; y: number }; hero: Hero }> = [];
      for (const hero of ctx.heroes) {
        if (!hero.active) continue;
        const positions = getScreenWrapGhostPositions(
          { x: hero.x, y: hero.y },
          w,
          h,
          ctx.levelData.screenWrap
        );
        for (const pos of positions) {
          ghostCoords.push({ pos, hero });
        }
      }

      while (ctx.screenWrapGhosts.length < ghostCoords.length) {
        const ghost = ctx.add.sprite(0, 0, 'hero');
        ghost.setAlpha(0.45);
        ghost.setTint(WALL_KICK_FACE);
        ghost.setDepth(18);
        ctx.screenWrapGhosts.push(ghost);
      }

      for (let i = 0; i < ctx.screenWrapGhosts.length; i++) {
        const ghost = ctx.screenWrapGhosts[i];
        if (i < ghostCoords.length) {
          const { pos, hero } = ghostCoords[i];
          ghost.setVisible(true);
          ghost.setPosition(pos.x, pos.y);
          ghost.setFlipX(hero.flipX);
          ghost.setFlipY(hero.flipY);
          ghost.setScale(hero.scaleX, hero.scaleY);
        } else {
          ghost.setVisible(false);
        }
      }
    }
  }

  public updateWorldMechanics(
    time: number,
    delta: number,
    elapsedMs: number,
    timeDilationFactor: number
  ): void {
    const ctx = this.ctx;

    this.matterAndFields.updateMatterStates(time, delta);
    this.matterAndFields.updateWormholes(time);
    this.matterAndFields.updateBroglieCrystals(time);
    this.updateCheckpoints(time);

    if (ctx.levelData.screenWrap) {
      this.updateScreenWrap(time);
    }

    const hasRequireLockPlate =
      ctx.pressurePlatesList.some((p) => p.data.requireLock) ||
      Boolean(ctx.levelData.pressurePlates?.some((p) => p.requireLock));
    const holdingLockPlate = ctx.heroes.some((h) => h.active && h.onPressurePlate);
    if (
      ctx.heroes.length >= 2 &&
      !ctx.isEntangled &&
      !ctx.isPauliActive &&
      !(hasRequireLockPlate && ctx.heroes.length <= 2) &&
      !holdingLockPlate
    ) {
      this.tryCloneFusion(time);
    }

    // Fusion halo rendered directly by HeroRenderer

    if (ctx.diveTrailGraphics) {
      ctx.diveTrailGraphics.clear();
      const isReduced = isReducedMotionActive(useGameStore.getState().reducedEffects);
      const slateDark = hexToNumber(SLATE_DARK_HEX);
      for (const hero of ctx.heroes) {
        if (hero.active && hero.isDiving) {
          const trailLen = isReduced ? 24 : 42;
          const tailY = hero.y - trailLen * hero.upsideDown;
          ctx.diveTrailGraphics.lineStyle(isReduced ? 2 : 3, WALL_KICK_FACE, 0.55);
          ctx.diveTrailGraphics.beginPath();
          ctx.diveTrailGraphics.moveTo(hero.x, hero.y);
          ctx.diveTrailGraphics.lineTo(hero.x, tailY);
          ctx.diveTrailGraphics.strokePath();
          if (!isReduced) {
            ctx.diveTrailGraphics.lineStyle(1.5, slateDark, 0.45);
            ctx.diveTrailGraphics.beginPath();
            ctx.diveTrailGraphics.moveTo(hero.x - 4, hero.y);
            ctx.diveTrailGraphics.lineTo(hero.x - 4, hero.y - 24 * hero.upsideDown);
            ctx.diveTrailGraphics.moveTo(hero.x + 4, hero.y);
            ctx.diveTrailGraphics.lineTo(hero.x + 4, hero.y - 24 * hero.upsideDown);
            ctx.diveTrailGraphics.strokePath();
          }
        }
      }
    }

    this.updateParticleLevitation(time);
    this.updateCoherenceParticleMagnetism(delta);
    this.updatePressurePlatesAndGates();
    this.updateTunneling();
    this.updateAcceleratorMutations(time, delta);
    this.updatePauliRepulsion(time);
    this.updateDecayAndCollapse(delta, elapsedMs, timeDilationFactor);
    this.updateWavefunctionCollapse(time, delta, elapsedMs);
    this.updateMovingPlatforms(timeDilationFactor);
    this.updatePortalVisuals(time, delta);
    this.syncMaquetteVisuals(time, delta);

    const { px: dioramaPx, py: dioramaPy } = ctx.dioramaDepth?.getVector?.() ?? { px: 0, py: 0 };
    const isReduced = isReducedMotionActive();
    let isMuted = false;
    try {
      isMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      isMuted = false;
    }
    const mainCam = ctx.cameras?.main;
    ctx.ambientMotionLayer?.update(
      time,
      delta,
      {
        scrollX: mainCam?.scrollX ?? 0,
        scrollY: mainCam?.scrollY ?? 0,
        width: mainCam?.width || 800,
        height: mainCam?.height || 600,
        zoom: mainCam?.zoom ?? 1
      },
      dioramaPx,
      dioramaPy,
      isReduced
    );
    ctx.bohrBackground?.update(time, delta, isReduced, dioramaPx, dioramaPy, {
      isMuted,
      ambientBreath: beatPulseTracker.getAmbientBreath()
    });
    for (const mol of ctx.molecules) {
      mol.circle.x += mol.vx;
      mol.circle.y += mol.vy;
      if (mol.circle.x < 0) mol.circle.x = ctx.levelData.width;
      if (mol.circle.x > ctx.levelData.width) mol.circle.x = 0;
      if (mol.circle.y < 0) mol.circle.y = ctx.levelData.height;
      if (mol.circle.y > ctx.levelData.height) mol.circle.y = 0;
    }
  }

  private updateParticleLevitation(timeMs: number): void {
    const ctx = this.ctx;
    if (!ctx.particles || typeof ctx.particles.getChildren !== 'function') return;
    const reduced = isReducedMotionActive();
    let isMuted = false;
    try {
      isMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      isMuted = false;
    }
    const effectiveBpm =
      isMuted || !soundManager.getIsBgmPlaying() ? 120 : soundManager.getCurrentBpm();
    const phase = timeMs * 0.001 * (effectiveBpm / 120) * Math.PI * 2;
    const children = ctx.particles.getChildren() as Phaser.Physics.Arcade.Sprite[];
    for (let i = 0; i < children.length; i++) {
      const part = children[i];
      if (!part?.active || part.visible === false) continue;
      if (part.getData?.('magnetPulled') === true) continue;
      const startY = (part.getData?.('startY') as number | undefined) ?? part.y;
      const idx = (part.getData?.('particleIndex') as number | undefined) ?? i;
      const nextY = reduced ? startY : startY + Math.sin(phase + idx * 0.9) * 4;
      part.y = nextY;
      const body = part.body as Phaser.Physics.Arcade.Body | undefined;
      if (body && 'y' in body) {
        body.y = nextY - (body.height || 0) / 2;
      }
    }
  }

  public syncMaquetteVisuals(timeMs = this.ctx.time?.now ?? 0, deltaMs = 0): void {
    const ctx = this.ctx;
    if (deltaMs === 0 || this.lastZ2LevelId !== ctx.levelData?.id) {
      this.z2Dirty = true;
    }
    if (this.z2Dirty) {
      this.renderZ2Static();
      this.z2Dirty = false;
      this.lastZ2LevelId = ctx.levelData?.id ?? null;
    }
    this.renderZ3Dynamic(timeMs, deltaMs);
  }

  private renderZ2Static(): void {
    const ctx = this.ctx;
    const z2 = ctx.worldPlatformsZ2Graphics;
    if (!z2 || typeof z2.fillRect !== 'function' || typeof z2.lineBetween !== 'function') return;
    z2.clear();

    // 1. Recessed Z2 cavities (CanvasTexture handles textured cavities; Graphics fallback otherwise; moving cavities follow rect in renderZ3Dynamic)
    for (const pv of ctx.maquettePlatforms ?? []) {
      if (!pv.isMoving && (pv.phase || pv.hasDecay || pv.isEphemeral) && !pv.z2Image?.active) {
        drawRecessedCavity(z2, pv.x, pv.y, pv.width, pv.height, pv.cavityHex, pv.phase);
      }
    }

    // 2. Engraved 2 px rails with brass endpoint stops for moving platforms
    for (const mp of ctx.movingPlatforms) {
      const startCx = mp.startX;
      const startCy = mp.startY;
      const endCx = mp.movesTo.x !== undefined ? mp.movesTo.x + mp.width / 2 : mp.startX;
      const endCy = mp.movesTo.y !== undefined ? mp.movesTo.y + mp.height / 2 : mp.startY;
      z2.lineStyle(4, 0xd8d2c4, 0.85);
      z2.lineBetween(startCx, startCy, endCx, endCy);
      z2.lineStyle(2, 0x9b9589, 0.9);
      z2.lineBetween(startCx, startCy, endCx, endCy);
      // Brass end-stops
      z2.fillStyle(BUMPER_SHADOW, 0.95);
      z2.fillCircle?.(startCx, startCy, 4.5);
      z2.fillCircle?.(endCx, endCy, 4.5);
      z2.fillStyle(BUMPER_FACE, 0.98);
      z2.fillCircle?.(startCx, startCy, 3);
      z2.fillCircle?.(endCx, endCy, 3);
    }

    // 3. Recessed chamfered Z2 conduits from each Pressure Plate to its targetGateId
    for (const plate of ctx.pressurePlatesList ?? []) {
      const gateEntry = ctx.gatesMap.get(plate.data.targetGateId);
      if (!gateEntry) continue;
      const px = plate.data.x + plate.data.width / 2;
      const py = plate.data.y + plate.data.height / 2;
      const gx = gateEntry.data.x + gateEntry.data.width / 2;
      const gy = gateEntry.data.y + gateEntry.data.height / 2;
      const chamfer = Math.min(12, Math.abs(gx - px) * 0.4, Math.abs(gy - py) * 0.4);
      const sx = gx >= px ? 1 : -1;
      const sy = gy >= py ? 1 : -1;
      // Outer recessed channel + inner sage trace
      z2.lineStyle(4, 0xdad3c4, 0.8);
      z2.lineBetween(px, py, px, gy - sy * chamfer);
      z2.lineBetween(px, gy - sy * chamfer, px + sx * chamfer, gy);
      z2.lineBetween(px + sx * chamfer, gy, gx, gy);

      z2.lineStyle(1.5, SAGE_PLATE_HEX, 0.45);
      z2.lineBetween(px, py, px, gy - sy * chamfer);
      z2.lineBetween(px, gy - sy * chamfer, px + sx * chamfer, gy);
      z2.lineBetween(px + sx * chamfer, gy, gx, gy);
    }
  }

  private renderZ3Dynamic(timeMs: number, deltaMs: number): void {
    const ctx = this.ctx;
    const z3 = ctx.worldPlatformsZ3Graphics;
    const z2CavGfx = ctx.z2CavityParallaxGraphics;
    const isReduced = isReducedMotionActive(useGameStore.getState().reducedEffects);
    let isMuted = false;
    try {
      isMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      isMuted = false;
    }
    const { px: dioramaPx, py: dioramaPy } = isReduced
      ? { px: 0, py: 0 }
      : (ctx.dioramaDepth?.getVector?.() ?? { px: 0, py: 0 });
    const shadowShift =
      !isReduced && ctx.dioramaDepth?.getZ25ShadowOffset
        ? ctx.dioramaDepth.getZ25ShadowOffset()
        : { dx: 6 - dioramaPx * 4, dy: 8 - dioramaPy * 4 };
    const tier = ctx.coherenceSystem?.getTier?.() ?? 'x1';
    const isHighTier = tier === 'x3' || tier === 'HYPER';
    const downbeatImpulse = isReduced || isMuted ? 0 : beatPulseTracker.getDownbeatImpulse();

    const transitionMs = isReduced ? 60 : PHASE_TRANSITION_DURATION_MS;
    const hasZ3Gfx = Boolean(
      z3 && typeof z3.fillRect === 'function' && typeof z3.lineBetween === 'function'
    );
    if (hasZ3Gfx) {
      z3?.clear();
    }
    if (z2CavGfx && typeof z2CavGfx.clear === 'function') {
      z2CavGfx.clear();
      if (!isReduced && typeof z2CavGfx.lineBetween === 'function') {
        for (const mp of ctx.movingPlatforms ?? []) {
          const startCx = mp.startX;
          const startCy = mp.startY;
          const endCx = mp.movesTo.x !== undefined ? mp.movesTo.x + mp.width / 2 : mp.startX;
          const endCy = mp.movesTo.y !== undefined ? mp.movesTo.y + mp.height / 2 : mp.startY;
          const dxRail = endCx - startCx;
          const dyRail = endCy - startCy;
          const railLen = Math.hypot(dxRail, dyRail);
          if (railLen <= 8) continue;
          const ux = dxRail / railLen;
          const uy = dyRail / railLen;
          const pxPerp = -uy;
          const pyPerp = ux;
          const spacing = 32;
          const travel = (((timeMs * 0.048) % spacing) + spacing) % spacing;
          z2CavGfx.lineStyle?.(1.5, 0x5d6778, 0.55);
          for (let d = travel; d < railLen - 6; d += spacing) {
            if (d < 6) continue;
            const cx = startCx + ux * d;
            const cy = startCy + uy * d;
            const backX = cx - ux * 4.5;
            const backY = cy - uy * 4.5;
            z2CavGfx.lineBetween(cx, cy, backX + pxPerp * 3.5, backY + pyPerp * 3.5);
            z2CavGfx.lineBetween(cx, cy, backX - pxPerp * 3.5, backY - pyPerp * 3.5);
          }
          const anchorR = 4.5 + Math.sin(timeMs * 0.006) * 1.2;
          z2CavGfx.lineStyle?.(1.25, 0x6f7b8e, 0.5);
          z2CavGfx.strokeCircle?.(startCx, startCy, anchorR);
          z2CavGfx.strokeCircle?.(endCx, endCy, anchorR);
        }
      }
    }

    for (const pv of ctx.maquettePlatforms ?? []) {
      if (pv.matterState === 'liquid' || pv.matterState === 'gas') {
        pv.z25ShadowImage?.setVisible?.(false);
        continue;
      }

      if (pv.phase && pv.extrude !== pv.animToExtrude) {
        pv.animElapsedMs = Math.min(transitionMs, pv.animElapsedMs + Math.max(0, deltaMs));
        const progress = transitionMs > 0 ? Math.min(1, pv.animElapsedMs / transitionMs) : 1;
        const eased = easeOutCubic(progress);
        pv.extrude = pv.animFromExtrude + (pv.animToExtrude - pv.animFromExtrude) * eased;
        if (progress >= 1) {
          pv.extrude = pv.animToExtrude;
        }
      }

      let isHidden = false;
      if (pv.isEphemeral && (pv.rect.visible === false || pv.rect.alpha <= 0.05)) {
        isHidden = true;
      } else if (pv.isCracked && (pv.rect.visible === false || pv.rect.alpha <= 0.05)) {
        isHidden = true;
      } else if (pv.hasDecay) {
        const decayState = pv.rect.getData('decayState') as { collapsed?: boolean } | undefined;
        if (decayState?.collapsed || pv.rect.visible === false || pv.rect.alpha <= 0.05) {
          isHidden = true;
        }
      } else if (pv.extrude <= 0.01) {
        isHidden = true;
      }

      // Sync moving phase/decay/ephemeral cavity dynamically with rect so it never stays pinned at spawn
      if (pv.isMoving) {
        const showMovingCavity = isHidden || pv.extrude < 0.99;
        const movCavX = pv.rect.x - pv.width / 2;
        const movCavY = pv.rect.y - pv.height / 2;
        if (pv.z2Image?.active) {
          pv.z2Image.setPosition?.(movCavX, movCavY);
          pv.z2Image.setVisible?.(showMovingCavity);
          pv.z2Image.setAlpha?.(isHidden ? 0.95 : Math.max(0.15, 1 - pv.extrude));
        } else if (
          showMovingCavity &&
          (pv.phase || pv.hasDecay || pv.isEphemeral) &&
          z2CavGfx &&
          typeof z2CavGfx.fillRect === 'function' &&
          typeof z2CavGfx.lineBetween === 'function'
        ) {
          drawRecessedCavity(
            z2CavGfx,
            movCavX,
            movCavY,
            pv.width,
            pv.height,
            pv.cavityHex,
            pv.phase
          );
        }
      }

      // Dynamic parallax interior for exposed Z2 Phase-B cavities (-px*2.5, -py*2.5 clipped inside cavity)
      if (
        !isReduced &&
        pv.phase !== undefined &&
        pv.extrude < 0.99 &&
        z2CavGfx &&
        typeof z2CavGfx.fillStyle === 'function' &&
        typeof z2CavGfx.fillRect === 'function'
      ) {
        const cavX = pv.rect.x - pv.width / 2;
        const cavY = pv.rect.y - pv.height / 2;
        const cavW = pv.width;
        const cavH = pv.height;
        const insetShiftX = -dioramaPx * 2.5;
        const insetShiftY = -dioramaPy * 2.5;
        const innerX0 = Math.max(cavX + 1, cavX + 3 + insetShiftX);
        const innerY0 = Math.max(cavY + 1, cavY + 3 + insetShiftY);
        const innerX1 = Math.min(cavX + cavW - 1, cavX + cavW - 3 + insetShiftX);
        const innerY1 = Math.min(cavY + cavH - 1, cavY + cavH - 3 + insetShiftY);
        const innerW = innerX1 - innerX0;
        const innerH = innerY1 - innerY0;
        if (innerW > 2 && innerH > 2) {
          const visibility = 1 - pv.extrude;
          z2CavGfx.fillStyle(SHADOW_TINT, 0.08 * visibility);
          z2CavGfx.fillRect(innerX0, innerY0, innerW, innerH);
        }
      }

      if (isHidden) {
        pv.z3Image?.setVisible?.(false);
        pv.z25ShadowImage?.setVisible?.(false);
        continue;
      }

      const scaleX = typeof pv.rect.scaleX === 'number' ? pv.rect.scaleX : 1;
      const scaleY = typeof pv.rect.scaleY === 'number' ? pv.rect.scaleY : 1;
      const drawW = pv.width * scaleX;
      const drawH = pv.height * scaleY;
      const drawX = pv.rect.x - drawW / 2;
      let drawY = pv.rect.y - drawH / 2;

      if (!isReduced && pv.matterState === 'plasma' && pv.plasmaBounceUntilMs > timeMs) {
        const bounceProgress = Math.max(0, Math.min(1, (pv.plasmaBounceUntilMs - timeMs) / 110));
        drawY += Math.sin(bounceProgress * Math.PI) * 4;
      }

      let landFlexY = 0;
      if (!isReduced && pv.landFlexUntilMs && pv.landFlexUntilMs > timeMs) {
        const flexProgress = Math.max(0, Math.min(1, (pv.landFlexUntilMs - timeMs) / 80));
        landFlexY = Math.sin(flexProgress * Math.PI) * 3 * (pv.landFlexDir ?? 1);
      }

      let microFlexY = 0;
      if (
        !isReduced &&
        pv.microFlexUntilMs &&
        pv.microFlexDelayUntilMs !== undefined &&
        timeMs >= pv.microFlexDelayUntilMs &&
        timeMs < pv.microFlexUntilMs
      ) {
        const span = Math.max(1, pv.microFlexUntilMs - pv.microFlexDelayUntilMs);
        const t = (timeMs - pv.microFlexDelayUntilMs) / span;
        microFlexY = Math.sin(t * Math.PI * 1.5) * (1 - t) * (pv.microFlexAmpPx ?? 1.5);
      }

      let decaySagY = 0;
      let decayProgress = 0;
      if (pv.hasDecay) {
        const decayState = pv.rect.getData('decayState') as
          | {
              triggered?: boolean;
              collapsed?: boolean;
              timerMs?: number;
              decayMs?: number;
              decayTimeMs?: number;
            }
          | undefined;
        if (decayState?.triggered && !decayState.collapsed) {
          const totalMs = Math.max(1, decayState.decayMs ?? decayState.decayTimeMs ?? 1200);
          decayProgress = Math.max(0, Math.min(1, (decayState.timerMs ?? 0) / totalMs));
          decaySagY = 2.5 * decayProgress;
        }
      }
      const visualOffsetY = landFlexY + microFlexY + decaySagY;

      const dx = -3 * pv.extrude;
      const dy = -4 * pv.extrude;
      const blockAlpha = pv.extrude < 0.99 ? Math.max(0.15, pv.extrude) : 1;

      if (pv.z25ShadowImage?.active) {
        pv.z25ShadowImage.setVisible?.(true);
        pv.z25ShadowImage.setPosition?.(
          drawX + dx + shadowShift.dx * pv.extrude - (pv.z25PadLeft ?? 0),
          drawY + dy + shadowShift.dy * pv.extrude + visualOffsetY * 0.5 - (pv.z25PadTop ?? 0)
        );
        pv.z25ShadowImage.setAlpha?.(blockAlpha);
      }

      if (pv.z3Image?.active) {
        pv.z3Image.setVisible?.(true);
        pv.z3Image.setPosition?.(
          drawX + dx - (pv.z3PadLeft ?? 0),
          drawY + dy + visualOffsetY - (pv.z3PadTop ?? 0)
        );
        pv.z3Image.setAlpha?.(blockAlpha);
      } else if (hasZ3Gfx && z3) {
        const gfxY = drawY + visualOffsetY;
        if (pv.isCracked) {
          drawCrackedTileBlock(z3, drawX, gfxY, drawW, drawH, pv.frontHex, pv.extrude);
          continue;
        }

        drawExtrudedBlock(z3, {
          x: drawX,
          y: gfxY,
          width: drawW,
          height: drawH,
          frontHex: pv.frontHex,
          phase: pv.phase,
          isWallKick: pv.isWallKick,
          wallKickSides: pv.wallKickSides,
          matterState: pv.matterState,
          extrude: pv.extrude
        });

        // 3 engraved horizontal grooves on half-life decay platforms
        if (pv.hasDecay) {
          const bx = drawX + dx;
          const by = gfxY + dy;
          const grooveLeft = bx + Math.min(6, drawW * 0.14);
          const grooveRight = bx + drawW - Math.min(6, drawW * 0.14);
          if (grooveRight > grooveLeft) {
            for (let gIdx = 1; gIdx <= 3; gIdx++) {
              const gy = by + (drawH * gIdx) / 4;
              z3.lineStyle(1, SHADOW_TINT, 0.24);
              z3.lineBetween(grooveLeft, gy, grooveRight, gy);
              z3.lineStyle(1, 0xffffff, 0.35);
              z3.lineBetween(grooveLeft, gy + 1, grooveRight, gy + 1);
            }
          }
        }
      }

      if (pv.hasDecay && decayProgress > 0 && !isReduced && hasZ3Gfx && z3) {
        const baseY = drawY + dy + visualOffsetY + drawH;
        for (let g = 0; g < 3; g++) {
          const cycle = (((timeMs * 0.0022 + g * 0.37 + drawX * 0.01) % 1) + 1) % 1;
          const gx = drawX + dx + drawW * (0.2 + g * 0.3) + Math.sin(g * 4.1 + drawY) * 3;
          const gy = baseY + 1 + cycle * (10 + decayProgress * 10);
          z3.fillStyle(
            g === 1 ? BUMPER_FACE : 0xe4dfd4,
            (1 - cycle) * (0.45 + decayProgress * 0.4)
          );
          z3.fillRect(gx, gy, 2, 2);
        }
      }

      if (!pv.z3Image?.active && hasZ3Gfx && z3) {
        const gfxY = drawY + visualOffsetY;

        // Matte Cryo specular chamfer highlight (#FFFFFF / #A3BCC8)
        if (pv.matterState === 'cryo') {
          z3.lineStyle(1.5, 0xffffff, 0.9);
          z3.lineBetween(drawX + dx + 2, gfxY + dy + 2, drawX + dx + drawW - 2, gfxY + dy + 2);
          z3.lineBetween(drawX + dx + 2, gfxY + dy + 2, drawX + dx + 2, gfxY + dy + drawH - 2);
          z3.lineStyle(1, 0xa3bcc8, 0.65);
          z3.lineBetween(drawX + dx + 6, gfxY + dy + 6, drawX + dx + 18, gfxY + dy + 6);
        }

        // Matte Plasma kinetic trampoline band (#ECC26B top-left highlight over #D9A13B)
        if (pv.matterState === 'plasma') {
          z3.fillStyle(0xecc26b, 0.95);
          z3.fillRect(drawX + dx + 1, gfxY + dy + 1, Math.max(2, drawW - 2), 2.5);
        }
      }

      // Live Cryo crystal sheen sweep & floating frost specks (BlendModes.NORMAL)
      if (pv.matterState === 'cryo' && hasZ3Gfx && z3) {
        const bx = drawX + dx;
        const by = drawY + dy + visualOffsetY;
        if (!isReduced) {
          const azDeg = ctx.dioramaDepth?.getLightAzimuthDeg?.() ?? 315;
          const azOffset = ((azDeg - 315) / 10) * Math.min(20, drawW * 0.25);
          const sweepT = ((((timeMs + bx * 5) % 2600) + 2600) % 2600) / 2600;
          const glintCenter = bx + 6 + sweepT * Math.max(4, drawW - 12) + azOffset;
          const gx0 = Math.max(bx + 2, glintCenter - 8);
          const gx1 = Math.min(bx + drawW - 3, glintCenter + 6);
          if (gx1 > gx0 + 1) {
            z3.lineStyle(2, 0xffffff, 0.65);
            z3.lineBetween(gx0, by + 2, gx1, by + Math.min(6, drawH - 2));
          }
          for (let f = 0; f < 2; f++) {
            const fx = bx + drawW * (0.28 + f * 0.44) + Math.sin(timeMs * 0.002 + f * 2.1 + bx) * 3;
            const fy = by - 5 - (Math.sin(timeMs * 0.003 + f * 1.7 + bx) + 1) * 0.5 * 5;
            z3.fillStyle(0xedf9ff, 0.72);
            z3.fillCircle?.(fx, fy, 1.4);
          }
        }
      }

      // Live Plasma kinetic spring shimmer & upward chevrons (BlendModes.NORMAL)
      if (pv.matterState === 'plasma' && hasZ3Gfx && z3) {
        const bx = drawX + dx;
        const by = drawY + dy + landFlexY;
        const pulse01 = isReduced ? 0.5 : (Math.sin(timeMs * 0.006 + bx * 0.05) + 1) * 0.5;
        z3.fillStyle(0xffd166, 0.55 + pulse01 * 0.4);
        z3.fillRect(bx + 2, by + 1, Math.max(2, drawW - 4), 2.5);
        if (!isReduced) {
          const chevCount = drawW >= 60 ? 2 : 1;
          for (let c = 0; c < chevCount; c++) {
            const rise = (((timeMs * 0.018 + c * 6 + bx) % 10) + 10) % 10;
            const cy = by - 2 - rise;
            const cx = bx + (drawW * (c + 1)) / (chevCount + 1);
            const alpha = Math.max(0, (1 - rise / 10) * 0.65);
            z3.lineStyle(1.4, 0xffd166, alpha);
            z3.lineBetween(cx - 4, cy + 3, cx, cy);
            z3.lineBetween(cx, cy, cx + 4, cy + 3);
          }
        }
      }

      // Wall-kick 90 ms contact matte chamfer glint + x3/HYPER downbeat chamfer glint (BlendModes.NORMAL)
      const isContactFlash = pv.isWallKick && pv.wallFlashUntilMs > timeMs;
      const isBeatGlint = pv.isWallKick && isHighTier && downbeatImpulse > 0.05 && !isReduced;
      if ((isContactFlash || isBeatGlint) && hasZ3Gfx && z3) {
        const inlays = computeWallKickInlayRects(drawW, drawH, pv.wallKickSides ?? 'both');
        const fy = drawY + dy + landFlexY;
        if (isContactFlash) {
          const flashRatio = Math.max(0, Math.min(1, (pv.wallFlashUntilMs - timeMs) / 90));
          z3.fillStyle(WALL_KICK_EDGE, 0.24 * flashRatio);
          for (const r of inlays) {
            z3.fillRect(drawX + dx + r.x, fy + r.y, r.width, r.height);
          }
          z3.lineStyle(2, WALL_KICK_EDGE, 0.85 * flashRatio);
          for (const r of inlays) {
            const edgeX = r.x <= 4 ? drawX + dx + r.x : drawX + dx + r.x + r.width;
            z3.lineBetween(edgeX, fy + r.y, edgeX, fy + r.y + r.height);
          }
        }
        if (isBeatGlint) {
          z3.lineStyle(1.5, WALL_KICK_EDGE, Math.min(0.16, 0.08 * downbeatImpulse));
          for (const r of inlays) {
            const edgeX = r.x <= 4 ? drawX + dx + r.x : drawX + dx + r.x + r.width;
            z3.lineBetween(edgeX, fy + r.y, edgeX, fy + r.y + r.height);
          }
        }
      }
    }

    // Active conduit signal pulses (sage/ochre traveling from pressed plate to gate)
    if (!isReduced && z3 && typeof z3.fillCircle === 'function') {
      for (const plate of ctx.pressurePlatesList ?? []) {
        if (!plate.isPressed) continue;
        const gateEntry = ctx.gatesMap.get(plate.data.targetGateId);
        if (!gateEntry) continue;
        const px = plate.data.x + plate.data.width / 2;
        const py = plate.data.y + plate.data.height / 2;
        const gx = gateEntry.data.x + gateEntry.data.width / 2;
        const gy = gateEntry.data.y + gateEntry.data.height / 2;
        const chamfer = Math.min(12, Math.abs(gx - px) * 0.4, Math.abs(gy - py) * 0.4);
        const sx = gx >= px ? 1 : -1;
        const sy = gy >= py ? 1 : -1;
        const bend1Y = gy - sy * chamfer;
        const bend2X = px + sx * chamfer;
        const seg1 = Math.abs(bend1Y - py);
        const seg2 = Math.hypot(bend2X - px, gy - bend1Y);
        const seg3 = Math.abs(gx - bend2X);
        const total = Math.max(1, seg1 + seg2 + seg3);
        const u = ((timeMs * 0.0014) % 1) * total;
        let pulseX = px;
        let pulseY = py;
        if (u <= seg1) {
          const t = seg1 > 0 ? u / seg1 : 0;
          pulseX = px;
          pulseY = py + (bend1Y - py) * t;
        } else if (u <= seg1 + seg2) {
          const t = seg2 > 0 ? (u - seg1) / seg2 : 0;
          pulseX = px + (bend2X - px) * t;
          pulseY = bend1Y + (gy - bend1Y) * t;
        } else {
          const t = seg3 > 0 ? (u - seg1 - seg2) / seg3 : 0;
          pulseX = bend2X + (gx - bend2X) * t;
          pulseY = gy;
        }
        z3.fillStyle(BUMPER_FACE, 0.9);
        z3.fillCircle(pulseX, pulseY, 3.2);
        z3.fillStyle(SAGE_PLATE_HEX, 0.65);
        z3.fillCircle(pulseX, pulseY, 5.2);
      }
    }

    // Gates: non-lethal slate #2F3A4D barriers retracting smoothly (140 ms) into recessed Z2 cavities
    for (const gateEntry of ctx.gatesMap.values()) {
      const body = gateEntry.rect?.body as Phaser.Physics.Arcade.StaticBody | null | undefined;
      const isClosed = body ? body.enable !== false : (gateEntry.rect?.alpha ?? 1) > 0.1;
      const targetExt = isClosed ? 1 : 0;
      const prevExt = this.gateExtrudeMap.get(gateEntry.rect) ?? targetExt;
      const step = deltaMs > 0 ? Math.min(1, deltaMs / 140) : 1;
      const nextExt =
        isReduced || Math.abs(targetExt - prevExt) < 0.02
          ? targetExt
          : prevExt + (targetExt - prevExt) * step;
      this.gateExtrudeMap.set(gateEntry.rect, nextExt);

      const g = gateEntry.data;
      if (nextExt < 0.99 && hasZ3Gfx && z3) {
        drawRecessedCavity(z3, g.x, g.y, g.width, g.height, '#E4DFD4');
      }

      if (gateEntry.z25ShadowImage?.active) {
        gateEntry.z25ShadowImage.setVisible?.(nextExt > 0.04);
        if (nextExt > 0.04) {
          gateEntry.z25ShadowImage.setAlpha?.(nextExt);
          gateEntry.z25ShadowImage.setPosition?.(
            g.x - 3 * nextExt + shadowShift.dx - (gateEntry.z25PadLeft ?? 0),
            g.y - 4 * nextExt + shadowShift.dy - (gateEntry.z25PadTop ?? 0)
          );
        }
      }
      if (gateEntry.z3Image?.active) {
        gateEntry.z3Image.setVisible?.(nextExt > 0.04);
        if (nextExt > 0.04) {
          gateEntry.z3Image.setAlpha?.(nextExt);
          gateEntry.z3Image.setPosition?.(
            g.x - 3 * nextExt - (gateEntry.z3PadLeft ?? 0),
            g.y - 4 * nextExt - (gateEntry.z3PadTop ?? 0)
          );
        }
        continue;
      }
      if (nextExt <= 0.04 || !hasZ3Gfx || !z3) continue;
      drawExtrudedBlock(z3, {
        x: g.x,
        y: g.y,
        width: g.width,
        height: g.height,
        frontHex: SLATE_DARK_HEX,
        extrude: nextExt
      });
      const gx = g.x - 3 * nextExt;
      const gy = g.y - 4 * nextExt;
      const gw = g.width;
      const gh = g.height;
      const stripeW = Math.max(2, Math.min(4, Math.min(gw, gh) * 0.14));
      z3.lineStyle(stripeW, BUMPER_FACE, 0.95 * nextExt);
      if (gw > gh * 1.5) {
        z3.lineBetween(gx + gw * 0.25, gy + gh - 3, gx + gw * 0.4, gy + 3);
        z3.lineBetween(gx + gw * 0.6, gy + gh - 3, gx + gw * 0.75, gy + 3);
      } else {
        z3.lineBetween(gx + 3, gy + gh * 0.35, gx + gw - 3, gy + gh * 0.15);
        z3.lineBetween(gx + 3, gy + gh * 0.78, gx + gw - 3, gy + gh * 0.58);
      }
    }

    // Phase spikes: smooth 110 ms vertical extrusion/retraction anchored to their base
    for (const sp of ctx.phaseSpikes ?? []) {
      const isActive = sp.phase === ctx.currentPhase;
      const targetExt = isActive ? 1 : 0;
      const key = sp.gfx ?? sp.rect;
      const prevExt = this.spikeExtrudeMap.get(key) ?? targetExt;
      const step = deltaMs > 0 ? Math.min(1, deltaMs / 110) : 1;
      const nextExt =
        isReduced || Math.abs(targetExt - prevExt) < 0.02
          ? targetExt
          : prevExt + (targetExt - prevExt) * step;
      this.spikeExtrudeMap.set(key, nextExt);

      const visible = nextExt > 0.04;
      sp.gfx?.setVisible?.(visible);
      sp.plinthImage?.setVisible?.(visible);
      sp.recessedGfx?.setVisible?.(nextExt < 0.96);
      if (visible) {
        sp.gfx?.setAlpha?.(Math.max(0.2, nextExt));
        sp.plinthImage?.setAlpha?.(Math.max(0.2, nextExt));
        if (
          Math.abs(nextExt - prevExt) > 0.001 &&
          sp.gfx &&
          typeof sp.gfx.clear === 'function' &&
          typeof sp.gfx.fillTriangle === 'function' &&
          typeof sp.gfx.fillRect === 'function'
        ) {
          const sw = sp.rect.width || 32;
          const sh = sp.rect.height || 16;
          const sx = sp.rect.x - sw / 2;
          const sy = sp.rect.y - sh / 2;
          const orient = sp.orientation ?? 'up';
          sp.gfx.clear();
          if (orient === 'down') {
            drawTwoFacetSpikes(sp.gfx, sx, sy, sw, Math.max(2, sh * nextExt), 'down');
          } else if (orient === 'left') {
            const ew = Math.max(2, sw * nextExt);
            drawTwoFacetSpikes(sp.gfx, sx + sw - ew, sy, ew, sh, 'left');
          } else if (orient === 'right') {
            drawTwoFacetSpikes(sp.gfx, sx, sy, Math.max(2, sw * nextExt), sh, 'right');
          } else {
            const eh = Math.max(2, sh * nextExt);
            drawTwoFacetSpikes(sp.gfx, sx, sy + sh - eh, sw, eh, 'up');
          }
        }
      }
    }

    // Iron Core / Collapse jaws: #C94B32 2-facet pyramidal teeth along #2F3A4D beams
    const cGfx = ctx.collapseGfx;
    if (
      cGfx &&
      ctx.collapseConfig &&
      ctx.collapseTopSpikes &&
      ctx.collapseBottomSpikes &&
      typeof cGfx.fillRect === 'function'
    ) {
      cGfx.clear();
      const slateDark = hexToNumber(SLATE_DARK_HEX);
      const inkDark = hexToNumber(INK_PRIMARY_HEX);
      const toothH = 16;

      const topH = ctx.collapseTopSpikes.height || PHYSICS.COLLAPSE_TOP_START_Y;
      const topW = ctx.collapseTopSpikes.width || ctx.levelData.width + 40;
      const topX = ctx.collapseTopSpikes.x - topW / 2;
      const topY = ctx.collapseTopSpikes.y - topH / 2;
      const topBeamH = Math.max(4, topH - toothH);
      cGfx.fillStyle(slateDark, 1);
      cGfx.fillRect(topX, topY, topW, topBeamH);
      cGfx.fillStyle(inkDark, 0.4);
      cGfx.fillRect(topX, topY + topBeamH - 3, topW, 3);
      if (typeof cGfx.fillTriangle === 'function') {
        drawTwoFacetSpikes(cGfx, topX, topY + topBeamH, topW, toothH, 'down');
      }

      const botH = ctx.collapseBottomSpikes.height || 160;
      const botW = ctx.collapseBottomSpikes.width || ctx.levelData.width + 40;
      const botX = ctx.collapseBottomSpikes.x - botW / 2;
      const botY = ctx.collapseBottomSpikes.y - botH / 2;
      const botBeamH = Math.max(4, botH - toothH);
      cGfx.fillStyle(slateDark, 1);
      cGfx.fillRect(botX, botY + toothH, botW, botBeamH);
      cGfx.fillStyle(0x475569, 0.5);
      cGfx.fillRect(botX, botY + toothH, botW, 2);
      if (typeof cGfx.fillTriangle === 'function') {
        drawTwoFacetSpikes(cGfx, botX, botY, botW, toothH, 'up');
      }
    }
  }

  private updatePortalVisuals(time: number, delta: number): void {
    const ctx = this.ctx;

    // Determine whether any gate in the level remains sealed/locked
    let hasLockedGate = false;
    if (ctx.gatesMap && ctx.gatesMap.size > 0) {
      for (const entry of ctx.gatesMap.values()) {
        const body = entry.rect?.body as Phaser.Physics.Arcade.StaticBody | null | undefined;
        const isClosed = body ? body.enable !== false : (entry.rect?.alpha ?? 1) > 0.1;
        if (isClosed) {
          hasLockedGate = true;
          break;
        }
      }
    }

    const reducedEffects = isReducedMotionActive(useGameStore.getState().reducedEffects);
    let isMuted = false;
    try {
      isMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      isMuted = false;
    }
    const beatEnv = reducedEffects || isMuted ? 0 : beatPulseTracker.getBeatEnvelope();
    const ambientBreath = beatPulseTracker.getAmbientBreath();
    const dtSec = Math.min(0.05, Math.max(0, delta) * 0.001);
    let portalProximity = 0;
    const primaryHero = ctx.heroes?.find((h) => h.active && h.isFocused) ?? ctx.heroes?.[0];
    if (primaryHero && ctx.portalSprite?.active) {
      const dist = Math.hypot(
        primaryHero.x - ctx.portalSprite.x,
        primaryHero.y - ctx.portalSprite.y
      );
      if (dist < 130) {
        portalProximity = Math.max(0, Math.min(1, 1 - dist / 130));
      }
    }
    if (!reducedEffects) {
      this.portalSpinAngle += dtSec * 1.15 * (1 + beatEnv * 0.15 + portalProximity * 1.4);
    }
    const beatPulse = reducedEffects ? 0 : isMuted ? (ambientBreath - 0.5) * 0.25 : beatEnv;

    if (ctx.portalSprite?.active) {
      if (typeof ctx.portalSprite.rotation === 'number') {
        ctx.portalSprite.rotation = 0;
      }
      ctx.portalSprite.setAlpha?.(hasLockedGate ? 0.8 : 0.98);
    }
    if (ctx.betaPortalSprite?.active) {
      if (typeof ctx.betaPortalSprite.rotation === 'number') {
        ctx.betaPortalSprite.rotation = 0;
      }
      ctx.betaPortalSprite.setAlpha?.(hasLockedGate ? 0.8 : 0.98);
    }

    const g = ctx.portalGraphics;
    if (!g) return;
    g.clear();

    const slateDark = hexToNumber(SLATE_DARK_HEX);

    if (ctx.portalSprite?.active) {
      drawPortalSingularity(g, ctx.portalSprite.x, ctx.portalSprite.y, time, {
        primaryColor: slateDark,
        accentColor: WALL_KICK_FACE,
        isLocked: hasLockedGate,
        reducedEffects,
        beatPulse: Math.min(1, beatPulse + portalProximity * 0.25),
        ringPhaseRad: this.portalSpinAngle
      });
      if (!reducedEffects && portalProximity > 0.05 && typeof g.fillCircle === 'function') {
        for (let m = 0; m < 4; m++) {
          const pullT = (((time * 0.002 + m * 0.25) % 1) + 1) % 1;
          const ang = this.portalSpinAngle * 0.8 + m * (Math.PI / 2) + pullT * 0.6;
          const rad = (1 - pullT) * (58 - portalProximity * 12) + 14;
          const mx = ctx.portalSprite.x + Math.cos(ang) * rad;
          const my = ctx.portalSprite.y + Math.sin(ang) * rad;
          g.fillStyle?.(WALL_KICK_FACE, (1 - pullT) * 0.62 * portalProximity);
          g.fillCircle(mx, my, 1.8);
        }
      }
    }

    if (ctx.betaPortalSprite?.active) {
      drawPortalSingularity(g, ctx.betaPortalSprite.x, ctx.betaPortalSprite.y, time, {
        primaryColor: PLUM_BETA_HEX,
        accentColor: 0xdfd3e2,
        isLocked: hasLockedGate,
        reducedEffects,
        isBeta: true,
        beatPulse,
        ringPhaseRad: this.portalSpinAngle
      });
    }

    if (
      ctx.particles &&
      typeof ctx.particles.getChildren === 'function' &&
      typeof g.strokeEllipse === 'function'
    ) {
      const children = ctx.particles.getChildren() as Phaser.Physics.Arcade.Sprite[];
      for (let i = 0; i < children.length; i++) {
        const part = children[i];
        const sx = (part?.getData?.('startX') as number | undefined) ?? part?.x ?? 0;
        const sy = (part?.getData?.('startY') as number | undefined) ?? part?.y ?? 0;
        if (!part?.active || part.visible === false) {
          // Empty engraved cavity left behind after collection (clears on respawn)
          g.lineStyle?.(1.4, 0x8c877b, 0.38);
          g.strokeCircle?.(sx, sy, 10);
          g.fillStyle?.(0x262a36, 0.06);
          g.fillCircle?.(sx, sy, 9);
          continue;
        }
        const idx = (part.getData?.('particleIndex') as number | undefined) ?? i;
        // Counter-phase ground shadow directly beneath levitating specimen
        const lift = sy - part.y;
        const shadScale = Math.max(0.75, Math.min(1.25, 1 + lift * 0.04));
        const shadAlpha = Math.max(0.08, Math.min(0.22, 0.16 - lift * 0.01));
        g.fillStyle?.(0x262a36, shadAlpha);
        g.fillEllipse?.(part.x + 2, sy + 16, 16 * shadScale, 5 * shadScale);

        const spin = reducedEffects ? idx * 0.8 : time * 0.003 + idx * 1.1;
        const orbW = 18 + Math.cos(spin * 0.7) * 2.5;
        const orbH = 9 + Math.abs(Math.sin(spin * 0.5)) * 4;
        g.lineStyle?.(1.15, 0x2f3a4d, 0.36);
        g.strokeEllipse(part.x, part.y, orbW, orbH);
        const rx = orbW * 0.5;
        const ry = orbH * 0.5;
        for (let b = 0; b < 2; b++) {
          const theta = spin + b * Math.PI;
          const bx = part.x + Math.cos(theta) * rx;
          const by = part.y + Math.sin(theta) * ry;
          g.fillStyle?.(b === 0 ? 0xf6f3ec : 0xd9a13b, 0.85);
          g.fillCircle?.(bx, by, 1.6);
        }
      }
    }
  }

  private updateCoherenceParticleMagnetism(delta: number): void {
    const ctx = this.ctx;
    const tier = ctx.coherenceSystem?.getTier?.() ?? 'x1';
    const coherenceRadius = tier === 'HYPER' ? 110 : tier === 'x3' ? 75 : 0;
    const acceleratorRadius = ctx.acceleratorModifiers?.particleMagnetRadiusPx ?? 0;
    const magnetRadius = Math.max(coherenceRadius, acceleratorRadius);
    if (magnetRadius <= 0) return;
    if (!ctx.particles || typeof ctx.particles.getChildren !== 'function') return;

    const coherenceSpeed = tier === 'HYPER' ? 420 : tier === 'x3' ? 280 : 0;
    const acceleratorSpeed = acceleratorRadius > 0 ? 260 : 0;
    const pullSpeed = Math.max(coherenceSpeed, acceleratorSpeed);
    const dt = Math.max(0, delta) / 1000;
    if (dt <= 0) return;

    const activeHeroes = ctx.heroes.filter((h) => h.active);
    if (activeHeroes.length === 0) return;

    const children = ctx.particles.getChildren() as Phaser.Physics.Arcade.Sprite[];
    for (const part of children) {
      if (!part?.active || part.visible === false) continue;

      let closestHero: Hero | null = null;
      let closestDist = magnetRadius;
      for (const hero of activeHeroes) {
        const dist = Math.hypot(hero.x - part.x, hero.y - part.y);
        if (dist > 1 && dist <= closestDist) {
          closestDist = dist;
          closestHero = hero;
        }
      }

      if (closestHero) {
        part.setData?.('magnetPulled', true);
        ctx.tweens?.killTweensOf?.(part);
        const step = Math.min(closestDist, pullSpeed * dt);
        const nx = (closestHero.x - part.x) / closestDist;
        const ny = (closestHero.y - part.y) / closestDist;
        part.x += nx * step;
        part.y += ny * step;
        const body = part.body as Phaser.Physics.Arcade.Body | undefined;
        if (body && 'x' in body && 'y' in body) {
          body.x = part.x - (body.width || 0) / 2;
          body.y = part.y - (body.height || 0) / 2;
        }
      }
    }
  }

  public updateAcceleratorMutations(time: number, delta: number): void {
    const ctx = this.ctx;
    const mods = ctx.acceleratorModifiers;
    if (!mods) return;

    const activeHeroes = ctx.heroes.filter((h) => h.active && h.body);
    if (activeHeroes.length === 0) return;

    // 1. Infinite Tunnel: regenerate 1 tunneling charge every tunnelRegenIntervalMs (default 4000 ms)
    if (mods.tunnelRegenIntervalMs > 0) {
      ctx.acceleratorTunnelTimerMs = (ctx.acceleratorTunnelTimerMs ?? 0) + delta;
      if (ctx.acceleratorTunnelTimerMs >= mods.tunnelRegenIntervalMs) {
        ctx.acceleratorTunnelTimerMs -= mods.tunnelRegenIntervalMs;
        const focused = activeHeroes.find((h) => h.isFocused) ?? activeHeroes[0];
        if (focused && focused.tunnelCharges < 2) {
          focused.tunnelCharges += 1;
        }
      }
    }

    // 2. Reflex Dilation: slow time briefly when approaching a spike (< 40 px)
    if (
      mods.reflexDilationRadiusPx > 0 &&
      mods.reflexDilationDurationMs > 0 &&
      time >= (ctx.acceleratorReflexCooldownUntil ?? 0) &&
      ctx.spikes?.getChildren
    ) {
      const spikeChildren = ctx.spikes.getChildren() as Phaser.GameObjects.Rectangle[];
      let nearSpike = false;
      for (const hero of activeHeroes) {
        for (const spike of spikeChildren) {
          if (!spike.active) continue;
          const sBody = spike.body as Phaser.Physics.Arcade.StaticBody | null | undefined;
          if (sBody && (!sBody.enable || sBody.checkCollision?.none)) continue;
          const dist = Math.hypot(hero.x - spike.x, hero.y - spike.y);
          if (dist < mods.reflexDilationRadiusPx) {
            nearSpike = true;
            break;
          }
        }
        if (nearSpike) break;
      }

      if (nearSpike) {
        ctx.acceleratorReflexDilationUntil = time + mods.reflexDilationDurationMs;
        ctx.acceleratorReflexCooldownUntil = time + Math.max(1500, mods.reflexDilationCooldownMs);
        gameEvents.emit('accelerator:reflex_dilation', {
          durationMs: mods.reflexDilationDurationMs
        });
      }
    }
  }

  private updatePressurePlatesAndGates(): void {
    const ctx = this.ctx;
    for (const h of ctx.heroes) {
      h.onPressurePlate = false;
    }
    if (ctx.pressurePlatesList.length === 0) return;

    for (const item of ctx.pressurePlatesList) {
      const pl = item.data;
      const pad = item.padRect;
      let hasHeroOnPlate = false;
      let triggeringHero: Hero | null = null;

      for (const h of ctx.heroes) {
        if (!h.active || !h.body) continue;
        if (isHeroOnPressurePlate(h.x, h.y, pl)) {
          hasHeroOnPlate = true;
          h.onPressurePlate = true;
          h.onCryo = false;
          const touchingGround =
            h.upsideDown === 1
              ? Boolean(h.body.touching.down || h.body.blocked.down)
              : Boolean(h.body.touching.up || h.body.blocked.up);
          if (!h.isFocused && touchingGround) {
            h.setVelocityX(0);
          }
          if (!triggeringHero) {
            triggeringHero = h;
          }
        }
      }

      if (!hasHeroOnPlate && ctx.timeLoopSystem?.isActive()) {
        for (const echo of ctx.timeLoopSystem.getActiveEchoes()) {
          if (!echo.active) continue;
          if (isHeroOnPressurePlate(echo.x, echo.y, pl)) {
            hasHeroOnPlate = true;
            break;
          }
        }
      }

      const gateEntry = ctx.gatesMap.get(pl.targetGateId);
      if (hasHeroOnPlate) {
        if (!item.isPressed) {
          item.isPressed = true;
          pad.setY(item.startY + 3);
          pad.setFillStyle(PRESSURE_PLATE_ACTIVE_COLOR);
          gameEvents.emit('plate:trigger', { plateId: pl.id, gateId: pl.targetGateId });

          if ((triggeringHero?.isFocused || pl.autoSwitchOnTrigger) && ctx.heroes.length > 1) {
            const otherHero = ctx.heroes.find((hero) => hero !== triggeringHero && hero.active);
            if (otherHero) {
              triggeringHero?.setFocus(false);
              if (triggeringHero?.body) {
                const touchingGround =
                  triggeringHero.upsideDown === 1
                    ? Boolean(triggeringHero.body.touching.down || triggeringHero.body.blocked.down)
                    : Boolean(triggeringHero.body.touching.up || triggeringHero.body.blocked.up);
                if (touchingGround) {
                  triggeringHero.setVelocityX(0);
                }
              }
              otherHero.setFocus(true);
              if ((ctx.levelData?.roomCameraMode ?? 'follow') === 'follow') {
                ctx.cameras.main.startFollow(otherHero, true, 0.1, 0.1);
              }
              ctx.updateEdgePips();
            }
          }
        }
        if (gateEntry) {
          gateEntry.rect.setAlpha(0);
          const body = gateEntry.rect.body as Phaser.Physics.Arcade.StaticBody | null;
          if (body) body.enable = false;
        }
      } else if (pl.requireLock) {
        if (item.isPressed) {
          item.isPressed = false;
          pad.setY(item.startY);
          pad.setFillStyle(PRESSURE_PLATE_IDLE_COLOR);
        }
        if (gateEntry) {
          gateEntry.rect.setAlpha(1);
          const body = gateEntry.rect.body as Phaser.Physics.Arcade.StaticBody | null;
          if (body) body.enable = true;
        }
      }
    }
  }

  private updateTunneling(): void {
    const ctx = this.ctx;
    for (const hero of ctx.heroes) {
      if (!hero.active || hero.tunnelCharges <= 0 || !hero.body) continue;
      const heroW = hero.body.width || PHYSICS.HERO_WIDTH;
      const heroH = hero.body.height || PHYSICS.HERO_HEIGHT;

      // Vertical dive tunneling through thin platforms (height <= 40 px)
      let tunneled = false;
      for (const p of ctx.levelData.platforms) {
        const vertRes = checkVerticalDiveTunnel(
          hero.x,
          hero.y,
          heroW,
          heroH,
          hero.body.velocity.y,
          hero.upsideDown,
          p
        );
        if (vertRes?.canTunnel) {
          hero.y = vertRes.exitY;
          syncBodyAfterTeleport(hero, 'y');
          hero.tunnelCharges--;
          gameEvents.emit('tunnel:use', { remaining: hero.tunnelCharges, x: hero.x, y: hero.y });
          ctx.showRetroToast(
            getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.tunnelingLeft(
              hero.tunnelCharges
            )
          );
          tunneled = true;
          break;
        }
      }
      if (tunneled) continue;

      const rawLeft =
        (ctx.cursors?.left?.isDown ?? false) ||
        (ctx.wasd?.A?.isDown ?? false) ||
        ctx.touchController.state.left;
      const rawRight =
        (ctx.cursors?.right?.isDown ?? false) ||
        (ctx.wasd?.D?.isDown ?? false) ||
        ctx.touchController.state.right;
      const shouldMirrorX =
        hero.isEntangled &&
        hero.isBeta &&
        (hero.entanglementMode === 'mirror_x' || hero.entanglementMode === 'mirror_and_gravity');
      const goLeft = shouldMirrorX ? rawRight : rawLeft;
      const goRight = shouldMirrorX ? rawLeft : rawRight;
      const dir = goLeft ? 'left' : goRight ? 'right' : null;
      if (!dir) continue;

      for (const p of ctx.levelData.platforms) {
        const result = checkTunnelObstacle(hero.x, hero.y, heroW, heroH, dir, p);
        if (result?.canTunnel) {
          hero.x = result.exitX;
          syncBodyAfterTeleport(hero, 'x');
          hero.tunnelCharges--;
          gameEvents.emit('tunnel:use', { remaining: hero.tunnelCharges, x: hero.x, y: hero.y });
          ctx.showRetroToast(
            getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.tunnelingLeft(
              hero.tunnelCharges
            )
          );
          tunneled = true;
          break;
        }
      }
      if (!tunneled) {
        const edgeResult = checkTunnelObstacle(
          hero.x,
          hero.y,
          heroW,
          heroH,
          dir,
          null,
          ctx.levelData.width
        );
        if (edgeResult?.canTunnel) {
          hero.x = edgeResult.exitX;
          syncBodyAfterTeleport(hero, 'x');
          hero.tunnelCharges--;
          gameEvents.emit('tunnel:use', {
            remaining: hero.tunnelCharges,
            screenEdge: true,
            x: hero.x,
            y: hero.y
          });
          ctx.showRetroToast(
            getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.frameTunnelingLeft(
              hero.tunnelCharges
            )
          );
        }
      }
    }
  }

  public updateCheckpoints(time: number): void {
    const ctx = this.ctx;
    const checkpoints = ctx.levelData?.checkpoints;
    if (!checkpoints || checkpoints.length === 0) return;

    const currentIdx = ctx.activeCheckpointIndex ?? -1;
    let nextIdx = currentIdx;
    for (const hero of ctx.heroes) {
      if (!hero.active) continue;
      nextIdx = findReachedCheckpointIndex(hero.x, hero.y, checkpoints, nextIdx);
    }

    if (nextIdx > currentIdx) {
      const cp = checkpoints[nextIdx];
      ctx.activeCheckpointIndex = nextIdx;
      ctx.activeCheckpoint = { x: cp.x, y: cp.y };
      ctx.ghostRecorder?.markCheckpoint?.();
      const levelId = String(ctx.levelData?.id ?? '');
      const elapsedMs = Math.max(0, Math.round(ctx.dilatedElapsedMs ?? 0));
      ctx.lastCheckpointTimeMs = elapsedMs;
      if (levelId && elapsedMs > 0) {
        const store = useGameStore.getState();
        const prevBest = store.checkpointSplits?.[levelId]?.[nextIdx];
        if (typeof prevBest === 'number' && Number.isFinite(prevBest)) {
          useHudStore.getState().showCheckpointSplit(nextIdx, elapsedMs - prevBest);
        } else {
          useHudStore.getState().showCheckpointSplit(nextIdx, 0);
        }
        store.recordCheckpointSplit?.(levelId, nextIdx, elapsedMs);
      }
      gameEvents.emit('checkpoint:reach', { index: nextIdx, x: cp.x, y: cp.y });
    }

    if (ctx.checkpointGraphics) {
      const g = ctx.checkpointGraphics;
      g.clear();
      const stoneHex = hexToNumber(ENGRAVED_STONE_HEX);
      const reducedCp = isReducedMotionActive(useGameStore.getState().reducedEffects);
      const pulse = reducedCp ? 0.7 : 0.65 + 0.2 * Math.sin(time * 0.005);
      for (let i = 0; i < checkpoints.length; i++) {
        const cp = checkpoints[i];
        const isReached = i <= (ctx.activeCheckpointIndex ?? -1);
        if (isReached) {
          g.lineStyle(2.5, WALL_KICK_FACE, 0.92);
          g.strokeCircle(cp.x, cp.y, 22);
          g.lineStyle(1.5, WALL_KICK_FACE, 0.65);
          g.strokeCircle(cp.x, cp.y, 15);
          g.fillStyle(SAGE_PLATE_HEX, 0.85);
          g.fillCircle(cp.x, cp.y, 4);
        } else {
          g.lineStyle(2, stoneHex, 0.78);
          g.strokeCircle(cp.x, cp.y, 20);
          g.lineStyle(1, stoneHex, 0.45);
          g.strokeCircle(cp.x, cp.y, 13);
          g.fillStyle(stoneHex, 0.35 + pulse * 0.18);
          g.fillCircle(cp.x, cp.y, 3.5);
        }
      }
    }
  }

  private updatePauliRepulsion(time: number): void {
    const ctx = this.ctx;
    if (!ctx.isPauliActive || ctx.heroes.length < 2) return;
    const activeHeroes = ctx.heroes.filter((h) => h.active && h.body);
    const repulsionEvents = checkPauliRepulsion(activeHeroes, time);
    for (const ev of repulsionEvents) {
      const hA = activeHeroes.find((h) => h.id === ev.heroAId);
      const hB = activeHeroes.find((h) => h.id === ev.heroBId);
      if (hA && hB && hA.body && hB.body) {
        hA.setVelocityX(ev.impulseA.vx);
        hA.setVelocityY(ev.impulseA.vy);
        hB.setVelocityX(ev.impulseB.vx);
        hB.setVelocityY(ev.impulseB.vy);
        hA.pauliGraceUntil = ev.newGraceUntil;
        hB.pauliGraceUntil = ev.newGraceUntil;
        gameEvents.emit('pauli:blast', {
          hero1Id: hA.id,
          hero2Id: hB.id,
          x: (hA.x + hB.x) * 0.5,
          y: (hA.y + hB.y) * 0.5
        });
        ctx.showRetroToast(
          getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.pauliBlast
        );
        this.setPieces.drawPauliFlash(hA.x, hA.y, hB.x, hB.y);
        this.propagateBlockImpactWave((hA.x + hB.x) * 0.5, (hA.y + hB.y) * 0.5, time, 2.2);
        if (ctx.shakeCamera) {
          ctx.shakeCamera(130, 0.007);
        } else if (!useGameStore.getState().reducedEffects) {
          ctx.cameras?.main?.shake?.(130, 0.007);
        }
      }
    }
  }

  /**
   * Propagates a damped, delayed mechanical micro-vibration to up to 6 nearby
   * solid maquette blocks using precomputed `neighborIndices` (zero runtime alloc).
   * Strictly visual: never mutates Arcade Physics colliders.
   */
  public propagateBlockImpactWave(
    originX: number,
    originY: number,
    timeMs: number,
    amplitudePx = 1.6
  ): void {
    const ctx = this.ctx;
    if (isReducedMotionActive(useGameStore.getState?.()?.reducedEffects)) return;
    const platforms = ctx.maquettePlatforms;
    if (!platforms || platforms.length === 0) return;

    let closestIdx = -1;
    let closestDist = 160;
    for (let i = 0; i < platforms.length; i++) {
      const pv = platforms[i];
      if (pv.matterState === 'gas' || pv.matterState === 'liquid') continue;
      if (pv.rect?.visible === false) continue;
      const gx = Math.max(0, Math.max(pv.x - originX, originX - (pv.x + pv.width)));
      const gy = Math.max(0, Math.max(pv.y - originY, originY - (pv.y + pv.height)));
      const d = Math.hypot(gx, gy);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = i;
      }
    }
    if (closestIdx < 0) return;

    const source = platforms[closestIdx];
    const neighbors = source.neighborIndices;
    if (!neighbors || neighbors.length === 0) return;

    for (let k = 0; k < neighbors.length; k++) {
      const nIdx = neighbors[k];
      const nv = platforms[nIdx];
      if (!nv || nv.matterState === 'gas' || nv.matterState === 'liquid') continue;
      const gx = Math.max(0, Math.max(nv.x - originX, originX - (nv.x + nv.width)));
      const gy = Math.max(0, Math.max(nv.y - originY, originY - (nv.y + nv.height)));
      const dist = Math.hypot(gx, gy);
      if (dist > 200) continue;
      const delayMs = 28 + Math.min(27, k * 5);
      const startAt = timeMs + delayMs;
      const amp = Math.max(1.0, Math.min(2.2, amplitudePx * (1 - dist / 240)));
      nv.microFlexDelayUntilMs = startAt;
      nv.microFlexUntilMs = startAt + 140;
      nv.microFlexAmpPx = amp;
    }
  }

  private updateDecayAndCollapse(
    delta: number,
    elapsedMs: number,
    timeDilationFactor: number
  ): void {
    const ctx = this.ctx;
    for (const dp of ctx.decayPlatforms) {
      const prevCollapsed = dp.state.collapsed;
      const decayUpdate = updateDecayPlatform(dp.state, delta, timeDilationFactor);
      dp.rect.alpha = decayUpdate.alpha;
      const body = dp.rect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.checkCollision.none = !decayUpdate.solid;
      }
      dp.rect.x = decayUpdate.shaking ? dp.startX + (Math.random() * 4 - 2) : dp.startX;
      if (!prevCollapsed && decayUpdate.collapsed) {
        gameEvents.emit('platform:decay', { x: dp.rect.x, y: dp.rect.y });
      }
    }

    if (ctx.collapseConfig && ctx.collapseTopSpikes && ctx.collapseBottomSpikes) {
      const { active, stepY } = calculateCollapse(
        ctx.collapseConfig,
        elapsedMs,
        delta,
        timeDilationFactor
      );
      if (active && stepY > 0) {
        ctx.collapseTopSpikes.y += stepY;
        ctx.collapseBottomSpikes.y -= stepY;
        const topBody = ctx.collapseTopSpikes.body as Phaser.Physics.Arcade.StaticBody | null;
        const botBody = ctx.collapseBottomSpikes.body as Phaser.Physics.Arcade.StaticBody | null;
        if (topBody) topBody.updateFromGameObject();
        if (botBody) botBody.updateFromGameObject();
      }
    }
  }

  private updateMovingPlatforms(timeDilationFactor: number): void {
    for (const mp of this.ctx.movingPlatforms) {
      const body = mp.rect.body as Phaser.Physics.Arcade.Body;
      const targetX = mp.movesTo.x !== undefined ? mp.movesTo.x + mp.width / 2 : mp.startX;
      const targetY = mp.movesTo.y !== undefined ? mp.movesTo.y + mp.height / 2 : mp.startY;
      const minX = Math.min(mp.startX, targetX);
      const maxX = Math.max(mp.startX, targetX);
      const minY = Math.min(mp.startY, targetY);
      const maxY = Math.max(mp.startY, targetY);

      if (mp.direction.x === 'right') {
        body.setVelocityX(PHYSICS.MOVING_PLATFORM_SPEED_X * timeDilationFactor);
        if (mp.rect.x >= maxX) mp.direction.x = 'left';
      } else if (mp.direction.x === 'left') {
        body.setVelocityX(-PHYSICS.MOVING_PLATFORM_SPEED_X * timeDilationFactor);
        if (mp.rect.x <= minX) mp.direction.x = 'right';
      }

      if (mp.direction.y === 'bottom') {
        body.setVelocityY(PHYSICS.MOVING_PLATFORM_SPEED_Y * timeDilationFactor);
        if (mp.rect.y >= maxY) mp.direction.y = 'top';
      } else if (mp.direction.y === 'top') {
        body.setVelocityY(-PHYSICS.MOVING_PLATFORM_SPEED_Y * timeDilationFactor);
        if (mp.rect.y <= minY) mp.direction.y = 'bottom';
      }
    }
  }

  public hasWavefunctionMechanics(): boolean {
    const ctx = this.ctx;
    return Boolean(
      (ctx.superposedPlatforms && ctx.superposedPlatforms.length > 0) ||
        (ctx.superposedSpikes && ctx.superposedSpikes.length > 0) ||
        (ctx.levelData?.observerBeams && ctx.levelData.observerBeams.length > 0)
    );
  }

  public hasSuperposedObjectAtPoint(worldX: number, worldY: number): boolean {
    const ctx = this.ctx;
    for (const entry of ctx.superposedPlatforms ?? []) {
      if (isSuperposedObjectAtPoint(entry.base, entry.config, worldX, worldY, 18)) {
        return true;
      }
    }
    for (const entry of ctx.superposedSpikes ?? []) {
      if (isSuperposedObjectAtPoint(entry.base, entry.config, worldX, worldY, 18)) {
        return true;
      }
    }
    return false;
  }

  public resetSuperpositions(): void {
    const ctx = this.ctx;
    this.lastWavefunctionElapsedMs = 0;
    ctx.activeObserverFlash = null;
    for (const entry of ctx.superposedPlatforms ?? []) {
      entry.runtime = createSuperpositionState(entry.config.lockDurationMs);
      this.syncSuperposedBody(entry, false);
    }
    for (const entry of ctx.superposedSpikes ?? []) {
      entry.runtime = createSuperpositionState(entry.config.lockDurationMs);
      this.syncSuperposedBody(entry, false);
    }
    ctx.wavefunctionGraphics?.clear();
    ctx.observerBeamGraphics?.clear();
  }

  public triggerActiveObservation(
    targetWorldPoint?: { x: number; y: number },
    elapsedMsOverride?: number
  ): number {
    const ctx = this.ctx;
    if (!this.hasWavefunctionMechanics()) return 0;

    const focusedHero = ctx.heroes.find((h) => h.isFocused && h.active) || ctx.heroes[0];
    if (!focusedHero) return 0;

    const elapsedMs =
      elapsedMsOverride !== undefined ? elapsedMsOverride : this.lastWavefunctionElapsedMs;
    const nowMs = ctx.time?.now ?? elapsedMs;

    let angleDeg = focusedHero.flipX ? 180 : 0;
    let range = DEFAULT_OBSERVER_CONE_RANGE;
    let collapsedCount = 0;

    if (targetWorldPoint) {
      angleDeg =
        (Math.atan2(targetWorldPoint.y - focusedHero.y, targetWorldPoint.x - focusedHero.x) * 180) /
        Math.PI;
      const dist = Math.hypot(
        targetWorldPoint.x - focusedHero.x,
        targetWorldPoint.y - focusedHero.y
      );
      range = Math.max(DEFAULT_OBSERVER_CONE_RANGE, Math.min(640, dist + 60));

      for (const entry of ctx.superposedPlatforms ?? []) {
        if (
          isSuperposedObjectAtPoint(
            entry.base,
            entry.config,
            targetWorldPoint.x,
            targetWorldPoint.y,
            20
          )
        ) {
          this.applyCollapseToEntry(entry, 'platform', elapsedMs, 'pointer');
          collapsedCount += 1;
        }
      }
      for (const entry of ctx.superposedSpikes ?? []) {
        if (
          isSuperposedObjectAtPoint(
            entry.base,
            entry.config,
            targetWorldPoint.x,
            targetWorldPoint.y,
            20
          )
        ) {
          this.applyCollapseToEntry(entry, 'spike', elapsedMs, 'pointer');
          collapsedCount += 1;
        }
      }
    }

    const cone: ObserverCone = {
      originX: focusedHero.x,
      originY: focusedHero.y,
      angleDeg,
      halfAngleDeg: DEFAULT_OBSERVER_CONE_HALF_ANGLE_DEG,
      range
    };

    ctx.activeObserverFlash = {
      ...cone,
      expiresAtMs: nowMs + OBSERVER_CONE_FLASH_MS,
      durationMs: OBSERVER_CONE_FLASH_MS
    };

    if (!targetWorldPoint || collapsedCount === 0) {
      for (const entry of ctx.superposedPlatforms ?? []) {
        if (isSuperposedObjectInCone(entry.base, entry.config, cone)) {
          this.applyCollapseToEntry(entry, 'platform', elapsedMs, 'player');
          collapsedCount += 1;
        }
      }
      for (const entry of ctx.superposedSpikes ?? []) {
        if (isSuperposedObjectInCone(entry.base, entry.config, cone)) {
          this.applyCollapseToEntry(entry, 'spike', elapsedMs, 'player');
          collapsedCount += 1;
        }
      }
    }

    return collapsedCount;
  }

  public updateWavefunctionCollapse(time: number, delta: number, elapsedMs: number): void {
    const ctx = this.ctx;
    this.lastWavefunctionElapsedMs = elapsedMs;

    const superPlats = ctx.superposedPlatforms ?? [];
    const superSpikes = ctx.superposedSpikes ?? [];
    const beams = ctx.levelData?.observerBeams ?? [];
    if (
      superPlats.length === 0 &&
      superSpikes.length === 0 &&
      beams.length === 0 &&
      !ctx.activeObserverFlash
    ) {
      return;
    }

    // 1. Tick lock countdowns and revert expired objects to intangible superposition
    const transitionMs = useGameStore.getState().reducedEffects ? 60 : PHASE_TRANSITION_DURATION_MS;
    for (const entry of superPlats) {
      const tick = tickSuperpositionLock(entry.runtime, delta);
      entry.runtime = tick.state;
      if (entry.runtime.collapsedState !== null) {
        const cur = entry.collapseExtrude ?? 1;
        if (cur < 1) {
          entry.collapseExtrude = Math.min(1, cur + Math.max(0, delta) / transitionMs);
        }
      }
      if (tick.released) {
        entry.collapseExtrude = 0;
        this.syncSuperposedBody(entry, false);
      }
    }
    for (const entry of superSpikes) {
      const tick = tickSuperpositionLock(entry.runtime, delta);
      entry.runtime = tick.state;
      if (entry.runtime.collapsedState !== null) {
        const cur = entry.collapseExtrude ?? 1;
        if (cur < 1) {
          entry.collapseExtrude = Math.min(1, cur + Math.max(0, delta) / transitionMs);
        }
      }
      if (tick.released) {
        entry.collapseExtrude = 0;
        this.syncSuperposedBody(entry, false);
      }
    }

    // 2. Passive sweeping ObserverBeams
    for (const beam of beams) {
      const angleDeg = computeObserverBeamAngleDeg(beam, elapsedMs);
      const beamCone: ObserverCone = {
        originX: beam.x,
        originY: beam.y,
        angleDeg,
        halfAngleDeg: OBSERVER_BEAM_HALF_ANGLE_DEG,
        range: beam.range
      };

      for (const entry of superPlats) {
        if (isSuperposedObjectInCone(entry.base, entry.config, beamCone)) {
          this.applyCollapseToEntry(entry, 'platform', elapsedMs, 'beam');
        }
      }
      for (const entry of superSpikes) {
        if (isSuperposedObjectInCone(entry.base, entry.config, beamCone)) {
          this.applyCollapseToEntry(entry, 'spike', elapsedMs, 'beam');
        }
      }
    }

    // 3. Render probability clouds, locked eigenstates, and countdown bars
    this.renderWavefunctionObjects(elapsedMs);

    // 4. Render passive observer beams and active observation cone flash
    this.renderObserverBeamsAndFlash(time, elapsedMs);
  }

  private applyCollapseToEntry(
    entry: SuperposedPlatformEntry | SuperposedSpikeEntry,
    kind: 'platform' | 'spike',
    elapsedMs: number,
    source: 'player' | 'beam' | 'pointer'
  ): void {
    const result = collapseSuperposition(
      entry.runtime,
      elapsedMs,
      entry.config,
      source,
      entry.phaseOffsetMs
    );
    entry.runtime = result.state;
    if (result.changed) {
      entry.collapseExtrude = 0;
    }
    const rectBounds = getSuperposedRectForState(entry.base, entry.config, result.collapsedTo);
    entry.rect.setPosition(
      rectBounds.x + rectBounds.width / 2,
      rectBounds.y + rectBounds.height / 2
    );
    this.syncSuperposedBody(entry, true);

    if (result.changed) {
      gameEvents.emit('wavefunction:collapse', {
        id: entry.id,
        kind,
        collapsedTo: result.collapsedTo,
        source,
        x: rectBounds.x + rectBounds.width / 2,
        y: rectBounds.y + rectBounds.height / 2
      });
    }
  }

  private syncSuperposedBody(
    entry: SuperposedPlatformEntry | SuperposedSpikeEntry,
    solid: boolean
  ): void {
    const body = entry.rect.body as Phaser.Physics.Arcade.StaticBody | null;
    if (!body) return;
    body.enable = solid;
    if (body.checkCollision) {
      body.checkCollision.none = !solid;
    }
    if (solid) {
      body.updateFromGameObject?.();
    }
  }

  private renderWavefunctionObjects(elapsedMs: number): void {
    const ctx = this.ctx;
    const g = ctx.wavefunctionGraphics;
    if (!g) return;
    g.clear();

    const isReduced = useGameStore.getState().reducedEffects;
    const indigoColor = hexToNumber(INDIGO_LAB_HEX);
    const stoneColor = hexToNumber(ENGRAVED_STONE_HEX);

    for (const entry of ctx.superposedPlatforms ?? []) {
      const rectA = getSuperposedRectForState(entry.base, entry.config, 'A');
      const rectB = getSuperposedRectForState(entry.base, entry.config, 'B');
      const locked = entry.runtime.collapsedState;

      if (locked === null) {
        const p = computeSuperpositionProbability(
          elapsedMs,
          entry.config.periodMs,
          entry.phaseOffsetMs
        );
        const dominantA = p >= 0.5;
        const alphaA = 0.14 + 0.22 * p;
        const alphaB = 0.14 + 0.22 * (1 - p);

        // Entanglement link between state A and state B centers
        g.lineStyle(1.5, indigoColor, 0.35);
        g.lineBetween(
          rectA.x + rectA.width / 2,
          rectA.y + rectA.height / 2,
          rectB.x + rectB.width / 2,
          rectB.y + rectB.height / 2
        );

        // Ghost State A
        g.fillStyle(dominantA ? WALL_KICK_FACE : indigoColor, alphaA);
        g.fillRect(rectA.x, rectA.y, rectA.width, rectA.height);
        g.lineStyle(
          dominantA ? 2 : 1,
          dominantA ? BUMPER_FACE : indigoColor,
          dominantA ? 0.9 : 0.45
        );
        g.strokeRect(rectA.x, rectA.y, rectA.width, rectA.height);

        // Ghost State B
        g.fillStyle(!dominantA ? WALL_KICK_FACE : indigoColor, alphaB);
        g.fillRect(rectB.x, rectB.y, rectB.width, rectB.height);
        g.lineStyle(
          !dominantA ? 2 : 1,
          !dominantA ? BUMPER_FACE : indigoColor,
          !dominantA ? 0.9 : 0.45
        );
        g.strokeRect(rectB.x, rectB.y, rectB.width, rectB.height);

        // Deterministic matte probability dots around the dominant silhouette
        if (!isReduced) {
          const domRect = dominantA ? rectA : rectB;
          const particleCount = Math.max(4, Math.min(10, Math.floor(domRect.width / 28)));
          g.fillStyle(BUMPER_FACE, 0.72);
          for (let i = 0; i < particleCount; i++) {
            const frac = (i + 0.5) / particleCount;
            const noise = computeQuantumNoiseOffset(i, elapsedMs, 6);
            const px = domRect.x + domRect.width * frac + noise.dx;
            const py = domRect.y + domRect.height / 2 + noise.dy;
            g.fillCircle(px, py, 2);
          }
        }
      } else {
        const activeRect = locked === 'A' ? rectA : rectB;
        const ghostRect = locked === 'A' ? rectB : rectA;
        const lockRatio = Math.max(
          0,
          Math.min(1, entry.runtime.lockRemainingMs / entry.runtime.lockDurationMs)
        );
        const extrude = easeOutCubic(Math.max(0, Math.min(1, entry.collapseExtrude ?? 1)));

        // Faint unchosen ghost
        g.lineStyle(1, stoneColor, 0.35);
        g.strokeRect(ghostRect.x, ghostRect.y, ghostRect.width, ghostRect.height);

        // Recessed Z2 cavity + 110ms extruded Z3 block
        if (typeof g.fillRect === 'function' && typeof g.lineBetween === 'function') {
          drawRecessedCavity(
            g,
            activeRect.x,
            activeRect.y,
            activeRect.width,
            activeRect.height,
            '#DFDBD0'
          );
          if (extrude > 0.01) {
            drawExtrudedBlock(g, {
              x: activeRect.x,
              y: activeRect.y,
              width: activeRect.width,
              height: activeRect.height,
              frontHex: '#52C4D6',
              extrude
            });
          }
        } else {
          g.fillStyle(WALL_KICK_FACE, 0.92);
          g.fillRect(activeRect.x, activeRect.y, activeRect.width, activeRect.height);
        }

        // Lock countdown bar (3 px: track #E4DFD4, active #D9A13B -> #C94B32 <= 25%)
        const barH = 3;
        const barY = activeRect.y - 4 * extrude - barH - 3;
        const barX = activeRect.x - 3 * extrude;
        g.fillStyle(0xe4dfd4, 0.95);
        g.fillRect(barX, barY, activeRect.width, barH);
        g.fillStyle(lockRatio <= 0.25 ? DANGER_FACE : BUMPER_FACE, 0.98);
        g.fillRect(barX, barY, activeRect.width * lockRatio, barH);
      }
    }

    for (const entry of ctx.superposedSpikes ?? []) {
      const rectA = getSuperposedRectForState(entry.base, entry.config, 'A');
      const rectB = getSuperposedRectForState(entry.base, entry.config, 'B');
      const locked = entry.runtime.collapsedState;

      if (locked === null) {
        const p = computeSuperpositionProbability(
          elapsedMs,
          entry.config.periodMs,
          entry.phaseOffsetMs
        );
        const dominantA = p >= 0.5;
        const alphaA = 0.16 + 0.34 * p;
        const alphaB = 0.16 + 0.34 * (1 - p);

        g.lineStyle(1.5, indigoColor, 0.35);
        g.lineBetween(
          rectA.x + rectA.width / 2,
          rectA.y + rectA.height / 2,
          rectB.x + rectB.width / 2,
          rectB.y + rectB.height / 2
        );

        this.drawSpikeTeeth(
          g,
          rectA,
          alphaA,
          dominantA ? BUMPER_FACE : DANGER_FACE,
          dominantA ? 2 : 1,
          entry.orientation ?? 'up'
        );
        this.drawSpikeTeeth(
          g,
          rectB,
          alphaB,
          !dominantA ? BUMPER_FACE : DANGER_FACE,
          !dominantA ? 2 : 1,
          entry.orientation ?? 'up'
        );
      } else {
        const activeRect = locked === 'A' ? rectA : rectB;
        const ghostRect = locked === 'A' ? rectB : rectA;
        const lockRatio = Math.max(
          0,
          Math.min(1, entry.runtime.lockRemainingMs / entry.runtime.lockDurationMs)
        );

        g.lineStyle(1, stoneColor, 0.3);
        g.strokeRect(ghostRect.x, ghostRect.y, ghostRect.width, ghostRect.height);

        if (typeof g.fillTriangle === 'function') {
          drawTwoFacetSpikes(
            g,
            activeRect.x,
            activeRect.y,
            activeRect.width,
            activeRect.height,
            entry.orientation ?? 'up'
          );
        } else {
          this.drawSpikeTeeth(g, activeRect, 0.96, DANGER_EDGE, 1.5, entry.orientation ?? 'up');
        }

        const barH = 3;
        g.fillStyle(0xe4dfd4, 0.95);
        g.fillRect(activeRect.x, activeRect.y - barH - 3, activeRect.width, barH);
        g.fillStyle(lockRatio <= 0.25 ? DANGER_FACE : BUMPER_FACE, 0.98);
        g.fillRect(activeRect.x, activeRect.y - barH - 3, activeRect.width * lockRatio, barH);
      }
    }
  }

  private drawSpikeTeeth(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; width: number; height: number },
    alpha: number,
    strokeColor: number,
    strokeWidth: number,
    orientation: 'up' | 'down' | 'left' | 'right' = 'up'
  ): void {
    const vertical = orientation === 'left' || orientation === 'right';
    const span = vertical ? rect.height : rect.width;
    const toothSize = span <= 40 ? Math.max(10, Math.round(span / 2)) : 16;
    const count = Math.max(1, Math.floor(span / toothSize));
    const step = span / count;

    g.fillStyle(DANGER_FACE, alpha);
    g.lineStyle(strokeWidth, strokeColor, Math.min(1, alpha + 0.2));
    for (let i = 0; i < count; i++) {
      if (orientation === 'down') {
        const x0 = rect.x + i * step;
        const xMid = x0 + step / 2;
        const x1 = x0 + step;
        const yBase = rect.y;
        const yTip = rect.y + rect.height;
        g.fillTriangle?.(x0, yBase, xMid, yTip, x1, yBase);
        g.strokeTriangle?.(x0, yBase, xMid, yTip, x1, yBase);
      } else if (orientation === 'left') {
        const y0 = rect.y + i * step;
        const yMid = y0 + step / 2;
        const y1 = y0 + step;
        const xBase = rect.x + rect.width;
        const xTip = rect.x;
        g.fillTriangle?.(xBase, y0, xTip, yMid, xBase, y1);
        g.strokeTriangle?.(xBase, y0, xTip, yMid, xBase, y1);
      } else if (orientation === 'right') {
        const y0 = rect.y + i * step;
        const yMid = y0 + step / 2;
        const y1 = y0 + step;
        const xBase = rect.x;
        const xTip = rect.x + rect.width;
        g.fillTriangle?.(xBase, y0, xTip, yMid, xBase, y1);
        g.strokeTriangle?.(xBase, y0, xTip, yMid, xBase, y1);
      } else {
        const x0 = rect.x + i * step;
        const xMid = x0 + step / 2;
        const x1 = x0 + step;
        const yBase = rect.y + rect.height;
        const yTip = rect.y;
        g.fillTriangle?.(x0, yBase, xMid, yTip, x1, yBase);
        g.strokeTriangle?.(x0, yBase, xMid, yTip, x1, yBase);
      }
    }
  }

  private renderObserverBeamsAndFlash(time: number, elapsedMs: number): void {
    const ctx = this.ctx;
    const g = ctx.observerBeamGraphics;
    if (!g) return;
    g.clear();

    const slateDark = hexToNumber(SLATE_DARK_HEX);
    const ivory = hexToNumber(IVORY_CARD_HEX);

    // Passive sweeping ObserverBeams (architectural flat cone 0xd9a13b alpha 0.12)
    for (const beam of ctx.levelData?.observerBeams ?? []) {
      const angleDeg = computeObserverBeamAngleDeg(beam, elapsedMs);
      const radCenter = (angleDeg * Math.PI) / 180;
      const radLeft = ((angleDeg - OBSERVER_BEAM_HALF_ANGLE_DEG) * Math.PI) / 180;
      const radRight = ((angleDeg + OBSERVER_BEAM_HALF_ANGLE_DEG) * Math.PI) / 180;

      const xL = beam.x + Math.cos(radLeft) * beam.range;
      const yL = beam.y + Math.sin(radLeft) * beam.range;
      const xR = beam.x + Math.cos(radRight) * beam.range;
      const yR = beam.y + Math.sin(radRight) * beam.range;
      const xC = beam.x + Math.cos(radCenter) * beam.range;
      const yC = beam.y + Math.sin(radCenter) * beam.range;

      // Sweeping flat architectural cone + graduated optical range arcs
      g.fillStyle(BUMPER_FACE, 0.11);
      g.fillTriangle?.(beam.x, beam.y, xL, yL, xR, yR);
      if (typeof g.arc === 'function') {
        g.lineStyle(1, BUMPER_FACE, 0.35);
        for (const frac of [0.35, 0.68, 1.0]) {
          g.beginPath();
          g.arc(beam.x, beam.y, beam.range * frac, radLeft, radRight, false);
          g.strokePath();
        }
      }
      g.lineStyle(1.5, BUMPER_FACE, 0.65);
      g.lineBetween(beam.x, beam.y, xL, yL);
      g.lineBetween(beam.x, beam.y, xR, yR);

      // Centerline sight trace
      g.lineStyle(1.4, WALL_KICK_FACE, 0.55);
      g.lineBetween(beam.x, beam.y, xC, yC);

      // Gimbal-mounted brass microscope housing + shadow
      g.fillStyle(0x262a36, 0.22);
      g.fillCircle(beam.x + 2, beam.y + 3, 15);
      g.lineStyle(2, 0xd9a13b, 0.8);
      g.strokeCircle(beam.x, beam.y, 17);
      g.fillStyle(slateDark, 0.96);
      g.fillCircle(beam.x, beam.y, 13);
      g.lineStyle(2, BUMPER_FACE, 0.95);
      g.strokeCircle(beam.x, beam.y, 13);
      // Objective lens barrel tracking sweep direction
      const lensX = beam.x + Math.cos(radCenter) * 9;
      const lensY = beam.y + Math.sin(radCenter) * 9;
      g.fillStyle(BUMPER_FACE, 0.95);
      g.fillCircle(lensX, lensY, 4.5);
      g.fillStyle(ivory, 1);
      g.fillCircle(lensX + Math.cos(radCenter) * 1.4, lensY + Math.sin(radCenter) * 1.4, 2.2);
    }

    // Active player observation cone flash (220 ms)
    const flash = ctx.activeObserverFlash;
    if (flash) {
      const remaining = flash.expiresAtMs - time;
      if (remaining <= 0) {
        ctx.activeObserverFlash = null;
      } else {
        const ratio = Math.max(0, Math.min(1, remaining / flash.durationMs));
        const radLeft = ((flash.angleDeg - flash.halfAngleDeg) * Math.PI) / 180;
        const radRight = ((flash.angleDeg + flash.halfAngleDeg) * Math.PI) / 180;
        const radMid = (flash.angleDeg * Math.PI) / 180;

        const xL = flash.originX + Math.cos(radLeft) * flash.range;
        const yL = flash.originY + Math.sin(radLeft) * flash.range;
        const xR = flash.originX + Math.cos(radRight) * flash.range;
        const yR = flash.originY + Math.sin(radRight) * flash.range;
        const xM = flash.originX + Math.cos(radMid) * flash.range;
        const yM = flash.originY + Math.sin(radMid) * flash.range;

        g.fillStyle(BUMPER_FACE, 0.12 * ratio);
        g.fillTriangle?.(flash.originX, flash.originY, xL, yL, xR, yR);
        g.lineStyle(2, BUMPER_FACE, 0.85 * ratio);
        g.lineBetween(flash.originX, flash.originY, xL, yL);
        g.lineBetween(flash.originX, flash.originY, xR, yR);
        g.lineStyle(1.5, WALL_KICK_FACE, 0.65 * ratio);
        g.lineBetween(flash.originX, flash.originY, xM, yM);
      }
    }
  }
}
