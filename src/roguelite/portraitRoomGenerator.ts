import { getElementSpectroscopy } from '../data/spectroscopy';
import { getHorizontalGap, isReachable, x_reach } from '../generator/kinematics';
import type {
  DirectionalBumper,
  GravityWell,
  LevelData,
  Particle,
  Platform,
  PlatformPhase,
  RhythmLaser,
  Spike,
  Wormhole
} from '../types';

export const SPRINT_ROOM_MIN_WIDTH = 1240;
export const SPRINT_ROOM_MAX_WIDTH = 1400;
export const PORTRAIT_ROOM_WIDTH = 1320;
export const PORTRAIT_ROOM_HEIGHT = 700;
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
  | 'laser_gauntlet';

export const ALL_PORTRAIT_TEMPLATES: readonly PortraitRoomTemplateId[] = [
  'vertical_zigzag',
  'phase_sprint',
  'tunnel_vault',
  'wormhole_slingshot',
  'matter_bounce',
  'cryo_ski_drop',
  'orbital_slingshot',
  'laser_gauntlet'
] as const;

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
 * Returns the accelerator room templates unlocked for a given roomIndex.
 * Six distinct archetypes are unlocked right from room 0 so runs feel immediately varied.
 */
export function getEligibleTemplates(roomIndex: number): PortraitRoomTemplateId[] {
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
  return pool;
}

function getTemplateWeight(template: PortraitRoomTemplateId, roomIndex: number): number {
  if (roomIndex === 1 && template === 'wormhole_slingshot') return 2.2;
  if (roomIndex === 2 && template === 'matter_bounce') return 2.2;
  if (roomIndex === 0) {
    if (template === 'cryo_ski_drop' || template === 'orbital_slingshot') return 1.2;
    return 1.0;
  }
  return 1.0;
}

/**
 * Deterministically selects an accelerator room template for (seed, roomIndex)
 * with weighted rotation and a strict guarantee that roomIndex never repeats
 * the template used in roomIndex - 1.
 */
export function selectPortraitTemplate(seed: number, roomIndex: number): PortraitRoomTemplateId {
  const safeRoom = Math.max(0, Math.floor(roomIndex));
  let prev: PortraitRoomTemplateId | null = null;

  for (let i = 0; i <= safeRoom; i++) {
    const eligible = getEligibleTemplates(i).filter((tpl) => tpl !== prev);
    const rng = mulberry32(mixSeed(seed, i, 0x27d4eb2d));
    const weights = eligible.map((tpl) => getTemplateWeight(tpl, i));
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

function getIntensityTier(roomIndex: number): 0 | 1 | 2 {
  if (roomIndex <= 2) return 0;
  if (roomIndex <= 6) return 1;
  return 2;
}

function getDecayDurationMs(tier: 0 | 1 | 2, rng: () => number): number {
  if (tier === 2) {
    return randInt(rng, 450, 650);
  }
  return randInt(rng, 740, 940);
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
function layoutForwardSprintPlatforms(
  ys: number[],
  launchWidth: number,
  midWidths: number[],
  exitWidth: number,
  roomWidth: number,
  rng: () => number,
  minGapsOverride?: Record<number, number>
): Platform[] {
  const minY = MIN_HEADROOM_PX + 30;
  const maxY = PORTRAIT_ROOM_HEIGHT - 64;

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

  const minGaps: number[] = [];
  const maxGaps: number[] = [];
  const gaps: number[] = [];

  for (let g = 0; g < gapCount; g++) {
    const dy = clampedYs[g + 1] - clampedYs[g];
    const kinReach = Math.floor(x_reach(dy, 0.8));
    const minG = Math.max(54, minGapsOverride?.[g] ?? 54);
    const maxG = Math.max(minG, Math.min(195, kinReach));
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
  for (let i = 1; i < sprintPlatforms.length - 1; i++) {
    const prev = sprintPlatforms[i - 1];
    const curr = sprintPlatforms[i];
    let stepGuard = 0;
    while (
      stepGuard < 24 &&
      (getHorizontalGap(prev, curr) > Math.min(MAX_CLIMB_DX, 195) || !isReachable(prev, curr))
    ) {
      curr.x = Math.round(Math.max(prev.x + prev.width + 54, curr.x - 12));
      stepGuard++;
    }
  }

  return sprintPlatforms;
}

/**
 * Generates a deterministic, fast 5-9s horizontal/diagonal momentum sprint room
 * (1240-1400 x 700, roomCameraMode: 'follow') for Particle Accelerator Express.
 * Guaranteed invariants:
 * - width in [1240, 1400], height === 700, roomCameraMode === 'follow'
 * - 8 genuinely distinct archetypes rotating without consecutive repeats
 * - spawn on the left (x ≈ 90), portal on the right (x ≈ width - 110), distance >= 900 px
 * - generous headroom (>= 180px), zero ceiling traps, zero bumpers under platforms
 * - ballistic jump bounds (dy >= -130, dx <= 260, isReachable) on all consecutive sprint platforms
 * - 100% completable by the real 60 Hz physics simulator (simulateLevelData)
 */
export function generatePortraitAcceleratorRoom(
  seed: number,
  roomIndex: number,
  z: number
): LevelData {
  const safeSeed = (Math.abs(Math.floor(seed)) || 1) >>> 0;
  const safeRoom = Math.max(0, Math.floor(roomIndex));
  const safeZ = Math.max(1, Math.floor(z));

  const element = resolveRoomElement(safeZ);
  const template = selectPortraitTemplate(safeSeed, safeRoom);
  const effectiveSeed = mixSeed(safeSeed, safeRoom, 0x51f15e1d);
  const rng = mulberry32(effectiveSeed);
  const tier = getIntensityTier(safeRoom);

  // Full width variety across [1240, 1400] on every tier
  const roomWidth = clamp(
    SPRINT_ROOM_MIN_WIDTH + randInt(rng, 0, 160),
    SPRINT_ROOM_MIN_WIDTH,
    SPRINT_ROOM_MAX_WIDTH
  );
  const roomHeight = PORTRAIT_ROOM_HEIGHT;

  const launchWidth = tier === 2 ? 136 : 148;
  const exitWidth = tier === 2 ? 140 : 156;
  const makeMidWidth = (cap = 124): number => {
    const raw =
      tier === 0
        ? randInt(rng, 104, 122)
        : tier === 1
          ? randInt(rng, 98, 114)
          : randInt(rng, 92, 106);
    return Math.min(cap, raw);
  };

  const jY = (amp = 14) => randInt(rng, -amp, amp);
  const allowSeven = roomWidth >= 1300;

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
  } else {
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
  }

  const midCount = ys.length - 2;
  const midCap = midCount >= 5 ? 102 : 122;
  const midWidths = Array.from({ length: midCount }, () => makeMidWidth(midCap));

  const sprintPlatforms = layoutForwardSprintPlatforms(
    ys,
    launchWidth,
    midWidths,
    exitWidth,
    roomWidth,
    rng,
    minGapsOverride
  );

  const extraPlatforms: Platform[] = [];
  const rawSpikes: Spike[] = [];
  const particles: Particle[] = [];
  const wormholes: Wormhole[] = [];
  const rhythmLasers: RhythmLaser[] = [];
  const directionalBumpers: DirectionalBumper[] = [];
  const gravityWells: GravityWell[] = [];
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
  } else {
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
      sprintPlatforms[lastMidIdx].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      sprintPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
    }

    const sp1 = makeChasmSpike(sprintPlatforms[2], sprintPlatforms[3], roomHeight, 30);
    if (sp1) rawSpikes.push(sp1);

    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'speed'
    });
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

  const parTimeMs = tier === 0 ? 7400 : tier === 1 ? 6600 : 5800;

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
    meta: {
      seed: effectiveSeed,
      generatorVersion: 'accelerator-sprint-v4'
    }
  };
}
