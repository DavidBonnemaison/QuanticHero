import { getElementSpectroscopy } from '../data/spectroscopy';
import { getHorizontalGap, isReachable, x_reach } from '../generator/kinematics';
import type {
  CollapseConfig,
  CosmicCloneConfig,
  DirectionalBumper,
  GravityWell,
  LevelData,
  LocalGravityZone,
  ObserverBeam,
  Particle,
  Platform,
  PlatformPhase,
  RhythmLaser,
  Spike,
  Wormhole
} from '../types';
import {
  type AggregatedMutationModifiers,
  DEFAULT_MUTATION_MODIFIERS,
  computePowerIndex
} from './mutations';

export const SPRINT_ROOM_MIN_WIDTH = 1240;
export const SPRINT_ROOM_MAX_WIDTH = 1400;
export const SURGE_ROOM_MIN_WIDTH = 1880;
export const SURGE_ROOM_MAX_WIDTH = 2480;
export const PORTRAIT_ROOM_WIDTH = 1320;
export const PORTRAIT_ROOM_HEIGHT = 700;
export const TORUS_TOWER_WIDTH = 620;
export const TORUS_TOWER_HEIGHT = 1100;
export const MIN_SPAWN_TO_DOOR_DISTANCE = 900;
export const MIN_HEADROOM_PX = 180;
export const MAX_CLIMB_UP_DY = -130;
export const MAX_CLIMB_DX = 260;

export type PortraitRoomTemplateId =
  | 'vertical_zigzag'
  | 'phase_sprint'
  | 'tunnel_vault'
  | 'wormhole_slingshot'
  | 'matter_bounce'
  | 'cryo_ski_drop'
  | 'orbital_slingshot'
  | 'laser_gauntlet'
  | 'antimatter_chase'
  | 'gravity_inversion_run'
  | 'torus_tower'
  | 'schrodinger_gauntlet'
  | 'dive_reactor';

export const CORE_PORTRAIT_TEMPLATES: readonly PortraitRoomTemplateId[] = [
  'vertical_zigzag',
  'phase_sprint',
  'tunnel_vault',
  'wormhole_slingshot',
  'matter_bounce',
  'cryo_ski_drop',
  'orbital_slingshot',
  'laser_gauntlet'
] as const;

export const HIGH_INTENSITY_TEMPLATES: readonly PortraitRoomTemplateId[] = [
  'antimatter_chase',
  'gravity_inversion_run',
  'torus_tower',
  'schrodinger_gauntlet',
  'dive_reactor'
] as const;

export const ALL_PORTRAIT_TEMPLATES: readonly PortraitRoomTemplateId[] = [
  ...CORE_PORTRAIT_TEMPLATES,
  ...HIGH_INTENSITY_TEMPLATES
] as const;

export interface AcceleratorRoomOptions {
  modifiers?: AggregatedMutationModifiers;
  mutationCount?: number;
  synergyCount?: number;
  isFusionSurge?: boolean;
  /** Restricts selection to the 8 classic horizontal sprint templates (used for baseline checks). */
  classicOnly?: boolean;
  /** Allows optional Chrono-Loop anomaly chambers on deep Accelerator rooms (never in classicOnly). */
  includeChronoAnomalies?: boolean;
}

const SUPERHEAVY_SYMBOLS = ['Uue', 'Ubn', 'Ubu', 'Ubb', 'Ubt', 'Ubq', 'Ubp', 'Ubh', 'Ubs', 'Ubo'];
const SUPERHEAVY_HUES: Array<[string, string]> = [
  ['#0b1120', '#00f5d4'],
  ['#140b24', '#f472b6'],
  ['#091a24', '#38bdf8'],
  ['#1a1026', '#fbbf24']
];

interface ResolvedElement {
  z: number;
  symbol: string;
  name: string;
  hue: string;
  antiHue: string;
}

function resolveRoomElement(z: number): ResolvedElement {
  const safeZ = Math.max(1, Math.floor(z));
  if (safeZ <= 118) {
    const spec = getElementSpectroscopy(safeZ);
    return {
      z: spec.z,
      symbol: spec.symbol,
      name: spec.name,
      hue: spec.hue,
      antiHue: spec.antiHue
    };
  }
  const offset = safeZ - 119;
  const symbol = offset < SUPERHEAVY_SYMBOLS.length ? SUPERHEAVY_SYMBOLS[offset] : `X${safeZ}`;
  const [hue, antiHue] = SUPERHEAVY_HUES[offset % SUPERHEAVY_HUES.length];
  return {
    z: safeZ,
    symbol,
    name: `Superheavy-${safeZ}`,
    hue,
    antiHue
  };
}

/**
 * Deterministic Mulberry32 PRNG producing floats in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mixSeed(seed: number, roomIndex: number, salt = 0): number {
  const s = Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b);
  const r = Math.imul((roomIndex + 1) >>> 0, 0xc2b2ae35);
  return (s ^ r ^ (salt >>> 0)) >>> 0;
}

function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(randRange(rng, min, max + 1));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Returns the accelerator room templates unlocked for a given roomIndex and powerTier.
 * Six archetypes are unlocked from room 0; wormhole/matter unlock in rooms 1-2;
 * five high-intensity chaos archetypes unlock starting at roomIndex >= 6 or powerTier >= 2.
 */
export function getEligibleTemplates(
  roomIndex: number,
  options?: { powerTier?: number; classicOnly?: boolean; isFusionSurge?: boolean }
): PortraitRoomTemplateId[] {
  const safeRoom = Math.max(0, Math.floor(roomIndex));
  const pool: PortraitRoomTemplateId[] = [
    'vertical_zigzag',
    'phase_sprint',
    'tunnel_vault',
    'cryo_ski_drop',
    'orbital_slingshot',
    'laser_gauntlet'
  ];
  if (safeRoom >= 1) {
    pool.push('wormhole_slingshot');
  }
  if (safeRoom >= 2) {
    pool.push('matter_bounce');
  }
  if (
    !options?.classicOnly &&
    (safeRoom >= 6 || (options?.powerTier ?? 0) >= 2 || Boolean(options?.isFusionSurge))
  ) {
    pool.push(...HIGH_INTENSITY_TEMPLATES);
  }
  return pool;
}

function getTemplateWeight(
  template: PortraitRoomTemplateId,
  roomIndex: number,
  powerTier = 0,
  isFusionSurge = false
): number {
  if (roomIndex === 1 && template === 'wormhole_slingshot') return 2.2;
  if (roomIndex === 2 && template === 'matter_bounce') return 2.2;
  if (roomIndex === 0) {
    if (template === 'cryo_ski_drop' || template === 'orbital_slingshot') return 1.2;
    return 1.0;
  }
  const isHighIntensity = (HIGH_INTENSITY_TEMPLATES as readonly string[]).includes(template);
  if (isFusionSurge && isHighIntensity) return 2.4;
  if (powerTier >= 2 && isHighIntensity) return 1.8;
  return 1.0;
}

/**
 * Deterministically selects an accelerator room template for (seed, roomIndex)
 * with weighted rotation and a strict guarantee that roomIndex never repeats
 * the template used in roomIndex - 1.
 */
export function selectPortraitTemplate(
  seed: number,
  roomIndex: number,
  options?: { powerTier?: number; classicOnly?: boolean; isFusionSurge?: boolean }
): PortraitRoomTemplateId {
  const safeRoom = Math.max(0, Math.floor(roomIndex));
  let prev: PortraitRoomTemplateId | null = null;

  for (let i = 0; i <= safeRoom; i++) {
    const stepOpts =
      i === safeRoom
        ? options
        : { classicOnly: options?.classicOnly, powerTier: i >= 6 ? 2 : 0, isFusionSurge: false };
    const eligible = getEligibleTemplates(i, stepOpts).filter((tpl) => tpl !== prev);
    const rng = mulberry32(mixSeed(seed, i, 0x27d4eb2d));
    const weights = eligible.map((tpl) =>
      getTemplateWeight(tpl, i, stepOpts?.powerTier ?? 0, Boolean(stepOpts?.isFusionSurge))
    );
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);

    let roll = rng() * totalWeight;
    let picked = eligible[eligible.length - 1];
    for (let j = 0; j < eligible.length; j++) {
      roll -= weights[j];
      if (roll <= 0) {
        picked = eligible[j];
        break;
      }
    }
    prev = picked;
  }

  return prev ?? 'vertical_zigzag';
}

function getIntensityTier(roomIndex: number, powerTier = 0): number {
  const depthTier = roomIndex <= 2 ? 0 : roomIndex <= 6 ? 1 : roomIndex <= 11 ? 2 : 3;
  return Math.max(depthTier, powerTier);
}

function getDecayDurationMs(tier: number, rng: () => number, decaySpeedMultiplier = 1): number {
  let raw: number;
  if (tier >= 3) {
    raw = randInt(rng, 390, 560);
  } else if (tier === 2) {
    raw = randInt(rng, 450, 650);
  } else {
    raw = randInt(rng, 740, 940);
  }
  return Math.round(clamp(raw * decaySpeedMultiplier, 340, 1200));
}

function rectOverlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function isSpikeSafe(
  spike: Spike,
  roomWidth: number,
  roomHeight: number,
  spawn: { x: number; y: number },
  door: { x: number; y: number },
  walkablePlatforms: Platform[]
): boolean {
  const sw = spike.width ?? 32;
  const sh = spike.height ?? 16;
  if (
    !Number.isFinite(spike.x) ||
    !Number.isFinite(spike.y) ||
    !Number.isFinite(sw) ||
    !Number.isFinite(sh)
  ) {
    return false;
  }
  if (
    spike.x < 12 ||
    spike.x + sw > roomWidth - 12 ||
    spike.y < 16 ||
    spike.y + sh > roomHeight - 12
  ) {
    return false;
  }

  // Generous clearance around spawn and door hitboxes
  const spawnClear = !rectOverlaps(spawn.x - 48, spawn.y - 48, 96, 96, spike.x, spike.y, sw, sh);
  const doorClear = !rectOverlaps(door.x - 48, door.y - 48, 96, 96, spike.x, spike.y, sw, sh);
  if (!spawnClear || !doorClear) return false;

  // Never block the top running/landing surface of any walkable platform
  for (const p of walkablePlatforms) {
    if (rectOverlaps(p.x - 24, p.y - 72, p.width + 48, 72 + p.height, spike.x, spike.y, sw, sh)) {
      return false;
    }
  }
  return true;
}

/**
 * Places a chasm-floor warning spike cleanly below the jump arc between two consecutive platforms.
 * Punishes undershooting into the void without ever obstructing the high-speed sprint arc.
 */
function makeChasmSpike(
  leftPlat: Platform,
  rightPlat: Platform,
  roomHeight: number,
  width = 32,
  phase?: PlatformPhase
): Spike | null {
  const gapStart = leftPlat.x + leftPlat.width;
  const gapEnd = rightPlat.x;
  const gapWidth = gapEnd - gapStart;
  if (gapWidth < width + 24) return null;

  const sx = Math.round(gapStart + (gapWidth - width) / 2);
  const sy = Math.round(
    clamp(Math.max(leftPlat.y, rightPlat.y) + 74, MIN_HEADROOM_PX + 120, roomHeight - 36)
  );
  return {
    x: sx,
    y: sy,
    width: Math.round(width),
    height: 16,
    ...(phase ? { phase } : {})
  };
}

/**
 * Adds a ~45-degree forward-upward bumper suspended in open air over a void gap
 * between two consecutive platforms if it strictly clears all platforms in the room.
 */
function tryAddForwardGapBumper(
  bumpers: DirectionalBumper[],
  leftPlat: Platform,
  rightPlat: Platform,
  allPlatforms: Platform[],
  speed = 560,
  angleDeg = -45
): void {
  const gap = rightPlat.x - (leftPlat.x + leftPlat.width);
  const radius = 20;
  if (gap < radius * 2 + 12) return;

  const gapCenterX = Math.round((leftPlat.x + leftPlat.width + rightPlat.x) / 2);
  const bumperY = Math.round(
    clamp(Math.min(leftPlat.y, rightPlat.y) - 34, MIN_HEADROOM_PX + 12, PORTRAIT_ROOM_HEIGHT - 120)
  );

  for (const p of allPlatforms) {
    const horizontallyUnder = gapCenterX + radius > p.x && gapCenterX - radius < p.x + p.width;
    const belowPlatform = bumperY > p.y;
    if (horizontallyUnder && belowPlatform) {
      return;
    }
  }

  bumpers.push({
    x: gapCenterX,
    y: bumperY,
    radius,
    angleDeg,
    speed
  });
}

/**
 * Anchors launchPad at x ≈ 90 - w/2 and exitPad at x ≈ roomWidth - 110 - w/2,
 * clamps elevations inside [MIN_HEADROOM_PX + 30, PORTRAIT_ROOM_HEIGHT - 64] with dy >= -112,
 * and distributes intermediate platforms so every consecutive gap is strictly non-overlapping,
 * <= 195 px, and 100% ballistically reachable (isReachable).
 */
interface ReachScaleOptions {
  velocityMultiplier?: number;
  jumpMultiplier?: number;
  gravityMultiplier?: number;
  maxGapCap?: number;
  minY?: number;
  maxY?: number;
}

function layoutForwardSprintPlatforms(
  ys: number[],
  launchWidth: number,
  midWidths: number[],
  exitWidth: number,
  roomWidth: number,
  rng: () => number,
  minGapsOverride?: Record<number, number>,
  reachOpts?: ReachScaleOptions
): Platform[] {
  const minY = reachOpts?.minY ?? MIN_HEADROOM_PX + 30;
  const maxY = reachOpts?.maxY ?? PORTRAIT_ROOM_HEIGHT - 64;

  const clampedYs = ys.map((y) => Math.round(clamp(y, minY, maxY)));
  for (let i = 1; i < clampedYs.length; i++) {
    if (clampedYs[i] - clampedYs[i - 1] < -112) {
      clampedYs[i] = Math.round(clamp(clampedYs[i - 1] - 112, minY, maxY));
    }
  }

  const launchX = Math.round(90 - launchWidth / 2);
  const exitX = Math.round(roomWidth - 110 - exitWidth / 2);
  const spanStart = launchX + launchWidth;
  const spanEnd = exitX;
  const midCount = midWidths.length;
  const gapCount = midCount + 1;
  const totalMidWidth = midWidths.reduce((acc, w) => acc + w, 0);
  const totalGapBudget = spanEnd - spanStart - totalMidWidth;

  const velMult = reachOpts?.velocityMultiplier ?? 1;
  const jumpMult = reachOpts?.jumpMultiplier ?? 1;
  const gravMult = reachOpts?.gravityMultiplier ?? 1;
  const maxGapCap = Math.min(265, Math.max(195, Math.round(reachOpts?.maxGapCap ?? 195)));
  const heroVx = 350 * velMult;
  const jumpV0 = -450 * jumpMult;
  const gravY = 700 * gravMult;

  const minGaps: number[] = [];
  const maxGaps: number[] = [];
  const gaps: number[] = [];

  for (let g = 0; g < gapCount; g++) {
    const dy = clampedYs[g + 1] - clampedYs[g];
    const kinReach = Math.floor(x_reach(dy, 0.8, heroVx, gravY, jumpV0));
    const minG = Math.max(54, minGapsOverride?.[g] ?? 54);
    const maxG = Math.max(minG, Math.min(maxGapCap, kinReach));
    minGaps.push(minG);
    maxGaps.push(maxG);
  }

  // Target proportional gaps with small deterministic jitter
  const avgGap = totalGapBudget / gapCount;
  for (let g = 0; g < gapCount; g++) {
    const raw = Math.round(avgGap + randInt(rng, -16, 16));
    gaps.push(clamp(raw, minGaps[g], maxGaps[g]));
  }

  // Rebalance gaps inside [minGaps[g], maxGaps[g]] until sum(gaps) === totalGapBudget
  let diff = totalGapBudget - gaps.reduce((acc, g) => acc + g, 0);
  let guard = 0;
  while (diff !== 0 && guard < 1200) {
    let progressed = false;
    for (let g = 0; g < gapCount && diff !== 0; g++) {
      if (diff > 0 && gaps[g] < maxGaps[g]) {
        const step = Math.min(diff, maxGaps[g] - gaps[g]);
        gaps[g] += step;
        diff -= step;
        progressed = true;
      } else if (diff < 0 && gaps[g] > minGaps[g]) {
        const step = Math.min(-diff, gaps[g] - minGaps[g]);
        gaps[g] -= step;
        diff += step;
        progressed = true;
      }
    }
    if (!progressed) break;
    guard++;
  }

  const sprintPlatforms: Platform[] = [
    { x: launchX, y: clampedYs[0], width: launchWidth, height: 26 }
  ];

  let cursorX = spanStart;
  for (let i = 0; i < midCount; i++) {
    cursorX += gaps[i];
    sprintPlatforms.push({
      x: Math.round(cursorX),
      y: clampedYs[i + 1],
      width: midWidths[i],
      height: 22
    });
    cursorX += midWidths[i];
  }

  sprintPlatforms.push({
    x: exitX,
    y: clampedYs[clampedYs.length - 1],
    width: exitWidth,
    height: 26
  });

  // Safety verification pass: ensure consecutive reachability in case budget exceeded maxGaps
  const reachableArgs = {
    velocityMultiplier: velMult,
    jumpV0,
    gravity: gravY
  };
  for (let i = 1; i < sprintPlatforms.length - 1; i++) {
    const prev = sprintPlatforms[i - 1];
    const curr = sprintPlatforms[i];
    let stepGuard = 0;
    while (
      stepGuard < 24 &&
      (getHorizontalGap(prev, curr) > Math.min(MAX_CLIMB_DX, maxGapCap) ||
        !isReachable(prev, curr, reachableArgs))
    ) {
      curr.x = Math.round(Math.max(prev.x + prev.width + 54, curr.x - 12));
      stepGuard++;
    }
  }

  return sprintPlatforms;
}

function buildTorusTowerRoom(
  element: ResolvedElement,
  effectiveSeed: number,
  safeRoom: number,
  tier: number,
  rng: () => number,
  modifiers: AggregatedMutationModifiers,
  isFusionSurge: boolean
): LevelData {
  const roomWidth = TORUS_TOWER_WIDTH;
  const roomHeight = TORUS_TOWER_HEIGHT;
  const decayMult = modifiers.decaySpeedMultiplier ?? 1;

  const platforms: Platform[] = [
    { x: 35, y: 1000, width: 210, height: 26 },
    {
      x: 365,
      y: 902,
      width: 175,
      height: 22,
      decayMs: getDecayDurationMs(tier, rng, decayMult)
    },
    { x: 75, y: 806, width: 175, height: 22, matterState: 'cryo' },
    {
      x: 365,
      y: 710,
      width: 175,
      height: 22,
      decayMs: tier >= 2 ? getDecayDurationMs(tier, rng, decayMult) : undefined
    },
    { x: 75, y: 614, width: 175, height: 22, matterState: 'plasma' },
    { x: 365, y: 506, width: 175, height: 22 },
    {
      x: 75,
      y: 410,
      width: 175,
      height: 22,
      decayMs: getDecayDurationMs(tier, rng, decayMult)
    },
    { x: 365, y: 314, width: 175, height: 22, matterState: 'cryo' },
    { x: 40, y: 218, width: 230, height: 26 },
    // Neon kick wall on the right side for fast vertical wall-bounces
    { x: 582, y: 420, width: 20, height: 340, kind: 'wall' },
    { x: 18, y: 260, width: 20, height: 260, kind: 'wall' }
  ];

  const rhythmLasers: RhythmLaser[] = [
    {
      id: `acc_tw_a_${safeRoom}`,
      x: 300,
      y: 760,
      width: 14,
      height: 140,
      periodBeats: 4,
      activeBeats: [0]
    },
    {
      id: `acc_tw_b_${safeRoom}`,
      x: 300,
      y: 364,
      width: 14,
      height: 140,
      periodBeats: 4,
      activeBeats: [2]
    }
  ];

  const wormholes: Wormhole[] = [];
  if (isFusionSurge || tier >= 3) {
    wormholes.push({
      id: `acc_tw_wh_${safeRoom}`,
      inX: 525,
      inY: 665,
      inNormalAngleDeg: 180,
      outX: 190,
      outY: 540,
      outNormalAngleDeg: -42,
      color: element.antiHue
    });
  }

  const playerSpawn = { x: 120, y: 968 };
  const door = { x: 135, y: 186 };
  const parTimeMs = Math.max(5800, 9600 - tier * 400);

  return {
    id: `accelerator-${element.z}`,
    symbol: element.symbol,
    atom: element.name,
    width: roomWidth,
    height: roomHeight,
    hue: element.hue,
    antiHue: element.antiHue,
    archetype: 'torus_tower',
    roomCameraMode: 'tower',
    screenWrap: 'horizontal',
    parTimeMs,
    parJumps: 9,
    player: { position: playerSpawn },
    door,
    platforms,
    spikes: [{ x: 0, y: roomHeight - 16, width: roomWidth, height: 16 }],
    particles: [{ x: 175, y: 772, type: 'speed' }],
    rhythmLasers,
    ...(wormholes.length > 0 ? { wormholes } : {}),
    ...(modifiers.forceCosmicClone || isFusionSurge
      ? {
          cosmicClone: {
            delayMs: Math.max(1250, 1850 - tier * 100 - modifiers.chaosLevel * 50),
            startAfterMs: 700
          }
        }
      : {}),
    meta: {
      seed: effectiveSeed,
      generatorVersion: 'accelerator-sprint-v5'
    }
  };
}

/**
 * Generates a deterministic accelerator chamber for Particle Accelerator Express.
 * Scales dynamically with player mutations, synergies, chaos level, and Fusion Surge waves.
 */
export function generatePortraitAcceleratorRoom(
  seed: number,
  roomIndex: number,
  z: number,
  options?: AcceleratorRoomOptions
): LevelData {
  const safeSeed = (Math.abs(Math.floor(seed)) || 1) >>> 0;
  const safeRoom = Math.max(0, Math.floor(roomIndex));
  const safeZ = Math.max(1, Math.floor(z));

  const modifiers = options?.modifiers ?? DEFAULT_MUTATION_MODIFIERS;
  const isFusionSurge = Boolean(options?.isFusionSurge);
  const power = computePowerIndex(
    modifiers,
    options?.mutationCount ?? 0,
    options?.synergyCount ?? 0,
    safeRoom
  );
  const tier = getIntensityTier(safeRoom, power.powerTier);
  const chaos = power.chaosLevel;

  const element = resolveRoomElement(safeZ);
  const template = selectPortraitTemplate(safeSeed, safeRoom, {
    powerTier: power.powerTier,
    classicOnly: options?.classicOnly,
    isFusionSurge
  });
  const effectiveSeed = mixSeed(safeSeed, safeRoom, 0x51f15e1d);
  const rng = mulberry32(effectiveSeed);

  if (template === 'torus_tower') {
    return buildTorusTowerRoom(
      element,
      effectiveSeed,
      safeRoom,
      tier,
      rng,
      modifiers,
      isFusionSurge
    );
  }

  // Power-aware room width scaling: classic early rooms stay tight (1240-1400);
  // high-power builds and Fusion Surge rooms expand dramatically up to 2480 px.
  let roomWidth: number;
  if (isFusionSurge) {
    roomWidth = clamp(
      SURGE_ROOM_MIN_WIDTH + randInt(rng, 0, SURGE_ROOM_MAX_WIDTH - SURGE_ROOM_MIN_WIDTH),
      SURGE_ROOM_MIN_WIDTH,
      SURGE_ROOM_MAX_WIDTH
    );
  } else if (!options?.classicOnly && power.powerTier >= 2) {
    const bonus = Math.min(780, (power.powerTier - 1) * 190 + chaos * 70);
    const minW = Math.min(2050, SPRINT_ROOM_MIN_WIDTH + bonus * 0.7);
    const maxW = Math.min(SURGE_ROOM_MAX_WIDTH, SPRINT_ROOM_MAX_WIDTH + bonus);
    roomWidth = Math.round(randRange(rng, minW, maxW));
  } else {
    roomWidth = clamp(
      SPRINT_ROOM_MIN_WIDTH + randInt(rng, 0, 160),
      SPRINT_ROOM_MIN_WIDTH,
      SPRINT_ROOM_MAX_WIDTH
    );
  }
  const willHaveCollapse =
    (modifiers.forceCollapseOnEvenRooms && safeRoom % 2 === 1) || tier >= 2 || isFusionSurge;
  const roomHeight = willHaveCollapse ? 960 : PORTRAIT_ROOM_HEIGHT;
  const safeMinY = willHaveCollapse ? 500 : MIN_HEADROOM_PX + 30;
  const safeMaxY = willHaveCollapse ? roomHeight - 190 : PORTRAIT_ROOM_HEIGHT - 64;

  // Conservative reach bonus (85% of real buff) so even imperfect jumps land cleanly
  const velBonus = 1 + Math.max(0, modifiers.speedMultiplier - 1) * 0.7;
  const jumpBonus = 1 + Math.max(0, modifiers.jumpMultiplier - 1) * 0.7;
  const gravBonus = 1 - Math.max(0, 1 - modifiers.gravityMultiplier) * 0.55;
  const maxGapCap = Math.min(
    265,
    Math.round(195 * Math.min(1.36, velBonus * 0.8 + jumpBonus * 0.2))
  );

  const launchWidth = tier >= 2 ? 136 : 148;
  const exitWidth = tier >= 2 ? 140 : 156;
  const makeMidWidth = (cap = 124): number => {
    const raw =
      tier === 0
        ? randInt(rng, 104, 122)
        : tier === 1
          ? randInt(rng, 98, 114)
          : randInt(rng, 90, 106);
    return Math.min(cap, raw);
  };

  const jY = (amp = 14) => randInt(rng, -amp, amp);
  const allowSeven = roomWidth >= 1300;
  const decayMult = modifiers.decaySpeedMultiplier ?? 1;

  let ys: number[];
  let minGapsOverride: Record<number, number> | undefined;

  if (template === 'vertical_zigzag') {
    // Low launch -> sharp zig climb -> deep canyon dip -> bumper ascent -> high portal
    if (allowSeven && rng() < 0.5) {
      ys = [
        572 + jY(10),
        466 + jY(12),
        360 + jY(12),
        258 + jY(10),
        492 + jY(14),
        384 + jY(12),
        276 + jY(10)
      ];
    } else {
      ys = [568 + jY(10), 462 + jY(12), 356 + jY(12), 520 + jY(14), 412 + jY(12), 300 + jY(12)];
    }
  } else if (template === 'phase_sprint') {
    // High launch -> deep descending & rebounding phase valley
    if (allowSeven && rng() < 0.5) {
      ys = [
        274 + jY(10),
        378 + jY(12),
        490 + jY(12),
        562 + jY(10),
        458 + jY(12),
        356 + jY(12),
        268 + jY(10)
      ];
    } else {
      ys = [282 + jY(10), 392 + jY(12), 516 + jY(12), 430 + jY(12), 336 + jY(12), 262 + jY(10)];
    }
  } else if (template === 'tunnel_vault') {
    // Brisk ascending or descending stepped corridor sliced by tall quantum barrier(s)
    const descending = rng() < 0.45;
    if (descending) {
      const midLevel = 368 + jY(12);
      ys = [284 + jY(10), midLevel, midLevel, 452 + jY(12), 512 + jY(12), 564 + jY(10)];
      minGapsOverride = { 1: 92 };
    } else {
      const midLevel = 420 + jY(12);
      ys = [496 + jY(10), 438 + jY(12), midLevel, midLevel, 344 + jY(12), 282 + jY(10)];
      minGapsOverride = { 2: 92 };
    }
  } else if (template === 'wormhole_slingshot') {
    // Low runway -> wormhole slingshot across chasm -> elevated skyway (ascending or diving exit)
    if (roomWidth <= 1340 && rng() < 0.45) {
      ys = [560 + jY(10), 515 + jY(10), 406 + jY(12), 312 + jY(12), 274 + jY(12)];
    } else if (rng() < 0.35) {
      ys = [560 + jY(10), 515 + jY(10), 406 + jY(12), 310 + jY(12), 426 + jY(14), 532 + jY(12)];
    } else {
      ys = [562 + jY(10), 515 + jY(10), 405 + jY(12), 308 + jY(12), 388 + jY(12), 292 + jY(12)];
    }
  } else if (template === 'matter_bounce') {
    // High launch -> plasma bounce -> gas updraft -> cryo/liquid valley -> high portal
    if (allowSeven && rng() < 0.45) {
      ys = [
        286 + jY(10),
        544 + jY(10),
        436 + jY(10),
        332 + jY(10),
        486 + jY(12),
        380 + jY(10),
        280 + jY(10)
      ];
    } else {
      ys = [292 + jY(10), 540 + jY(10), 432 + jY(10), 516 + jY(10), 406 + jY(10), 298 + jY(10)];
    }
  } else if (template === 'cryo_ski_drop') {
    // High summit launch -> blistering downhill Cryo cascade
    if (roomWidth <= 1340 && rng() < 0.55) {
      ys = [224 + jY(8), 314 + jY(10), 404 + jY(10), 492 + jY(10), 576 + jY(10)];
    } else {
      ys = [220 + jY(8), 294 + jY(10), 372 + jY(10), 448 + jY(10), 522 + jY(10), 584 + jY(10)];
    }
  } else if (template === 'orbital_slingshot') {
    // Undulating gravity-well valley
    if (rng() < 0.5) {
      ys = [466 + jY(12), 362 + jY(12), 514 + jY(12), 410 + jY(12), 306 + jY(12), 426 + jY(12)];
    } else {
      ys = [344 + jY(12), 462 + jY(12), 356 + jY(12), 492 + jY(12), 386 + jY(12), 292 + jY(12)];
    }
  } else if (template === 'laser_gauntlet') {
    // laser_gauntlet: undulating BPM laser & moving-platform sprint
    if (allowSeven && rng() < 0.45) {
      ys = [
        486 + jY(10),
        402 + jY(10),
        484 + jY(10),
        396 + jY(10),
        478 + jY(10),
        386 + jY(10),
        296 + jY(10)
      ];
    } else {
      ys = [476 + jY(10), 394 + jY(10), 480 + jY(10), 390 + jY(10), 472 + jY(10), 358 + jY(10)];
    }
  } else if (template === 'antimatter_chase') {
    // High-momentum wave sprint fleeing a Cosmic Clone hunter
    ys = [520 + jY(10), 426 + jY(12), 510 + jY(12), 408 + jY(12), 492 + jY(12), 390 + jY(12)];
  } else if (template === 'gravity_inversion_run') {
    // Smooth horizontal lane that flips player to the ceiling inside localGravityZones
    ys = [530 + jY(8), 490 + jY(10), 495 + jY(10), 500 + jY(10), 460 + jY(10), 420 + jY(10)];
  } else if (template === 'schrodinger_gauntlet') {
    // Stepping ledges under sweeping Observer Beams with superposition shifts
    ys = [526 + jY(10), 456 + jY(10), 390 + jY(10), 476 + jY(10), 396 + jY(10), 336 + jY(10)];
  } else {
    // dive_reactor: high launch descending cascade with cracked shatter floors + plasma bounce
    ys = [248 + jY(8), 344 + jY(10), 438 + jY(10), 532 + jY(10), 452 + jY(10), 372 + jY(10)];
  }

  // Dynamically extend platform chain for wide Fusion Surge / high-power arenas
  const extraSteps = roomWidth > 1480 ? clamp(Math.ceil((roomWidth - 1320) / 168), 1, 8) : 0;
  for (let e = 0; e < extraSteps; e++) {
    const lastY = ys[ys.length - 1];
    const delta = e % 2 === 0 ? -randInt(rng, 40, 84) : randInt(rng, 42, 88);
    const nextY = Math.round(clamp(lastY + delta, safeMinY, safeMaxY));
    ys.push(nextY);
  }

  // Remap ys into [safeMinY, safeMaxY] when collapse jaws shrink the playable corridor
  if (willHaveCollapse) {
    const srcMin = Math.min(...ys);
    const srcMax = Math.max(...ys);
    const srcSpan = Math.max(1, srcMax - srcMin);
    const dstSpan = Math.max(80, safeMaxY - safeMinY);
    ys = ys.map((y) => Math.round(safeMinY + ((y - srcMin) / srcSpan) * dstSpan));
  }

  const midCount = ys.length - 2;
  const midCap = midCount >= 7 ? 116 : midCount >= 5 ? 102 : 122;
  const midWidths = Array.from({ length: midCount }, () => makeMidWidth(midCap));

  const sprintPlatforms = layoutForwardSprintPlatforms(
    ys,
    launchWidth,
    midWidths,
    exitWidth,
    roomWidth,
    rng,
    minGapsOverride,
    {
      velocityMultiplier: velBonus,
      jumpMultiplier: jumpBonus,
      gravityMultiplier: gravBonus,
      maxGapCap,
      minY: safeMinY,
      maxY: safeMaxY
    }
  );

  const extraPlatforms: Platform[] = [];
  const rawSpikes: Spike[] = [];
  const particles: Particle[] = [];
  const wormholes: Wormhole[] = [];
  const rhythmLasers: RhythmLaser[] = [];
  const directionalBumpers: DirectionalBumper[] = [];
  const gravityWells: GravityWell[] = [];
  const localGravityZones: LocalGravityZone[] = [];
  const observerBeams: ObserverBeam[] = [];
  let cosmicClone: CosmicCloneConfig | undefined;
  let collapse: CollapseConfig | undefined;
  let phaseTrigger: 'jump' | undefined;

  const lastMidIdx = sprintPlatforms.length - 2;
  const exitPad = sprintPlatforms[sprintPlatforms.length - 1];

  if (template === 'vertical_zigzag') {
    const bumperIdx = sprintPlatforms.length >= 7 ? 3 : 2;
    tryAddForwardGapBumper(
      directionalBumpers,
      sprintPlatforms[bumperIdx],
      sprintPlatforms[bumperIdx + 1],
      [...sprintPlatforms, ...extraPlatforms],
      560,
      -45
    );

    extraPlatforms.push({
      x: roomWidth - 26,
      y: Math.round(exitPad.y - 104),
      width: 18,
      height: 112,
      kind: 'wall'
    });

    if (tier >= 1) {
      sprintPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
      if (tier === 2) {
        sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng);
        const gapLeft = sprintPlatforms[bumperIdx];
        const gapRight = sprintPlatforms[bumperIdx + 1];
        const laserW = Math.max(40, gapRight.x - (gapLeft.x + gapLeft.width) - 24);
        rhythmLasers.push({
          id: `acc_rl_${safeRoom}`,
          x: Math.round(gapLeft.x + gapLeft.width + 12),
          y: Math.round(Math.max(gapLeft.y, gapRight.y) + 42),
          width: laserW,
          height: 10,
          periodBeats: 4,
          activeBeats: [0, 1],
          phaseOffsetBeats: safeRoom % 2
        });
      }
    }

    const sp1 = makeChasmSpike(sprintPlatforms[1], sprintPlatforms[2], roomHeight, 32);
    if (sp1) rawSpikes.push(sp1);
    if (tier >= 1) {
      const sp2 = makeChasmSpike(
        sprintPlatforms[lastMidIdx - 1],
        sprintPlatforms[lastMidIdx],
        roomHeight,
        32,
        tier === 2 ? 'cyan' : undefined
      );
      if (sp2) rawSpikes.push(sp2);
    }

    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'speed'
    });
  } else if (template === 'phase_sprint') {
    phaseTrigger = 'jump';
    const phases: PlatformPhase[] = ['magenta', 'cyan', 'magenta', 'cyan', 'magenta'];
    for (let i = 0; i < midCount; i++) {
      sprintPlatforms[i + 1].phase = phases[i % phases.length];
    }

    if (tier >= 1) {
      sprintPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      sprintPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
      tryAddForwardGapBumper(
        directionalBumpers,
        sprintPlatforms[lastMidIdx],
        sprintPlatforms[lastMidIdx + 1],
        [...sprintPlatforms, ...extraPlatforms],
        550,
        -45
      );
    }

    if (safeRoom >= 2) {
      const spA = makeChasmSpike(sprintPlatforms[1], sprintPlatforms[2], roomHeight, 30, 'cyan');
      if (spA) rawSpikes.push(spA);
      if (tier >= 1) {
        const spB = makeChasmSpike(
          sprintPlatforms[3],
          sprintPlatforms[4],
          roomHeight,
          32,
          'magenta'
        );
        if (spB) rawSpikes.push(spB);
      }
    }

    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: tier >= 1 && rng() < 0.4 ? 'timeDilation' : 'speed'
    });
  } else if (template === 'tunnel_vault') {
    // Tall screen-spanning thin quantum barrier between the two same-elevation mid platforms
    const leftBarrierIdx = minGapsOverride?.[1] ? 1 : 2;
    const midA = sprintPlatforms[leftBarrierIdx];
    const midB = sprintPlatforms[leftBarrierIdx + 1];
    const gap = midB.x - (midA.x + midA.width);
    const barrierWidth = clamp(Math.round(gap - 52), 28, 42);
    const barrierX = Math.round(midA.x + midA.width + (gap - barrierWidth) / 2);
    const barrierHeight = Math.min(roomHeight - 40, Math.max(midA.y, midB.y) + 32);

    extraPlatforms.push({
      x: barrierX,
      y: 0,
      width: barrierWidth,
      height: barrierHeight
    });

    particles.push({
      x: Math.round(midA.x + midA.width * 0.45),
      y: Math.round(midA.y - 34),
      type: 'tunnel'
    });

    if (leftBarrierIdx !== 1) {
      particles.push({
        x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
        y: Math.round(sprintPlatforms[1].y - 36),
        type: 'speed'
      });
    } else {
      particles.push({
        x: Math.round(sprintPlatforms[3].x + sprintPlatforms[3].width / 2),
        y: Math.round(sprintPlatforms[3].y - 36),
        type: 'speed'
      });
    }

    if (tier >= 1) {
      sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      sprintPlatforms[1].decayMs = getDecayDurationMs(tier, rng);
      tryAddForwardGapBumper(
        directionalBumpers,
        sprintPlatforms[lastMidIdx],
        sprintPlatforms[lastMidIdx + 1],
        [...sprintPlatforms, ...extraPlatforms],
        560,
        -45
      );
    }

    if (safeRoom >= 1) {
      const sp = makeChasmSpike(
        sprintPlatforms[lastMidIdx],
        sprintPlatforms[lastMidIdx + 1],
        roomHeight,
        30,
        tier === 2 ? 'magenta' : undefined
      );
      if (sp) rawSpikes.push(sp);
    }
  } else if (template === 'wormhole_slingshot') {
    const mid1 = sprintPlatforms[1];
    const mid2 = sprintPlatforms[2];

    wormholes.push({
      id: `acc_wh_${safeRoom}`,
      inX: Math.round(mid1.x + mid1.width + 18),
      inY: Math.round(mid1.y - 36),
      inNormalAngleDeg: 180,
      outX: Math.round(mid2.x - 16),
      outY: Math.round(mid2.y - 54),
      outNormalAngleDeg: -35,
      color: element.antiHue
    });

    extraPlatforms.push({
      x: roomWidth - 26,
      y: Math.round(exitPad.y - 100),
      width: 18,
      height: 108,
      kind: 'wall'
    });

    if (tier >= 1) {
      sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      sprintPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
      tryAddForwardGapBumper(
        directionalBumpers,
        sprintPlatforms[lastMidIdx],
        sprintPlatforms[lastMidIdx + 1],
        [...sprintPlatforms, ...extraPlatforms],
        560,
        -45
      );
    }

    const sp1 = makeChasmSpike(
      sprintPlatforms[2],
      sprintPlatforms[3],
      roomHeight,
      30,
      tier === 2 ? 'cyan' : undefined
    );
    if (sp1) rawSpikes.push(sp1);

    particles.push({
      x: Math.round(mid1.x + mid1.width * 0.45),
      y: Math.round(mid1.y - 34),
      type: 'speed'
    });
  } else if (template === 'matter_bounce') {
    sprintPlatforms[1].matterState = 'plasma';
    sprintPlatforms[2].matterState = 'cryo';
    sprintPlatforms[3].matterState = rng() < 0.5 ? 'liquid' : 'plasma';
    sprintPlatforms[4].matterState = 'cryo';
    sprintPlatforms[lastMidIdx].matterState = 'cryo';
    sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng);

    // Gas updraft plume bridging Plasma launch [1] to Cryo terrace [2]
    const p1 = sprintPlatforms[1];
    const p2 = sprintPlatforms[2];
    const gasGap = p2.x - (p1.x + p1.width);
    if (gasGap >= 50) {
      const gasY = Math.max(40, p2.y - 110);
      const gasBottom = Math.min(roomHeight - 36, p1.y + 20);
      extraPlatforms.push({
        x: Math.round(p1.x + p1.width + 8),
        y: Math.round(gasY),
        width: Math.round(gasGap - 16),
        height: Math.max(120, Math.round(gasBottom - gasY)),
        matterState: 'gas'
      });
    }

    if (tier >= 1) {
      tryAddForwardGapBumper(
        directionalBumpers,
        sprintPlatforms[2],
        sprintPlatforms[3],
        [...sprintPlatforms, ...extraPlatforms],
        560,
        -45
      );
    }
    if (tier === 2) {
      sprintPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
    }

    const sp1 = makeChasmSpike(
      sprintPlatforms[lastMidIdx],
      sprintPlatforms[lastMidIdx + 1],
      roomHeight,
      30,
      tier === 2 ? 'magenta' : undefined
    );
    if (sp1) rawSpikes.push(sp1);

    particles.push({
      x: Math.round(sprintPlatforms[2].x + sprintPlatforms[2].width / 2),
      y: Math.round(sprintPlatforms[2].y - 36),
      type: 'speed'
    });
  } else if (template === 'cryo_ski_drop') {
    // High summit launch -> blistering downhill Cryo cascade
    for (let i = 0; i <= lastMidIdx; i++) {
      sprintPlatforms[i].matterState = 'cryo';
    }

    if (tier >= 1) {
      sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng);
      tryAddForwardGapBumper(
        directionalBumpers,
        sprintPlatforms[2],
        sprintPlatforms[3],
        [...sprintPlatforms, ...extraPlatforms],
        530,
        -38
      );
    }
    if (tier === 2) {
      sprintPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
    }

    const sp1 = makeChasmSpike(sprintPlatforms[1], sprintPlatforms[2], roomHeight, 32);
    if (sp1) rawSpikes.push(sp1);
    const sp2 = makeChasmSpike(
      sprintPlatforms[lastMidIdx],
      sprintPlatforms[lastMidIdx + 1],
      roomHeight,
      32,
      tier === 2 ? 'cyan' : undefined
    );
    if (sp2) rawSpikes.push(sp2);

    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 34),
      type: 'speed'
    });
  } else if (template === 'orbital_slingshot') {
    // Alternating attract / repel Gravity Wells curving jump arcs over gaps
    const p1 = sprintPlatforms[1];
    const p2 = sprintPlatforms[2];
    const p3 = sprintPlatforms[3];
    const p4 = sprintPlatforms[4];

    gravityWells.push({
      x: Math.round((p1.x + p1.width + p2.x) / 2),
      y: Math.round(clamp(Math.min(p1.y, p2.y) - 44, MIN_HEADROOM_PX, roomHeight - 160)),
      radius: 135,
      strength: 520,
      polarity: 'attract'
    });

    gravityWells.push({
      x: Math.round((p3.x + p3.width + p4.x) / 2),
      y: Math.round(clamp(Math.max(p3.y, p4.y) - 16, MIN_HEADROOM_PX + 20, roomHeight - 120)),
      radius: 135,
      strength: 540,
      polarity: 'repel'
    });

    if (tier >= 1) {
      sprintPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
      const p5 = sprintPlatforms[5];
      gravityWells.push({
        x: Math.round((p4.x + p4.width + p5.x) / 2),
        y: Math.round(clamp(Math.min(p4.y, p5.y) - 44, MIN_HEADROOM_PX, roomHeight - 150)),
        radius: 130,
        strength: 500,
        polarity: 'attract'
      });
    }
    if (tier === 2) {
      sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng);
    }

    const sp1 = makeChasmSpike(sprintPlatforms[1], sprintPlatforms[2], roomHeight, 30);
    if (sp1) rawSpikes.push(sp1);
    const sp2 = makeChasmSpike(
      sprintPlatforms[3],
      sprintPlatforms[4],
      roomHeight,
      30,
      tier === 2 ? 'magenta' : undefined
    );
    if (sp2) rawSpikes.push(sp2);

    particles.push({
      x: Math.round(p1.x + p1.width / 2),
      y: Math.round(p1.y - 36),
      type: 'speed'
    });
  } else if (template === 'laser_gauntlet') {
    // laser_gauntlet: BPM rhythm lasers + moving platform + forward bumper
    const movingPlat = sprintPlatforms[2];
    const targetMoveY = Math.round(
      clamp(movingPlat.y - 26, MIN_HEADROOM_PX + 30, PORTRAIT_ROOM_HEIGHT - 84)
    );
    movingPlat.movesTo = { y: targetMoveY, time: 1800 };

    const g1Left = sprintPlatforms[1];
    const g1Right = sprintPlatforms[2];
    const g1Gap = g1Right.x - (g1Left.x + g1Left.width);
    if (g1Gap >= 52) {
      rhythmLasers.push({
        id: `acc_rl_a_${safeRoom}`,
        x: Math.round(g1Left.x + g1Left.width + 8),
        y: Math.round(Math.max(g1Left.y, g1Right.y) + 28),
        width: Math.round(g1Gap - 16),
        height: 10,
        periodBeats: 4,
        activeBeats: [0, 1],
        phaseOffsetBeats: safeRoom % 2
      });
    }

    const g2Left = sprintPlatforms[3];
    const g2Right = sprintPlatforms[4];
    const g2Gap = g2Right.x - (g2Left.x + g2Left.width);
    if (g2Gap >= 52) {
      rhythmLasers.push({
        id: `acc_rl_b_${safeRoom}`,
        x: Math.round(g2Left.x + g2Left.width + 8),
        y: Math.round(Math.max(g2Left.y, g2Right.y) + 28),
        width: Math.round(g2Gap - 16),
        height: 10,
        periodBeats: 4,
        activeBeats: [2, 3],
        phaseOffsetBeats: safeRoom % 2
      });
    }

    tryAddForwardGapBumper(
      directionalBumpers,
      sprintPlatforms[lastMidIdx],
      sprintPlatforms[lastMidIdx + 1],
      [...sprintPlatforms, ...extraPlatforms],
      550,
      -42
    );

    if (tier >= 1) {
      sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng, decayMult);
    }
    if (tier >= 2) {
      sprintPlatforms[3].decayMs = getDecayDurationMs(tier, rng, decayMult);
    }

    const sp1 = makeChasmSpike(sprintPlatforms[2], sprintPlatforms[3], roomHeight, 30);
    if (sp1) rawSpikes.push(sp1);

    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'speed'
    });
  } else if (template === 'antimatter_chase') {
    cosmicClone = {
      delayMs: Math.max(1150, 1750 - tier * 110 - chaos * 60),
      startAfterMs: 650
    };
    for (let i = 1; i < sprintPlatforms.length - 1; i += 2) {
      sprintPlatforms[i].decayMs = getDecayDurationMs(tier, rng, decayMult);
    }
    tryAddForwardGapBumper(
      directionalBumpers,
      sprintPlatforms[1],
      sprintPlatforms[2],
      [...sprintPlatforms, ...extraPlatforms],
      570,
      -42
    );
    tryAddForwardGapBumper(
      directionalBumpers,
      sprintPlatforms[lastMidIdx],
      sprintPlatforms[lastMidIdx + 1],
      [...sprintPlatforms, ...extraPlatforms],
      570,
      -42
    );
    const sp1 = makeChasmSpike(sprintPlatforms[2], sprintPlatforms[3], roomHeight, 32);
    if (sp1) rawSpikes.push(sp1);
    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'speed'
    });
  } else if (template === 'gravity_inversion_run') {
    // Inverted gravity corridor positioned cleanly above walking level with guaranteed ceiling catch
    const midPlat = sprintPlatforms[2];
    const zoneX = Math.round(midPlat.x + 12);
    const zoneW = Math.max(120, Math.round(midPlat.width - 24));
    const ceilY = Math.round(
      willHaveCollapse ? Math.max(330, midPlat.y - 250) : clamp(midPlat.y - 250, 110, 240)
    );
    const zoneTop = ceilY + 18;
    const zoneH = Math.max(120, Math.round(midPlat.y - 75 - zoneTop));
    localGravityZones.push({
      x: zoneX,
      y: zoneTop,
      width: zoneW,
      height: zoneH,
      gravitySign: -1,
      gravityScale: 0.9
    });
    // Guarantee solid overhead ceiling covering the entire inverted gravity zone
    extraPlatforms.push({
      x: Math.max(0, zoneX - 18),
      y: ceilY,
      width: Math.min(roomWidth - Math.max(0, zoneX - 18), zoneW + 36),
      height: 22,
      matterState: 'cryo'
    });

    if (sprintPlatforms.length >= 6) {
      sprintPlatforms[3].matterState = 'plasma';
      if (willHaveCollapse) {
        sprintPlatforms[3].y = Math.max(625, sprintPlatforms[3].y);
      }
      sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng, decayMult);
    }
    const sp1 = makeChasmSpike(sprintPlatforms[1], sprintPlatforms[2], roomHeight, 32);
    if (sp1) rawSpikes.push(sp1);
    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'speed'
    });
  } else if (template === 'schrodinger_gauntlet') {
    // Superposed ledges swept by rotating/panning Observer Beams
    const p1 = sprintPlatforms[1];
    const p3 = sprintPlatforms[3];
    p1.superposition = {
      altX: p1.x,
      altY: Math.max(MIN_HEADROOM_PX + 20, p1.y - 44),
      periodMs: 2800,
      lockDurationMs: 3400
    };
    p3.superposition = {
      altX: p3.x,
      altY: Math.max(MIN_HEADROOM_PX + 20, p3.y - 48),
      periodMs: 2600,
      lockDurationMs: 3400
    };
    observerBeams.push({
      x: Math.round((p1.x + p3.x) / 2),
      y: 210,
      sweepAngleDeg: 145,
      speedDegPerSec: 42 + Math.min(20, chaos * 4),
      range: 460
    });
    if (roomWidth >= 1650 && sprintPlatforms.length >= 7) {
      observerBeams.push({
        x: Math.round(sprintPlatforms[lastMidIdx].x),
        y: 220,
        sweepAngleDeg: 140,
        speedDegPerSec: -(40 + Math.min(18, chaos * 4)),
        range: 440
      });
    }
    sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng, decayMult);
    const sp1 = makeChasmSpike(sprintPlatforms[2], sprintPlatforms[3], roomHeight, 30);
    if (sp1) rawSpikes.push(sp1);
    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'timeDilation'
    });
  } else {
    // dive_reactor: cracked shatter slabs descending into plasma launch + wormhole
    sprintPlatforms[1].cracked = true;
    sprintPlatforms[1].crackedMinVy = 600;
    sprintPlatforms[2].cracked = true;
    sprintPlatforms[2].crackedMinVy = 600;
    sprintPlatforms[3].matterState = 'plasma';
    if (willHaveCollapse) {
      sprintPlatforms[3].y = Math.max(625, sprintPlatforms[3].y);
    }
    sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng, decayMult);

    const whA = sprintPlatforms[3];
    const whB = sprintPlatforms[4];
    wormholes.push({
      id: `acc_dr_wh_${safeRoom}`,
      inX: Math.round(whA.x + whA.width + 18),
      inY: Math.round(whA.y - 48),
      inNormalAngleDeg: 180,
      outX: Math.round(whB.x - 16),
      outY: Math.round(whB.y - 54),
      outNormalAngleDeg: -26,
      color: element.antiHue
    });
    const sp1 = makeChasmSpike(sprintPlatforms[1], sprintPlatforms[2], roomHeight, 30);
    if (sp1) rawSpikes.push(sp1);
    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'speed'
    });
  }

  // Clamp any plasma pads in collapse rooms to y >= 625 so apex stays below COLLAPSE_TOP_START_Y (280)
  if (willHaveCollapse) {
    for (const p of sprintPlatforms) {
      if (p.matterState === 'plasma' && p.y < 625) {
        p.y = 625;
      }
    }
  }

  // Scale any existing decayMs from classic templates with the player's Overclock decaySpeedMultiplier
  if (decayMult < 0.999) {
    for (const p of sprintPlatforms) {
      if (p.decayMs !== undefined) {
        p.decayMs = Math.round(clamp(p.decayMs * decayMult, 340, 1200));
      }
    }
  }

  // Multi-mechanic stacking overlays (Tier 1+ adds secondary hazards; Tier 3+ / Surge stacks 3 layers)
  // Avoid placing overlay lasers or wormholes inside the same gap as a tunnel_vault barrier wall.
  const isGapBlockedByWall = (leftP: Platform, rightP: Platform): boolean =>
    extraPlatforms.some(
      (ep) =>
        ep.matterState !== 'gas' &&
        ep.height >= 120 &&
        ep.x < rightP.x &&
        ep.x + ep.width > leftP.x + leftP.width
    );

  if (tier >= 1 && template !== 'laser_gauntlet' && rhythmLasers.length === 0) {
    const gapIdx = Math.min(sprintPlatforms.length - 3, Math.max(1, 2));
    const altGapIdx = Math.min(sprintPlatforms.length - 2, gapIdx + 1);
    const chosenIdx = !isGapBlockedByWall(sprintPlatforms[gapIdx], sprintPlatforms[gapIdx + 1])
      ? gapIdx
      : !isGapBlockedByWall(sprintPlatforms[altGapIdx], sprintPlatforms[altGapIdx + 1])
        ? altGapIdx
        : -1;
    if (chosenIdx >= 0) {
      const leftP = sprintPlatforms[chosenIdx];
      const rightP = sprintPlatforms[chosenIdx + 1];
      const gapW = rightP.x - (leftP.x + leftP.width);
      if (gapW >= 54) {
        rhythmLasers.push({
          id: `acc_ov_rl_${safeRoom}`,
          x: Math.round(leftP.x + leftP.width + Math.floor(gapW / 2) - 6),
          y: Math.round(Math.max(MIN_HEADROOM_PX, Math.min(leftP.y, rightP.y) - 10)),
          width: 12,
          height: Math.round(Math.max(90, Math.abs(rightP.y - leftP.y) + 70)),
          periodBeats: 4,
          activeBeats: [tier >= 3 || chaos >= 2 ? 0 : 2],
          phaseOffsetBeats: safeRoom % 2
        });
      }
    }
  }

  // Secondary wormhole on wide Fusion Surge or Tier 3+ rooms that don't already have one
  if ((isFusionSurge || tier >= 3) && wormholes.length === 0 && sprintPlatforms.length >= 6) {
    const src = sprintPlatforms[lastMidIdx - 1];
    const dst = sprintPlatforms[lastMidIdx];
    if (!isGapBlockedByWall(src, dst)) {
      wormholes.push({
        id: `acc_surge_wh_${safeRoom}`,
        inX: Math.round(src.x + src.width + 18),
        inY: Math.round(src.y - 40),
        inNormalAngleDeg: 180,
        outX: Math.round(dst.x - 16),
        outY: Math.round(dst.y - 52),
        outNormalAngleDeg: -24,
        color: element.antiHue
      });
    }
  }

  // Build-reactive injections: tailor rooms to the player's own mutations!
  if (
    modifiers.tunnelRegenIntervalMs > 0 &&
    template !== 'tunnel_vault' &&
    sprintPlatforms.length >= 5
  ) {
    const tLeft = sprintPlatforms[1];
    const tRight = sprintPlatforms[2];
    const tGap = tRight.x - (tLeft.x + tLeft.width);
    if (tGap >= 70) {
      const bw = 28;
      extraPlatforms.push({
        x: Math.round(tLeft.x + tLeft.width + (tGap - bw) / 2),
        y: 0,
        width: bw,
        height: Math.min(roomHeight - 40, Math.max(tLeft.y, tRight.y) + 30)
      });
      particles.push({
        x: Math.round(tLeft.x + tLeft.width * 0.5),
        y: Math.round(tLeft.y - 34),
        type: 'tunnel'
      });
    }
  }

  if (
    (modifiers.broglieWallWakeDurationMs > 0 || modifiers.wallBounceBoostMultiplier > 1.05) &&
    !extraPlatforms.some((p) => p.kind === 'wall')
  ) {
    extraPlatforms.push({
      x: roomWidth - 26,
      y: Math.round(exitPad.y - 108),
      width: 18,
      height: 112,
      kind: 'wall'
    });
  }

  if (modifiers.phaseDashInvulnMs > 0 && sprintPlatforms.length >= 5) {
    const targetPad = sprintPlatforms[2];
    if (targetPad.width >= 100 && !targetPad.cracked) {
      rhythmLasers.push({
        id: `acc_pd_rl_${safeRoom}`,
        x: Math.round(targetPad.x + targetPad.width / 2 - 8),
        y: Math.round(targetPad.y - 42),
        width: 14,
        height: 42,
        periodBeats: 4,
        activeBeats: [0, 2],
        phaseOffsetBeats: safeRoom % 2
      });
    }
  }

  // Inject Cosmic Clone when forced by Overclock mutation or at Tier 3+ / Fusion Surge
  if (!cosmicClone && (modifiers.forceCosmicClone || tier >= 3 || (isFusionSurge && rng() < 0.6))) {
    cosmicClone = {
      delayMs: Math.max(1150, 1850 - tier * 105 - chaos * 55),
      startAfterMs: 700
    };
  }

  const parTimeMs = isFusionSurge
    ? Math.max(7600, Math.round(roomWidth * 4.4))
    : tier === 0
      ? 7400
      : tier === 1
        ? 6600
        : Math.max(5400, 6200 - Math.min(800, chaos * 140));

  // Overheat Collapse (Pillar 5) on Tier 2+, Fusion Surge, or when forced by Singularity Core
  if (
    modifiers.forceCollapseOnEvenRooms && safeRoom % 2 === 1 ? true : tier >= 2 || isFusionSurge
  ) {
    const delayMs =
      modifiers.forceCollapseOnEvenRooms && safeRoom % 2 === 1
        ? 3600
        : Math.round(parTimeMs * 1.55);
    collapse = {
      speedY: Math.min(34, 15 + chaos * 3 + (isFusionSurge ? 4 : 0)),
      delayMs
    };
  }

  const launchPad = sprintPlatforms[0];

  const playerSpawn = {
    x: Math.round(launchPad.x + launchPad.width / 2),
    y: Math.round(launchPad.y - 32)
  };
  const door = {
    x: Math.round(exitPad.x + exitPad.width / 2),
    y: Math.round(exitPad.y - 32)
  };

  // Guarantee zero overlap between spawn, door, walkable surfaces, and spikes
  const safeSpikes = rawSpikes.filter((spike) =>
    isSpikeSafe(spike, roomWidth, roomHeight, playerSpawn, door, sprintPlatforms)
  );
  const platforms: Platform[] = [...sprintPlatforms, ...extraPlatforms];

  return {
    id: `accelerator-${safeZ}`,
    symbol: element.symbol,
    atom: element.name,
    width: roomWidth,
    height: roomHeight,
    hue: element.hue,
    antiHue: element.antiHue,
    archetype: template,
    roomCameraMode: 'follow',
    parTimeMs,
    parJumps: midCount + 1,
    player: { position: playerSpawn },
    door,
    platforms,
    spikes: safeSpikes,
    particles,
    ...(phaseTrigger ? { phaseTrigger } : {}),
    ...(wormholes.length > 0 ? { wormholes } : {}),
    ...(rhythmLasers.length > 0 ? { rhythmLasers } : {}),
    ...(directionalBumpers.length > 0 ? { directionalBumpers } : {}),
    ...(gravityWells.length > 0 ? { gravityWells } : {}),
    ...(localGravityZones.length > 0 ? { localGravityZones } : {}),
    ...(observerBeams.length > 0 ? { observerBeams } : {}),
    ...(cosmicClone ? { cosmicClone } : {}),
    ...(collapse ? { collapse } : {}),
    ...(options?.includeChronoAnomalies &&
    !options?.classicOnly &&
    safeRoom >= 4 &&
    safeRoom % 4 === 0
      ? { timeLoop: { durationMs: 6500, maxClones: 1 } }
      : {}),
    meta: {
      seed: effectiveSeed,
      generatorVersion: 'accelerator-sprint-v5'
    }
  };
}
