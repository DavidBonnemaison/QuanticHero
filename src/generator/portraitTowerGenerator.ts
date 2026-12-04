import {
  type ChemicalFamily,
  getChemicalFamily,
  getElementSpectroscopy
} from '../data/spectroscopy';
import type {
  CollapseConfig,
  CosmicCloneConfig,
  DirectionalBumper,
  Gate,
  GravityWell,
  LevelData,
  LocalGravityZone,
  ObserverBeam,
  Particle,
  PhaseTrigger,
  Platform,
  PressurePlate,
  QuantumChallengeKind,
  QuantumChallengeSpec,
  QuantumCheckpoint,
  RhythmLaser,
  Spike,
  Wormhole
} from '../types';
import {
  PATTERN_ENTRY_BOTTOM_OFFSET,
  PATTERN_EXIT_TOP_OFFSET,
  PORTRAIT_WIDTH,
  type PortraitPattern,
  type PortraitPatternOutput,
  getEligiblePortraitPatterns
} from './portraitPatterns';
import { detectTrivialShortcut } from './simulator';

export const PORTRAIT_GENERATOR_VERSION = '3.0.0-portrait';
export const MIN_SAFE_SPIKE_DISTANCE_PX = 36;
export const MIN_SPAWN_TO_DOOR_DISTANCE_PX = 400;
export const MAX_PORTRAIT_WIDTH_PX = 680;

export interface PortraitTowerOptions {
  forbiddenDominantPatterns?: string[];
  seedOffset?: number;
}

export interface PortraitTowerResult {
  level: LevelData;
  patternsUsed: string[];
  dominantPattern: string;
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

function getFloorConfigForPeriod(period: number): {
  floorCount: number;
  topMargin: number;
  bottomMargin: number;
  checkpointIndices: number[];
} {
  if (period <= 1) {
    return {
      floorCount: 2,
      topMargin: 240,
      bottomMargin: 260,
      checkpointIndices: []
    };
  }
  if (period === 2) {
    return {
      floorCount: 2,
      topMargin: 240,
      bottomMargin: 260,
      checkpointIndices: [1]
    };
  }
  if (period <= 5) {
    return {
      floorCount: 3,
      topMargin: 260,
      bottomMargin: 280,
      checkpointIndices: [1]
    };
  }
  // Periods 6-7: 4 floors (height ~2260..2560px) with 2 checkpoints
  return {
    floorCount: 4,
    topMargin: 200,
    bottomMargin: 200,
    checkpointIndices: [1, 3]
  };
}

function computePatternWeight(
  pattern: PortraitPattern,
  period: number,
  family: ChemicalFamily
): number {
  let weight = 1;
  if (pattern.families.includes(family)) {
    weight *= 3.2;
  }
  if (pattern.minPeriod === period) {
    weight *= 2.2;
  } else if (pattern.minPeriod === period - 1) {
    weight *= 1.4;
  }
  return weight;
}

function pickWeightedPattern(
  candidates: PortraitPattern[],
  period: number,
  family: ChemicalFamily,
  rng: () => number
): PortraitPattern {
  const weights = candidates.map((p) => computePatternWeight(p, period, family));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) {
    return candidates[Math.floor(rng() * candidates.length) % candidates.length];
  }
  let roll = rng() * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) {
      return candidates[i];
    }
  }
  return candidates[candidates.length - 1];
}

function buildQuantumChallenge(
  dominant: PortraitPattern,
  outputs: PortraitPatternOutput[],
  parJumps: number,
  floorCount: number
): QuantumChallengeSpec {
  const hasMandatoryParticles = outputs.some((o) =>
    o.particles.some((p) => p.type === 'duplicate' || p.type === 'tunnel')
  );
  const totalParticles = outputs.reduce((acc, o) => acc + o.particles.length, 0);
  const preferred: QuantumChallengeKind | undefined = outputs.find(
    (o) => o.flags?.recommendedChallenge
  )?.flags?.recommendedChallenge;

  // Prefer no_particles when optional bait particles exist and none are mandatory
  if (
    (dominant.id === 'conservation_bait_run' || preferred === 'no_particles') &&
    totalParticles > 0 &&
    !hasMandatoryParticles
  ) {
    return {
      kind: 'no_particles',
      labelEn: 'Clear without collecting any quantum particle',
      labelFr: 'Termine sans collecter de particule quantique'
    };
  }

  if (preferred === 'no_ground_after_first_jump' && floorCount <= 2) {
    return {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Reach the portal without touching the floor again',
      labelFr: 'Atteins le portail sans retoucher le sol'
    };
  }

  if (preferred === 'hyper_finish') {
    return {
      kind: 'hyper_finish',
      labelEn: 'Reach the portal in HYPER coherence',
      labelFr: 'Atteins le portail en cohérence HYPER'
    };
  }

  const maxJumpsTarget = Math.max(4, parJumps + 2);
  return {
    kind: 'max_jumps',
    target: maxJumpsTarget,
    labelEn: `Clear in at most ${maxJumpsTarget} jumps`,
    labelFr: `Termine en ${maxJumpsTarget} sauts maximum`
  };
}

/**
 * Generates a deterministic, multi-floor vertical portrait tower LevelData
 * for any atomic element Z in [1..118].
 */
export function generatePortraitTowerLevel(
  z: number,
  options: PortraitTowerOptions = {}
): PortraitTowerResult {
  const clampedZ = Math.max(1, Math.min(118, Math.round(z)));
  const spec = getElementSpectroscopy(clampedZ);
  const family = getChemicalFamily(clampedZ);
  const period = spec.period;

  const seedOffset = options.seedOffset ?? 0;
  const seed = (Math.imul(clampedZ, 2654435761) ^ Math.imul(seedOffset + 17, 1013904223)) >>> 0;
  const rng = mulberry32(seed);

  const { floorCount, topMargin, bottomMargin, checkpointIndices } =
    getFloorConfigForPeriod(period);
  const eligible = getEligiblePortraitPatterns(period);
  const forbiddenSet = new Set(options.forbiddenDominantPatterns ?? []);

  // 1. Select dominant pattern (never matching forbiddenDominantPatterns when possible)
  const dominantCandidates = eligible.filter((p) => !forbiddenSet.has(p.id));
  const dominantPool = dominantCandidates.length > 0 ? dominantCandidates : eligible;
  const dominantPatternObj = pickWeightedPattern(dominantPool, period, family, rng);

  // 2. Select remaining distinct patterns (zero duplicate patterns in the same tower)
  const usedIds = new Set<string>([dominantPatternObj.id]);
  const selectedFloors: PortraitPattern[] = [dominantPatternObj];

  while (selectedFloors.length < floorCount) {
    const remaining = eligible.filter((p) => !usedIds.has(p.id));
    if (remaining.length === 0) break;
    const picked = pickWeightedPattern(remaining, period, family, rng);
    usedIds.add(picked.id);
    selectedFloors.push(picked);
  }

  // Place the dominant pattern as the centerpiece/upper-middle floor for strong identity
  const dominantSlot = Math.min(selectedFloors.length - 1, Math.floor(selectedFloors.length / 2));
  if (dominantSlot !== 0) {
    const tmp = selectedFloors[dominantSlot];
    selectedFloors[dominantSlot] = selectedFloors[0];
    selectedFloors[0] = tmp;
  }

  // 3. Compute vertical layout (floors[0] is bottom, floors[N-1] is top)
  const totalFloorsHeight = selectedFloors.reduce((acc, p) => acc + p.height, 0);
  const totalHeight = topMargin + totalFloorsHeight + bottomMargin;

  // Offset Y for each floor: top floor starts at topMargin, bottom floor ends at topMargin + totalFloorsHeight
  const floorOffsetsY: number[] = new Array(selectedFloors.length);
  let cursorY = topMargin + totalFloorsHeight;
  for (let i = 0; i < selectedFloors.length; i++) {
    cursorY -= selectedFloors[i].height;
    floorOffsetsY[i] = cursorY;
  }

  // 4. Build each floor and assemble unified entities
  const platforms: Platform[] = [];
  const spikes: Spike[] = [];
  const particles: Particle[] = [];
  const gates: Gate[] = [];
  const pressurePlates: PressurePlate[] = [];
  const wormholes: Wormhole[] = [];
  const rhythmLasers: RhythmLaser[] = [];
  const gravityWells: GravityWell[] = [];
  const localGravityZones: LocalGravityZone[] = [];
  const directionalBumpers: DirectionalBumper[] = [];
  const observerBeams: ObserverBeam[] = [];

  let phaseTrigger: PhaseTrigger | undefined;
  let screenWrap: LevelData['screenWrap'];
  let cosmicClone: CosmicCloneConfig | undefined;
  let collapse: CollapseConfig | undefined;
  let allowCloneFusion = false;

  const outputs: PortraitPatternOutput[] = [];
  let totalJumps = 0;
  let totalTimeMs = 0;

  for (let i = 0; i < selectedFloors.length; i++) {
    const pattern = selectedFloors[i];
    const offsetY = floorOffsetsY[i];
    const out = pattern.build(offsetY, rng, i);
    outputs.push(out);

    platforms.push(...out.platforms);
    spikes.push(...out.spikes);
    particles.push(...out.particles);
    if (out.gates) gates.push(...out.gates);
    if (out.pressurePlates) pressurePlates.push(...out.pressurePlates);
    if (out.wormholes) wormholes.push(...out.wormholes);
    if (out.rhythmLasers) rhythmLasers.push(...out.rhythmLasers);
    if (out.gravityWells) gravityWells.push(...out.gravityWells);
    if (out.localGravityZones) localGravityZones.push(...out.localGravityZones);
    if (out.directionalBumpers) directionalBumpers.push(...out.directionalBumpers);
    if (out.observerBeams) observerBeams.push(...out.observerBeams);

    if (out.flags?.phaseTrigger && !phaseTrigger) {
      phaseTrigger = out.flags.phaseTrigger;
    }
    if (out.flags?.screenWrap && !screenWrap) {
      screenWrap = out.flags.screenWrap;
    }
    if (out.flags?.cosmicClone && !cosmicClone) {
      cosmicClone = out.flags.cosmicClone;
    }
    if (out.flags?.collapse && !collapse) {
      collapse = out.flags.collapse;
    }
    if (out.flags?.allowCloneFusion) {
      allowCloneFusion = true;
    }

    totalJumps += out.estimatedJumps;
    totalTimeMs += out.estimatedTimeMs;

    // Add an intermediate ballistic bridge between floor i (exit) and floor i+1 (entry)
    // whenever horizontal distance exceeds 200px so every floor transition is guaranteed reachable.
    if (i < selectedFloors.length - 1) {
      const nextPattern = selectedFloors[i + 1];
      const dx = Math.abs(pattern.exitX - nextPattern.entryX);
      if (dx > 200) {
        const midX = Math.round((pattern.exitX + nextPattern.entryX) / 2);
        const bridgeWidth = 116;
        const bridgeX = Math.max(
          16,
          Math.min(PORTRAIT_WIDTH - 16 - bridgeWidth, Math.round(midX - bridgeWidth / 2))
        );
        platforms.push({
          x: bridgeX,
          y: Math.round(offsetY + 8),
          width: bridgeWidth,
          height: 20
        });
        totalJumps += 1;
      }
      totalJumps += 1;
      totalTimeMs += 850;
    }
  }

  // Bottom void spike floor (safely >= 200px below bottom entry platform)
  spikes.push({
    x: 0,
    y: totalHeight - 16,
    width: PORTRAIT_WIDTH,
    height: 16
  });

  // 5. Spawn, checkpoints, and door coordinates
  const bottomFloor = selectedFloors[0];
  const bottomEntryY = floorOffsetsY[0] + bottomFloor.height - PATTERN_ENTRY_BOTTOM_OFFSET;
  const playerSpawn = {
    x: bottomFloor.entryX,
    y: bottomEntryY - 32
  };

  const topIndex = selectedFloors.length - 1;
  const topFloor = selectedFloors[topIndex];
  const topExitY = floorOffsetsY[topIndex] + PATTERN_EXIT_TOP_OFFSET;
  const door = {
    x: topFloor.exitX,
    y: topExitY - 32
  };

  const checkpoints: QuantumCheckpoint[] = checkpointIndices
    .filter((idx) => idx > 0 && idx < selectedFloors.length)
    .map((idx) => {
      const floor = selectedFloors[idx];
      const entryY = floorOffsetsY[idx] + floor.height - PATTERN_ENTRY_BOTTOM_OFFSET;
      return {
        x: floor.entryX,
        y: entryY - 32
      };
    });

  // 6. Par metrics & coherent quantum challenge
  const parJumps = Math.max(4, totalJumps);
  const parTimeMs = Math.round(totalTimeMs / 100) * 100;
  const quantumChallenge = buildQuantumChallenge(
    dominantPatternObj,
    outputs,
    parJumps,
    selectedFloors.length
  );

  const level: LevelData = {
    id: String(clampedZ),
    symbol: spec.symbol,
    atom: spec.name,
    uncertainty: period,
    period,
    width: PORTRAIT_WIDTH,
    height: totalHeight,
    hue: spec.hue,
    antiHue: spec.antiHue,
    archetype: dominantPatternObj.id,
    roomCameraMode: 'tower',
    explanations: [spec.description],
    player: {
      position: playerSpawn
    },
    spikes,
    particles,
    platforms,
    door,
    ...(checkpoints.length > 0 ? { checkpoints } : {}),
    ...(gates.length > 0 ? { gates } : {}),
    ...(pressurePlates.length > 0 ? { pressurePlates } : {}),
    ...(wormholes.length > 0 ? { wormholes } : {}),
    ...(rhythmLasers.length > 0 ? { rhythmLasers } : {}),
    ...(gravityWells.length > 0 ? { gravityWells } : {}),
    ...(localGravityZones.length > 0 ? { localGravityZones } : {}),
    ...(directionalBumpers.length > 0 ? { directionalBumpers } : {}),
    ...(observerBeams.length > 0 ? { observerBeams } : {}),
    ...(phaseTrigger ? { phaseTrigger } : {}),
    ...(screenWrap ? { screenWrap } : {}),
    ...(cosmicClone ? { cosmicClone } : {}),
    ...(collapse ? { collapse } : {}),
    ...(allowCloneFusion ? { allowCloneFusion: true } : {}),
    quantumChallenge,
    parTimeMs,
    parJumps,
    authorTime: parTimeMs,
    meta: {
      seed,
      generatorVersion: PORTRAIT_GENERATOR_VERSION
    }
  };

  return {
    level,
    patternsUsed: selectedFloors.map((p) => p.id),
    dominantPattern: dominantPatternObj.id
  };
}

function pointToRectDistance(
  px: number,
  py: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): number {
  const dx = Math.max(rx - px, 0, px - (rx + rw));
  const dy = Math.max(ry - py, 0, py - (ry + rh));
  return Math.hypot(dx, dy);
}

function isInsideBounds(x: number, y: number, width: number, height: number): boolean {
  return x >= 0 && x <= width && y >= 0 && y <= height;
}

/**
 * Validates a portrait tower level against all Spec-06 structural, safety,
 * and anti-shortcut invariants. Returns an array of error messages (empty = valid).
 */
export function validatePortraitLevel(
  level: LevelData,
  options?: { isSignature?: boolean }
): string[] {
  const isSignature = options?.isSignature ?? false;
  const errors: string[] = [];

  if (level.width <= 0 || level.width > MAX_PORTRAIT_WIDTH_PX) {
    errors.push(`width (${level.width}) must be in (0, ${MAX_PORTRAIT_WIDTH_PX}]`);
  }
  if (level.height <= 0) {
    errors.push(`height (${level.height}) must be > 0`);
  }

  if (level.roomCameraMode !== 'fit' && level.roomCameraMode !== 'tower') {
    errors.push(`roomCameraMode (${String(level.roomCameraMode)}) must be 'fit' or 'tower'`);
  }

  const spawn = level.player.position;
  if (!isInsideBounds(spawn.x, spawn.y, level.width, level.height)) {
    errors.push(`player spawn (${spawn.x}, ${spawn.y}) is outside level bounds`);
  }

  if (!isInsideBounds(level.door.x, level.door.y, level.width, level.height)) {
    errors.push(`door (${level.door.x}, ${level.door.y}) is outside level bounds`);
  }

  const checkpoints = level.checkpoints ?? [];
  checkpoints.forEach((cp, idx) => {
    if (!isInsideBounds(cp.x, cp.y, level.width, level.height)) {
      errors.push(`checkpoint[${idx}] (${cp.x}, ${cp.y}) is outside level bounds`);
    }
  });

  // Safe distance from spikes for spawn, door, and checkpoints
  const safePoints: Array<{ label: string; x: number; y: number }> = [
    { label: 'spawn', x: spawn.x, y: spawn.y },
    { label: 'door', x: level.door.x, y: level.door.y },
    ...checkpoints.map((cp, idx) => ({ label: `checkpoint[${idx}]`, x: cp.x, y: cp.y }))
  ];

  for (const pt of safePoints) {
    for (let sIdx = 0; sIdx < level.spikes.length; sIdx++) {
      const spike = level.spikes[sIdx];
      const sw = spike.width ?? 32;
      const sh = spike.height ?? 16;
      const dist = pointToRectDistance(pt.x, pt.y, spike.x, spike.y, sw, sh);
      if (dist < MIN_SAFE_SPIKE_DISTANCE_PX) {
        errors.push(
          `${pt.label} (${pt.x}, ${pt.y}) is too close to spike[${sIdx}] (distance ${dist.toFixed(1)}px < ${MIN_SAFE_SPIKE_DISTANCE_PX}px)`
        );
      }
    }
  }

  // Quantum challenge presence & FR/EN localization
  if (!level.quantumChallenge) {
    errors.push('quantumChallenge is missing');
  } else {
    if (!level.quantumChallenge.labelEn || level.quantumChallenge.labelEn.trim().length === 0) {
      errors.push('quantumChallenge.labelEn must be non-empty');
    }
    if (!level.quantumChallenge.labelFr || level.quantumChallenge.labelFr.trim().length === 0) {
      errors.push('quantumChallenge.labelFr must be non-empty');
    }
  }

  // No meta.path bloat
  if (level.meta && level.meta.path !== undefined) {
    errors.push('meta.path must not be present (avoid JSON bloat)');
  }

  // Generated tower anti-trivial layout & physics shortcut checks
  // (Handcrafted signature rooms such as Cl's door_behind_back or Noble Playgrounds
  // have intentional puzzle / sandbox geometries verified by signatureLevels.test.ts.)
  if (!isSignature) {
    const spawnDoorDist = Math.hypot(level.door.x - spawn.x, level.door.y - spawn.y);
    if (spawnDoorDist < MIN_SPAWN_TO_DOOR_DISTANCE_PX) {
      errors.push(
        `spawn-to-door distance (${spawnDoorDist.toFixed(1)}px) must be >= ${MIN_SPAWN_TO_DOOR_DISTANCE_PX}px`
      );
    }

    const shortcut = detectTrivialShortcut(level);
    if (shortcut.hasShortcut) {
      errors.push(`trivial shortcut detected via policy "${shortcut.policy ?? 'unknown'}"`);
    }
  }

  return errors;
}
