import Phaser from 'phaser';
import { soundManager } from '../../audio/SoundManager';
import { getElementAtmospherePalette, getElementSpectroscopy } from '../../data/spectroscopy';
import { AmbientMotionLayer } from '../../effects/AmbientMotionLayer';
import { BohrBackgroundRenderer } from '../../effects/BohrBackgroundRenderer';
import { QuantumEffectsManager } from '../../effects/QuantumEffectsManager';
import { PHYSICS } from '../../physics/constants';
import { useGameStore } from '../../store';
import { useHudStore } from '../../store/hudBridge';
import Hero from '../Hero';
import { HeroRenderer } from '../HeroRenderer';
import { HUD_BOTTOM_FRAME_HEIGHT, HUD_TOP_BAR_HEIGHT } from './HudController';
import {
  createStudioBackdropTexture,
  createViewportAoTexture,
  drawStudioBackdrop,
  drawViewportFrame,
  hexToNumber
} from './MaquetteRenderer';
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
    ctx.maquettePlatforms = [];
    ctx.decayPlatforms = [];
    ctx.crackedPlatforms = [];
    ctx.hookedTetherPylon = null;
    ctx.tetherPylonGraphics = null;
    ctx.screenWrapGraphics = null;
    ctx.screenWrapGhosts = [];
    // fusionHaloGraphics removed
    ctx.liquidPlatforms = [];
    ctx.gasPlatforms = [];
    ctx.wormholeGraphics = null;
    ctx.broglieCrystals = [];
    ctx.levelDecorGraphics = [];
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
    ctx.collapseGfx = null;
    ctx.pauliGraphics = null;
    ctx.spikeGfx = null;
    ctx.spikePlinthImages = [];
    ctx.portalGraphics = null;
    ctx.worldPlatformsZ2Graphics = null;
    ctx.worldPlatformsZ3Graphics = null;
    ctx.matterGraphics = null;
    ctx.arenaBackdrop = null;
    ctx.viewportAoOverlay = null;
    ctx.viewportFrameGraphics = null;
    ctx.betaPipFrameGraphics = null;
    ctx.heroRenderer = null;
    ctx.ambientMotionLayer = null;
    if (ctx.unsubJump) {
      ctx.unsubJump();
      ctx.unsubJump = null;
    }

    // 1. Physics, Bounds, Seamless Z0 Backdrop, Viewport AO & Z4 Outer Maquette Frame
    const atomicNumber = this.getCurrentAtomicNumber();
    const atmosphere = getElementAtmospherePalette(atomicNumber);
    const z0Hex = atmosphere.z0Hex;
    const camW = ctx.cameras.main?.width || 800;
    const camH = ctx.cameras.main?.height || 600;
    const reg = (ctx as unknown as { registry?: { get?: (k: string) => unknown } }).registry;
    const rawDpr = Number(reg?.get?.('renderDpr'));
    const dpr = Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1;
    const topOffset = ctx.acceleratorMode ? 0 : Math.round(HUD_TOP_BAR_HEIGHT * dpr);
    const frameBorder = Math.round(12 * dpr);

    ctx.physics.world.gravity.y = PHYSICS.GRAVITY_Y;
    ctx.physics.world.timeScale = 1.0;
    ctx.physics.world.setBounds(0, 0, ctx.levelData.width, ctx.levelData.height);
    ctx.physics.world.setBoundsCollision(false, false, false, false);
    ctx.cameras.main.setBounds(0, 0, ctx.levelData.width, ctx.levelData.height);
    ctx.cameras.main.setBackgroundColor(z0Hex);
    ctx.cameras.main.setZoom(dpr);
    ctx.cameras.main.followOffset.set(0, 0);

    // Viewport-locked smooth sunlit studio wash Z0 surface (band-free gradient + micro-grain)
    const bgTexKey = `maquette_bg_z${atomicNumber}_${Math.round(camW)}x${Math.round(camH)}`;
    const createdBgKey = createStudioBackdropTexture(
      ctx as unknown as Phaser.Scene,
      bgTexKey,
      camW,
      camH,
      atmosphere.z0GradientTopHex,
      atmosphere.z0Hex,
      atmosphere.z0GradientBotHex,
      atomicNumber
    );
    if (createdBgKey && typeof ctx.add.image === 'function') {
      const bgImg = ctx.add.image(0, 0, createdBgKey);
      bgImg.setOrigin?.(0, 0);
      bgImg.setDisplaySize?.(camW, camH);
      bgImg.setDepth?.(0);
      bgImg.setScrollFactor?.(0);
      ctx.arenaBackdrop = bgImg as unknown as Phaser.GameObjects.Graphics;
    } else if (typeof ctx.add.graphics === 'function') {
      const bgGfx = ctx.add.graphics();
      bgGfx.setDepth?.(0);
      bgGfx.setScrollFactor?.(0);
      if (typeof bgGfx.fillStyle === 'function' && typeof bgGfx.fillRect === 'function') {
        drawStudioBackdrop(
          bgGfx,
          camW,
          camH,
          atmosphere.z0GradientTopHex,
          atmosphere.z0Hex,
          atmosphere.z0GradientBotHex
        );
      }
      ctx.arenaBackdrop = bgGfx;
    }

    // Permanent scrollFactor 0 internal AO vignette covering 100% of arena + diorama overscan
    const bottomFrame = Math.round((ctx.acceleratorMode ? 12 : HUD_BOTTOM_FRAME_HEIGHT) * dpr);
    const aoKey = `maquette_ao_${Math.round(camW)}x${Math.round(camH)}_t${topOffset}_b${bottomFrame}_os${frameBorder}`;
    const createdAoKey = createViewportAoTexture(
      ctx as unknown as Phaser.Scene,
      aoKey,
      camW,
      camH,
      frameBorder,
      topOffset,
      frameBorder,
      bottomFrame
    );
    if (createdAoKey && typeof ctx.add.image === 'function') {
      const aoImg = ctx.add.image(-frameBorder, -frameBorder, createdAoKey);
      aoImg.setOrigin?.(0, 0);
      aoImg.setDisplaySize?.(camW + frameBorder * 2, camH + frameBorder * 2);
      aoImg.setDepth?.(89);
      aoImg.setScrollFactor?.(0);
      ctx.viewportAoOverlay = aoImg;
    }

    if (typeof ctx.add.graphics === 'function') {
      const frameGfx = ctx.add.graphics();
      frameGfx.setScrollFactor?.(0);
      frameGfx.setDepth?.(90);
      if (typeof frameGfx.fillRect === 'function' && typeof frameGfx.lineBetween === 'function') {
        drawViewportFrame(frameGfx, camW, camH, frameBorder, topOffset, bottomFrame);
      }
      ctx.viewportFrameGraphics = frameGfx;
    }

    buildSceneBounds(ctx);

    // 2. Z1 Bohr orbital background (clutter murals & ambient circles removed in DA V1)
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
    ctx.quantumEffects.setElementAccentColors(atmosphere.accentSpectralHexes.map(hexToNumber));
    ctx.heroRenderer = new HeroRenderer(ctx as unknown as Phaser.Scene);
    if (typeof ctx.add.graphics === 'function') {
      ctx.z2CavityParallaxGraphics = ctx.add.graphics();
      ctx.z2CavityParallaxGraphics.setDepth?.(6.5);
    }
    ctx.diveTrailGraphics = ctx.add.graphics();
    ctx.diveTrailGraphics.setDepth(18);
    ctx.focusArcGraphics = ctx.add.graphics();
    ctx.focusArcGraphics.setDepth(26);
    // fusionHaloGraphics removed (rendered by HeroRenderer)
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

    ctx.syncHudTransform?.();
    ctx.syncMaquetteVisuals?.(0);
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
        ctx.heroes.push(clone);
        ctx.heroGroup.add(clone);
      }
    }

    ctx.setupInitialCameraFraming(initialHero);
    if (
      !useGameStore.getState().reducedEffects &&
      typeof ctx.add?.graphics === 'function' &&
      typeof ctx.tweens?.add === 'function'
    ) {
      const ring = ctx.add.graphics();
      ring.setDepth?.(18);
      ring.setPosition?.(startX, startY);
      ring.lineStyle?.(2.2, 0x52c4d6, 0.72);
      ring.strokeCircle?.(0, 0, 14);
      ring.lineStyle?.(1.4, 0xf6f3ec, 0.85);
      ring.strokeCircle?.(0, 0, 9);
      ctx.tweens.add({
        targets: ring,
        scaleX: 2.3,
        scaleY: 2.3,
        alpha: 0,
        duration: 130,
        ease: 'Quad.easeOut',
        onComplete: () => ring.destroy?.()
      });
    }
    soundManager.setClonesCount(ctx.heroes.length);
  }

  public clearLevelObjects(): void {
    const ctx = this.ctx;
    useHudStore.getState().clearOverlays();
    ctx.pauseModalOverlay?.destroy?.();
    ctx.pauseModalOverlay = null;
    ctx.levelCompleteOverlay?.destroy?.();
    ctx.levelCompleteOverlay = null;
    ctx.tweens?.killAll?.();
    ctx.physics?.world?.colliders?.destroy?.();

    ctx.quantumEffects?.destroy();
    ctx.quantumEffects = null;

    ctx.ambientMotionLayer?.destroy();
    ctx.ambientMotionLayer = null;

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

    if (ctx.arenaBackdrop) {
      ctx.arenaBackdrop.destroy?.();
      ctx.arenaBackdrop = null;
    }
    if (ctx.viewportAoOverlay) {
      ctx.viewportAoOverlay.destroy?.();
      ctx.viewportAoOverlay = null;
    }
    ctx.viewportFrameGraphics = destroyGraphic(ctx.viewportFrameGraphics ?? null);
    ctx.betaPipFrameGraphics = destroyGraphic(ctx.betaPipFrameGraphics ?? null);
    ctx.worldPlatformsZ2Graphics = destroyGraphic(ctx.worldPlatformsZ2Graphics ?? null);
    ctx.z2CavityParallaxGraphics = destroyGraphic(ctx.z2CavityParallaxGraphics ?? null);
    ctx.worldPlatformsZ3Graphics = destroyGraphic(ctx.worldPlatformsZ3Graphics ?? null);
    ctx.matterGraphics = destroyGraphic(ctx.matterGraphics ?? null);
    ctx.collapseGfx = destroyGraphic(ctx.collapseGfx ?? null);
    for (const pv of ctx.maquettePlatforms ?? []) {
      pv.z2Image?.destroy?.();
      pv.z25ShadowImage?.destroy?.();
      pv.z3Image?.destroy?.();
    }
    ctx.maquettePlatforms = [];

    for (const gateEntry of ctx.gatesMap.values()) {
      gateEntry.z25ShadowImage?.destroy?.();
      gateEntry.z3Image?.destroy?.();
    }

    ctx.entanglementGraphics = destroyGraphic(ctx.entanglementGraphics);
    ctx.pauliGraphics = destroyGraphic(ctx.pauliGraphics);
    ctx.spikeGfx = destroyGraphic(ctx.spikeGfx);
    for (const plinthImg of ctx.spikePlinthImages ?? []) {
      plinthImg.destroy?.();
    }
    ctx.spikePlinthImages = [];
    for (const ps of ctx.phaseSpikes ?? []) {
      ps.gfx?.destroy();
      ps.recessedGfx?.destroy?.();
      ps.plinthImage?.destroy?.();
    }
    ctx.phaseSpikes = [];
    ctx.diveTrailGraphics = destroyGraphic(ctx.diveTrailGraphics);
    ctx.focusArcGraphics = destroyGraphic(ctx.focusArcGraphics);
    ctx.thumbRibbonGraphics = destroyGraphic(ctx.thumbRibbonGraphics);
    ctx.tetherPylonGraphics = destroyGraphic(ctx.tetherPylonGraphics);
    ctx.screenWrapGraphics = destroyGraphic(ctx.screenWrapGraphics);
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
      crystal.image?.destroy?.();
      crystal.rect.destroy();
    }
    ctx.broglieCrystals = [];
    for (const lp of ctx.liquidPlatforms) {
      lp.waveGfx?.destroy();
    }
    ctx.liquidPlatforms = [];
    ctx.gasPlatforms = [];
    for (const g of ctx.levelDecorGraphics ?? []) {
      g?.destroy?.();
    }
    ctx.levelDecorGraphics = [];
    ctx.time?.removeAllEvents?.();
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

    // Groups may already be torn down by Phaser's own shutdown (scene.restart): clearing a
    // destroyed group throws and aborts the whole restart (black screen on "Next").
    const safeClear = (group: unknown): void => {
      const g = group as Phaser.GameObjects.Group | undefined | null;
      if (!g || !g.children) return;
      try {
        g.clear(true, true);
      } catch {
        // already destroyed
      }
    };
    safeClear(ctx.heroGroup);
    safeClear(ctx.platforms);
    safeClear(ctx.movingPlatformsGroup);
    safeClear(ctx.sceneBounds);
    safeClear(ctx.spikes);
    safeClear(ctx.particles);
    safeClear(ctx.gatesGroup);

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
    const cam = ctx.cameras?.main;
    const viewW = cam?.width || 800;
    const viewH = cam?.height || 600;
    ctx.ambientMotionLayer = new AmbientMotionLayer(ctx as unknown as Phaser.Scene, z);
    ctx.ambientMotionLayer.update(0, 0, {
      scrollX: cam?.scrollX ?? 0,
      scrollY: cam?.scrollY ?? 0,
      width: viewW,
      height: viewH,
      zoom: cam?.zoom ?? 1
    });
    ctx.bohrBackground = new BohrBackgroundRenderer(
      ctx as unknown as Phaser.Scene,
      z,
      viewW / 2,
      viewH / 2
    );
    ctx.muralObjects = [];
    ctx.molecules = [];
  }

  public renderSafeDiscoveryBox(): void {
    // Removed in DA V1 ("Maquette Épurée" v2.1 Section 1.2): keep no floating banners in gameplay
    this.ctx.discoveryBoxObjects = [];
  }

  public dismissDiscoveryBox(): void {
    this.ctx.discoveryBoxDismissed = true;
  }
}
