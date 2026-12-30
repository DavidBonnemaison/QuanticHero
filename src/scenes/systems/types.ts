import type Phaser from 'phaser';
import type { BohrBackgroundRenderer } from '../../effects/BohrBackgroundRenderer';
import type { QuantumEffectsManager } from '../../effects/QuantumEffectsManager';
import type { MobileTouchController } from '../../input/MobileTouchController';
import type { CoherenceSystem } from '../../mechanics/coherenceSystem';
import type { ContextualQuantumAction } from '../../mechanics/contextualQuantumAction';
import type { QuantumChallengeTracker } from '../../mechanics/quantumChallenges';
import type { DecayPlatformState } from '../../mechanics/quantumMechanics';
import type { SuperpositionRuntimeState } from '../../mechanics/wavefunctionCollapse';
import type { AggregatedMutationModifiers } from '../../roguelite/mutations';
import type { SessionSwarmBuffer } from '../../services/GhostManager';
import type { DeviceTiltController } from '../../tools/DeviceTiltController';
import type { GhostFrame, GhostRecorder } from '../../tools/GhostRecorder';
import type {
  CoherenceTier,
  CollapseConfig,
  IsotopeMedal,
  LevelData,
  MatterState,
  Platform,
  PlatformPhase,
  QuantumCheckpoint,
  SuperpositionConfig,
  TetherPylon
} from '../../types';
import type { GhostHero } from '../GhostHero';
import type Hero from '../Hero';
import type { HeroRenderer } from '../HeroRenderer';
import type { JuiceController } from './JuiceController';
import type { SpikeOrientation, WallKickSides } from './MaquetteRenderer';
import type { SurfaceMemoryController } from './SurfaceMemoryController';
import type { TimeLoopSystem } from './TimeLoopSystem';
import type { ZeroButtonMechanicsController } from './ZeroButtonMechanicsController';

export interface Gate {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PressurePlate {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  targetGateId: string;
  requireLock?: boolean;
  autoSwitchOnTrigger?: boolean;
}

export interface MovingPlatform {
  rect: Phaser.GameObjects.Rectangle;
  movesTo: { x?: number; y?: number };
  direction: { x: 'left' | 'right' | null; y: 'top' | 'bottom' | null };
  initialDirection: { x: 'left' | 'right' | null; y: 'top' | 'bottom' | null };
  width: number;
  height: number;
  startX: number;
  startY: number;
}

export interface MoleculeParticle {
  circle: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
}

export interface GateEntry {
  rect: Phaser.GameObjects.Rectangle;
  data: Gate;
  z3Image?: Phaser.GameObjects.Image | null;
  z3PadLeft?: number;
  z3PadTop?: number;
  z25ShadowImage?: Phaser.GameObjects.Image | null;
  z25PadLeft?: number;
  z25PadTop?: number;
}

export interface PressurePlateEntry {
  baseRect: Phaser.GameObjects.Rectangle;
  padRect: Phaser.GameObjects.Rectangle;
  data: PressurePlate;
  isPressed: boolean;
  startY: number;
}

export interface PhasePlatformEntry {
  rect: Phaser.GameObjects.Rectangle;
  phase: PlatformPhase;
}

export interface PhaseSpikeEntry {
  rect: Phaser.GameObjects.Rectangle;
  gfx: Phaser.GameObjects.Graphics | null;
  recessedGfx?: Phaser.GameObjects.Graphics | null;
  plinthImage?: Phaser.GameObjects.Image | null;
  phase: PlatformPhase;
  orientation?: SpikeOrientation;
}

export interface MaquettePlatformVisual {
  rect: Phaser.GameObjects.Rectangle;
  def: Platform;
  platIdx: number;
  x: number;
  y: number;
  width: number;
  height: number;
  baseCenterY: number;
  frontHex: string;
  cavityHex: string;
  matterState: MatterState;
  isWallKick: boolean;
  wallKickSides?: WallKickSides;
  isEphemeral: boolean;
  isCracked: boolean;
  hasDecay: boolean;
  isMoving: boolean;
  phase?: PlatformPhase;
  extrude: number;
  animFromExtrude: number;
  animToExtrude: number;
  animElapsedMs: number;
  wallFlashUntilMs: number;
  plasmaBounceUntilMs: number;
  landFlexUntilMs?: number;
  landFlexDir?: 1 | -1;
  z2Image?: Phaser.GameObjects.Image | null;
  z3Image?: Phaser.GameObjects.Image | null;
  z3PadLeft?: number;
  z3PadTop?: number;
  z25ShadowImage?: Phaser.GameObjects.Image | null;
  z25PadLeft?: number;
  z25PadTop?: number;
  adjacencyMask?: number;
  neighborIndices?: number[];
  microFlexDelayUntilMs?: number;
  microFlexUntilMs?: number;
  microFlexAmpPx?: number;
}

export interface DecayPlatformEntry {
  rect: Phaser.GameObjects.Rectangle;
  state: DecayPlatformState;
  startX: number;
  startY: number;
}

export interface EdgePip {
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  hitArea: Phaser.GameObjects.Zone;
}

export interface LiquidPlatformEntry {
  rect: Phaser.GameObjects.Rectangle;
  startY: number;
  waveGfx?: Phaser.GameObjects.Graphics;
}

export interface BroglieCrystal {
  rect: Phaser.GameObjects.Rectangle;
  expiresAtMs: number;
  width?: number;
  height?: number;
  image?: Phaser.GameObjects.Image | null;
  padLeft?: number;
  padTop?: number;
}

export interface SuperposedPlatformEntry {
  id: string;
  rect: Phaser.GameObjects.Rectangle;
  base: { x: number; y: number; width: number; height: number };
  config: SuperpositionConfig;
  runtime: SuperpositionRuntimeState;
  phaseOffsetMs: number;
  collapseExtrude?: number;
}

export interface SuperposedSpikeEntry {
  id: string;
  rect: Phaser.GameObjects.Rectangle;
  base: { x: number; y: number; width: number; height: number };
  config: SuperpositionConfig;
  runtime: SuperpositionRuntimeState;
  phaseOffsetMs: number;
  collapseExtrude?: number;
  orientation?: SpikeOrientation;
}

export interface ActiveObserverFlash {
  originX: number;
  originY: number;
  angleDeg: number;
  halfAngleDeg: number;
  range: number;
  expiresAtMs: number;
  durationMs: number;
}

export interface WorldRenderContext {
  readonly add: Phaser.GameObjects.GameObjectFactory;
  readonly cameras: Phaser.Cameras.Scene2D.CameraManager;
  readonly textures?: Phaser.Textures.TextureManager;
  levelData: LevelData;
}

export interface HudStateBridge {
  isPaused?: boolean;
  isLevelCompleted: boolean;
  dilatedElapsedMs: number;
  showRetroToast(message: string): void;
}

export interface AudioBridge {
  isMuted?: boolean;
  activeCheckpointIndex?: number;
}

export interface LevelLifecycleContext {
  readonly scene: Phaser.Scenes.ScenePlugin;
  readonly time: Phaser.Time.Clock;
  readonly tweens: Phaser.Tweens.TweenManager;
  readonly physics: Phaser.Physics.Arcade.ArcadePhysics;
}

/**
 * Shared typed contract between GameScene and its extracted systems.
 * Keeps all systems decoupled from GameScene.ts (zero circular imports).
 */
export interface GameSceneContext
  extends WorldRenderContext,
    HudStateBridge,
    LevelLifecycleContext {
  // Phaser.Scene core APIs
  readonly input: Phaser.Input.InputPlugin;
  readonly events: Phaser.Events.EventEmitter;
  readonly scale: Phaser.Scale.ScaleManager;
  readonly game: Phaser.Game;
  readonly sys?: Phaser.Scenes.Systems;

  // Core level state
  levelData: LevelData;
  portalSprite: Phaser.Physics.Arcade.Sprite;
  heroes: Hero[];
  heroGroup: Phaser.Physics.Arcade.Group;
  platforms: Phaser.Physics.Arcade.StaticGroup;
  gatesGroup: Phaser.Physics.Arcade.StaticGroup;
  gatesMap: Map<string, GateEntry>;
  pressurePlatesList: PressurePlateEntry[];
  movingPlatformsGroup: Phaser.Physics.Arcade.Group;
  sceneBounds: Phaser.Physics.Arcade.StaticGroup;
  spikes: Phaser.Physics.Arcade.StaticGroup;
  particles: Phaser.Physics.Arcade.Group;
  ghostHero: GhostHero | null;
  isEntangled: boolean;
  betaHero: Hero | null;
  betaPortalSprite: Phaser.Physics.Arcade.Sprite | null;

  // Ghost state
  hasAnyGhost: boolean;
  authorTrajectory?: string;
  personalTrajectory?: string;
  ghostRecorder: GhostRecorder;
  ghostFrames: GhostFrame[];
  swarmBuffer: SessionSwarmBuffer;
  swarmGhosts: GhostHero[];
  swarmPlaybackActive: boolean;
  swarmPlaybackElapsedMs: number;
  swarmPlaybackSpeed: number;
  swarmPlaybackMaxMs: number;

  // Mechanics & environment state
  isPauliActive: boolean;
  isTimeDilationActive: boolean;
  timeDilationUntil: number;
  currentPhase: PlatformPhase;
  hasPhasePlatforms: boolean;
  phasePlatforms: PhasePlatformEntry[];
  phaseSpikes?: PhaseSpikeEntry[];
  maquettePlatforms?: MaquettePlatformVisual[];
  decayPlatforms: DecayPlatformEntry[];
  collapseTopSpikes: Phaser.GameObjects.Rectangle | null;
  collapseBottomSpikes: Phaser.GameObjects.Rectangle | null;
  collapseConfig?: CollapseConfig;
  collapseGfx?: Phaser.GameObjects.Graphics | null;
  pauliGraphics: Phaser.GameObjects.Graphics | null;
  spikeGfx: Phaser.GameObjects.Graphics | null;
  spikePlinthImages?: Phaser.GameObjects.Image[];
  portalGraphics?: Phaser.GameObjects.Graphics | null;
  worldPlatformsZ2Graphics?: Phaser.GameObjects.Graphics | null;
  z2CavityParallaxGraphics?: Phaser.GameObjects.Graphics | null;
  worldPlatformsZ3Graphics?: Phaser.GameObjects.Graphics | null;
  matterGraphics?: Phaser.GameObjects.Graphics | null;
  dioramaDepth?: import('./DioramaDepthController').DioramaDepthController;
  arenaBackdrop?:
    | Phaser.GameObjects.Image
    | Phaser.GameObjects.Graphics
    | Phaser.GameObjects.Rectangle
    | null;
  viewportAoOverlay?: Phaser.GameObjects.Image | null;
  viewportFrameGraphics?: Phaser.GameObjects.Graphics | null;
  betaPipFrameGraphics?: Phaser.GameObjects.Graphics | null;
  heroRenderer?: HeroRenderer | null;
  unsubJump: (() => void) | null;
  unsubHudStore: (() => void) | null;
  entanglementGraphics: Phaser.GameObjects.Graphics | null;
  alphaEnteredPortal: boolean;
  betaEnteredPortal: boolean;
  jumpCount: number;
  switchCount: number;
  movingPlatforms: MovingPlatform[];
  molecules: MoleculeParticle[];
  bohrBackground: BohrBackgroundRenderer | null;
  ambientMotionLayer?: import('../../effects/AmbientMotionLayer').AmbientMotionLayer | null;
  muralObjects: Phaser.GameObjects.GameObject[];
  discoveryBoxObjects: Phaser.GameObjects.GameObject[];
  cursors: Phaser.Types.Input.Keyboard.CursorKeys | null;
  wasd: { [key: string]: Phaser.Input.Keyboard.Key } | null;
  touchController: MobileTouchController;
  uiPointerConsumed: boolean;
  thumbRibbonGraphics: Phaser.GameObjects.Graphics | null;
  diveTrailGraphics: Phaser.GameObjects.Graphics | null;
  focusArcGraphics: Phaser.GameObjects.Graphics | null;
  focusBulletTimeUntil: number;
  edgePips: EdgePip[];

  // HUD & timer state
  hudContainer: Phaser.GameObjects.Container | null;
  startTime: number;
  dilatedElapsedMs: number;
  timerStarted: boolean;
  timerText: Phaser.GameObjects.Text;
  splitDeltaText: Phaser.GameObjects.Text | null;
  duelBadgeText: Phaser.GameObjects.Text | null;
  ghostButton: Phaser.GameObjects.Text | null;
  hudBarGraphics: Phaser.GameObjects.Graphics | null;
  spectralBarsGraphics?: Phaser.GameObjects.Graphics | null;
  pauseButtonBg?: Phaser.GameObjects.Rectangle | null;
  pauseButtonLabel?: Phaser.GameObjects.Text | null;
  pauseButtonZone?: Phaser.GameObjects.Zone | null;
  levelIdentifierText?: Phaser.GameObjects.Text | null;
  hudEyebrowText?: Phaser.GameObjects.Text | null;
  objectiveClearText?: Phaser.GameObjects.Text | null;
  objectiveGoldText?: Phaser.GameObjects.Text | null;
  objectiveChallengeText?: Phaser.GameObjects.Text | null;
  towerProgressGraphics?: Phaser.GameObjects.Graphics | null;
  thumbRestartBg: Phaser.GameObjects.Rectangle | null;
  thumbRestartLabel: Phaser.GameObjects.Text | null;
  thumbRestartZone: Phaser.GameObjects.Zone | null;
  quantumActionDockGraphics?: Phaser.GameObjects.Graphics | null;
  quantumActionBtnBg?: Phaser.GameObjects.Rectangle | null;
  quantumActionBtnLabel?: Phaser.GameObjects.Text | null;
  quantumActionBtnZone?: Phaser.GameObjects.Zone | null;
  quantumSecondaryBtnBg?: Phaser.GameObjects.Rectangle | null;
  quantumSecondaryBtnLabel?: Phaser.GameObjects.Text | null;
  quantumSecondaryBtnZone?: Phaser.GameObjects.Zone | null;
  timeLoopIndicatorText?: Phaser.GameObjects.Text | null;
  timeLoopSystem?: TimeLoopSystem;
  juiceController?: JuiceController;
  surfaceMemory?: SurfaceMemoryController | null;
  deviceTilt?: DeviceTiltController;
  propagateBlockImpactWave?: (
    originX: number,
    originY: number,
    timeMs: number,
    amplitudePx?: number
  ) => void;
  zeroButtonMechanicsController?: ZeroButtonMechanicsController;
  challengeTracker?: QuantumChallengeTracker;
  superposedPlatforms?: SuperposedPlatformEntry[];
  superposedSpikes?: SuperposedSpikeEntry[];
  wavefunctionGraphics?: Phaser.GameObjects.Graphics | null;
  observerBeamGraphics?: Phaser.GameObjects.Graphics | null;
  activeObserverFlash?: ActiveObserverFlash | null;
  betaPipCamera: Phaser.Cameras.Scene2D.Camera | null;
  betaPipLabel: Phaser.GameObjects.Text | null;
  lastTimerString: string;
  lastTimerColor: string;
  lastSplitString: string;
  lastSplitColor: string;
  lastSplitUpdateMs: number;
  lastPhaseShiftMs?: number;
  phaseIndicatorText: Phaser.GameObjects.Text | null;
  dilationIndicatorText: Phaser.GameObjects.Text | null;
  coherenceSystem: CoherenceSystem;
  coherenceBarGraphics: Phaser.GameObjects.Graphics | null;
  coherenceTierText: Phaser.GameObjects.Text | null;
  lastCoherenceValue: number;
  lastCoherenceTier: CoherenceTier;

  // Lifecycle & transition state
  isPaused?: boolean;
  pauseStartedAtMs?: number;
  pauseModalOverlay?: Phaser.GameObjects.Container | null;
  discoveryBoxDismissed?: boolean;
  isLevelCompleted: boolean;
  isRespawning: boolean;
  isTransitioningLevel: boolean;
  canAdvanceLevel: boolean;
  nextLevelNumberPending: number | null;
  lastShownLevelId: string | null;
  deathEchoes: Array<Phaser.GameObjects.Sprite | Phaser.GameObjects.Graphics>;
  levelCompleteOverlay: Phaser.GameObjects.Container | null;
  quantumEffects: QuantumEffectsManager | null;

  // Spec-08 / Spec-09 / Spec-10 / Spec-11 / Epic-07 Spec-01 state
  crackedPlatforms: Phaser.GameObjects.Rectangle[];
  hookedTetherPylon: TetherPylon | null;
  tetherPylonGraphics: Phaser.GameObjects.Graphics | null;
  screenWrapGraphics: Phaser.GameObjects.Graphics | null;
  screenWrapGhosts: Phaser.GameObjects.Sprite[];
  liquidPlatforms: LiquidPlatformEntry[];
  gasPlatforms: Phaser.GameObjects.Rectangle[];
  wormholeGraphics: Phaser.GameObjects.Graphics | null;
  broglieCrystals: BroglieCrystal[];
  levelDecorGraphics?: Phaser.GameObjects.Graphics[];
  hasCondenseAbility: boolean;
  activeCheckpoint?: QuantumCheckpoint | null;
  activeCheckpointIndex?: number;
  lastCheckpointTimeMs?: number;
  checkpointGraphics?: Phaser.GameObjects.Graphics | null;
  alphaArrivalTimeMs: number | null;
  betaArrivalTimeMs: number | null;
  ephemeralPlatforms: Phaser.GameObjects.Rectangle[];
  entanglementRevealed: boolean;
  constellationGraphics: Phaser.GameObjects.Graphics | null;
  periodicTableGraphics: Phaser.GameObjects.Graphics | null;
  previousCompletedLevelId: number | null;

  // Spec-03 Particle Accelerator Roguelite state
  acceleratorMode: boolean;
  acceleratorModifiers: AggregatedMutationModifiers;
  acceleratorShieldCharges: number;
  acceleratorTunnelTimerMs: number;
  acceleratorReflexCooldownUntil: number;
  acceleratorReflexDilationUntil: number;

  // Cross-system scene methods
  resolveLevelData(levelNumber: number): LevelData | undefined;
  buildLevel(): void;
  clearLevelObjects(): void;
  spawnHeroes(): void;
  renderSafeDiscoveryBox(): void;
  dismissDiscoveryBox?(): void;
  setPaused?(paused: boolean): void;
  togglePause?(): void;
  createHUD(): void;
  updateEdgePips(): void;
  syncHudTransform(): void;
  showLevelTitle(): void;
  showRetroToast(message: string): void;
  showLevelCompleteOverlay(
    elapsedMs: number,
    bestMs: number,
    prevBestMs: number,
    nextLevelNumber: number | null,
    medal?: IsotopeMedal,
    challengeCleared?: boolean
  ): void;
  initGhostForLevel(): void;
  applyGhostMode(): void;
  spawnSwarmGhosts(speed?: number): void;
  spawnVictorySwarmReplay?(): void;
  destroySwarmGhosts(): void;
  setupInitialCameraFraming(initialHero: Hero): void;
  switchFocusTo(targetHero: Hero): void;
  cycleFocusNext(): void;
  switchFocusByIndex(index: number): void;
  handleResize(gameSize?: { width: number; height: number }): void;
  destroyBetaPipCamera(): void;
  shakeCamera?(duration: number, intensity?: number): void;
  tryCrystallizeBroglieTrail(): boolean;
  spawnBroglieWallWake?(x: number, y: number, durationMs: number): void;
  loadAcceleratorChamber?(nextLevelData: LevelData, modifiers: AggregatedMutationModifiers): void;
  triggerTimeLoopRewind?(): void;
  triggerActiveObservation?(targetWorldPoint?: { x: number; y: number }): number;
  getContextualQuantumAction?(): ContextualQuantumAction;
  triggerQuantumAction?(actionOverride?: ContextualQuantumAction): ContextualQuantumAction;
  triggerSecondaryQuantumAction?(): void;
  quickRespawn(deathPosition?: { x: number; y: number }, options?: { fullRestart?: boolean }): void;
  killHero(hero: Hero): void;
  completeLevel(): void;
  advanceToNextLevel(): void;
  rebuildForLevel(nextLevelData: LevelData): void;
  handleEntangledPortalArrival(
    hero: Hero,
    portal: Phaser.Physics.Arcade.Sprite,
    isBetaPortal: boolean
  ): void;
  collectParticle(hero: Hero, particle: Phaser.Physics.Arcade.Sprite): void;
  toggleLevelPhase(): void;
  applyPhase(phase: PlatformPhase): void;
  vanishEphemeralPlatform(plat: Phaser.GameObjects.Rectangle): void;
  restoreEphemeralPlatforms(): number;
  shatterCrackedPlatform(plat: Phaser.GameObjects.Rectangle): void;
  triggerSynthPlatformImpact(
    hero: Hero,
    plat: Phaser.GameObjects.Rectangle,
    isStatic: boolean
  ): void;
  drawTetherPylons(): void;
  syncMaquetteVisuals?(timeMs?: number): void;
  triggerIronCoreCollapse(): void;
  triggerSupernovaShockwave(): void;
  triggerNobleGasCelebration?(z: number): void;
  renderOganessonConstellation(): void;
  revealPeriodicTableSilhouette(): void;
}
