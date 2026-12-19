export type PlatformKind = 'standard' | 'wall';
export type PlatformPhase = 'cyan' | 'magenta';
export type PhaseTrigger = 'jump' | 'wall' | 'dive';
export type RoomCameraMode = 'fit' | 'tower' | 'follow';
export type MatterState = 'solid' | 'liquid' | 'gas' | 'cryo' | 'plasma';

export interface QuantumCheckpoint {
  x: number;
  y: number;
}

export interface SuperpositionConfig {
  altX: number;
  altY: number;
  periodMs: number;
  lockDurationMs?: number;
}

export interface TimeLoopConfig {
  cycleMs: number;
  maxEchoes: number;
}

export interface ObserverBeam {
  x: number;
  y: number;
  sweepAngleDeg: number;
  speedDegPerSec: number;
  range: number;
}

export interface AcceleratorBestRecord {
  maxZ: number;
  bestScore: number;
  bestRooms?: number;
  bestTimeMs: number;
  mutations: string[];
  dateIso: string;
}

export interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
  kind?: PlatformKind; // 'wall' = vertical neon wall bounce surface
  phase?: PlatformPhase; // 'cyan' | 'magenta' = active according to global phase
  decayMs?: number; // Half-life decay platform: collapses N ms after initial contact
  cracked?: boolean;
  crackedMinVy?: number; // Minimum impact vertical speed (px/s) required to shatter
  matterState?: MatterState;
  color?: string;
  ephemeral?: boolean;
  superposition?: SuperpositionConfig;
  movesTo?: {
    x?: number;
    y?: number;
    time?: number;
  };
}

export interface Wormhole {
  id: string;
  inX: number;
  inY: number;
  inNormalAngleDeg: number;
  outX: number;
  outY: number;
  outNormalAngleDeg: number;
  color?: string;
}

export type ParticleType =
  | 'duplicate'
  | 'speed'
  | 'lowGravity'
  | 'antiGravity'
  | 'tunnel'
  | 'pauli'
  | 'timeDilation'
  | 'condense';

export interface Particle {
  x: number;
  y: number;
  type: ParticleType;
  restoresEphemeral?: boolean;
}

export interface Spike {
  x: number;
  y: number;
  width?: number;
  height?: number;
  phase?: PlatformPhase; // 'cyan' | 'magenta' = active only in matching global phase
  superposition?: SuperpositionConfig;
}

export interface Door {
  x: number;
  y: number;
}

export interface PlayerPosition {
  x: number;
  y: number;
}

export interface Player {
  position: PlayerPosition;
}

export type EntanglementMode = 'mirror_x' | 'inverted_gravity' | 'mirror_and_gravity';

export interface TetherPylon {
  x: number;
  y: number;
  radius: number;
  maxLength?: number;
}

export interface EntanglementConfig {
  mode: EntanglementMode;
  betaSpawn?: { x: number; y: number };
  portalMode?: 'single' | 'dual';
  betaDoor?: { x: number; y: number };
  tetherPhysical?: boolean;
  tetherMaxLength?: number;
  allowHeroCollision?: boolean;
  revealAtX?: number;
}

export interface LevelMeta {
  seed: number;
  generatorVersion: string;
  path?: { x: number; y: number; t: number }[];
}

export interface CollapseConfig {
  speedY: number; // Speed of narrowing ceiling/floor spikes (px/s)
  delayMs: number; // Delay before collapse starts
}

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
  requireLock?: boolean; // quand un héros se place dessus, la barrière s'ouvre
  autoSwitchOnTrigger?: boolean;
}

export interface DiscoveryBoxConfig {
  enabled: boolean;
  mechanic: string;
  hintSteps: [string, string];
  safeZoneRatio?: number;
}

export type QuantumChallengeKind =
  | 'max_jumps'
  | 'zero_jumps'
  | 'hyper_finish'
  | 'no_particles'
  | 'no_ground_after_first_jump'
  | 'max_loops'
  | 'max_observations'
  | 'max_switches';

export interface QuantumChallengeSpec {
  kind: QuantumChallengeKind;
  target?: number;
  labelEn: string;
  labelFr: string;
}

export interface RhythmLaser {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  periodBeats: 2 | 4;
  activeBeats: number[];
  phaseOffsetBeats?: number;
}

export interface GravityWell {
  x: number;
  y: number;
  radius: number;
  strength: number;
  polarity: 'attract' | 'repel';
}

export interface LocalGravityZone {
  x: number;
  y: number;
  width: number;
  height: number;
  gravitySign: -1 | 1;
  gravityScale?: number;
}

export interface CosmicCloneConfig {
  delayMs: number;
  startAfterMs?: number;
}

export interface DirectionalBumper {
  x: number;
  y: number;
  radius: number;
  angleDeg: number;
  speed: number;
}

export interface LevelData {
  id: string;
  symbol: string;
  atom: string;
  uncertainty?: number;
  period?: number;
  noblePlayground?: boolean;
  discoveryBox?: DiscoveryBoxConfig;
  width: number;
  height: number;
  hue: string;
  antiHue: string;
  archetype?: string;
  explanations?: string[];
  player: Player;
  spikes: Spike[];
  particles: Particle[];
  platforms: Platform[];
  door: Door;
  gates?: Gate[];
  pressurePlates?: PressurePlate[];
  entanglement?: EntanglementConfig;
  tetherPylons?: TetherPylon[];
  allowCloneFusion?: boolean;
  collapse?: CollapseConfig;
  screenWrap?: boolean | 'horizontal' | 'vertical' | 'both';
  wormholes?: Wormhole[];
  timeLoop?: TimeLoopConfig;
  observerBeams?: ObserverBeam[];
  phaseTrigger?: PhaseTrigger;
  surfableGhost?: boolean;
  checkpoints?: QuantumCheckpoint[];
  roomCameraMode?: RoomCameraMode;
  quantumChallenge?: QuantumChallengeSpec;
  rhythmLasers?: RhythmLaser[];
  gravityWells?: GravityWell[];
  localGravityZones?: LocalGravityZone[];
  cosmicClone?: CosmicCloneConfig;
  directionalBumpers?: DirectionalBumper[];
  authorGhost?: string;
  authorTime?: number;
  parTimeMs?: number;
  parJumps?: number;
  meta?: LevelMeta;
}

export type LevelsMap = Record<string, LevelData>;

export interface GameState {
  maxLevel: number;
  currentLevel: number;
}

export type IsotopeMedal = 'none' | 'bronze' | 'silver' | 'gold';
export type CoherenceTier = 'x1' | 'x2' | 'x3' | 'HYPER';

export interface ScoreItem {
  best: number;
  last: number;
  ghostTrajectory?: string;
  bestJumps?: number;
  lastJumps?: number;
  bestSwitches?: number;
  medal?: IsotopeMedal;
  bellSync?: boolean;
  coherentRun?: boolean;
  bestStyleScore?: number;
  lastStyleScore?: number;
  challengeCleared?: boolean;
  objectivesCount?: number;
}

export type ScoreState = Record<number, ScoreItem>;

export interface DailyScoreEntry {
  bestMs: number;
  bestJumps: number;
  medal: IsotopeMedal;
  ghostTrajectory?: string;
}

export interface DailyStreakState {
  current: number;
  longest: number;
  lastCompletedDate: string | null;
}

export interface RootState {
  game: GameState;
  levels: LevelsMap | null;
  score: ScoreState;
  routing?: unknown;
}

export type GhostMode = 'off' | 'optimal' | 'best' | 'swarm';
export type HeroSkin =
  | 'nucleus'
  | 'pico'
  | 'gameboy'
  | 'megabit'
  | 'astronaut'
  | 'cybercat'
  | 'hazmat'
  | 'samurai'
  | 'bot'
  | 'wizard'
  | 'ninja'
  | 'neo'
  | 'quantum'
  | 'classic';

export interface DuelChallengeBase {
  challengerName: string;
  challengerTimeMs: number;
  challengerJumps: number;
  ghostTrajectory: string;
}

export interface CampaignDuelChallenge extends DuelChallengeBase {
  kind: 'campaign';
  levelId: number;
}

export interface DailyDuelChallenge extends DuelChallengeBase {
  kind: 'daily';
  dateKey: string;
}

export interface CustomDuelChallenge extends DuelChallengeBase {
  kind: 'custom';
  level: LevelData;
}

export type DuelChallenge = CampaignDuelChallenge | DailyDuelChallenge | CustomDuelChallenge;

export interface LastRunSummary {
  kind: 'campaign' | 'daily' | 'custom';
  levelId?: number;
  dateKey?: string;
  level?: LevelData;
  elapsedMs: number;
  jumps: number;
  ghostTrajectory: string;
}
