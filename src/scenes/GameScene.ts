import Phaser from 'phaser';
import { beatPulseTracker, isReducedMotionActive } from '../audio/BeatPulseTracker';
import { soundManager } from '../audio/SoundManager';
import { getChronoLoopLevelById } from '../data/chronoLoopLevels';
import { getCachedLevel, preloadLevel } from '../data/levels';
import { getSchrodingerLevelById } from '../data/schrodingerLevels';
import type { AmbientMotionLayer } from '../effects/AmbientMotionLayer';
import type { BohrBackgroundRenderer } from '../effects/BohrBackgroundRenderer';
import type { QuantumEffectsManager } from '../effects/QuantumEffectsManager';
import { MobileTouchController, type TouchInputState } from '../input/MobileTouchController';
import { CoherenceSystem } from '../mechanics/coherenceSystem';
import {
  type ContextualQuantumAction,
  resolveContextualQuantumAction
} from '../mechanics/contextualQuantumAction';
import {
  NEAR_MISS_HITSTOP_MS,
  type NearMissHazardRect,
  type NearMissResult,
  NearMissTracker
} from '../mechanics/nearMissSystem';
import { QuantumChallengeTracker } from '../mechanics/quantumChallenges';
import { SpectroscopeSystem } from '../mechanics/spectroscopeSystem';
import { PHYSICS } from '../physics/constants';
import { getScreenWrapAxes } from '../physics/entanglementTether';
import {
  type AggregatedMutationModifiers,
  DEFAULT_MUTATION_MODIFIERS
} from '../roguelite/mutations';
import { SessionSwarmBuffer } from '../services/GhostManager';
import { useGameStore } from '../store';
import { type DeviceTiltController, deviceTiltController } from '../tools/DeviceTiltController';
import { type GhostFrame, GhostRecorder } from '../tools/GhostRecorder';
import { hapticFeedback } from '../tools/HapticFeedback';
import { gameEvents } from '../tools/gameEvents';
import { isGodMode } from '../tools/godMode';
import type {
  CoherenceTier,
  CollapseConfig,
  IsotopeMedal,
  LevelData,
  PlatformPhase,
  QuantumCheckpoint,
  TetherPylon
} from '../types';
import type { GhostHero } from './GhostHero';
import type Hero from './Hero';
import type { HeroRenderer } from './HeroRenderer';
import { CameraDirector } from './systems/CameraDirector';
import { DiegeticGestureGuide } from './systems/DiegeticGestureGuide';
import {
  DioramaDepthController,
  computeHeroProximityEffects
} from './systems/DioramaDepthController';
import { GhostController } from './systems/GhostController';
import { HorizonSightlines } from './systems/HorizonSightlines';
import { HUD_TOP_BAR_HEIGHT, HudController } from './systems/HudController';
import { JuiceController } from './systems/JuiceController';
import { LevelBuilder } from './systems/LevelBuilder';
import { QuantumSystems } from './systems/QuantumSystems';
import { RespawnTransitionController } from './systems/RespawnTransitionController';
import { SurfaceMemoryController } from './systems/SurfaceMemoryController';
import { TimeLoopSystem } from './systems/TimeLoopSystem';
import { WallFrescoRenderer } from './systems/WallFrescoRenderer';
import { ZeroButtonMechanicsController } from './systems/ZeroButtonMechanicsController';
import type {
  ActiveObserverFlash,
  BroglieCrystal,
  DecayPlatformEntry,
  EdgePip,
  GameSceneContext,
  GateEntry,
  LiquidPlatformEntry,
  MaquettePlatformVisual,
  MoleculeParticle,
  MovingPlatform,
  PhasePlatformEntry,
  PhaseSpikeEntry,
  PressurePlateEntry,
  SuperposedPlatformEntry,
  SuperposedSpikeEntry
} from './systems/types';

export type { Gate, PressurePlate } from './systems/types';
export { resolveContextualQuantumAction } from '../mechanics/contextualQuantumAction';

export default class GameScene extends Phaser.Scene implements GameSceneContext {
  public levelData!: LevelData;
  public portalSprite!: Phaser.Physics.Arcade.Sprite;
  public heroes: Hero[] = [];
  public heroGroup!: Phaser.Physics.Arcade.Group;
  public platforms!: Phaser.Physics.Arcade.StaticGroup;
  public gatesGroup!: Phaser.Physics.Arcade.StaticGroup;
  public gatesMap: Map<string, GateEntry> = new Map();
  public pressurePlatesList: PressurePlateEntry[] = [];
  public movingPlatformsGroup!: Phaser.Physics.Arcade.Group;
  public sceneBounds!: Phaser.Physics.Arcade.StaticGroup;
  public spikes!: Phaser.Physics.Arcade.StaticGroup;
  public particles!: Phaser.Physics.Arcade.Group;
  public ghostHero: GhostHero | null = null;
  public isEntangled = false;
  public betaHero: Hero | null = null;
  public betaPortalSprite: Phaser.Physics.Arcade.Sprite | null = null;

  public hasAnyGhost = false;
  public authorTrajectory?: string;
  public personalTrajectory?: string;

  public isPauliActive = false;
  public isTimeDilationActive = false;
  public timeDilationUntil = 0;
  public currentPhase: PlatformPhase = 'cyan';
  public hasPhasePlatforms = false;
  public hudContainer: Phaser.GameObjects.Container | null = null;

  public phasePlatforms: PhasePlatformEntry[] = [];
  public phaseSpikes: PhaseSpikeEntry[] = [];
  public maquettePlatforms: MaquettePlatformVisual[] = [];
  public decayPlatforms: DecayPlatformEntry[] = [];
  public collapseTopSpikes: Phaser.GameObjects.Rectangle | null = null;
  public collapseBottomSpikes: Phaser.GameObjects.Rectangle | null = null;
  public collapseConfig?: CollapseConfig;
  public collapseGfx: Phaser.GameObjects.Graphics | null = null;
  public pauliGraphics: Phaser.GameObjects.Graphics | null = null;
  public spikeGfx: Phaser.GameObjects.Graphics | null = null;
  public spikePlinthImages: Phaser.GameObjects.Image[] = [];
  public portalGraphics: Phaser.GameObjects.Graphics | null = null;
  public worldPlatformsZ2Graphics: Phaser.GameObjects.Graphics | null = null;
  public z2CavityParallaxGraphics: Phaser.GameObjects.Graphics | null = null;
  public worldPlatformsZ3Graphics: Phaser.GameObjects.Graphics | null = null;
  public matterGraphics: Phaser.GameObjects.Graphics | null = null;
  public arenaBackdrop:
    | Phaser.GameObjects.Image
    | Phaser.GameObjects.Graphics
    | Phaser.GameObjects.Rectangle
    | null = null;
  public viewportAoOverlay: Phaser.GameObjects.Image | null = null;
  public viewportFrameGraphics: Phaser.GameObjects.Graphics | null = null;
  public betaPipFrameGraphics: Phaser.GameObjects.Graphics | null = null;
  public heroRenderer: HeroRenderer | null = null;
  public unsubJump: (() => void) | null = null;
  public unsubHudStore: (() => void) | null = null;

  public entanglementGraphics: Phaser.GameObjects.Graphics | null = null;
  public alphaEnteredPortal = false;
  public betaEnteredPortal = false;
  public ghostRecorder: GhostRecorder = new GhostRecorder();
  public ghostFrames: GhostFrame[] = [];
  public swarmBuffer: SessionSwarmBuffer = new SessionSwarmBuffer();
  public swarmGhosts: GhostHero[] = [];
  public swarmPlaybackActive = false;
  public swarmPlaybackElapsedMs = 0;
  public swarmPlaybackSpeed = 2;
  public swarmPlaybackMaxMs = 0;
  public jumpCount = 0;
  public switchCount = 0;
  public splitDeltaText: Phaser.GameObjects.Text | null = null;
  public duelBadgeText: Phaser.GameObjects.Text | null = null;
  public ghostButton: Phaser.GameObjects.Text | null = null;
  public movingPlatforms: MovingPlatform[] = [];
  public molecules: MoleculeParticle[] = [];
  public ambientMotionLayer: AmbientMotionLayer | null = null;
  public bohrBackground: BohrBackgroundRenderer | null = null;
  public muralObjects: Phaser.GameObjects.GameObject[] = [];
  public discoveryBoxObjects: Phaser.GameObjects.GameObject[] = [];
  public cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  public wasd: { [key: string]: Phaser.Input.Keyboard.Key } | null = null;
  public touchController: MobileTouchController = new MobileTouchController();
  public horizonSightlines: HorizonSightlines = new HorizonSightlines();
  public spectroscopeSystem: SpectroscopeSystem = new SpectroscopeSystem();
  public wallFrescoRenderer: WallFrescoRenderer = new WallFrescoRenderer();
  public uiPointerConsumed = false;
  public thumbRibbonGraphics: Phaser.GameObjects.Graphics | null = null;
  public diveTrailGraphics: Phaser.GameObjects.Graphics | null = null;
  public focusArcGraphics: Phaser.GameObjects.Graphics | null = null;
  public focusBulletTimeUntil = 0;
  public edgePips: EdgePip[] = [];
  public startTime = 0;
  public dilatedElapsedMs = 0;
  public timerStarted = false;
  public timerText!: Phaser.GameObjects.Text;
  public hudBarGraphics: Phaser.GameObjects.Graphics | null = null;
  public spectralBarsGraphics: Phaser.GameObjects.Graphics | null = null;
  public pauseButtonBg: Phaser.GameObjects.Rectangle | null = null;
  public pauseButtonLabel: Phaser.GameObjects.Text | null = null;
  public pauseButtonZone: Phaser.GameObjects.Zone | null = null;
  public levelIdentifierText: Phaser.GameObjects.Text | null = null;
  // objectiveIconsText removed (HUD rendered in React)
  public towerProgressGraphics: Phaser.GameObjects.Graphics | null = null;
  public thumbRestartBg: Phaser.GameObjects.Rectangle | null = null;
  public thumbRestartLabel: Phaser.GameObjects.Text | null = null;
  public thumbRestartZone: Phaser.GameObjects.Zone | null = null;
  public quantumActionBtnBg: Phaser.GameObjects.Rectangle | null = null;
  public quantumActionBtnLabel: Phaser.GameObjects.Text | null = null;
  public quantumActionBtnZone: Phaser.GameObjects.Zone | null = null;
  public timeLoopIndicatorText: Phaser.GameObjects.Text | null = null;
  public superposedPlatforms: SuperposedPlatformEntry[] = [];
  public superposedSpikes: SuperposedSpikeEntry[] = [];
  public wavefunctionGraphics: Phaser.GameObjects.Graphics | null = null;
  public observerBeamGraphics: Phaser.GameObjects.Graphics | null = null;
  public activeObserverFlash: ActiveObserverFlash | null = null;
  public betaPipCamera: Phaser.Cameras.Scene2D.Camera | null = null;
  public betaPipLabel: Phaser.GameObjects.Text | null = null;
  public lastTimerString = '';
  public lastTimerColor = '';
  public lastSplitString = '';
  public lastSplitColor = '';
  public lastSplitUpdateMs = 0;
  public lastPhaseShiftMs = 0;
  public phaseIndicatorText: Phaser.GameObjects.Text | null = null;
  public dilationIndicatorText: Phaser.GameObjects.Text | null = null;
  public readonly coherenceSystem: CoherenceSystem = new CoherenceSystem();
  public coherenceBarGraphics: Phaser.GameObjects.Graphics | null = null;
  public coherenceTierText: Phaser.GameObjects.Text | null = null;
  public lastCoherenceValue = -1;
  public lastCoherenceTier: CoherenceTier = 'x1';
  public isPaused = false;
  public pauseStartedAtMs = 0;
  public pauseModalOverlay: Phaser.GameObjects.Container | null = null;
  public discoveryBoxDismissed = false;
  public isLevelCompleted = false;
  public isRespawning = false;
  public isTransitioningLevel = false;
  public canAdvanceLevel = false;
  public nextLevelNumberPending: number | null = null;
  public lastShownLevelId: string | null = null;
  public deathEchoes: Array<Phaser.GameObjects.Sprite | Phaser.GameObjects.Graphics> = [];
  public levelCompleteOverlay: Phaser.GameObjects.Container | null = null;
  public quantumEffects: QuantumEffectsManager | null = null;
  public crackedPlatforms: Phaser.GameObjects.Rectangle[] = [];
  public hookedTetherPylon: TetherPylon | null = null;
  public tetherPylonGraphics: Phaser.GameObjects.Graphics | null = null;
  public screenWrapGraphics: Phaser.GameObjects.Graphics | null = null;
  public screenWrapGhosts: Phaser.GameObjects.Sprite[] = [];
  // fusionHaloGraphics removed (rendered by HeroRenderer)
  public liquidPlatforms: LiquidPlatformEntry[] = [];
  public gasPlatforms: Phaser.GameObjects.Rectangle[] = [];
  public wormholeGraphics: Phaser.GameObjects.Graphics | null = null;
  public broglieCrystals: BroglieCrystal[] = [];
  public levelDecorGraphics: Phaser.GameObjects.Graphics[] = [];
  public hasCondenseAbility = false;
  public activeCheckpoint: QuantumCheckpoint | null = null;
  public activeCheckpointIndex = -1;
  public lastCheckpointTimeMs = 0;
  public checkpointGraphics: Phaser.GameObjects.Graphics | null = null;
  public alphaArrivalTimeMs: number | null = null;
  public betaArrivalTimeMs: number | null = null;
  public ephemeralPlatforms: Phaser.GameObjects.Rectangle[] = [];
  public entanglementRevealed = false;
  public constellationGraphics: Phaser.GameObjects.Graphics | null = null;
  public periodicTableGraphics: Phaser.GameObjects.Graphics | null = null;
  public previousCompletedLevelId: number | null = null;
  public acceleratorMode = false;
  public acceleratorModifiers: AggregatedMutationModifiers = DEFAULT_MUTATION_MODIFIERS;
  public acceleratorShieldCharges = 0;
  public acceleratorTunnelTimerMs = 0;
  public acceleratorReflexCooldownUntil = 0;
  public acceleratorReflexDilationUntil = 0;

  public readonly dioramaDepth: DioramaDepthController = new DioramaDepthController();
  public readonly deviceTilt: DeviceTiltController = deviceTiltController;
  public surfaceMemory: SurfaceMemoryController | null = null;
  public readonly diegeticGestureGuide: DiegeticGestureGuide = new DiegeticGestureGuide();
  private readonly tensionStateScratch = { tetherTension: 0, portalProximity: 0 };
  public readonly levelBuilder: LevelBuilder;
  public readonly hudController: HudController;
  public readonly ghostController: GhostController;
  public readonly quantumSystems: QuantumSystems;
  public readonly cameraDirector: CameraDirector;
  public readonly respawnTransitionController: RespawnTransitionController;
  public readonly timeLoopSystem: TimeLoopSystem;
  public readonly juiceController: JuiceController;
  public readonly zeroButtonMechanicsController: ZeroButtonMechanicsController;
  public readonly challengeTracker: QuantumChallengeTracker;
  private wasFocusedGrounded = true;
  private lastFocusedVy = 0;
  private unsubChallengeJump: (() => void) | null = null;
  private unsubParticleCollect: (() => void) | null = null;
  private unsubSurfaceDive: (() => void) | null = null;
  private unsubSurfacePlasma: (() => void) | null = null;
  private tierUpPulseUntilMs = 0;
  private lastKnownCoherenceTier: CoherenceTier = 'x1';
  private readonly nearMissTracker = new NearMissTracker();
  private readonly nearMissHazardsScratch: NearMissHazardRect[] = [];
  private readonly nearMissResultScratch: NearMissResult = {
    hazardId: '',
    distPx: 0,
    extreme: false,
    dirX: 0,
    dirY: -1,
    sparkX: 0,
    sparkY: 0
  };
  private nearMissHitStopUntilMs = 0;
  public quantumSecondaryBtnBg: Phaser.GameObjects.Rectangle | null = null;
  public quantumSecondaryBtnLabel: Phaser.GameObjects.Text | null = null;
  public quantumSecondaryBtnZone: Phaser.GameObjects.Zone | null = null;
  private lastLightAzimuthDeg = 315;
  private hitStopPausedPhysics = false;

  public propagateBlockImpactWave(
    originX: number,
    originY: number,
    timeMs: number,
    amplitudePx = 1.6
  ): void {
    this.quantumSystems.propagateBlockImpactWave(originX, originY, timeMs, amplitudePx);
  }

  constructor() {
    super('Game');
    this.levelBuilder = new LevelBuilder(this);
    this.hudController = new HudController(this);
    this.ghostController = new GhostController(this);
    this.quantumSystems = new QuantumSystems(this);
    this.cameraDirector = new CameraDirector(this, this.hudController);
    this.respawnTransitionController = new RespawnTransitionController(this);
    this.timeLoopSystem = new TimeLoopSystem(this);
    this.juiceController = new JuiceController(this);
    this.zeroButtonMechanicsController = new ZeroButtonMechanicsController(this);
    this.challengeTracker = new QuantumChallengeTracker();
  }

  init(): void {
    this.isPaused = false;
    this.pauseStartedAtMs = 0;
    this.discoveryBoxDismissed = false;
    this.lastPhaseShiftMs = 0;
    this.isLevelCompleted = false;
    this.isRespawning = false;
    this.isTransitioningLevel = false;
    this.canAdvanceLevel = false;
    this.nextLevelNumberPending = null;
    this.ephemeralPlatforms = [];
    this.entanglementRevealed = false;
    this.coherenceSystem.reset(false);
    this.lastCoherenceValue = -1;
    this.lastCoherenceTier = 'x1';
    this.touchController.reset();
    this.uiPointerConsumed = false;
    this.ghostRecorder.reset();
    this.swarmBuffer.clear();
    this.swarmGhosts = [];
    this.swarmPlaybackActive = false;
    this.swarmPlaybackElapsedMs = 0;
    this.jumpCount = 0;
    this.switchCount = 0;
    this.startTime = 0;
    this.dilatedElapsedMs = 0;
    this.lastCheckpointTimeMs = 0;
    this.timerStarted = false;
    this.hitStopPausedPhysics = false;

    const store = useGameStore.getState();

    if (!store.sharedLevel && typeof window !== 'undefined') {
      const chronoMatch = /\/game\/chrono\/([^/?#]+)/i.exec(window.location.pathname);
      if (chronoMatch) {
        const entry = getChronoLoopLevelById(chronoMatch[1]);
        if (entry) {
          store.setSharedLevel(entry.levelData);
        }
      }
      const schrodingerMatch = /\/game\/schrodinger\/([^/?#]+)/i.exec(window.location.pathname);
      if (schrodingerMatch) {
        const entry = getSchrodingerLevelById(schrodingerMatch[1]);
        if (entry) {
          store.setSharedLevel(entry.levelData);
        }
      }
    }

    if (store.sharedLevel) {
      this.levelData = store.sharedLevel;
      this.acceleratorMode = /^accelerator-/i.test(String(this.levelData.id ?? ''));
      if (!this.acceleratorMode) {
        this.acceleratorModifiers = DEFAULT_MUTATION_MODIFIERS;
      }
      return;
    }

    this.acceleratorMode = false;
    this.acceleratorModifiers = DEFAULT_MUTATION_MODIFIERS;

    const currentLevel = store.currentLevel || 1;
    const selected = this.resolveLevelData(currentLevel);
    this.levelData = selected || (getCachedLevel(1) as LevelData);
    if (!selected) {
      store.updateCurrentLevel(1);
    }
    preloadLevel(currentLevel + 1);
  }

  public resolveLevelData(levelNumber: number): LevelData | undefined {
    return getCachedLevel(`level${levelNumber}`);
  }

  create(): void {
    if (this.input?.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys({
        W: Phaser.Input.Keyboard.KeyCodes.W,
        A: Phaser.Input.Keyboard.KeyCodes.A,
        S: Phaser.Input.Keyboard.KeyCodes.S,
        D: Phaser.Input.Keyboard.KeyCodes.D
      }) as { [key: string]: Phaser.Input.Keyboard.Key };

      const tabKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
      tabKey.on('down', (_key: Phaser.Input.Keyboard.Key, event?: KeyboardEvent) => {
        event?.preventDefault?.();
        if (this.isPaused) return;
        if (!this.tryInFlightFission()) {
          this.cycleFocusNext();
        }
      });

      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E).on('down', () => {
        if (this.isPaused) return;
        this.triggerQuantumAction();
      });
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT).on('down', () => {
        if (this.isPaused) return;
        this.triggerQuantumAction();
      });
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE).on('down', () => {
        if (this.isPaused) return;
        this.switchFocusByIndex(0);
      });
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO).on('down', () => {
        if (this.isPaused) return;
        this.switchFocusByIndex(1);
      });
      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE).on('down', () => {
        if (this.isPaused) return;
        this.switchFocusByIndex(2);
      });

      if (Phaser.Input.Keyboard.KeyCodes.ESC !== undefined) {
        this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on('down', () => {
          if (!this.isLevelCompleted && !this.isTransitioningLevel) {
            this.togglePause();
          }
        });
      }

      this.input.keyboard
        .addKey(Phaser.Input.Keyboard.KeyCodes.R)
        .on('down', (_key: Phaser.Input.Keyboard.Key, event?: KeyboardEvent) => {
          if (this.isPaused) return;
          if (!this.isLevelCompleted && !this.isTransitioningLevel) {
            if (this.timeLoopSystem.isActive() && !event?.shiftKey) {
              this.triggerTimeLoopRewind();
            } else {
              this.quickRespawn(undefined, { fullRestart: true });
            }
          }
        });

      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', () => {
        if (this.isLevelCompleted && this.canAdvanceLevel) {
          this.advanceToNextLevel();
        }
      });

      this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on('down', () => {
        if (this.isLevelCompleted && this.canAdvanceLevel) {
          this.advanceToNextLevel();
        }
      });
    }

    this.setupPointerControls();

    this.events.on('hero-clicked', (clickedHero: Hero) => {
      this.uiPointerConsumed = true;
      if (!this.isPaused) {
        this.switchFocusTo(clickedHero);
      }
    });

    soundManager.init();
    hapticFeedback.init();
    this.juiceController.attach(this);
    this.horizonSightlines.attach(this);
    this.coherenceSystem.attach();
    this.spectroscopeSystem.attach(() => this.time?.now ?? Date.now());
    beatPulseTracker.attach();
    this.unsubChallengeJump?.();
    this.unsubChallengeJump = gameEvents.on('hero:jump', () => {
      this.challengeTracker.recordJump();
    });
    this.unsubParticleCollect?.();
    this.unsubParticleCollect = gameEvents.on('particle:collect', () => {
      this.hudController.triggerSpectralWave(this.time?.now ?? 0);
    });

    this.surfaceMemory?.destroy();
    this.surfaceMemory = new SurfaceMemoryController(this);
    this.unsubSurfaceDive?.();
    this.unsubSurfaceDive = gameEvents.on('hero:dive', (payload) => {
      const h = this.heroes.find((hero) => hero.isFocused && hero.active) || this.heroes[0];
      const ox = payload?.x ?? h?.x ?? 0;
      const oy = payload?.y ?? h?.y ?? 0;
      this.propagateBlockImpactWave(ox, oy, this.time?.now ?? 0, 1.85);
    });
    this.unsubSurfacePlasma?.();
    this.unsubSurfacePlasma = gameEvents.on('platform:plasma_bounce', (payload) => {
      const x = payload?.x;
      const y = payload?.y;
      if (typeof x === 'number' && typeof y === 'number') {
        this.surfaceMemory?.addScorchMark(x, y + 12, this.time?.now ?? 0, 18, false);
      }
    });

    this.scale?.on?.('resize', this.handleResize, this);
    this.deviceTilt.setEnabled(useGameStore.getState().tiltEnabled ?? true);
    this.deviceTilt.start();

    const cleanupScene = () => {
      this.scale?.off?.('resize', this.handleResize, this);
      this.deviceTilt.dispose();
      this.coherenceSystem.detach();
      this.spectroscopeSystem.detach();
      beatPulseTracker.destroy();
      this.unsubChallengeJump?.();
      this.unsubChallengeJump = null;
      this.unsubParticleCollect?.();
      this.unsubParticleCollect = null;
      this.unsubSurfaceDive?.();
      this.unsubSurfaceDive = null;
      this.unsubSurfacePlasma?.();
      this.unsubSurfacePlasma = null;
      this.surfaceMemory?.destroy();
      this.surfaceMemory = null;
      this.diegeticGestureGuide.destroy();
      this.wallFrescoRenderer.destroy();
      this.horizonSightlines.destroy();
      this.juiceController.destroy();
      this.hitStopPausedPhysics = false;
      this.zeroButtonMechanicsController.destroy();
      soundManager.setWallSlideActive(false);
      soundManager.setSubmerged(false);
      soundManager.setTensionState({ tetherTension: 0, portalProximity: 0 });
      soundManager.setPaused(false);
      soundManager.stopBgm();
      this.clearLevelObjects();
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanupScene);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanupScene);

    this.buildLevel();
  }

  private getPointerWorldCoords(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    const cam = this.cameras?.main;
    if (cam?.getWorldPoint) {
      const wp = cam.getWorldPoint(pointer.x, pointer.y);
      return { x: wp.x, y: wp.y };
    }
    return { x: pointer.x, y: pointer.y };
  }

  private setupPointerControls(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.uiPointerConsumed) {
        this.uiPointerConsumed = false;
        return;
      }
      if (this.isPaused) {
        return;
      }
      if (this.isLevelCompleted) {
        if (this.canAdvanceLevel && !useGameStore.getState().activeDuel) {
          this.advanceToNextLevel();
        }
        return;
      }
      const renderDpr = Number(this.registry?.get?.('renderDpr')) || 1;
      if (pointer.y <= HUD_TOP_BAR_HEIGHT * renderDpr) return;

      const worldPt = this.getPointerWorldCoords(pointer);
      if (this.quantumSystems.hasSuperposedObjectAtPoint(worldPt.x, worldPt.y)) {
        this.triggerActiveObservation(worldPt);
      }

      if (
        this.touchController.isPointerDown &&
        this.touchController.activePointerId !== null &&
        this.touchController.activePointerId !== pointer.id
      ) {
        this.triggerQuantumAction();
        return;
      }

      const { doubleTap } = this.touchController.onPointerDown(
        pointer.x / renderDpr,
        pointer.y / renderDpr,
        this.time.now,
        pointer.id
      );
      if (doubleTap) {
        this.triggerQuantumAction();
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (
        this.isPaused ||
        !this.touchController.isPointerDown ||
        (this.touchController.activePointerId !== null &&
          this.touchController.activePointerId !== pointer.id)
      ) {
        return;
      }
      const renderDpr = Number(this.registry?.get?.('renderDpr')) || 1;
      const focused = this.heroes.find((h) => h.isFocused) || this.heroes[0];
      const touchingGround = focused?.body
        ? focused.upsideDown === 1
          ? focused.body.touching.down || focused.body.blocked.down
          : focused.body.touching.up || focused.body.blocked.up
        : false;
      this.touchController.onPointerMove(
        pointer.x / renderDpr,
        pointer.y / renderDpr,
        this.time.now,
        touchingGround,
        pointer.id,
        focused?.upsideDown ?? 1,
        useGameStore.getState().invertTouchAntiGravity ?? true
      );
    });

    const handlePointerEnd = (pointer: Phaser.Input.Pointer) => {
      if (
        this.touchController.activePointerId === null ||
        this.touchController.activePointerId === pointer.id
      ) {
        this.touchController.onPointerUp(pointer.id, this.time.now);
      }
    };
    this.input.on('pointerup', handlePointerEnd);
    this.input.on('pointercancel', handlePointerEnd);
    this.input.on('pointerupoutside', handlePointerEnd);
  }

  public handleDeckPointerDown(logicalX: number, logicalY: number, pointerId: number): void {
    if (this.isPaused || this.isLevelCompleted) return;
    if (
      this.touchController.isPointerDown &&
      this.touchController.activePointerId !== null &&
      this.touchController.activePointerId !== pointerId
    ) {
      this.triggerQuantumAction();
      return;
    }
    const { doubleTap } = this.touchController.onPointerDown(
      logicalX,
      logicalY,
      this.time?.now ?? 0,
      pointerId
    );
    if (doubleTap) {
      this.triggerQuantumAction();
    }
  }

  public handleDeckPointerMove(logicalX: number, logicalY: number, pointerId: number): void {
    if (
      this.isPaused ||
      this.isLevelCompleted ||
      !this.touchController.isPointerDown ||
      (this.touchController.activePointerId !== null &&
        this.touchController.activePointerId !== pointerId)
    ) {
      return;
    }
    const focused = this.heroes.find((h) => h.isFocused) || this.heroes[0];
    const touchingGround = focused?.body
      ? focused.upsideDown === 1
        ? focused.body.touching.down || focused.body.blocked.down
        : focused.body.touching.up || focused.body.blocked.up
      : false;
    this.touchController.onPointerMove(
      logicalX,
      logicalY,
      this.time?.now ?? 0,
      touchingGround,
      pointerId,
      focused?.upsideDown ?? 1,
      useGameStore.getState().invertTouchAntiGravity ?? true
    );
  }

  public handleDeckPointerUp(pointerId: number): void {
    if (
      this.touchController.activePointerId === null ||
      this.touchController.activePointerId === pointerId
    ) {
      this.touchController.onPointerUp(pointerId, this.time?.now ?? 0);
    }
  }

  public handleDeckDirectControls(controls: Partial<TouchInputState>): void {
    if (this.isPaused || this.isLevelCompleted) return;
    this.touchController.setDirectControls(controls);
  }

  // --- LevelBuilder delegations ---
  public buildLevel(): void {
    this.coherenceSystem.reset(true);
    this.challengeTracker.reset();
    this.juiceController.reset();
    this.surfaceMemory?.reset();
    this.nearMissTracker.reset();
    this.nearMissHitStopUntilMs = 0;
    this.dioramaDepth.reset();
    beatPulseTracker.reset();
    this.lastKnownCoherenceTier = 'x1';
    this.tierUpPulseUntilMs = 0;
    this.wasFocusedGrounded = true;
    this.lastFocusedVy = 0;
    this.levelBuilder.buildLevel();
    const specZ = Number.parseInt(String(this.levelData?.id ?? '1'), 10);
    this.spectroscopeSystem.reset(Number.isFinite(specZ) && specZ >= 1 ? specZ : 1);
    this.zeroButtonMechanicsController.setup(this.levelData);
    if (this.levelData) {
      this.diegeticGestureGuide.attach(this, this.levelData);
      this.wallFrescoRenderer.attach(this, this.levelData);
    }
    const storeState = useGameStore.getState();
    const origin = storeState.transitionOrigin;
    if (origin) {
      storeState.setTransitionOrigin(null);
      const cam = this.cameras?.main;
      const sx = origin.nx * (cam?.width ?? 800);
      const sy = origin.ny * (cam?.height ?? 600);
      const spawnX = this.levelData?.player?.position?.x ?? 120;
      const spawnY = this.levelData?.player?.position?.y ?? 580;
      this.respawnTransitionController.playIrisRing('open', spawnX, spawnY, { sx, sy });
    }
  }
  public spawnHeroes(): void {
    this.levelBuilder.spawnHeroes();
  }
  public clearLevelObjects(): void {
    this.diegeticGestureGuide.destroy();
    this.levelBuilder.clearLevelObjects();
  }
  public renderSafeDiscoveryBox(): void {
    this.levelBuilder.renderSafeDiscoveryBox();
  }
  public dismissDiscoveryBox(): void {
    this.levelBuilder.dismissDiscoveryBox();
  }

  // --- HudController delegations ---
  public setPaused(paused: boolean): void {
    this.hudController.setPaused(paused);
  }
  public togglePause(): void {
    this.hudController.togglePause();
  }
  public createHUD(): void {
    this.hudController.createHUD();
  }
  public drawHudBar(camW: number): void {
    this.hudController.drawHudBar(camW);
  }
  public updateEdgePips(): void {
    this.hudController.updateEdgePips();
  }
  public syncViewportAoParallax(): void {
    const cam = this.cameras?.main;
    if (!cam || cam.zoom <= 0) return;
    const inv = 1 / cam.zoom;
    const offsetX = (cam.width / 2) * (1 - inv);
    const offsetY = (cam.height / 2) * (1 - inv);
    const reduced = isReducedMotionActive(useGameStore.getState().reducedEffects);
    const { px, py } = reduced ? { px: 0, py: 0 } : this.dioramaDepth.getVector();
    const aoOverlay = this.viewportAoOverlay;
    if (aoOverlay && aoOverlay.active !== false) {
      aoOverlay.setScale?.(inv);
      aoOverlay.setPosition?.(offsetX + (-12 - px * 5) * inv, offsetY + (-12 - py * 5) * inv);
    }
    this.bohrBackground?.syncCameraViewport?.(
      cam.width,
      cam.height,
      cam.zoom,
      cam.scrollX ?? 0,
      cam.scrollY ?? 0
    );
  }
  public syncHudTransform(): void {
    this.hudController.syncHudTransform();
    const cam = this.cameras?.main;
    if (!cam || cam.zoom <= 0) return;
    const inv = 1 / cam.zoom;
    const offsetX = (cam.width / 2) * (1 - inv);
    const offsetY = (cam.height / 2) * (1 - inv);
    const backdrop = this.arenaBackdrop as
      | (Phaser.GameObjects.GameObject & {
          scrollFactorX?: number;
          setScale?: (x: number, y?: number) => unknown;
          setPosition?: (x: number, y: number) => unknown;
        })
      | null;
    if (backdrop && backdrop.scrollFactorX === 0) {
      backdrop.setScale?.(inv);
      backdrop.setPosition?.(offsetX, offsetY);
    }
    this.syncViewportAoParallax();
    const frame = this.viewportFrameGraphics;
    if (frame && frame.active !== false) {
      frame.setScale?.(inv);
      frame.setPosition?.(offsetX, offsetY);
    }
  }
  public showLevelTitle(): void {
    this.hudController.showLevelTitle();
  }
  public showRetroToast(message: string): void {
    this.hudController.showRetroToast(message);
  }
  public showLevelCompleteOverlay(
    elapsedMs: number,
    bestMs: number,
    prevBestMs: number,
    nextLevelNumber: number | null,
    medal: IsotopeMedal = 'bronze',
    challengeCleared?: boolean
  ): void {
    this.hudController.showLevelCompleteOverlay(
      elapsedMs,
      bestMs,
      prevBestMs,
      nextLevelNumber,
      medal,
      challengeCleared
    );
  }

  // --- GhostController delegations ---
  public initGhostForLevel(): void {
    this.ghostController.initForLevel();
  }
  public destroySwarmGhosts(): void {
    this.ghostController.destroySwarmGhosts();
  }
  public spawnSwarmGhosts(speed = 1): void {
    this.ghostController.spawnSwarmGhosts(speed);
  }
  public spawnVictorySwarmReplay(): void {
    this.ghostController.spawnVictorySwarmReplay();
  }
  public applyGhostMode(): void {
    this.ghostController.applyGhostMode();
  }

  // --- CameraDirector delegations ---
  public setupInitialCameraFraming(initialHero: Hero): void {
    this.cameraDirector.setupInitialFraming(initialHero);
  }
  public switchFocusTo(targetHero: Hero): void {
    this.challengeTracker.recordSwitchUsed();
    this.cameraDirector.switchFocusTo(targetHero);
  }
  public cycleFocusNext(): void {
    this.challengeTracker.recordSwitchUsed();
    this.cameraDirector.cycleFocusNext();
  }
  public switchFocusByIndex(index: number): void {
    this.challengeTracker.recordSwitchUsed();
    this.cameraDirector.switchFocusByIndex(index);
  }
  public handleResize(gameSize?: { width: number; height: number }): void {
    this.cameraDirector.handleResize(gameSize);
  }
  public destroyBetaPipCamera(): void {
    this.cameraDirector.destroyBetaPipCamera();
  }
  public shakeCamera(duration: number, intensity = 0.01): void {
    this.cameraDirector.shake(duration, intensity);
  }

  // --- RespawnTransitionController delegations ---
  public quickRespawn(
    deathPosition?: { x: number; y: number },
    options?: { fullRestart?: boolean }
  ): void {
    this.coherenceSystem.reset(true);
    this.nearMissTracker.reset();
    this.nearMissHitStopUntilMs = 0;
    this.respawnTransitionController.quickRespawn(deathPosition, options);
  }
  public killHero(hero: Hero): void {
    this.respawnTransitionController.killHero(hero);
  }
  public completeLevel(): void {
    if (this.isLevelCompleted || this.isTransitioningLevel) return;
    const store = useGameStore.getState();
    const completedLevelId = store.sharedLevel ? 0 : Number(this.levelData.id);
    const coherentRun = this.coherenceSystem.isCoherentRun();
    const styleScore = this.coherenceSystem.getStyleScore();

    this.respawnTransitionController.completeLevel();

    if (!Number.isNaN(completedLevelId) && (coherentRun || styleScore > 0)) {
      useGameStore.getState().recordCoherenceResult(completedLevelId, styleScore, coherentRun);
    }
  }
  public advanceToNextLevel(): void {
    this.respawnTransitionController.advanceToNextLevel();
  }
  public rebuildForLevel(nextLevelData: LevelData): void {
    this.respawnTransitionController.rebuildForLevel(nextLevelData);
  }

  // --- QuantumSystems delegations ---
  public handleEntangledPortalArrival(
    hero: Hero,
    portal: Phaser.Physics.Arcade.Sprite,
    isBetaPortal: boolean
  ): void {
    this.quantumSystems.entanglement.handleEntangledPortalArrival(hero, portal, isBetaPortal);
  }
  public updateEntanglementTether(time: number): void {
    this.quantumSystems.entanglement.updateEntanglementTether(time);
  }
  public drawTetherPylons(): void {
    this.quantumSystems.entanglement.drawTetherPylons();
  }
  public collectParticle(hero: Hero, particle: Phaser.Physics.Arcade.Sprite): void {
    this.challengeTracker.recordParticleCollected();
    this.quantumSystems.collectParticle(hero, particle);
  }
  public toggleLevelPhase(): void {
    this.quantumSystems.toggleLevelPhase();
  }
  public applyPhase(phase: PlatformPhase): void {
    this.quantumSystems.applyPhase(phase);
  }
  public triggerTimeLoopRewind(): void {
    this.challengeTracker.recordLoopUsed();
    this.timeLoopSystem.triggerLoopRewind(true);
  }
  public triggerActiveObservation(targetWorldPoint?: { x: number; y: number }): number {
    this.challengeTracker.recordObservationUsed();
    return this.quantumSystems.triggerActiveObservation(targetWorldPoint);
  }

  public getContextualQuantumAction(): ContextualQuantumAction {
    return resolveContextualQuantumAction({
      levelData: this.levelData,
      hasWavefunctionMechanics: this.quantumSystems.hasWavefunctionMechanics(),
      hasCondenseAbility: this.hasCondenseAbility,
      heroes: this.heroes,
      isEntangled: this.isEntangled
    });
  }

  public triggerQuantumAction(actionOverride?: ContextualQuantumAction): ContextualQuantumAction {
    if (this.isLevelCompleted || this.isTransitioningLevel) {
      return 'none';
    }
    const action = actionOverride ?? this.getContextualQuantumAction();
    switch (action) {
      case 'rewind':
        this.triggerTimeLoopRewind();
        break;
      case 'observe':
        this.triggerActiveObservation();
        break;
      case 'condense':
        this.tryCrystallizeBroglieTrail();
        break;
      case 'clone_switch':
        if (!this.tryInFlightFission()) {
          this.cycleFocusNext();
        }
        break;
      case 'none':
        break;
    }
    return action;
  }

  public tryCrystallizeBroglieTrail(): boolean {
    return this.quantumSystems.matterAndFields.tryCrystallizeBroglieTrail();
  }
  public spawnBroglieWallWake(x: number, y: number, durationMs = 2000): void {
    this.quantumSystems.matterAndFields.spawnBroglieWallWake(x, y, durationMs);
  }
  public loadAcceleratorChamber(
    nextLevelData: LevelData,
    modifiers: AggregatedMutationModifiers
  ): void {
    this.acceleratorMode = true;
    this.acceleratorModifiers = modifiers;
    useGameStore.getState().setSharedLevel(nextLevelData);
    this.rebuildForLevel(nextLevelData);
  }
  public tryCloneFusion(nowMs = this.time?.now ?? 0): boolean {
    return this.quantumSystems.tryCloneFusion(nowMs);
  }
  public tryInFlightFission(): boolean {
    return this.quantumSystems.tryInFlightFission();
  }
  public updateScreenWrap(time: number): void {
    this.quantumSystems.updateScreenWrap(time);
  }
  public shatterCrackedPlatform(plat: Phaser.GameObjects.Rectangle): void {
    this.quantumSystems.setPieces.shatterCrackedPlatform(plat);
  }
  public vanishEphemeralPlatform(plat: Phaser.GameObjects.Rectangle): void {
    this.quantumSystems.setPieces.vanishEphemeralPlatform(plat);
  }
  public restoreEphemeralPlatforms(): number {
    return this.quantumSystems.setPieces.restoreEphemeralPlatforms();
  }
  public triggerSynthPlatformImpact(
    hero: Hero,
    plat: Phaser.GameObjects.Rectangle,
    isStatic: boolean
  ): void {
    this.quantumSystems.setPieces.triggerSynthPlatformImpact(hero, plat, isStatic);
  }
  public syncMaquetteVisuals(timeMs = this.time?.now ?? 0): void {
    this.quantumSystems.syncMaquetteVisuals(timeMs);
  }
  public triggerIronCoreCollapse(): void {
    this.quantumSystems.setPieces.triggerIronCoreCollapse();
  }
  public triggerNobleGasCelebration(z: number): void {
    this.quantumSystems.setPieces.triggerNobleGasCelebration(z);
  }
  public triggerSupernovaShockwave(): void {
    this.quantumSystems.setPieces.triggerSupernovaShockwave();
  }
  public renderOganessonConstellation(): void {
    this.quantumSystems.setPieces.renderOganessonConstellation();
  }
  public revealPeriodicTableSilhouette(): void {
    this.quantumSystems.setPieces.revealPeriodicTableSilhouette();
  }

  private static readonly TIER_RANK: Record<CoherenceTier, number> = {
    x1: 0,
    x2: 1,
    x3: 2,
    HYPER: 3
  };
  private readonly heroRenderOptionsScratch: Parameters<HeroRenderer['render']>[2] = {
    skin: 'nucleus',
    reducedEffects: false,
    activePhase: 'cyan',
    hasPhasePlatforms: false,
    phaseShiftAtMs: 0,
    isPauliActive: false,
    isTimeDilationActive: false,
    timeDilationRemainingRatio: 0,
    coherence: 0,
    coherenceTier: 'x1',
    dioramaPx: 0,
    dioramaPy: 0,
    beatEnvelope: 0,
    ambientBreath: 0,
    isMuted: false,
    tierUpPulse: 0,
    portalX: undefined,
    portalY: undefined,
    resolveProximity: (hero) =>
      computeHeroProximityEffects(
        hero,
        this.maquettePlatforms,
        this.levelData?.directionalBumpers ?? []
      )
  };
  private readonly zeroButtonCallbacksScratch = {
    onKillHero: (hero: Hero) => this.killHero(hero),
    onBumperHit: (hero: Hero, bumper: { x: number; y: number }, vx: number, vy: number) => {
      hero.triggerLaunchStretch?.(vx, vy);
      this.coherenceSystem.addCoherence(15);
      gameEvents.emit('bumper:hit', { x: bumper.x, y: bumper.y, vx, vy });
    }
  };

  private renderHeroSkin(time: number): void {
    const storeState = useGameStore.getState();
    const reduced = isReducedMotionActive(storeState.reducedEffects);
    const isMuted = Boolean(storeState.isMuted);
    const dilationRemainingMs = this.isTimeDilationActive
      ? Math.max(0, this.timeDilationUntil - time)
      : 0;
    const dilationRatio = this.isTimeDilationActive
      ? Math.min(1, dilationRemainingMs / Math.max(1, PHYSICS.TIME_DILATION_DURATION_MS))
      : 0;
    const dioramaVec = reduced ? null : this.dioramaDepth.getVector();
    const tierUpPulse =
      !reduced && this.tierUpPulseUntilMs > time
        ? Math.max(0, Math.min(1, (this.tierUpPulseUntilMs - time) / 320))
        : 0;

    const opts = this.heroRenderOptionsScratch;
    opts.skin = storeState.heroSkin ?? 'nucleus';
    opts.reducedEffects = reduced;
    opts.activePhase = this.currentPhase;
    opts.hasPhasePlatforms = this.hasPhasePlatforms;
    opts.phaseShiftAtMs = this.lastPhaseShiftMs;
    opts.isPauliActive = this.isPauliActive;
    opts.isTimeDilationActive = this.isTimeDilationActive;
    opts.timeDilationRemainingRatio = dilationRatio;
    opts.coherence = this.coherenceSystem.getValue();
    opts.coherenceTier = this.coherenceSystem.getTier();
    opts.dioramaPx = dioramaVec ? dioramaVec.px : 0;
    opts.dioramaPy = dioramaVec ? dioramaVec.py : 0;
    opts.lightAzimuthDeg = this.lastLightAzimuthDeg;
    opts.beatEnvelope = reduced || isMuted ? 0 : beatPulseTracker.getBeatEnvelope();
    opts.ambientBreath = beatPulseTracker.getAmbientBreath();
    opts.isMuted = isMuted;
    opts.tierUpPulse = tierUpPulse;
    opts.portalX = this.portalSprite?.x;
    opts.portalY = this.portalSprite?.y;
    opts.isDilationFocus =
      this.isTimeDilationActive ||
      time < this.focusBulletTimeUntil ||
      time < this.acceleratorReflexDilationUntil;

    let gazeX: number | undefined;
    let gazeY: number | undefined;
    const focused = this.heroes.find((h) => h.isFocused && h.active) || this.heroes[0];
    if (focused?.active) {
      let bestDangerDist = 90;
      for (let i = 0; i < this.nearMissHazardsScratch.length; i++) {
        const hz = this.nearMissHazardsScratch[i];
        if (!hz || hz.active === false) continue;
        const d = Math.hypot(hz.x - focused.x, hz.y - focused.y);
        if (d < bestDangerDist) {
          bestDangerDist = d;
          gazeX = hz.x;
          gazeY = hz.y;
        }
      }
      if (
        gazeX === undefined &&
        this.isEntangled &&
        this.betaHero?.active &&
        this.betaHero !== focused
      ) {
        const dBeta = Math.hypot(this.betaHero.x - focused.x, this.betaHero.y - focused.y);
        if (dBeta < 260) {
          gazeX = this.betaHero.x;
          gazeY = this.betaHero.y;
        }
      }
      if (gazeX === undefined && this.particles) {
        const pChildren = (
          this.particles as unknown as {
            getChildren?: () => Array<{ active?: boolean; x: number; y: number }>;
          }
        ).getChildren?.();
        if (pChildren) {
          let bestPartDist = 110;
          for (let i = 0; i < pChildren.length; i++) {
            const pt = pChildren[i];
            if (!pt?.active) continue;
            const d = Math.hypot(pt.x - focused.x, pt.y - focused.y);
            if (d < bestPartDist) {
              bestPartDist = d;
              gazeX = pt.x;
              gazeY = pt.y;
            }
          }
        }
      }
    }
    opts.gazeTargetX = gazeX;
    opts.gazeTargetY = gazeY;

    this.heroRenderer?.render(time, this.heroes, opts);
  }

  update(time: number, delta: number): void {
    if (this.isPaused) {
      return;
    }

    const storeState = useGameStore.getState();
    const isReducedMotion = isReducedMotionActive(storeState.reducedEffects);
    const isMuted = Boolean(storeState.isMuted);
    beatPulseTracker.update(time, delta, {
      isMuted,
      isBgmPlaying: soundManager.getIsBgmPlaying(),
      reducedEffects: isReducedMotion,
      syncCssVars: true
    });

    if (this.juiceController.update(delta)) {
      if (!this.hitStopPausedPhysics) {
        this.physics?.world?.pause?.();
        this.hitStopPausedPhysics = true;
      }
      this.renderHeroSkin(time);
      return;
    }
    if (this.hitStopPausedPhysics) {
      this.hitStopPausedPhysics = false;
      if (!this.isPaused && !this.isRespawning && !this.isLevelCompleted) {
        this.physics?.world?.resume?.();
      }
    }

    if (this.isLevelCompleted || this.isTransitioningLevel || this.isRespawning) {
      this.ghostController.updateSwarmVictoryPlayback(delta);
      this.quantumEffects?.update(
        time,
        delta,
        this.heroes,
        this.portalSprite,
        this.isTimeDilationActive,
        this.coherenceSystem.getValue()
      );
      this.syncViewportAoParallax();
      this.renderHeroSkin(time);
      return;
    }

    if (!this.timerStarted) {
      this.startTime = time;
      this.dilatedElapsedMs = 0;
      this.timerStarted = true;
      this.ghostHero?.updateReplay(0);
    }

    if (this.isTimeDilationActive && time >= this.timeDilationUntil) {
      this.isTimeDilationActive = false;
      gameEvents.emit('time:dilation', { active: false, durationMs: 0 });
    }
    const isFocusBulletTime = time < this.focusBulletTimeUntil;
    const isReflexDilation = time < this.acceleratorReflexDilationUntil;
    const reflexScale = isReflexDilation
      ? Math.max(0.2, this.acceleratorModifiers?.reflexDilationScale ?? 0.35)
      : 1.0;
    const timeDilationFactor = isFocusBulletTime
      ? 0.2
      : isReflexDilation
        ? reflexScale
        : this.isTimeDilationActive
          ? 0.25
          : 1.0;
    if (this.physics?.world) {
      this.physics.world.timeScale = isFocusBulletTime
        ? 5.0
        : isReflexDilation
          ? 1 / reflexScale
          : 1.0;
    }

    this.dilatedElapsedMs += delta * timeDilationFactor;
    const elapsedMs = Math.max(0, time - this.startTime);

    const focusedHero = this.heroes.find((h) => h.isFocused && h.active) || this.heroes[0];
    if (focusedHero?.body) {
      if (
        !this.discoveryBoxDismissed &&
        this.discoveryBoxObjects.length > 0 &&
        (Math.abs(focusedHero.body.velocity.x) > 20 ||
          Math.abs(focusedHero.body.velocity.y) > 20 ||
          this.touchController.isPointerDown)
      ) {
        this.dismissDiscoveryBox();
      }
      const isGrounded =
        focusedHero.upsideDown === 1
          ? Boolean(focusedHero.body.touching.down || focusedHero.body.blocked.down)
          : Boolean(focusedHero.body.touching.up || focusedHero.body.blocked.up);
      if (isGrounded && !this.wasFocusedGrounded) {
        this.challengeTracker.recordSolidLanding();
        const impactStrength = Math.min(1, Math.abs(this.lastFocusedVy) / 520);
        const footY = focusedHero.y + 13 * focusedHero.upsideDown;
        if (impactStrength > 0.72) {
          this.propagateBlockImpactWave(
            focusedHero.x,
            footY,
            time,
            1.4 + (impactStrength - 0.72) * 2.2
          );
        }
        if (focusedHero.wetUntilMs > time && !focusedHero.inLiquid && !focusedHero.onCryo) {
          this.surfaceMemory?.addDampPuddle(
            focusedHero.x,
            footY,
            time,
            16 + impactStrength * 10,
            isReducedMotion
          );
        }
      }
      if (isGrounded && focusedHero.onCryo && Math.abs(focusedHero.body.velocity.x) > 35) {
        const footY = focusedHero.y + 13 * focusedHero.upsideDown;
        this.surfaceMemory?.addFrostMark(
          focusedHero.x,
          footY,
          time,
          10 + Math.min(12, Math.abs(focusedHero.body.velocity.x) * 0.025),
          0.56,
          isReducedMotion
        );
      }
      if (focusedHero.wetUntilMs > time && !focusedHero.inLiquid) {
        this.surfaceMemory?.addWetDroplet(
          focusedHero.x + ((time % 14) - 7),
          focusedHero.y + 8 * focusedHero.upsideDown,
          time,
          focusedHero.body.velocity.x * 0.12,
          55 * focusedHero.upsideDown,
          false,
          isReducedMotion
        );
      }
      this.wasFocusedGrounded = isGrounded;
      this.lastFocusedVy = focusedHero.body.velocity.y;
      const coherenceMult = this.acceleratorModifiers?.coherenceGainMultiplier ?? 1;
      this.coherenceSystem.update(delta * coherenceMult, focusedHero.body.velocity.x, isGrounded);
    }

    const currentTier = this.coherenceSystem.getTier();
    if (GameScene.TIER_RANK[currentTier] > GameScene.TIER_RANK[this.lastKnownCoherenceTier]) {
      this.tierUpPulseUntilMs = time + 320;
    }
    this.lastKnownCoherenceTier = currentTier;

    this.hudController.updateTimerAndIndicators();
    this.cameraDirector.updateFraming(delta);
    this.horizonSightlines.update(this, Number(this.registry?.get?.('renderDpr')) || 1);

    const mainCam = this.cameras?.main;
    if (mainCam) {
      const viewW = mainCam.worldView?.width || mainCam.width || 800;
      const viewH = mainCam.worldView?.height || mainCam.height || 600;
      const viewCenterX = mainCam.worldView?.centerX ?? mainCam.scrollX + mainCam.width / 2;
      const viewCenterY = mainCam.worldView?.centerY ?? mainCam.scrollY + mainCam.height / 2;
      const tilt = this.deviceTilt.getTilt(isReducedMotion);
      this.dioramaDepth.update(delta, {
        heroX: focusedHero?.x ?? viewCenterX,
        heroY: focusedHero?.y ?? viewCenterY,
        heroVx: focusedHero?.body?.velocity?.x ?? 0,
        heroVy: focusedHero?.body?.velocity?.y ?? 0,
        viewCenterX,
        viewCenterY,
        viewWidth: viewW,
        viewHeight: viewH,
        scrollX: mainCam.scrollX ?? 0,
        scrollY: mainCam.scrollY ?? 0,
        tiltX: tilt.tiltX,
        tiltY: tilt.tiltY,
        reducedMotion: isReducedMotion
      });
      this.lastLightAzimuthDeg = this.dioramaDepth.getLightAzimuthDeg(
        focusedHero?.body?.velocity?.x ?? 0,
        focusedHero?.body?.velocity?.y ?? 0,
        isReducedMotion
      );
      this.syncViewportAoParallax();
    } else {
      this.lastLightAzimuthDeg = 315;
    }
    this.surfaceMemory?.update(time, delta, isReducedMotion);
    this.wallFrescoRenderer.update(delta);
    if (focusedHero?.active) {
      this.diegeticGestureGuide.update(
        time,
        delta,
        focusedHero.x,
        focusedHero.body?.velocity.x ?? 0
      );
    }

    if (this.quantumSystems.entanglement.updateEntanglementFrame(time)) {
      this.renderHeroSkin(time);
      return;
    }

    const isGhostActive = this.ghostController.updateActiveGhostsAndSplit(time, elapsedMs);
    this.ghostController.updateGhostSurfing(isGhostActive);

    this.quantumEffects?.update(
      time,
      delta,
      this.heroes,
      this.portalSprite,
      this.isTimeDilationActive || isReflexDilation,
      this.coherenceSystem.getValue()
    );
    this.hudController.updateThumbRibbon(time);

    // Keep physics 100% deterministic across Coherence tiers (no hidden speed mutation)
    const flowSpeedBoost = 1.0;

    const wrapAxes = getScreenWrapAxes(this.levelData.screenWrap);
    let slidingHero: Hero | null = null;
    for (let i = this.heroes.length - 1; i >= 0; i--) {
      const hero = this.heroes[i];
      if (hero?.active) {
        hero.coherenceSpeedMultiplier = flowSpeedBoost;
        hero.updateControl(this.cursors, this.wasd, this.touchController.state, delta);
        if (!slidingHero && hero.wallSlideDir !== 0 && hero.body) {
          slidingHero = hero;
        }
        if (
          !wrapAxes.vertical &&
          (hero.y > this.levelData.height + 20 || (hero.upsideDown === -1 && hero.y < -10))
        ) {
          if (isGodMode()) {
            hero.setPosition(
              hero.x,
              hero.upsideDown === -1 ? 48 : Math.max(48, this.levelData.height - 80)
            );
            hero.body?.velocity && (hero.body.velocity.y = 0);
            continue;
          }
          if (this.acceleratorMode) {
            this.killHero(hero);
            return;
          }
          if (hero.isFocused || this.heroes.length <= 1) {
            gameEvents.emit('hero:death', {
              remaining: 0,
              entangledCollapse: this.isEntangled,
              x: hero.x,
              y: hero.y
            });
            this.quickRespawn({ x: hero.x, y: hero.y });
            return;
          }
          this.killHero(hero);
        }
      }
    }
    if (slidingHero?.body) {
      soundManager.setWallSlideActive(
        true,
        Math.min(1, Math.abs(slidingHero.body.velocity.y) / 260),
        soundManager.computePanFromWorldX(slidingHero.x, this.cameras?.main?.width || 800)
      );
    } else {
      soundManager.setWallSlideActive(false);
    }
    soundManager.setSubmerged(Boolean(focusedHero?.active && focusedHero.inLiquid));
    let tetherTension = 0;
    if (this.isEntangled) {
      let alphaHero: Hero | null = null;
      let betaHero: Hero | null = null;
      for (let i = 0; i < this.heroes.length; i++) {
        const h = this.heroes[i];
        if (!h?.active) continue;
        if (h.isBeta) betaHero = h;
        else if (!alphaHero) alphaHero = h;
      }
      if (alphaHero && betaHero) {
        const maxLen = Math.max(1, this.levelData.entanglement?.tetherMaxLength ?? 360);
        tetherTension = Math.min(
          1,
          Math.hypot(betaHero.x - alphaHero.x, betaHero.y - alphaHero.y) / maxLen
        );
      }
    }
    let portalProximity = 0;
    if (focusedHero?.active && this.portalSprite?.active) {
      const dist = Math.hypot(
        this.portalSprite.x - focusedHero.x,
        this.portalSprite.y - focusedHero.y
      );
      if (dist < 170) {
        portalProximity = 1 - dist / 170;
      }
    }
    this.tensionStateScratch.tetherTension = tetherTension;
    this.tensionStateScratch.portalProximity = portalProximity;
    soundManager.setTensionState(this.tensionStateScratch);
    this.touchController.consumeFrameFlags();

    const effectiveBpm =
      soundManager.getCurrentBpm() +
      (this.acceleratorMode ? (this.acceleratorModifiers?.laserBpmBonus ?? 0) : 0);
    this.zeroButtonMechanicsController.update(
      delta * timeDilationFactor,
      this.dilatedElapsedMs,
      effectiveBpm,
      this.heroes,
      this.zeroButtonCallbacksScratch,
      this.lastLightAzimuthDeg
    );

    this.timeLoopSystem.update(time, delta);
    this.quantumSystems.updateWorldMechanics(time, delta, elapsedMs, timeDilationFactor);
    if (
      focusedHero?.active &&
      !focusedHero.enteredPortal &&
      !this.isRespawning &&
      !this.isLevelCompleted
    ) {
      this.updateNearMissCheck(time, focusedHero, isReducedMotion);
    }
    this.renderHeroSkin(time);
    this.cameraDirector.checkEntanglementReveal();
  }

  private pushNearMissHazard(
    count: number,
    id: string,
    x: number,
    y: number,
    width: number,
    height: number
  ): number {
    let slot = this.nearMissHazardsScratch[count];
    if (!slot) {
      slot = { id, x, y, width, height, active: true };
      this.nearMissHazardsScratch[count] = slot;
    } else {
      slot.id = id;
      slot.x = x;
      slot.y = y;
      slot.width = width;
      slot.height = height;
      slot.active = true;
    }
    return count + 1;
  }

  private updateNearMissCheck(time: number, hero: Hero, isReducedMotion: boolean): void {
    let count = 0;

    // 1. Static & phase spikes (only active ones)
    const spikeChildren = (
      this.spikes as unknown as {
        getChildren?: () => Array<{
          active?: boolean;
          visible?: boolean;
          x: number;
          y: number;
          width?: number;
          height?: number;
          body?: { enable?: boolean } | null;
        }>;
      }
    )?.getChildren?.();
    if (spikeChildren) {
      for (let i = 0; i < spikeChildren.length; i++) {
        const sp = spikeChildren[i];
        if (!sp || sp.active === false || sp.visible === false || sp.body?.enable === false) {
          continue;
        }
        count = this.pushNearMissHazard(
          count,
          `spike_${i}`,
          sp.x,
          sp.y,
          sp.width ?? 24,
          sp.height ?? 16
        );
      }
    }

    // 2. Superposed spikes currently collapsed into solid danger
    if (this.superposedSpikes) {
      for (let i = 0; i < this.superposedSpikes.length; i++) {
        const ss = this.superposedSpikes[i];
        if (!ss?.rect?.active || !ss.rect.visible) continue;
        count = this.pushNearMissHazard(
          count,
          `super_spike_${i}`,
          ss.rect.x,
          ss.rect.y,
          ss.rect.width || ss.base.width || 24,
          ss.rect.height || ss.base.height || 16
        );
      }
    }

    // Deactivate tail slots without allocating/resizing array
    for (let i = count; i < this.nearMissHazardsScratch.length; i++) {
      this.nearMissHazardsScratch[i].active = false;
    }

    const res = this.nearMissTracker.evaluate(
      {
        x: hero.x,
        y: hero.y,
        halfW: PHYSICS.HERO_HITBOX_HALF_W,
        halfH: PHYSICS.HERO_HITBOX_HALF_H
      },
      this.nearMissHazardsScratch,
      time,
      this.nearMissResultScratch
    );

    if (res) {
      hero.nearMissUntilMs = time + 180;
      gameEvents.emit('hero:near_miss', {
        hazardId: res.hazardId,
        distPx: res.distPx,
        extreme: res.extreme,
        x: res.sparkX,
        y: res.sparkY,
        dirX: res.dirX,
        dirY: res.dirY
      });
      this.juiceController.spawnNearMissSparks(
        res.sparkX,
        res.sparkY,
        res.dirX,
        res.dirY,
        res.extreme
      );
      if (res.extreme && !isReducedMotion) {
        this.nearMissHitStopUntilMs = time + NEAR_MISS_HITSTOP_MS;
        this.shakeCamera(60, 0.004);
      }
    }

    // 25ms cosmetic-only extreme graze pulse (never alters Arcade Physics or simulation parity)
    if (!isReducedMotion && this.nearMissHitStopUntilMs > time && hero.active) {
      hero.visualScaleX = 1.08;
      hero.visualScaleY = 0.94;
    } else if (hero.visualScaleX === 1.08 && hero.visualScaleY === 0.94) {
      hero.visualScaleX = 1;
      hero.visualScaleY = 1;
    }
  }
}
