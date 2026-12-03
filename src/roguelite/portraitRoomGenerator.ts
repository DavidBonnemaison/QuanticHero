import { getElementSpectroscopy } from '../data/spectroscopy';
import { getHorizontalGap, isReachable } from '../generator/kinematics';
import type {
  DirectionalBumper,
  LevelData,
  Particle,
  ParticleType,
  Platform,
  PlatformPhase,
  RhythmLaser,
  Spike,
  Wormhole
} from '../types';

export const PORTRAIT_ROOM_WIDTH = 540;
export const PORTRAIT_ROOM_HEIGHT = 900;
export const MIN_SPAWN_TO_DOOR_DISTANCE = 450;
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
 * Returns the portrait room templates unlocked for a given roomIndex.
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
 * Deterministically selects a portrait room template for (seed, roomIndex)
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

function makeCenteredPlatform(
  centerX: number,
  y: number,
  width: number,
  height = 24,
  extras?: Partial<Platform>
): Platform {
  const safeW = Math.round(clamp(width, 84, 240));
  const safeH = Math.round(clamp(height, 18, 60));
  const safeX = Math.round(clamp(centerX - safeW / 2, 16, PORTRAIT_ROOM_WIDTH - 16 - safeW));
  const safeY = Math.round(clamp(y, 140, PORTRAIT_ROOM_HEIGHT - safeH - 12));
  return {
    x: safeX,
    y: safeY,
    width: safeW,
    height: safeH,
    ...extras
  };
}

function mirrorCenterX(centerX: number, mirror: boolean): number {
  return mirror ? PORTRAIT_ROOM_WIDTH - centerX : centerX;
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
  spawn: { x: number; y: number },
  door: { x: number; y: number }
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
    spike.x < 8 ||
    spike.x + sw > PORTRAIT_ROOM_WIDTH - 8 ||
    spike.y < 16 ||
    spike.y + sh > PORTRAIT_ROOM_HEIGHT - 8
  ) {
    return false;
  }

  // Generous clearance around spawn and door hitboxes
  const spawnClear = !rectOverlaps(spawn.x - 42, spawn.y - 44, 84, 88, spike.x, spike.y, sw, sh);
  const doorClear = !rectOverlaps(door.x - 42, door.y - 44, 84, 88, spike.x, spike.y, sw, sh);
  return spawnClear && doorClear;
}

function placeSpikeOnPlatform(
  plat: Platform,
  width: number,
  offsetRatio: number,
  phase?: PlatformPhase
): Spike | null {
  const safeW = Math.round(width);
  if (plat.width >= safeW + 108) {
    // Place on the far outer corner so the center landing zone stays clean
    const margin = 4;
    const usable = plat.width - margin * 2 - safeW;
    const sx = Math.round(plat.x + margin + usable * clamp(offsetRatio, 0, 1));
    return {
      x: sx,
      y: Math.round(plat.y - 16),
      width: safeW,
      height: 16,
      ...(phase ? { phase } : {})
    };
  }
  // On tighter platforms, mount the hazard on the opposite shaft edge away from the climb arc
  const onRight = offsetRatio >= 0.5;
  const flankX = onRight ? PORTRAIT_ROOM_WIDTH - 20 - safeW : 20;
  return {
    x: Math.round(flankX),
    y: Math.round(plat.y - 16),
    width: safeW,
    height: 16,
    ...(phase ? { phase } : {})
  };
}

/**
 * Ensures every consecutive pair in the core climb path satisfies the ballistic
 * kinematic invariants from src/generator/kinematics.ts (dy >= -130, dx <= 260, isReachable).
 */
function enforceBallisticClimb(climbPlatforms: Platform[]): void {
  for (let i = 1; i < climbPlatforms.length; i++) {
    const prev = climbPlatforms[i - 1];
    const curr = climbPlatforms[i];

    // Clamp upward step so dy >= -124 (safely inside MAX_CLIMB_UP_DY = -130)
    if (curr.y - prev.y < -124) {
      curr.y = prev.y - 124;
    }

    // Pull horizontally closer if gap exceeds kinematic reach or MAX_CLIMB_DX
    let guard = 0;
    while (
      guard < 20 &&
      (getHorizontalGap(prev, curr) > MAX_CLIMB_DX || !isReachable(prev, curr))
    ) {
      const prevCenter = prev.x + prev.width / 2;
      const currCenter = curr.x + curr.width / 2;
      const step = currCenter > prevCenter ? -16 : 16;
      curr.x = Math.round(clamp(curr.x + step, 16, PORTRAIT_ROOM_WIDTH - 16 - curr.width));
      guard++;
    }
  }
}

/**
 * Generates a deterministic, compact 540x900 portrait express room for Particle Accelerator.
 * Guaranteed invariants:
 * - width === 540, height === 900, roomCameraMode === 'fit'
 * - 5 distinct templates rotating without consecutive repeats
 * - ballistic jump bounds (dy >= -130, dx <= 260) on all consecutive climb platforms
 * - spawn-to-door Euclidean distance >= 450 px
 * - zero overlap between spawn, door, and spikes; zero NaN anywhere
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
  const mirror = rng() < 0.5;

  // Platform width tightens progressively with roomIndex tier
  const baseMidWidth =
    tier === 0
      ? randInt(rng, 144, 164)
      : tier === 1
        ? randInt(rng, 124, 144)
        : randInt(rng, 108, 126);
  const launchWidth = tier === 2 ? 164 : 182;
  const exitWidth = tier === 2 ? 156 : 176;

  // Vertical layout: 5 climb steps of ~100px each from y=800 up to y=300 (vertical span 500px >= 450px)
  const jY = () => randInt(rng, -4, 4);
  const jX = () => randInt(rng, -16, 16);

  const y0 = 800;
  const y1 = 700 + jY();
  const y2 = 600 + jY();
  const y3 = 500 + jY();
  const y4 = 400 + jY();
  const y5 = 300 + jY();

  const climbPlatforms: Platform[] = [
    makeCenteredPlatform(mirrorCenterX(126, mirror), y0, launchWidth, 28),
    makeCenteredPlatform(mirrorCenterX(332 + jX(), mirror), y1, baseMidWidth),
    makeCenteredPlatform(mirrorCenterX(162 + jX(), mirror), y2, baseMidWidth),
    makeCenteredPlatform(mirrorCenterX(356 + jX(), mirror), y3, baseMidWidth),
    makeCenteredPlatform(mirrorCenterX(176 + jX(), mirror), y4, baseMidWidth),
    makeCenteredPlatform(mirrorCenterX(384, mirror), y5, exitWidth, 26)
  ];

  // Outer-edge spike ratio: on right-side platforms place near right edge; on left-side near left edge
  const rightEdgeRatio = mirror ? 0.05 : 0.95;
  const leftEdgeRatio = mirror ? 0.95 : 0.05;

  const extraPlatforms: Platform[] = [];
  const rawSpikes: Spike[] = [];
  const particles: Particle[] = [];
  const wormholes: Wormhole[] = [];
  const rhythmLasers: RhythmLaser[] = [];
  const directionalBumpers: DirectionalBumper[] = [];
  let phaseTrigger: 'jump' | undefined;

  if (template === 'vertical_zigzag') {
    // 4 ascending alternating platforms + 1 neon wall
    const wallSideLeft = !mirror;
    const wallX = wallSideLeft ? 20 : PORTRAIT_ROOM_WIDTH - 40;
    extraPlatforms.push({
      x: wallX,
      y: Math.round(y2 - 92),
      width: 20,
      height: 112,
      kind: 'wall'
    });

    if (tier >= 1) {
      climbPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
      if (tier === 2) {
        climbPlatforms[4].decayMs = getDecayDurationMs(tier, rng);
      }
    }

    // Optional bumper or rhythmLaser on higher rooms
    if (safeRoom >= 5 && rng() < 0.65) {
      directionalBumpers.push({
        x: Math.round(mirrorCenterX(266, mirror)),
        y: Math.round(y3 - 44),
        radius: 20,
        angleDeg: mirror ? -120 : -60,
        speed: 540
      });
    } else if (tier === 2) {
      rhythmLasers.push({
        id: `acc_rl_${safeRoom}`,
        x: 24,
        y: Math.round((y2 + y3) / 2),
        width: PORTRAIT_ROOM_WIDTH - 48,
        height: 12,
        periodBeats: 4,
        activeBeats: [0, 1],
        phaseOffsetBeats: safeRoom % 2
      });
    }

    const spike1 = placeSpikeOnPlatform(climbPlatforms[1], tier === 2 ? 30 : 24, rightEdgeRatio);
    if (spike1) rawSpikes.push(spike1);
    if (tier >= 1) {
      const spike2 = placeSpikeOnPlatform(
        climbPlatforms[3],
        tier === 2 ? 30 : 26,
        rightEdgeRatio,
        tier === 2 ? 'cyan' : undefined
      );
      if (spike2) rawSpikes.push(spike2);
    }

    particles.push({
      x: Math.round(climbPlatforms[2].x + climbPlatforms[2].width / 2),
      y: Math.round(climbPlatforms[2].y - 52),
      type: rng() < 0.6 ? 'speed' : 'lowGravity'
    });
  } else if (template === 'phase_sprint') {
    // 4 alternating cyan/magenta platforms + phase spikes for roomIndex >= 2
    phaseTrigger = 'jump';
    const phases: PlatformPhase[] = ['magenta', 'cyan', 'magenta', 'cyan'];
    for (let i = 0; i < 4; i++) {
      climbPlatforms[i + 1].phase = phases[i];
    }

    if (tier >= 1) {
      climbPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      climbPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
    }

    if (safeRoom >= 2) {
      const spA = placeSpikeOnPlatform(climbPlatforms[1], 26, rightEdgeRatio, 'cyan');
      if (spA) rawSpikes.push(spA);
      if (tier >= 1) {
        const spB = placeSpikeOnPlatform(climbPlatforms[3], 28, rightEdgeRatio, 'magenta');
        if (spB) rawSpikes.push(spB);
      }
    }

    particles.push({
      x: Math.round(climbPlatforms[1].x + climbPlatforms[1].width / 2),
      y: Math.round(climbPlatforms[1].y - 54),
      type: tier >= 1 && rng() < 0.45 ? 'timeDilation' : 'speed'
    });
  } else if (template === 'tunnel_vault') {
    // 1 thin wall (60px) with tunnel or speed orb + jump to door
    const wallWidth = 60;
    const upperMid = climbPlatforms[3];
    const wallX = mirror
      ? Math.round(clamp(upperMid.x - wallWidth - 10, 20, PORTRAIT_ROOM_WIDTH - wallWidth - 20))
      : Math.round(
          clamp(upperMid.x + upperMid.width + 10, 20, PORTRAIT_ROOM_WIDTH - wallWidth - 20)
        );
    extraPlatforms.push({
      x: wallX,
      y: Math.round(upperMid.y - 96),
      width: wallWidth,
      height: 112,
      kind: 'wall'
    });

    const orbType: ParticleType = rng() < 0.65 ? 'tunnel' : 'speed';
    particles.push({
      x: Math.round(climbPlatforms[2].x + climbPlatforms[2].width / 2),
      y: Math.round(climbPlatforms[2].y - 52),
      type: orbType
    });

    if (tier >= 1) {
      climbPlatforms[4].decayMs = getDecayDurationMs(tier, rng);
    }
    if (tier === 2) {
      climbPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
      const sp = placeSpikeOnPlatform(climbPlatforms[3], 28, rightEdgeRatio, 'magenta');
      if (sp) rawSpikes.push(sp);
    } else if (safeRoom >= 1) {
      const sp = placeSpikeOnPlatform(climbPlatforms[1], 24, rightEdgeRatio);
      if (sp) rawSpikes.push(sp);
    }
  } else if (template === 'wormhole_slingshot') {
    // 1 wormhole pair connecting bottom & top + landing platform + neon wall
    const inX = Math.round(mirrorCenterX(410, mirror));
    const inY = Math.round(y1 - 44);
    const outX = Math.round(mirrorCenterX(246, mirror));
    const outY = Math.round(y4 - 44);

    wormholes.push({
      id: `acc_wh_${safeRoom}`,
      inX,
      inY,
      inNormalAngleDeg: mirror ? 0 : 180,
      outX,
      outY,
      outNormalAngleDeg: mirror ? -125 : -55,
      color: element.antiHue
    });

    // Combine with neon wall near reception platform
    extraPlatforms.push({
      x: mirror ? 24 : PORTRAIT_ROOM_WIDTH - 44,
      y: Math.round(y4 - 84),
      width: 20,
      height: 100,
      kind: 'wall'
    });

    if (tier === 2) {
      climbPlatforms[2].decayMs = getDecayDurationMs(tier, rng);
      climbPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
    }

    const sp1 = placeSpikeOnPlatform(
      climbPlatforms[2],
      26,
      leftEdgeRatio,
      tier === 2 ? 'cyan' : undefined
    );
    if (sp1) rawSpikes.push(sp1);

    particles.push({
      x: Math.round(climbPlatforms[1].x + climbPlatforms[1].width / 2),
      y: Math.round(climbPlatforms[1].y - 52),
      type: 'speed'
    });
  } else {
    // matter_bounce: liquid basin or plasma trampoline + cryo / decayMs platforms
    const bounceState = rng() < 0.5 ? 'plasma' : 'liquid';
    climbPlatforms[1].matterState = bounceState;
    climbPlatforms[2].matterState = 'cryo';
    climbPlatforms[3].decayMs = getDecayDurationMs(tier, rng);
    climbPlatforms[4].matterState = rng() < 0.5 ? 'cryo' : 'plasma';
    if (tier === 2) {
      climbPlatforms[4].decayMs = getDecayDurationMs(tier, rng);
      directionalBumpers.push({
        x: Math.round(mirrorCenterX(270, mirror)),
        y: Math.round(y2 - 48),
        radius: 20,
        angleDeg: mirror ? -120 : -60,
        speed: 550
      });
    }

    const sp1 = placeSpikeOnPlatform(
      climbPlatforms[2],
      26,
      leftEdgeRatio,
      tier === 2 ? 'magenta' : undefined
    );
    if (sp1) rawSpikes.push(sp1);

    particles.push({
      x: Math.round(climbPlatforms[3].x + climbPlatforms[3].width / 2),
      y: Math.round(climbPlatforms[3].y - 54),
      type: rng() < 0.5 ? 'lowGravity' : 'speed'
    });
  }

  // Enforce ballistic jump bounds across all consecutive climb platforms
  enforceBallisticClimb(climbPlatforms);

  const launchPad = climbPlatforms[0];
  const exitPad = climbPlatforms[climbPlatforms.length - 1];

  const playerSpawn = {
    x: Math.round(launchPad.x + launchPad.width / 2),
    y: Math.round(launchPad.y - 32)
  };
  const door = {
    x: Math.round(exitPad.x + exitPad.width / 2),
    y: Math.round(exitPad.y - 32)
  };

  // Guarantee zero overlap between spawn, door, and spikes
  const safeSpikes = rawSpikes.filter((spike) => isSpikeSafe(spike, playerSpawn, door));
  const platforms: Platform[] = [...climbPlatforms, ...extraPlatforms];

  const parTimeMs = tier === 0 ? 7400 : tier === 1 ? 6600 : 5800;

  return {
    id: `accelerator-${safeZ}`,
    symbol: element.symbol,
    atom: element.name,
    width: PORTRAIT_ROOM_WIDTH,
    height: PORTRAIT_ROOM_HEIGHT,
    hue: element.hue,
    antiHue: element.antiHue,
    archetype: template,
    roomCameraMode: 'fit',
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
      generatorVersion: 'accelerator-portrait-v2'
    }
  };
}
