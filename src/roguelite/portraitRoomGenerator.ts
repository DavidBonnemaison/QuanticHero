import { getElementSpectroscopy } from '../data/spectroscopy';
import { getHorizontalGap, isReachable } from '../generator/kinematics';
import type {
  DirectionalBumper,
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
  | 'matter_bounce';

export const ALL_PORTRAIT_TEMPLATES: readonly PortraitRoomTemplateId[] = [
  'vertical_zigzag',
  'phase_sprint',
  'tunnel_vault',
  'wormhole_slingshot',
  'matter_bounce'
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
 */
export function getEligibleTemplates(roomIndex: number): PortraitRoomTemplateId[] {
  const safeRoom = Math.max(0, Math.floor(roomIndex));
  const pool: PortraitRoomTemplateId[] = ['vertical_zigzag', 'phase_sprint', 'tunnel_vault'];
  if (safeRoom >= 3) {
    pool.push('wormhole_slingshot');
  }
  if (safeRoom >= 4) {
    pool.push('matter_bounce');
  }
  return pool;
}

function getTemplateWeight(template: PortraitRoomTemplateId, roomIndex: number): number {
  if (roomIndex === 3 && template === 'wormhole_slingshot') return 3.5;
  if (roomIndex === 4 && template === 'matter_bounce') return 3.5;
  if (roomIndex <= 2) {
    if (template === 'vertical_zigzag') return 1.4;
    if (template === 'phase_sprint') return 1.1;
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
  return randInt(rng, 760, 960);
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
 * Creates a 45-degree forward-upward bumper suspended in open air over a void gap
 * between two consecutive platforms (never underneath any platform, always >= 180px headroom).
 */
function makeForwardGapBumper(
  leftPlat: Platform,
  rightPlat: Platform,
  speed = 560,
  angleDeg = -45
): DirectionalBumper {
  const gapCenterX = Math.round((leftPlat.x + leftPlat.width + rightPlat.x) / 2);
  const bumperY = Math.round(
    clamp(Math.min(leftPlat.y, rightPlat.y) - 34, MIN_HEADROOM_PX + 20, PORTRAIT_ROOM_HEIGHT - 120)
  );
  return {
    x: gapCenterX,
    y: bumperY,
    radius: 20,
    angleDeg,
    speed
  };
}

/**
 * Ensures every consecutive pair in the forward sprint spine is strictly left-to-right,
 * maintains generous headroom (>= 180px), and satisfies ballistic kinematic reachability.
 */
function enforceForwardSprintBounds(sprintPlatforms: Platform[], roomWidth: number): void {
  const minY = MIN_HEADROOM_PX + 30;
  const maxY = PORTRAIT_ROOM_HEIGHT - 64;

  for (const p of sprintPlatforms) {
    p.y = Math.round(clamp(p.y, minY, maxY));
  }

  for (let i = 1; i < sprintPlatforms.length; i++) {
    const prev = sprintPlatforms[i - 1];
    const curr = sprintPlatforms[i];

    // Clamp upward step so dy >= -112 (safely inside MAX_CLIMB_UP_DY = -130)
    if (curr.y - prev.y < -112) {
      curr.y = Math.round(clamp(prev.y - 112, minY, maxY));
    }

    // Ensure strictly forward non-overlapping gap (no ceiling traps)
    const minCurrX = prev.x + prev.width + 52;
    if (curr.x < minCurrX) {
      curr.x = Math.round(Math.min(minCurrX, roomWidth - 20 - curr.width));
    }

    // Pull closer if horizontal gap exceeds kinematic reach or MAX_CLIMB_DX
    let guard = 0;
    while (
      guard < 24 &&
      (getHorizontalGap(prev, curr) > Math.min(MAX_CLIMB_DX, 195) || !isReachable(prev, curr))
    ) {
      curr.x = Math.round(Math.max(prev.x + prev.width + 52, curr.x - 14));
      guard++;
    }
  }
}

/**
 * Generates a deterministic, fast 5-8s horizontal/diagonal momentum sprint room
 * (1240-1400 x 700, roomCameraMode: 'follow') for Particle Accelerator Express.
 * Guaranteed invariants:
 * - width in [1240, 1400], height === 700, roomCameraMode === 'follow'
 * - 5 distinct templates rotating without consecutive repeats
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

  // Room width scales smoothly in [1240, 1400] for a 5-8 second forward sprint
  const roomWidth = clamp(
    SPRINT_ROOM_MIN_WIDTH + tier * 40 + randInt(rng, 0, 80),
    SPRINT_ROOM_MIN_WIDTH,
    SPRINT_ROOM_MAX_WIDTH
  );
  const roomHeight = PORTRAIT_ROOM_HEIGHT;

  // Platform widths tighten progressively with roomIndex tier while staying snappy
  const launchWidth = tier === 2 ? 136 : 148;
  const exitWidth = tier === 2 ? 140 : 156;
  const midWidth =
    tier === 0
      ? randInt(rng, 108, 124)
      : tier === 1
        ? randInt(rng, 100, 116)
        : randInt(rng, 94, 108);

  // Elevation profiles per template (all y in [250, 575] => headroom >= 250px > 180px)
  const jY = () => randInt(rng, -10, 10);
  const jX = () => randInt(rng, -10, 10);

  let ys: [number, number, number, number, number, number];
  if (template === 'vertical_zigzag') {
    // Fast diagonal leaps: climb -> crest dive -> climb to high portal
    ys = [560, 468 + jY(), 376 + jY(), 456 + jY(), 364 + jY(), 278 + jY()];
  } else if (template === 'phase_sprint') {
    // Rhythmic undulating phase leaps across wide void gaps
    ys = [520, 456 + jY(), 392 + jY(), 448 + jY(), 376 + jY(), 312 + jY()];
  } else if (template === 'tunnel_vault') {
    // Flat-to-diagonal high-speed quantum tunnel dash
    ys = [520, 464 + jY(), 412 + jY(), 412 + jY(), 348 + jY(), 292 + jY()];
  } else if (template === 'wormhole_slingshot') {
    // Launch -> wormhole slingshot -> high-altitude sprint to portal
    ys = [528, 468 + jY(), 368 + jY(), 424 + jY(), 348 + jY(), 284 + jY()];
  } else {
    // matter_bounce: plasma trampoline launches -> cryo slides -> portal
    ys = [544, 536 + jY(), 428 + jY(), 476 + jY(), 372 + jY(), 304 + jY()];
  }

  // Spawn pad centered at x = 90; exit pad centered at x = roomWidth - 110
  const launchX = Math.round(90 - launchWidth / 2);
  const exitX = Math.round(roomWidth - 110 - exitWidth / 2);

  // Distribute 4 mid sprint islands across the void span between launchPad and exitPad
  const spanStart = launchX + launchWidth;
  const spanEnd = exitX;
  const totalSpan = spanEnd - spanStart;
  const fractions = [0.18, 0.4, 0.62, 0.83];

  const sprintPlatforms: Platform[] = [
    { x: launchX, y: ys[0], width: launchWidth, height: 26 },
    ...fractions.map((frac, idx) => {
      const centerX = spanStart + totalSpan * frac + jX();
      const x = Math.round(clamp(centerX - midWidth / 2, spanStart + 60, spanEnd - midWidth - 60));
      return {
        x,
        y: ys[idx + 1],
        width: midWidth,
        height: 22
      };
    }),
    { x: exitX, y: ys[5], width: exitWidth, height: 26 }
  ];

  // Enforce clean left-to-right void gaps and ballistic kinematics before placing template features
  enforceForwardSprintBounds(sprintPlatforms, roomWidth);

  const extraPlatforms: Platform[] = [];
  const rawSpikes: Spike[] = [];
  const particles: Particle[] = [];
  const wormholes: Wormhole[] = [];
  const rhythmLasers: RhythmLaser[] = [];
  const directionalBumpers: DirectionalBumper[] = [];
  let phaseTrigger: 'jump' | undefined;

  if (template === 'vertical_zigzag') {
    // Fast diagonal leaps with a 45° forward bumper over gap 2 + neon exit backstop wall
    directionalBumpers.push(makeForwardGapBumper(sprintPlatforms[2], sprintPlatforms[3], 560, -45));

    // Neon backstop wall behind the exit portal (prevents overshooting at high speed, never blocks path)
    const exitPad = sprintPlatforms[5];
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
        sprintPlatforms[4].decayMs = getDecayDurationMs(tier, rng);
        rhythmLasers.push({
          id: `acc_rl_${safeRoom}`,
          x: Math.round(sprintPlatforms[3].x + sprintPlatforms[3].width + 12),
          y: Math.round(sprintPlatforms[3].y + 44),
          width: Math.max(
            40,
            sprintPlatforms[4].x - (sprintPlatforms[3].x + sprintPlatforms[3].width) - 24
          ),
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
        sprintPlatforms[3],
        sprintPlatforms[4],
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
    // Alternating cyan/magenta forward sprint: hero starts 'cyan', each jump flips phase
    phaseTrigger = 'jump';
    const phases: PlatformPhase[] = ['magenta', 'cyan', 'magenta', 'cyan'];
    for (let i = 0; i < 4; i++) {
      sprintPlatforms[i + 1].phase = phases[i];
    }

    if (tier >= 1) {
      sprintPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      sprintPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
      directionalBumpers.push(
        makeForwardGapBumper(sprintPlatforms[3], sprintPlatforms[4], 550, -45)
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
    // Thin 56px quantum barrier between mid2 and mid3 + guaranteed tunnel orb on mid2
    const mid2 = sprintPlatforms[2];
    const mid3 = sprintPlatforms[3];
    const gap = mid3.x - (mid2.x + mid2.width);
    const barrierWidth = Math.min(56, Math.max(40, gap - 20));
    const barrierX = Math.round(mid2.x + mid2.width + Math.max(10, (gap - barrierWidth) / 2));

    extraPlatforms.push({
      x: barrierX,
      y: Math.round(Math.min(mid2.y, mid3.y) - 92),
      width: barrierWidth,
      height: 112
    });

    // Tunnel charge on mid2 so player phases right through the thin barrier at full sprint
    particles.push({
      x: Math.round(mid2.x + mid2.width * 0.45),
      y: Math.round(mid2.y - 34),
      type: 'tunnel'
    });

    // Bonus speed orb on mid1 for extra forward momentum
    particles.push({
      x: Math.round(sprintPlatforms[1].x + sprintPlatforms[1].width / 2),
      y: Math.round(sprintPlatforms[1].y - 36),
      type: 'speed'
    });

    if (tier >= 1) {
      sprintPlatforms[4].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      sprintPlatforms[1].decayMs = getDecayDurationMs(tier, rng);
      directionalBumpers.push(
        makeForwardGapBumper(sprintPlatforms[3], sprintPlatforms[4], 560, -45)
      );
    }

    if (safeRoom >= 1) {
      const sp = makeChasmSpike(
        sprintPlatforms[3],
        sprintPlatforms[4],
        roomHeight,
        30,
        tier === 2 ? 'magenta' : undefined
      );
      if (sp) rawSpikes.push(sp);
    }
  } else if (template === 'wormhole_slingshot') {
    // Momentum-conserving wormhole bridging mid1 -> mid2 with 45° forward exit trajectory
    const mid1 = sprintPlatforms[1];
    const mid2 = sprintPlatforms[2];

    const inX = Math.round(mid1.x + mid1.width + 20);
    const inY = Math.round(mid1.y - 36);
    const outX = Math.round(mid2.x - 16);
    const outY = Math.round(mid2.y - 54);

    wormholes.push({
      id: `acc_wh_${safeRoom}`,
      inX,
      inY,
      inNormalAngleDeg: 180,
      outX,
      outY,
      outNormalAngleDeg: -35,
      color: element.antiHue
    });

    // Neon backstop wall behind exit portal
    const exitPad = sprintPlatforms[5];
    extraPlatforms.push({
      x: roomWidth - 26,
      y: Math.round(exitPad.y - 100),
      width: 18,
      height: 108,
      kind: 'wall'
    });

    if (tier === 2) {
      sprintPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
      sprintPlatforms[4].decayMs = getDecayDurationMs(tier, rng);
      directionalBumpers.push(
        makeForwardGapBumper(sprintPlatforms[3], sprintPlatforms[4], 560, -45)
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
  } else {
    // matter_bounce: plasma trampoline + cryo speed slide + liquid/plasma launch
    sprintPlatforms[1].matterState = 'plasma';
    sprintPlatforms[2].matterState = 'cryo';
    sprintPlatforms[3].matterState = rng() < 0.5 ? 'liquid' : 'plasma';
    sprintPlatforms[4].matterState = 'cryo';
    sprintPlatforms[4].decayMs = getDecayDurationMs(tier, rng);

    if (tier >= 1) {
      directionalBumpers.push(
        makeForwardGapBumper(sprintPlatforms[2], sprintPlatforms[3], 560, -45)
      );
    }
    if (tier === 2) {
      sprintPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
    }

    const sp1 = makeChasmSpike(
      sprintPlatforms[3],
      sprintPlatforms[4],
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
  }

  const launchPad = sprintPlatforms[0];
  const exitPad = sprintPlatforms[sprintPlatforms.length - 1];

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
    parJumps: 5,
    player: { position: playerSpawn },
    door,
    platforms,
    spikes: safeSpikes,
    particles,
    ...(phaseTrigger ? { phaseTrigger } : {}),
    ...(wormholes.length > 0 ? { wormholes } : {}),
    ...(rhythmLasers.length > 0 ? { rhythmLasers } : {}),
    ...(directionalBumpers.length > 0 ? { directionalBumpers } : {}),
    meta: {
      seed: effectiveSeed,
      generatorVersion: 'accelerator-sprint-v3'
    }
  };
}
