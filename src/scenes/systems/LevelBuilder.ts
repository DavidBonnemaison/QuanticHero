import Phaser from 'phaser';
import { soundManager } from '../../audio/SoundManager';
import { getNarrativeForLevel } from '../../data/cosmicNarrative';
import { getAtomicMass, getElementSpectroscopy } from '../../data/spectroscopy';
import { BohrBackgroundRenderer } from '../../effects/BohrBackgroundRenderer';
import { QuantumEffectsManager } from '../../effects/QuantumEffectsManager';
import { PHYSICS } from '../../physics/constants';
import { useGameStore } from '../../store';
import Hero from '../Hero';
import { HeroRenderer } from '../HeroRenderer';
import { clearActiveOverlays } from './HudOverlayRenderer';
import {
  buildParticles,
  buildPlatforms,
  buildPortalsGatesAndPlates,
  buildSceneBounds,
  buildSpikesAndCollapse,
  setupLevelCollisions
} from './PlatformFactory';
import type { GameSceneContext } from './types';

/**
 * Responsible for constructing all level objects (platforms, spikes, gates,
 * pressure plates, portals, molecules, Bohr background, DiscoveryBox),
 * spawning heroes, and cleanly tearing down level objects.
 */
export class LevelBuilder {
  constructor(private readonly ctx: GameSceneContext) {}

  public buildLevel(): void {
    const ctx = this.ctx;
    ctx.heroes = [];
    ctx.gatesMap.clear();
    ctx.pressurePlatesList = [];
    ctx.movingPlatforms = [];
    ctx.molecules = [];
    ctx.phasePlatforms = [];
    ctx.phaseSpikes = [];
    ctx.decayPlatforms = [];
    ctx.crackedPlatforms = [];
    ctx.hookedTetherPylon = null;
    ctx.tetherPylonGraphics = null;
    ctx.screenWrapGraphics = null;
    ctx.screenWrapGhosts = [];
    ctx.fusionHaloGraphics = null;
    ctx.liquidPlatforms = [];
    ctx.gasPlatforms = [];
    ctx.wormholeGraphics = null;
    ctx.broglieCrystals = [];
    ctx.hasCondenseAbility = false;
    ctx.activeCheckpoint = null;
    ctx.activeCheckpointIndex = -1;
    ctx.checkpointGraphics = null;
    ctx.edgePips = [];
    ctx.isLevelCompleted = false;
    ctx.isRespawning = false;
    ctx.isTransitioningLevel = false;
    ctx.canAdvanceLevel = false;
    ctx.nextLevelNumberPending = null;
    ctx.quantumEffects = null;
    ctx.bohrBackground = null;
    ctx.muralObjects = [];
    ctx.discoveryBoxObjects = [];
    soundManager.setAtomicNumber(this.getCurrentAtomicNumber());
    ctx.touchController.reset();
    ctx.uiPointerConsumed = false;
    ctx.thumbRibbonGraphics = null;
    ctx.diveTrailGraphics = null;
    ctx.focusArcGraphics = null;
    ctx.focusBulletTimeUntil = 0;
    ctx.ghostHero = null;
    ctx.ghostRecorder.reset();
    ctx.ghostFrames = [];
    ctx.swarmGhosts = [];
    ctx.swarmPlaybackActive = false;
    ctx.swarmPlaybackElapsedMs = 0;
    ctx.jumpCount = 0;
    ctx.switchCount = 0;
    ctx.hasAnyGhost = false;
    ctx.authorTrajectory = undefined;
    ctx.personalTrajectory = undefined;
    ctx.startTime = 0;
    ctx.dilatedElapsedMs = 0;
    ctx.timerStarted = false;
    ctx.lastTimerString = '';
    ctx.lastTimerColor = '';
    ctx.lastSplitString = '';
    ctx.lastSplitColor = '';
    ctx.lastSplitUpdateMs = 0;
    ctx.splitDeltaText = null;
    ctx.ghostButton = null;
    ctx.isPaused = false;
    ctx.pauseStartedAtMs = 0;
    ctx.pauseModalOverlay = null;
    ctx.discoveryBoxDismissed = false;
    ctx.lastPhaseShiftMs = 0;
    ctx.hudContainer = null;
    ctx.hudBarGraphics = null;
    ctx.pauseButtonBg = null;
    ctx.pauseButtonLabel = null;
    ctx.pauseButtonZone = null;
    ctx.levelIdentifierText = null;
    ctx.objectiveIconsText = null;
    ctx.towerProgressGraphics = null;
    ctx.thumbRestartBg = null;
    ctx.thumbRestartLabel = null;
    ctx.thumbRestartZone = null;
    ctx.quantumActionBtnBg = null;
    ctx.quantumActionBtnLabel = null;
    ctx.quantumActionBtnZone = null;
    ctx.timeLoopIndicatorText = null;
    ctx.superposedPlatforms = [];
    ctx.superposedSpikes = [];
    ctx.wavefunctionGraphics = null;
    ctx.observerBeamGraphics = null;
    ctx.activeObserverFlash = null;
    ctx.destroyBetaPipCamera?.();
    ctx.levelCompleteOverlay = null;
    ctx.phaseIndicatorText = null;
    ctx.dilationIndicatorText = null;
    ctx.isEntangled = false;
    ctx.betaHero = null;
    ctx.betaPortalSprite = null;
    ctx.alphaEnteredPortal = false;
    ctx.betaEnteredPortal = false;
    ctx.alphaArrivalTimeMs = null;
    ctx.betaArrivalTimeMs = null;
    ctx.isPauliActive = false;
    ctx.isTimeDilationActive = false;
    ctx.timeDilationUntil = 0;
    ctx.currentPhase = 'cyan';
    ctx.hasPhasePlatforms = false;
    ctx.collapseTopSpikes = null;
    ctx.collapseBottomSpikes = null;
    ctx.collapseConfig = undefined;
    ctx.pauliGraphics = null;
    ctx.spikeGfx = null;
    ctx.portalGraphics = null;
    ctx.heroRenderer = null;
    if (ctx.unsubJump) {
      ctx.unsubJump();
      ctx.unsubJump = null;
    }

    // 1. Physics & Bounds
    ctx.physics.world.gravity.y = PHYSICS.GRAVITY_Y;
    ctx.physics.world.timeScale = 1.0;
    ctx.physics.world.setBounds(0, 0, ctx.levelData.width, ctx.levelData.height);
    ctx.physics.world.setBoundsCollision(false, false, false, false);
    ctx.cameras.main.setBounds(0, 0, ctx.levelData.width, ctx.levelData.height);
    ctx.cameras.main.setBackgroundColor(ctx.levelData.hue);
    ctx.cameras.main.setZoom(1);
    ctx.cameras.main.followOffset.set(0, 0);

    buildSceneBounds(ctx);

    // 2. Background ambient molecules & Bohr orbital background
    this.createMolecules();

    // 3. Platforms, Spikes, Particles, Portals, Gates, Pressure Plates
    buildPlatforms(ctx);
    buildSpikesAndCollapse(ctx);
    if (ctx.hasPhasePlatforms) {
      ctx.applyPhase(ctx.currentPhase);
    }
    buildParticles(ctx);
    buildPortalsGatesAndPlates(ctx);

    // 4. Heroes & Collisions
    this.spawnHeroes();
    setupLevelCollisions(ctx);

    // 4b. Spec-01 Chrono-Loop System
    ctx.timeLoopSystem?.initForLevel();

    // 5. Ghost Hero Replay
    ctx.initGhostForLevel();

    // 6. HUD, Timer, DiscoveryBox & Level Title
    ctx.createHUD();
    this.renderSafeDiscoveryBox();
    ctx.showLevelTitle();

    // 7. Audio clone modulation & adaptive BGM start
    soundManager.setClonesCount(ctx.heroes.length);
    soundManager.startBgm();

    // 8. Quantum Visual Effects & Graphics Layers
    ctx.quantumEffects = new QuantumEffectsManager(ctx as unknown as Phaser.Scene);
    ctx.heroRenderer = new HeroRenderer(ctx as unknown as Phaser.Scene);
    ctx.diveTrailGraphics = ctx.add.graphics();
    ctx.diveTrailGraphics.setDepth(18);
    ctx.focusArcGraphics = ctx.add.graphics();
    ctx.focusArcGraphics.setDepth(26);
    ctx.fusionHaloGraphics = ctx.add.graphics();
    ctx.fusionHaloGraphics.setDepth(19);
    ctx.wormholeGraphics = ctx.add.graphics();
    ctx.wormholeGraphics.setDepth(17);
    if (
      ctx.levelData.checkpoints &&
      ctx.levelData.checkpoints.length > 0 &&
      typeof ctx.add.graphics === 'function'
    ) {
      ctx.checkpointGraphics = ctx.add.graphics();
      ctx.checkpointGraphics.setDepth(15);
    }
    const hasWavefunctionElements =
      (ctx.superposedPlatforms && ctx.superposedPlatforms.length > 0) ||
      (ctx.superposedSpikes && ctx.superposedSpikes.length > 0) ||
      Boolean(ctx.levelData.observerBeams && ctx.levelData.observerBeams.length > 0);
    if (hasWavefunctionElements && typeof ctx.add.graphics === 'function') {
      ctx.wavefunctionGraphics = ctx.add.graphics();
      ctx.wavefunctionGraphics.setDepth(15);
      ctx.observerBeamGraphics = ctx.add.graphics();
      ctx.observerBeamGraphics.setDepth(23);
    }
    if (ctx.levelData.tetherPylons && ctx.levelData.tetherPylons.length > 0) {
      ctx.tetherPylonGraphics = ctx.add.graphics();
      ctx.tetherPylonGraphics.setDepth(16);
      ctx.drawTetherPylons();
    }

    const builtLvlNum = Number(ctx.levelData.id);
    if (builtLvlNum === 27 && ctx.previousCompletedLevelId === 26) {
      ctx.triggerSupernovaShockwave();
    }
    if (builtLvlNum === 118) {
      ctx.renderOganessonConstellation();
    }
  }

  public spawnHeroes(): void {
    const ctx = this.ctx;
    if (ctx.heroGroup) {
      ctx.heroGroup.clear(true, true);
    } else {
      for (const h of ctx.heroes) {
        h.destroy();
      }
    }
    ctx.heroes = [];
    ctx.betaHero = null;
    ctx.alphaEnteredPortal = false;
    ctx.betaEnteredPortal = false;
    ctx.alphaArrivalTimeMs = null;
    ctx.betaArrivalTimeMs = null;

    const startX = ctx.activeCheckpoint?.x ?? ctx.levelData.player.position.x;
    const startY = ctx.activeCheckpoint?.y ?? ctx.levelData.player.position.y;
    const initialHero = new Hero(ctx as unknown as Phaser.Scene, startX, startY, true);
    initialHero.mutationModifiers = ctx.acceleratorModifiers;
    ctx.heroes.push(initialHero);
    ctx.heroGroup.add(initialHero);

    // Reset per-room Accelerator mutation runtime counters
    ctx.acceleratorShieldCharges = ctx.acceleratorModifiers?.shieldChargesPerRoom ?? 0;
    ctx.acceleratorTunnelTimerMs = 0;
    ctx.acceleratorReflexCooldownUntil = 0;
    ctx.acceleratorReflexDilationUntil = 0;

    const entanglement = ctx.levelData.entanglement;
    ctx.isEntangled = Boolean(entanglement);

    if (entanglement) {
      initialHero.setEntangled(false, entanglement.mode);

      const betaX = entanglement.betaSpawn
        ? entanglement.betaSpawn.x
        : ctx.levelData.width - startX;
      const betaY = entanglement.betaSpawn ? entanglement.betaSpawn.y : startY;

      ctx.betaHero = new Hero(ctx as unknown as Phaser.Scene, betaX, betaY, true);
      ctx.betaHero.mutationModifiers = ctx.acceleratorModifiers;
      ctx.betaHero.setEntangled(true, entanglement.mode);
      ctx.heroes.push(ctx.betaHero);
      ctx.heroGroup.add(ctx.betaHero);
      if (entanglement.mode === 'inverted_gravity' || entanglement.mode === 'mirror_and_gravity') {
        const bBody = ctx.betaHero.body as Phaser.Physics.Arcade.Body;
        bBody?.setGravityY?.(-2 * PHYSICS.GRAVITY_Y);
      }
    } else if ((ctx.acceleratorModifiers?.startingClones ?? 0) > 0) {
      // Double Quantum mutation: start each chamber with active clone(s)
      const clonesToSpawn = ctx.acceleratorModifiers.startingClones;
      for (let i = 0; i < clonesToSpawn; i++) {
        const cloneX = Phaser.Math.Clamp(startX - 42 * (i + 1), 32, ctx.levelData.width - 32);
        const clone = new Hero(ctx as unknown as Phaser.Scene, cloneX, startY, false);
        clone.mutationModifiers = ctx.acceleratorModifiers;
        clone.setTint(0x38bdf8);
        ctx.heroes.push(clone);
        ctx.heroGroup.add(clone);
      }
    }

    ctx.setupInitialCameraFraming(initialHero);
    soundManager.setClonesCount(ctx.heroes.length);
  }

  public clearLevelObjects(): void {
    const ctx = this.ctx;
    clearActiveOverlays(ctx);
    ctx.tweens?.killAll?.();
    ctx.physics?.world?.colliders?.destroy?.();

    ctx.quantumEffects?.destroy();
    ctx.quantumEffects = null;

    ctx.bohrBackground?.destroy();
    ctx.bohrBackground = null;

    for (const mural of ctx.muralObjects) {
      mural.destroy();
    }
    ctx.muralObjects = [];

    for (const obj of ctx.discoveryBoxObjects) {
      obj.destroy();
    }
    ctx.discoveryBoxObjects = [];

    const destroyGraphic = (
      g: Phaser.GameObjects.Graphics | null
    ): Phaser.GameObjects.Graphics | null => {
      if (g) g.destroy();
      return null;
    };

    ctx.entanglementGraphics = destroyGraphic(ctx.entanglementGraphics);
    ctx.pauliGraphics = destroyGraphic(ctx.pauliGraphics);
    ctx.spikeGfx = destroyGraphic(ctx.spikeGfx);
    for (const ps of ctx.phaseSpikes ?? []) {
      ps.gfx?.destroy();
    }
    ctx.phaseSpikes = [];
    ctx.diveTrailGraphics = destroyGraphic(ctx.diveTrailGraphics);
    ctx.focusArcGraphics = destroyGraphic(ctx.focusArcGraphics);
    ctx.thumbRibbonGraphics = destroyGraphic(ctx.thumbRibbonGraphics);
    ctx.tetherPylonGraphics = destroyGraphic(ctx.tetherPylonGraphics);
    ctx.screenWrapGraphics = destroyGraphic(ctx.screenWrapGraphics);
    ctx.fusionHaloGraphics = destroyGraphic(ctx.fusionHaloGraphics);
    ctx.wormholeGraphics = destroyGraphic(ctx.wormholeGraphics);
    ctx.checkpointGraphics = destroyGraphic(ctx.checkpointGraphics ?? null);
    ctx.activeCheckpoint = null;
    ctx.activeCheckpointIndex = -1;
    ctx.wavefunctionGraphics = destroyGraphic(ctx.wavefunctionGraphics ?? null);
    ctx.observerBeamGraphics = destroyGraphic(ctx.observerBeamGraphics ?? null);
    ctx.activeObserverFlash = null;
    ctx.superposedPlatforms = [];
    ctx.superposedSpikes = [];
    ctx.constellationGraphics = destroyGraphic(ctx.constellationGraphics);
    ctx.periodicTableGraphics = destroyGraphic(ctx.periodicTableGraphics);
    ctx.portalGraphics = destroyGraphic(ctx.portalGraphics ?? null);
    if (ctx.heroRenderer) {
      ctx.heroRenderer.destroy();
      ctx.heroRenderer = null;
    }

    for (const crystal of ctx.broglieCrystals) {
      crystal.rect.destroy();
    }
    ctx.broglieCrystals = [];
    for (const lp of ctx.liquidPlatforms) {
      lp.waveGfx?.destroy();
    }
    ctx.liquidPlatforms = [];
    ctx.gasPlatforms = [];
    for (const ghost of ctx.screenWrapGhosts) {
      ghost.destroy();
    }
    ctx.screenWrapGhosts = [];
    ctx.crackedPlatforms = [];
    ctx.ephemeralPlatforms = [];
    ctx.entanglementRevealed = false;
    ctx.hookedTetherPylon = null;

    if (ctx.unsubJump) {
      ctx.unsubJump();
      ctx.unsubJump = null;
    }
    if (ctx.unsubHudStore) {
      ctx.unsubHudStore();
      ctx.unsubHudStore = null;
    }

    for (const pip of ctx.edgePips) {
      pip.bg.destroy();
      pip.label.destroy();
      pip.hitArea.destroy();
    }
    ctx.edgePips = [];

    ctx.destroyBetaPipCamera?.();

    if (ctx.hudContainer) {
      ctx.hudContainer.destroy(true);
      ctx.hudContainer = null;
    }
    ctx.hudBarGraphics = null;
    ctx.pauseButtonBg = null;
    ctx.pauseButtonLabel = null;
    ctx.pauseButtonZone = null;
    ctx.levelIdentifierText = null;
    ctx.objectiveIconsText = null;
    ctx.towerProgressGraphics = null;
    ctx.thumbRestartBg = null;
    ctx.thumbRestartLabel = null;
    ctx.thumbRestartZone = null;
    ctx.quantumActionBtnBg = null;
    ctx.quantumActionBtnLabel = null;
    ctx.quantumActionBtnZone = null;
    ctx.timeLoopIndicatorText = null;
    ctx.timeLoopSystem?.destroy();
    if (ctx.pauseModalOverlay) {
      ctx.pauseModalOverlay.destroy(true);
      ctx.pauseModalOverlay = null;
    }
    ctx.isPaused = false;
    ctx.pauseStartedAtMs = 0;
    if (ctx.levelCompleteOverlay) {
      ctx.levelCompleteOverlay.destroy(true);
      ctx.levelCompleteOverlay = null;
    }
    if (ctx.ghostHero) {
      ctx.ghostHero.destroy();
      ctx.ghostHero = null;
    }
    ctx.destroySwarmGhosts();
    if (ctx.betaPortalSprite) {
      ctx.betaPortalSprite.destroy();
      ctx.betaPortalSprite = null;
    }
    if (ctx.portalSprite) {
      ctx.portalSprite.destroy();
    }

    for (const echo of ctx.deathEchoes) {
      echo.destroy();
    }
    ctx.deathEchoes = [];

    for (const item of ctx.pressurePlatesList) {
      item.baseRect.destroy();
      item.padRect.destroy();
    }
    ctx.pressurePlatesList = [];

    for (const mol of ctx.molecules) {
      mol.circle.destroy();
    }
    ctx.molecules = [];

    ctx.heroGroup?.clear?.(true, true);
    ctx.platforms?.clear?.(true, true);
    ctx.movingPlatformsGroup?.clear?.(true, true);
    ctx.sceneBounds?.clear?.(true, true);
    ctx.spikes?.clear?.(true, true);
    ctx.particles?.clear?.(true, true);
    ctx.gatesGroup?.clear?.(true, true);

    ctx.heroes = [];
    ctx.betaHero = null;
    ctx.gatesMap.clear();
    ctx.movingPlatforms = [];
    ctx.phasePlatforms = [];
    ctx.decayPlatforms = [];
  }

  public getCurrentAtomicNumber(): number {
    const raw =
      this.ctx.levelData?.symbol ||
      this.ctx.levelData?.id ||
      useGameStore.getState().currentLevel ||
      1;
    return getElementSpectroscopy(raw).z;
  }

  public createMolecules(): void {
    const ctx = this.ctx;
    const z = this.getCurrentAtomicNumber();
    const viewW = ctx.cameras.main?.width || 800;
    const viewH = ctx.cameras.main?.height || 600;
    ctx.bohrBackground = new BohrBackgroundRenderer(
      ctx as unknown as Phaser.Scene,
      z,
      viewW / 2,
      viewH / 2
    );

    const spec = getElementSpectroscopy(z);
    const mass = getAtomicMass(z);
    const narrativeLines = getNarrativeForLevel(z);
    const verse = narrativeLines[0] || spec.description;

    const muralX = Math.min(ctx.levelData.width * 0.5, viewW * 0.5);
    const muralY = Math.min(ctx.levelData.height * 0.45, viewH * 0.44);

    const symbolText = ctx.add.text(muralX, muralY - 24, spec.symbol, {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '96px',
      color: spec.antiHue,
      fontStyle: 'bold'
    });
    symbolText.setOrigin(0.5);
    symbolText.setAlpha(0.35);
    symbolText.setDepth(2);
    symbolText.setScrollFactor(0.35);
    ctx.muralObjects.push(symbolText);

    const metaText = ctx.add.text(
      muralX,
      muralY + 38,
      `Z=${spec.z} • ${spec.name.toUpperCase()} • ${mass} u`,
      {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '14px',
        color: spec.antiHue
      }
    );
    metaText.setOrigin(0.5);
    metaText.setAlpha(0.35);
    metaText.setDepth(2);
    metaText.setScrollFactor(0.35);
    ctx.muralObjects.push(metaText);

    const verseText = ctx.add.text(muralX, muralY + 62, verse, {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '18px',
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: Math.max(260, ctx.levelData.width - 48) }
    });
    verseText.setOrigin(0.5);
    verseText.setAlpha(0.35);
    verseText.setDepth(2);
    verseText.setScrollFactor(0.35);
    ctx.muralObjects.push(verseText);

    const numMolecules = 25;
    for (let i = 0; i < numMolecules; i++) {
      const rx = Phaser.Math.Between(0, ctx.levelData.width);
      const ry = Phaser.Math.Between(0, ctx.levelData.height);
      const radius = Phaser.Math.Between(12, 42);
      const color = Phaser.Display.Color.HexStringToColor(ctx.levelData.antiHue).color;
      const circle = ctx.add.circle(rx, ry, radius, color, Phaser.Math.FloatBetween(0.04, 0.1));
      circle.setDepth(1);
      ctx.molecules.push({
        circle,
        vx: Phaser.Math.FloatBetween(-0.5, 0.5),
        vy: Phaser.Math.FloatBetween(-0.5, 0.5)
      });
    }
  }

  public renderSafeDiscoveryBox(): void {
    const ctx = this.ctx;
    const discovery = ctx.levelData?.discoveryBox;
    if (!discovery?.enabled || !ctx.add) return;

    const camW = ctx.cameras?.main?.width || 390;
    const isCompact = camW < 460;
    const bannerW = Math.min(camW - 24, isCompact ? 358 : 480);
    const bannerX = (camW - bannerW) / 2;
    const bannerY = 54;
    const colorHex = ctx.levelData.antiHue || '#00e5ff';
    const colorNum = Phaser.Display.Color.HexStringToColor(colorHex).color;
    const [step1, step2] = discovery.hintSteps;
    const hintBody = step2 ? `1. ${step1}\n2. ${step2}` : `1. ${step1}`;

    let textHeight = isCompact ? 38 : 40;
    let hintText: Phaser.GameObjects.Text | null = null;
    if (typeof ctx.add.text === 'function') {
      hintText = ctx.add.text(camW / 2, bannerY + 10, hintBody, {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: isCompact ? '12px' : '13px',
        color: '#f8fafc',
        align: 'center',
        lineSpacing: 4,
        wordWrap: { width: bannerW - 24 }
      });
      hintText.setOrigin(0.5, 0);
      hintText.setScrollFactor?.(0);
      hintText.setDepth?.(104);
      if (typeof hintText.height === 'number' && hintText.height > 0) {
        textHeight = hintText.height;
      }
    }

    const bannerH = Math.max(44, textHeight + 18);
    if (typeof ctx.add.graphics === 'function') {
      const g = ctx.add.graphics();
      g.setScrollFactor?.(0);
      g.setDepth?.(103);
      g.fillStyle(0x0b0f19, 0.92);
      g.lineStyle(1.5, colorNum, 0.9);
      if (typeof g.fillRoundedRect === 'function') {
        g.fillRoundedRect(bannerX, bannerY, bannerW, bannerH, 8);
      } else if (typeof g.fillRect === 'function') {
        g.fillRect(bannerX, bannerY, bannerW, bannerH);
      }
      if (typeof g.strokeRoundedRect === 'function') {
        g.strokeRoundedRect(bannerX, bannerY, bannerW, bannerH, 8);
      } else if (typeof g.strokeRect === 'function') {
        g.strokeRect(bannerX, bannerY, bannerW, bannerH);
      }
      if (ctx.hudContainer) {
        ctx.hudContainer.add(g);
      }
      ctx.discoveryBoxObjects.push(g);
    }

    if (hintText) {
      if (ctx.hudContainer) {
        ctx.hudContainer.add(hintText);
      }
      ctx.discoveryBoxObjects.push(hintText);
    }

    // Non-blocking HUD hint banner auto-fades after 3.2s (or immediately on first movement)
    if (ctx.discoveryBoxObjects.length > 0 && ctx.tweens?.add) {
      ctx.tweens.add({
        targets: ctx.discoveryBoxObjects,
        alpha: 0,
        delay: 3200,
        duration: 400,
        onComplete: () => {
          ctx.discoveryBoxDismissed = true;
        }
      });
    }
  }

  public dismissDiscoveryBox(): void {
    const ctx = this.ctx;
    if (ctx.discoveryBoxDismissed || ctx.discoveryBoxObjects.length === 0) return;
    ctx.discoveryBoxDismissed = true;
    const targets = ctx.discoveryBoxObjects.filter((obj) => obj && obj.active !== false);
    if (targets.length === 0) return;
    if (ctx.tweens?.add) {
      ctx.tweens.add({
        targets,
        alpha: 0,
        duration: 260
      });
    } else {
      for (const obj of targets) {
        (obj as unknown as { setAlpha?: (a: number) => void }).setAlpha?.(0);
      }
    }
  }
}
