import Phaser from 'phaser';
import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { soundManager } from '../../audio/SoundManager';
import { getNextChronoLoopLevel } from '../../data/chronoLoopLevels';
import { getLevelMetadata, loadLevel, preloadLevel } from '../../data/levels';
import { getNextSchrodingerLevel } from '../../data/schrodingerLevels';
import { getStrings } from '../../i18n/strings';
import { createSuperpositionState } from '../../mechanics/wavefunctionCollapse';
import { PHYSICS } from '../../physics/constants';
import { calculateIsotopeMedal } from '../../services/MedalService';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import { getNextLevelId, isEntanglementLevelId } from '../../tools/levelProgression';
import type { LevelData } from '../../types';
import type Hero from '../Hero';
import { type HeroVisualState, drawProceduralHeroForSkin } from '../HeroRenderer';
import { PRESSURE_PLATE_IDLE_COLOR } from './PlatformFactory';
import type { GameSceneContext } from './types';

/**
 * Manages the Zero-Cut loop: fast in-place quickRespawn (< 150 ms) with
 * persistent Death Echoes, hero death handling, level completion & medal
 * scoring, and seamless slide/fade transitions between levels.
 */
export class RespawnTransitionController {
  private skipNextQuickRespawnDecoherence = false;

  constructor(private readonly ctx: GameSceneContext) {}

  public spawnDeathEcho(x: number, y: number): void {
    const ctx = this.ctx;
    const stoneColor = 0x8c877b;
    const clampedY = Phaser.Math.Clamp(y, 16, Math.max(16, ctx.levelData.height - 16));
    const activeSkin = useGameStore.getState().heroSkin ?? 'nucleus';

    if (activeSkin !== 'classic' && typeof ctx.add?.graphics === 'function') {
      const echoGfx = ctx.add.graphics();
      echoGfx.setPosition?.(x, clampedY);
      echoGfx.x = x;
      echoGfx.y = clampedY;
      echoGfx.setAlpha?.(0.14);
      echoGfx.alpha = 0.14;
      echoGfx.setDepth?.(2);
      const echoState: HeroVisualState = {
        coreColor: stoneColor,
        envelopeColor: stoneColor,
        accentColor: stoneColor,
        alpha: 1,
        scaleX: 1,
        scaleY: 1,
        leanRad: 0,
        facingDir: 1,
        upsideDown: 1,
        isDiving: false,
        isRunning: false,
        isAirborne: false,
        speedRatio: 0,
        isSuperQuanta: false,
        hasTunnelCharge: false,
        hasPauliAura: false,
        glowLayers: 0,
        waveSegments: 10,
        ghostVariant: activeSkin === 'nucleus' ? 'death_echo' : undefined
      };
      drawProceduralHeroForSkin(echoGfx, activeSkin, 0, 0, 0, echoState, true, true);
      ctx.deathEchoes.push(echoGfx);
      return;
    }

    if (!ctx.add?.sprite) return;
    const echo = ctx.add.sprite(x, clampedY, 'hero', 0);
    echo.setAlpha(0.14);
    echo.setTint(stoneColor);
    echo.setDepth(2);
    ctx.deathEchoes.push(echo);
  }

  public quickRespawn(
    deathPosition?: { x: number; y: number },
    options?: { fullRestart?: boolean }
  ): void {
    const ctx = this.ctx;
    const skipDecoherence = this.skipNextQuickRespawnDecoherence;
    this.skipNextQuickRespawnDecoherence = false;
    if (ctx.isRespawning || ctx.isLevelCompleted || ctx.isTransitioningLevel) {
      return;
    }
    ctx.isRespawning = true;

    if (options?.fullRestart) {
      ctx.activeCheckpoint = null;
      ctx.activeCheckpointIndex = -1;
    }
    const isCheckpointRespawn = !options?.fullRestart && Boolean(ctx.activeCheckpoint);

    if (deathPosition) {
      this.spawnDeathEcho(deathPosition.x, deathPosition.y);
      const store = useGameStore.getState();
      if ((store.heroSkin ?? 'nucleus') === 'nucleus' && !skipDecoherence) {
        ctx.heroRenderer?.triggerDecoherence?.(deathPosition.x, deathPosition.y, {
          activePhase: ctx.currentPhase,
          hasPhasePlatforms: ctx.hasPhasePlatforms,
          reducedEffects: Boolean(store.reducedEffects)
        });
      }
    }

    // 0. Full reset clears all Chrono-Loop echoes, juice hit-stop, challenge tracker & zero-button mechanics
    ctx.timeLoopSystem?.resetAllLoops();
    ctx.juiceController?.reset();
    if (!isCheckpointRespawn) {
      ctx.challengeTracker?.reset();
    }
    ctx.zeroButtonMechanicsController?.reset();
    soundManager.resetFlowCombo();
    soundManager.setSubmerged(false);
    soundManager.setTensionState({ tetherTension: 0, portalProximity: 0 });

    // 1. Reset physics world & active power-up states
    if (ctx.physics?.world) {
      ctx.physics.world.gravity.y = PHYSICS.GRAVITY_Y;
      ctx.physics.world.timeScale = 1.0;
    }
    ctx.isPauliActive = false;
    ctx.isTimeDilationActive = false;
    ctx.timeDilationUntil = 0;
    ctx.focusBulletTimeUntil = 0;
    ctx.pauliGraphics?.clear();
    ctx.diveTrailGraphics?.clear();
    ctx.focusArcGraphics?.clear();
    ctx.fusionHaloGraphics?.clear();
    ctx.wavefunctionGraphics?.clear();
    ctx.observerBeamGraphics?.clear();
    ctx.activeObserverFlash = null;
    for (const sp of ctx.superposedPlatforms ?? []) {
      sp.runtime = createSuperpositionState(sp.config.lockDurationMs);
      const body = sp.rect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.enable = false;
        if (body.checkCollision) body.checkCollision.none = true;
      }
    }
    for (const ss of ctx.superposedSpikes ?? []) {
      ss.runtime = createSuperpositionState(ss.config.lockDurationMs);
      const body = ss.rect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.enable = false;
        if (body.checkCollision) body.checkCollision.none = true;
      }
    }
    ctx.hasCondenseAbility = false;
    for (const crystal of ctx.broglieCrystals) {
      crystal.rect.destroy();
    }
    ctx.broglieCrystals = [];
    ctx.hookedTetherPylon = null;
    for (const ghost of ctx.screenWrapGhosts) {
      ghost.setVisible(false);
    }
    if (ctx.dilationIndicatorText?.active) {
      ctx.dilationIndicatorText.setVisible(false);
    }

    // 2. Respawn heroes at active checkpoint or initial spawn (destroys secondary clones)
    ctx.spawnHeroes();
    ctx.updateEdgePips();

    // 3. Reactivate all collected particles at their original coordinates
    if (ctx.particles?.getChildren) {
      for (const child of ctx.particles.getChildren()) {
        const sprite = child as Phaser.Physics.Arcade.Sprite;
        const px = (sprite.getData('startX') as number | undefined) ?? sprite.x;
        const py = (sprite.getData('startY') as number | undefined) ?? sprite.y;
        if (typeof sprite.enableBody === 'function') {
          sprite.enableBody(true, px, py, true, true);
        } else {
          sprite.setActive?.(true);
          sprite.setVisible?.(true);
          sprite.setPosition?.(px, py);
          if (sprite.body) {
            (sprite.body as Phaser.Physics.Arcade.Body).enable = true;
          }
        }
      }
    }
    ctx.bohrBackground?.resetValenceElectrons();

    // 4. Restore phase platforms & spikes to 'cyan'
    if (ctx.hasPhasePlatforms) {
      ctx.currentPhase = 'cyan';
      ctx.applyPhase('cyan');
      if (ctx.phaseIndicatorText?.active) {
        const t = getStrings(useGameStore.getState().locale ?? 'en');
        ctx.phaseIndicatorText.setText(t.hud.phase('cyan'));
        ctx.phaseIndicatorText.setColor('#52c4d6');
      }
    }

    // 5. Restore half-life decay platforms, cracked platforms & ephemeral cage
    for (const dp of ctx.decayPlatforms) {
      dp.state.timerMs = 0;
      dp.state.triggered = false;
      dp.state.collapsed = false;
      dp.state.respawnTimerMs = 0;
      dp.rect.setAlpha(1);
      dp.rect.setPosition(dp.startX, dp.startY);
      const body = dp.rect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.checkCollision.none = false;
        body.updateFromGameObject?.();
      }
    }
    for (const cp of ctx.crackedPlatforms) {
      cp.setAlpha(1);
      cp.setVisible(true);
      const body = cp.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.checkCollision.none = false;
        body.enable = true;
        body.updateFromGameObject?.();
      }
    }
    ctx.restoreEphemeralPlatforms();

    if (ctx.levelData.entanglement?.revealAtX !== undefined) {
      ctx.entanglementRevealed = false;
      ctx.cameras?.main?.setZoom?.(1);
      if (ctx.heroes[0]) {
        ctx.cameras?.main?.startFollow?.(ctx.heroes[0], true, 0.1, 0.1);
      }
    }

    // 6. Restore moving platforms
    for (const mp of ctx.movingPlatforms) {
      mp.rect.setPosition(mp.startX, mp.startY);
      mp.direction = { ...mp.initialDirection };
      const body = mp.rect.body as Phaser.Physics.Arcade.Body | null;
      if (body) {
        body.setVelocity(0, 0);
        body.reset?.(mp.startX, mp.startY);
      }
    }

    // 7. Restore pressure plates & gates
    for (const item of ctx.pressurePlatesList) {
      item.isPressed = false;
      item.padRect.setY(item.startY);
      item.padRect.setFillStyle(PRESSURE_PLATE_IDLE_COLOR);
    }
    for (const [, gateEntry] of ctx.gatesMap) {
      gateEntry.rect.setAlpha(1);
      const body = gateEntry.rect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (body) {
        body.enable = true;
      }
    }

    // 8. Restore gravitational collapse jaws
    if (ctx.collapseConfig && ctx.collapseTopSpikes && ctx.collapseBottomSpikes) {
      ctx.collapseTopSpikes.y = PHYSICS.COLLAPSE_TOP_START_Y / 2;
      ctx.collapseBottomSpikes.y = ctx.levelData.height - PHYSICS.COLLAPSE_BOTTOM_MARGIN_Y + 80;
      (
        ctx.collapseTopSpikes.body as Phaser.Physics.Arcade.StaticBody | null
      )?.updateFromGameObject?.();
      (
        ctx.collapseBottomSpikes.body as Phaser.Physics.Arcade.StaticBody | null
      )?.updateFromGameObject?.();
    }

    // 9. Reset timer, split delta, ghost replay & touch state (preserve chrono/counters on checkpoint respawn)
    const failedFrames = ctx.ghostRecorder.getFrames();
    if (failedFrames.length > 0) {
      ctx.swarmBuffer.addAttempt(failedFrames, false);
    }

    if (!isCheckpointRespawn) {
      ctx.timerStarted = false;
      ctx.startTime = 0;
      ctx.dilatedElapsedMs = 0;
      ctx.lastTimerString = '';
      ctx.lastTimerColor = '';
      ctx.lastSplitString = '';
      ctx.lastSplitColor = '';
      ctx.lastSplitUpdateMs = 0;
      if (ctx.timerText?.active) {
        ctx.timerText.setText('00.00s');
        ctx.timerText.setColor('#1F2733');
      }
      if (ctx.splitDeltaText?.active) {
        ctx.splitDeltaText.setText('--');
        ctx.splitDeltaText.setColor('#596270');
      }
      ctx.jumpCount = 0;
      ctx.switchCount = 0;

      ctx.ghostRecorder.reset();
      if (ctx.ghostHero) {
        ctx.ghostHero.updateReplay(0);
      }
    } else {
      ctx.timerStarted = ctx.timerStarted || ctx.dilatedElapsedMs > 0;
    }

    if (ctx.ghostButton?.active) {
      ctx.ghostButton.setVisible(ctx.hasAnyGhost || ctx.swarmBuffer.size > 0);
    }
    const currentGhostMode =
      useGameStore.getState().ghostMode ?? (useGameStore.getState().ghostEnabled ? 'swarm' : 'off');
    if (currentGhostMode === 'swarm' && ctx.swarmBuffer.size > 0) {
      ctx.spawnSwarmGhosts(1);
    }
    ctx.touchController.reset();

    // 10. Quantum implosion flash (120 ms)
    ctx.syncMaquetteVisuals?.(ctx.time?.now ?? 0);
    const startX = ctx.activeCheckpoint?.x ?? ctx.levelData.player.position.x;
    const startY = ctx.activeCheckpoint?.y ?? ctx.levelData.player.position.y;
    if (ctx.add?.circle && ctx.tweens?.add) {
      const implosionRing = ctx.add.circle(startX, startY, 34, 0x52c4d6, 0.5);
      implosionRing.setDepth(30);
      ctx.tweens.add({
        targets: implosionRing,
        scale: 0.1,
        alpha: 0,
        duration: 120,
        ease: 'Quad.easeIn',
        onComplete: () => implosionRing.destroy()
      });
    }
    ctx.cameras?.main?.flash?.(95, 243, 239, 230, false);

    if (ctx.time?.delayedCall) {
      ctx.time.delayedCall(120, () => {
        ctx.isRespawning = false;
      });
    } else {
      ctx.isRespawning = false;
    }
  }

  public killHero(hero: Hero): void {
    const ctx = this.ctx;
    if (!hero || !hero.active || ctx.isRespawning || ctx.isLevelCompleted) return;

    const deathPos = { x: hero.x, y: hero.y };
    const store = useGameStore.getState();

    if (ctx.shakeCamera) {
      ctx.shakeCamera(140, 0.008);
    } else if (!store.reducedEffects) {
      ctx.cameras?.main?.shake?.(140, 0.008);
    }

    if ((store.heroSkin ?? 'nucleus') === 'nucleus') {
      ctx.heroRenderer?.triggerDecoherence?.(deathPos.x, deathPos.y, {
        activePhase: ctx.currentPhase,
        hasPhasePlatforms: ctx.hasPhasePlatforms,
        isBeta: hero.isBeta,
        reducedEffects: Boolean(store.reducedEffects)
      });
    }

    if (ctx.isEntangled) {
      gameEvents.emit('hero:death', {
        remaining: 0,
        entangledCollapse: true,
        x: deathPos.x,
        y: deathPos.y
      });
      if (ctx.acceleratorMode) {
        gameEvents.emit('accelerator:life_lost', { deathPos });
        return;
      }
      this.skipNextQuickRespawnDecoherence = true;
      this.quickRespawn(deathPos);
      return;
    }

    hero.destroy();
    ctx.heroes = ctx.heroes.filter((h) => h !== hero && h.active);
    gameEvents.emit('hero:death', { remaining: ctx.heroes.length, x: deathPos.x, y: deathPos.y });

    if (ctx.heroes.length === 0) {
      if (ctx.acceleratorMode) {
        gameEvents.emit('accelerator:life_lost', { deathPos });
        return;
      }
      this.skipNextQuickRespawnDecoherence = true;
      this.quickRespawn(deathPos);
    } else {
      const anyFocused = ctx.heroes.some((h) => h.isFocused);
      if (!anyFocused && ctx.heroes.length > 0) {
        ctx.heroes[0].setFocus(true);
        if ((ctx.levelData?.roomCameraMode ?? 'follow') === 'follow') {
          ctx.cameras.main.startFollow(ctx.heroes[0], true, 0.1, 0.1);
        }
      }
      ctx.updateEdgePips();
    }
  }

  public completeLevel(): void {
    const ctx = this.ctx;
    if (ctx.isLevelCompleted || ctx.isTransitioningLevel) return;
    ctx.isLevelCompleted = true;
    gameEvents.emit('level:complete', { level: Number(ctx.levelData.id) || 0 });

    const elapsedMs =
      ctx.dilatedElapsedMs > 0 ? ctx.dilatedElapsedMs : Math.max(0, ctx.time.now - ctx.startTime);

    if (ctx.acceleratorMode) {
      for (const hero of ctx.heroes) {
        if (!hero.active) continue;
        if (hero.body) {
          (hero.body as Phaser.Physics.Arcade.Body).enable = false;
          hero.setVelocity(0, 0);
        }
      }
      gameEvents.emit('accelerator:room_cleared', {
        elapsedMs,
        jumps: ctx.jumpCount,
        levelId: String(ctx.levelData?.id ?? 'accelerator-1')
      });
      return;
    }

    const store = useGameStore.getState();

    const focusedHero = ctx.heroes.find((h) => h.isFocused) || ctx.heroes[0];
    if (focusedHero) {
      ctx.ghostRecorder.recordFrame(
        elapsedMs,
        focusedHero.x,
        focusedHero.y,
        focusedHero.flipX,
        'idle',
        focusedHero.flipY,
        true
      );
    }
    const trajectory = ctx.ghostRecorder.getSerialized();
    const winningFrames = ctx.ghostRecorder.getFrames();
    if (winningFrames.length > 0) {
      ctx.swarmBuffer.addAttempt(winningFrames, true);
    }

    const medal = calculateIsotopeMedal({
      timeMs: elapsedMs,
      jumpCount: ctx.jumpCount,
      level: ctx.levelData
    });

    const isShared = Boolean(store.sharedLevel);
    const rawLevelId = String(ctx.levelData.id ?? '');
    const dailyMatch = /^daily:(\d{4}-\d{2}-\d{2})$/.exec(rawLevelId);
    const dailyDateKey = dailyMatch ? dailyMatch[1] : null;
    const isCustomModeLevel = /^(?:chrono|schrodinger)-\d+$/i.test(rawLevelId);
    const customModeId = isCustomModeLevel ? rawLevelId.toLowerCase() : null;
    const currentLvl = Number(ctx.levelData.id);
    if (!Number.isNaN(currentLvl)) {
      ctx.previousCompletedLevelId = currentLvl;
    }
    if (currentLvl === 26) {
      ctx.triggerIronCoreCollapse();
    } else if (currentLvl === 118) {
      ctx.revealPeriodicTableSilhouette();
    }
    const prevBest = dailyDateKey
      ? (store.dailyHistory?.[dailyDateKey]?.bestMs ?? 0)
      : customModeId
        ? (store.customModeScores?.[customModeId]?.best ?? 0)
        : isShared
          ? (store.scores[0]?.best ?? 0)
          : (store.scores[currentLvl]?.best ?? 0);

    const challengeCleared = ctx.challengeTracker
      ? ctx.challengeTracker.evaluateAtFinish(
          ctx.levelData.quantumChallenge,
          ctx.coherenceSystem?.getTier?.() ?? 'x1'
        )
      : false;

    let nextLevelNumber: number | null = null;
    if (dailyDateKey) {
      store.recordDailyScore(dailyDateKey, elapsedMs, ctx.jumpCount, medal, trajectory);
    } else {
      if (customModeId) {
        store.recordCustomModeScore(customModeId, elapsedMs, trajectory, {
          jumpCount: ctx.jumpCount,
          switchCount: ctx.switchCount,
          medal,
          coherentRun: ctx.coherenceSystem?.isCoherentRun?.() ?? false,
          styleScore: ctx.coherenceSystem?.getStyleScore?.() ?? 0,
          challengeCleared
        });
      }
      if (isShared) {
        store.recordScore(0, elapsedMs, trajectory, {
          jumpCount: ctx.jumpCount,
          switchCount: ctx.switchCount,
          medal,
          challengeCleared
        });
      } else {
        store.recordScore(currentLvl, elapsedMs, trajectory, {
          jumpCount: ctx.jumpCount,
          switchCount: ctx.switchCount,
          medal,
          challengeCleared
        });
        const nextLevel = getNextLevelId(currentLvl);
        if (nextLevel !== null) {
          store.updateCurrentLevel(nextLevel);
          if (isEntanglementLevelId(currentLvl)) {
            if (store.maxEntanglementLevel < nextLevel) {
              store.updateMaxEntanglementLevel(nextLevel);
            }
          } else if (store.maxLevel < nextLevel) {
            store.updateMaxLevel(nextLevel);
          }
          if (ctx.resolveLevelData(nextLevel) || getLevelMetadata(nextLevel)) {
            nextLevelNumber = nextLevel;
            preloadLevel(nextLevel);
          }
        }
      }
    }
    ctx.nextLevelNumberPending = nextLevelNumber;

    const newBest = dailyDateKey
      ? (useGameStore.getState().dailyHistory?.[dailyDateKey]?.bestMs ?? elapsedMs)
      : customModeId
        ? (useGameStore.getState().customModeScores?.[customModeId]?.best ?? elapsedMs)
        : isShared
          ? (useGameStore.getState().scores[0]?.best ?? elapsedMs)
          : (useGameStore.getState().scores[currentLvl]?.best ?? elapsedMs);

    store.setLastRun(
      dailyDateKey
        ? {
            kind: 'daily',
            dateKey: dailyDateKey,
            elapsedMs,
            jumps: ctx.jumpCount,
            ghostTrajectory: trajectory
          }
        : isShared
          ? {
              kind: 'custom',
              level: ctx.levelData,
              elapsedMs,
              jumps: ctx.jumpCount,
              ghostTrajectory: trajectory
            }
          : {
              kind: 'campaign',
              levelId: Number.isNaN(currentLvl) ? 1 : currentLvl,
              elapsedMs,
              jumps: ctx.jumpCount,
              ghostTrajectory: trajectory
            }
    );

    for (const hero of ctx.heroes) {
      if (!hero.active) continue;
      if (hero.body) {
        (hero.body as Phaser.Physics.Arcade.Body).enable = false;
        hero.setVelocity(0, 0);
      }
      const targetPortal =
        hero.isBeta && ctx.betaPortalSprite ? ctx.betaPortalSprite : ctx.portalSprite;
      if (ctx.tweens?.add && targetPortal) {
        ctx.tweens.add({
          targets: hero,
          x: targetPortal.x,
          y: targetPortal.y,
          scaleX: 0,
          scaleY: 0,
          angle: 360,
          alpha: 0.2,
          duration: 280,
          ease: 'Cubic.easeIn'
        });
      }
    }

    if (ctx.swarmBuffer.size > 0) {
      ctx.spawnSwarmGhosts(2);
    }

    // Golden Death Echo redemption wave: dissolve past-attempt silhouettes into warm ochre motes
    const reducedFx = isReducedMotionActive(useGameStore.getState().reducedEffects);
    if (ctx.deathEchoes && ctx.deathEchoes.length > 0) {
      for (let i = 0; i < ctx.deathEchoes.length; i++) {
        const echo = ctx.deathEchoes[i];
        if (!echo) continue;
        if (reducedFx || !ctx.tweens?.add) {
          echo.setVisible?.(false);
          echo.setAlpha?.(0);
          continue;
        }
        if (typeof ctx.add?.graphics === 'function') {
          const ring = ctx.add.graphics();
          ring.setDepth?.(18);
          ring.setPosition?.(echo.x ?? 0, echo.y ?? 0);
          ring.lineStyle?.(2, 0xd9a13b, 0.78);
          ring.strokeCircle?.(0, 0, 10);
          ctx.tweens.add({
            targets: ring,
            scaleX: 2.2,
            scaleY: 2.2,
            alpha: 0,
            delay: Math.min(180, i * 28),
            duration: 240,
            ease: 'Quad.easeOut',
            onComplete: () => ring.destroy?.()
          });
        }
        ctx.tweens.add({
          targets: echo,
          y: (echo.y ?? 0) - 22,
          alpha: 0,
          delay: Math.min(180, i * 28),
          duration: 260,
          ease: 'Cubic.easeOut'
        });
      }
    }

    const showOverlay = () => {
      if (!ctx.isLevelCompleted) return;
      ctx.showLevelCompleteOverlay(
        elapsedMs,
        newBest,
        prevBest,
        nextLevelNumber,
        medal,
        challengeCleared
      );
      ctx.canAdvanceLevel = true;
    };

    if (!reducedFx && ctx.time?.delayedCall) {
      ctx.time.delayedCall(360, showOverlay);
    } else {
      ctx.showLevelCompleteOverlay(
        elapsedMs,
        newBest,
        prevBest,
        nextLevelNumber,
        medal,
        challengeCleared
      );
      ctx.canAdvanceLevel = true;
    }
  }

  public advanceToNextLevel(): void {
    const ctx = this.ctx;
    if (!ctx.isLevelCompleted || ctx.isTransitioningLevel) return;

    const rawLevelId = String(ctx.levelData.id ?? '');
    if (/^chrono-\d+$/i.test(rawLevelId)) {
      const nextChrono = getNextChronoLoopLevel(rawLevelId.toLowerCase());
      if (nextChrono) {
        const store = useGameStore.getState();
        store.setActiveDuel(null);
        store.setPendingDuelShare(null);
        store.setSharedLevel(nextChrono.levelData);
        this.performLevelTransition(nextChrono.levelData, nextChrono.index);
        return;
      }
    }
    if (/^schrodinger-\d+$/i.test(rawLevelId)) {
      const nextSchrodinger = getNextSchrodingerLevel(rawLevelId.toLowerCase());
      if (nextSchrodinger) {
        const store = useGameStore.getState();
        store.setActiveDuel(null);
        store.setPendingDuelShare(null);
        store.setSharedLevel(nextSchrodinger.levelData);
        this.performLevelTransition(nextSchrodinger.levelData, nextSchrodinger.index);
        return;
      }
    }

    if (ctx.nextLevelNumberPending === null) return;

    const store = useGameStore.getState();
    store.setActiveDuel(null);
    store.setPendingDuelShare(null);

    const nextNumber = ctx.nextLevelNumberPending;
    const nextData = ctx.resolveLevelData(nextNumber);
    if (nextData) {
      this.performLevelTransition(nextData, nextNumber);
      return;
    }

    ctx.isTransitioningLevel = true;
    ctx.canAdvanceLevel = false;
    void loadLevel(nextNumber).then((loaded) => {
      if (loaded) {
        this.performLevelTransition(loaded, nextNumber);
      } else {
        ctx.isTransitioningLevel = false;
        ctx.canAdvanceLevel = true;
      }
    });
  }

  public playIrisRing(
    mode: 'close' | 'open',
    worldX: number,
    worldY: number,
    screenOverride?: { sx: number; sy: number }
  ): void {
    const ctx = this.ctx;
    if (isReducedMotionActive(useGameStore.getState().reducedEffects)) return;
    if (typeof ctx.add?.graphics !== 'function' || typeof ctx.tweens?.add !== 'function') return;
    const cam = ctx.cameras?.main;
    const w = cam?.width ?? 800;
    const h = cam?.height ?? 600;
    const zoom = cam?.zoom ?? 1;
    const originX = cam?.worldView?.x ?? cam?.scrollX ?? 0;
    const originY = cam?.worldView?.y ?? cam?.scrollY ?? 0;
    const rawSx = screenOverride ? screenOverride.sx : (worldX - originX) * zoom + (cam?.x ?? 0);
    const rawSy = screenOverride ? screenOverride.sy : (worldY - originY) * zoom + (cam?.y ?? 0);
    const sx = Phaser.Math.Clamp(rawSx, 0, w);
    const sy = Phaser.Math.Clamp(rawSy, 0, h);
    const iris = ctx.add.graphics();
    iris.setScrollFactor?.(0);
    iris.setDepth?.(180);
    iris.setPosition?.(sx, sy);
    const maxR = Math.hypot(w, h) * 0.72;
    iris.lineStyle?.(mode === 'close' ? 26 : 18, 0xf3efe6, mode === 'close' ? 0.92 : 0.85);
    iris.strokeCircle?.(0, 0, mode === 'close' ? maxR : 22);
    iris.lineStyle?.(2.5, 0x52c4d6, 0.75);
    iris.strokeCircle?.(0, 0, mode === 'close' ? maxR - 14 : 22);
    ctx.tweens.add({
      targets: iris,
      scaleX: mode === 'close' ? 0.04 : maxR / 22,
      scaleY: mode === 'close' ? 0.04 : maxR / 22,
      alpha: mode === 'close' ? 1 : 0,
      duration: mode === 'close' ? 200 : 220,
      ease: mode === 'close' ? 'Cubic.easeIn' : 'Cubic.easeOut',
      onComplete: () => iris.destroy?.()
    });
  }

  public performLevelTransition(nextData: LevelData, nextNumber: number): void {
    const ctx = this.ctx;
    ctx.isTransitioningLevel = true;
    ctx.canAdvanceLevel = false;
    const preloadTarget = getNextLevelId(nextNumber);
    if (preloadTarget !== null) {
      preloadLevel(preloadTarget);
    }

    if (ctx.cameras?.main?.fadeOut && ctx.cameras?.main?.once) {
      const exitX = ctx.portalSprite?.x ?? ctx.levelData.door?.x ?? 400;
      const exitY = ctx.portalSprite?.y ?? ctx.levelData.door?.y ?? 300;
      this.playIrisRing('close', exitX, exitY);
      ctx.cameras.main.once('camerafadeoutcomplete', () => {
        this.rebuildForLevel(nextData);
        const spawnX = nextData.player?.position?.x ?? 100;
        const spawnY = nextData.player?.position?.y ?? 100;
        this.playIrisRing('open', spawnX, spawnY);
        ctx.cameras.main.fadeIn(220, 243, 239, 230);
      });
      ctx.cameras.main.fadeOut(220, 243, 239, 230);
    } else {
      this.rebuildForLevel(nextData);
    }
  }

  public rebuildForLevel(nextLevelData: LevelData): void {
    const ctx = this.ctx;
    ctx.clearLevelObjects();
    ctx.swarmBuffer.clear();
    ctx.levelData = nextLevelData;
    ctx.buildLevel();
  }
}
