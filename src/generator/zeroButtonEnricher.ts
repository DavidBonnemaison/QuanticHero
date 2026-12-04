import type {
  CosmicCloneConfig,
  DirectionalBumper,
  GravityWell,
  LevelData,
  LocalGravityZone,
  Platform,
  RhythmLaser,
  Spike
} from '../types';
import { getPeriodForLevel } from './campaignDirector';
import {
  type SimulationResult,
  detectTrivialShortcut,
  simulateLevelData,
  validateAuthorGhost,
  validateGhostNoWallPenetration
} from './simulator';

const BLOCKING_POWERUP_TYPES = new Set([
  'speed',
  'tunnel',
  'lowGravity',
  'antiGravity',
  'duplicate',
  'pauli',
  'condense'
]);

export function hasBlockingPowerup(level: LevelData): boolean {
  return (level.particles ?? []).some((p) => BLOCKING_POWERUP_TYPES.has(p.type));
}

export interface EnrichmentResult {
  level: LevelData;
  simulation: SimulationResult;
}

function deterministicHash(z: number, salt: number): number {
  let h = (z * 2654435761 + salt * 2246822519) >>> 0;
  h = ((h ^ (h >>> 16)) * 2246822507) >>> 0;
  h = ((h ^ (h >>> 13)) * 3266489909) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function getSafeZoneX(level: LevelData): number {
  if (!level.discoveryBox?.enabled) {
    return 0;
  }
  const ratio = level.discoveryBox.safeZoneRatio ?? 0.35;
  return Math.ceil(level.width * ratio);
}

function rectOverlapsRect(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  margin = 0
): boolean {
  return (
    ax - margin < bx + bw && ax + aw + margin > bx && ay - margin < by + bh && ay + ah + margin > by
  );
}

function circleOverlapsRect(
  cx: number,
  cy: number,
  radius: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

function isSpikeSpotClear(level: LevelData, x: number, y: number, width: number): boolean {
  const centerX = x + width / 2;
  const safeZoneX = getSafeZoneX(level);
  if (x < safeZoneX) return false;

  // Keep >= 90px clearance from spawn and door
  if (Math.abs(centerX - level.player.position.x) < 95) return false;
  if (Math.abs(centerX - level.door.x) < 95) return false;

  // Keep >= 90px clearance from particles, gates, and pressure plates
  for (const p of level.particles ?? []) {
    if (Math.abs(centerX - p.x) < 90 && Math.abs(y - p.y) < 120) return false;
  }
  for (const g of level.gates ?? []) {
    if (centerX >= g.x - 90 && centerX <= g.x + g.width + 90) return false;
  }
  for (const pl of level.pressurePlates ?? []) {
    if (centerX >= pl.x - 90 && centerX <= pl.x + pl.width + 90) return false;
  }

  // Avoid crowding existing spikes on the same elevation
  for (const s of level.spikes) {
    const sw = s.width ?? 32;
    const sCenter = s.x + sw / 2;
    if (Math.abs(sCenter - centerX) < 75 && Math.abs(s.y - y) < 60) {
      return false;
    }
  }

  // Avoid placing directly beneath a low wall or overhanging platform
  for (const plat of level.platforms) {
    if (rectOverlapsRect(x, y - 56, width, 56, plat.x, plat.y, plat.width, plat.height, 4)) {
      return false;
    }
  }

  return true;
}

function isBumperClear(level: LevelData, bx: number, by: number, radius: number): boolean {
  if (by < 180 || by > level.height - 120) return false;
  if (bx < Math.max(220, getSafeZoneX(level) + 60) || bx > level.width - 220) return false;

  const clearRadius = radius + 24;
  if (Math.hypot(bx - level.player.position.x, by - level.player.position.y) < 140) return false;
  if (Math.hypot(bx - level.door.x, by - level.door.y) < 140) return false;

  for (const plat of level.platforms) {
    if (circleOverlapsRect(bx, by, clearRadius, plat.x, plat.y, plat.width, plat.height)) {
      return false;
    }
  }
  for (const s of level.spikes) {
    const sw = s.width ?? 32;
    const sh = s.height ?? 18;
    if (circleOverlapsRect(bx, by, clearRadius, s.x, s.y, sw, sh)) {
      return false;
    }
  }
  for (const g of level.gates ?? []) {
    if (circleOverlapsRect(bx, by, clearRadius + 20, g.x, g.y, g.width, g.height)) {
      return false;
    }
  }
  for (const b of level.directionalBumpers ?? []) {
    if (Math.hypot(bx - b.x, by - b.y) < 260) return false;
  }
  return true;
}

function isLaserClear(level: LevelData, x: number, y: number, w: number, h: number): boolean {
  const safeZoneX = getSafeZoneX(level);
  if (x < Math.max(safeZoneX + 90, level.player.position.x + 240)) return false;
  if (x > level.door.x - 220) return false;
  if (y < 60 || y + h > level.height - 40) return false;

  for (const p of level.particles ?? []) {
    if (rectOverlapsRect(x, y, w, h, p.x - 16, p.y - 16, 32, 32, 48)) return false;
  }
  for (const pl of level.pressurePlates ?? []) {
    if (rectOverlapsRect(x, y, w, h, pl.x, pl.y, pl.width, pl.height, 60)) return false;
  }
  for (const g of level.gates ?? []) {
    if (rectOverlapsRect(x, y, w, h, g.x, g.y, g.width, g.height, 60)) return false;
  }
  for (const b of level.directionalBumpers ?? []) {
    if (circleOverlapsRect(b.x, b.y, b.radius + 55, x, y, w, h)) return false;
  }
  for (const existing of level.rhythmLasers ?? []) {
    if (Math.abs(existing.x - x) < 300) return false;
  }
  return true;
}

function getWalkablePlatforms(level: LevelData): Platform[] {
  return level.platforms
    .filter((p) => p.kind !== 'wall' && !p.movesTo && p.matterState !== 'gas')
    .sort((a, b) => a.x - b.x);
}

function verifyCandidate(
  candidate: LevelData,
  z: number,
  checkBlockingPowerups: boolean
): SimulationResult | null {
  const sim = simulateLevelData(candidate);
  if (!sim.success) return null;

  const withGhost: LevelData = {
    ...candidate,
    authorGhost: sim.authorGhost,
    authorTime: sim.authorTime
  };

  if (!validateAuthorGhost(withGhost).valid) return null;
  if (!validateGhostNoWallPenetration(withGhost).valid) return null;
  if (detectTrivialShortcut(withGhost).hasShortcut) return null;

  if (checkBlockingPowerups && z !== 88) {
    const withoutParticles = simulateLevelData({ ...candidate, particles: [] });
    if (withoutParticles.success) return null;
  }

  return sim;
}

function addMuscledSpikes(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  period: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (period < 2 || current.noblePlayground || current.entanglement) {
    return { level: current, simulation: currentSim };
  }

  const hasPhasedPlatforms = current.platforms.some((p) => Boolean(p.phase));
  const walkable = getWalkablePlatforms(current).filter(
    (p) => !p.decayMs && p.width >= 150 && p.x + p.width > getSafeZoneX(current) + 90
  );
  if (walkable.length === 0) {
    return { level: current, simulation: currentSim };
  }

  // Prioritize wide platforms (>= 260px), then medium platforms (>= 150px)
  const prioritized = [...walkable].sort((a, b) => {
    const aWide = a.width >= 260 ? 1 : 0;
    const bWide = b.width >= 260 ? 1 : 0;
    if (aWide !== bWide) return bWide - aWide;
    return b.width - a.width;
  });

  const targetAdded = period >= 4 ? 4 : 3;
  let level = current;
  let sim = currentSim;
  let added = 0;

  for (let idx = 0; idx < prioritized.length && added < targetAdded; idx++) {
    const plat = prioritized[idx];
    const isWide = plat.width >= 260;
    const spikeW = isWide ? 32 : 26;
    const spikeH = isWide ? 18 : 16;
    const spikeY = Math.round(plat.y - spikeH);
    const maxOnPlat = plat.width >= 340 ? 2 : 1;
    let addedOnPlat = 0;

    // Try multiple horizontal positions across the platform so the 60Hz bot & player have clean landing clearance
    const offsetRatios =
      plat.width >= 340 ? [0.3, 0.7, 0.5, 0.18, 0.82] : [0.64, 0.36, 0.78, 0.22, 0.5];

    for (const ratio of offsetRatios) {
      if (added >= targetAdded || addedOnPlat >= maxOnPlat) break;
      const sx = Math.round(plat.x + plat.width * ratio - spikeW / 2);
      if (sx < plat.x + 14 || sx + spikeW > plat.x + plat.width - 14) continue;
      if (!isSpikeSpotClear(level, sx, spikeY, spikeW)) continue;

      const preferredPhase =
        hasPhasedPlatforms && (added + z) % 2 === 0
          ? added % 2 === 0
            ? 'cyan'
            : 'magenta'
          : undefined;
      const phaseCandidates: Array<'cyan' | 'magenta' | undefined> = hasPhasedPlatforms
        ? preferredPhase
          ? [preferredPhase, preferredPhase === 'cyan' ? 'magenta' : 'cyan', undefined]
          : [undefined, 'cyan', 'magenta']
        : [undefined];

      let placedHere = false;
      for (const phase of phaseCandidates) {
        const newSpike: Spike = {
          x: sx,
          y: spikeY,
          width: spikeW,
          height: spikeH,
          ...(phase ? { phase } : {})
        };

        const candidate: LevelData = {
          ...level,
          spikes: [...level.spikes, newSpike]
        };
        const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
        if (verified) {
          level = candidate;
          sim = verified;
          added++;
          addedOnPlat++;
          placedHere = true;
          break;
        }
      }
      if (placedHere && maxOnPlat === 1) break;
    }
  }

  return { level, simulation: sim };
}

function addDirectionalBumpers(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  period: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (period < 2 || current.entanglement || current.collapse) {
    return { level: current, simulation: currentSim };
  }

  // Select ~55% of eligible levels deterministically (plus early Period 2-3 variety)
  const selected = period <= 3 ? z % 2 === 1 : deterministicHash(z, 101) % 10 < 6;
  if (!selected) {
    return { level: current, simulation: currentSim };
  }

  const walkable = getWalkablePlatforms(current);
  if (walkable.length < 3) {
    return { level: current, simulation: currentSim };
  }

  const maxBumpers = period >= 5 ? 2 : 1;
  let level = current;
  let sim = currentSim;
  let added = 0;

  for (let i = 0; i < walkable.length - 1 && added < maxBumpers; i++) {
    const cur = walkable[i];
    const nxt = walkable[i + 1];
    const gap = nxt.x - (cur.x + cur.width);
    if (gap < 95 || gap > 440) continue;

    const bx = Math.round(cur.x + cur.width + gap * 0.45);
    const by = Math.round(Math.min(cur.y, nxt.y) - 42);
    const radius = 22;
    if (!isBumperClear(level, bx, by, radius)) continue;

    const bumper: DirectionalBumper = {
      x: bx,
      y: by,
      radius,
      angleDeg: -45,
      speed: 560 + (deterministicHash(z, 200 + i) % 61)
    };

    const candidate: LevelData = {
      ...level,
      directionalBumpers: [...(level.directionalBumpers ?? []), bumper]
    };
    const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
    if (verified) {
      level = candidate;
      sim = verified;
      added++;
    }
  }

  return { level, simulation: sim };
}

function addRhythmLasers(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  period: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (period < 3 || current.noblePlayground || current.entanglement) {
    return { level: current, simulation: currentSim };
  }

  // Select ~50% of Period 3-7 levels deterministically
  const selected = period === 3 ? z === 16 : deterministicHash(z, 307) % 10 < 5;
  if (!selected) {
    return { level: current, simulation: currentSim };
  }

  const walkable = getWalkablePlatforms(current);
  if (walkable.length < 3) {
    return { level: current, simulation: currentSim };
  }

  const targetCount = period >= 6 ? 3 : 2;
  const beatSchedule = [[2], [1], [3]];
  const lasers: RhythmLaser[] = [...(current.rhythmLasers ?? [])];
  let added = 0;

  for (let i = 1; i < walkable.length - 1 && added < targetCount; i++) {
    const plat = walkable[i];
    const lx = Math.round(plat.x + plat.width * 0.5 - 7);
    const lh = Math.min(200, Math.max(140, Math.round(plat.y - 120)));
    const ly = Math.round(plat.y - lh);
    const lw = 14;

    if (!isLaserClear({ ...current, rhythmLasers: lasers }, lx, ly, lw, lh)) continue;

    lasers.push({
      id: `laser-z${z}-${added + 1}`,
      x: lx,
      y: ly,
      width: lw,
      height: lh,
      periodBeats: 4,
      activeBeats: beatSchedule[added % beatSchedule.length]
    });
    added++;
  }

  if (added === 0) {
    return { level: current, simulation: currentSim };
  }

  const candidate: LevelData = {
    ...current,
    rhythmLasers: lasers
  };
  const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
  if (!verified) {
    return { level: current, simulation: currentSim };
  }

  return { level: candidate, simulation: verified };
}

function addGravityWells(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  period: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (period < 4 || current.entanglement || current.collapse) {
    return { level: current, simulation: currentSim };
  }

  // Select ~45% of Period 4-7 levels deterministically
  const selected = deterministicHash(z, 509) % 10 < 5;
  if (!selected) {
    return { level: current, simulation: currentSim };
  }

  const walkable = getWalkablePlatforms(current);
  if (walkable.length < 3) {
    return { level: current, simulation: currentSim };
  }

  const maxWells = period >= 6 ? 2 : 1;
  let level = current;
  let sim = currentSim;
  let added = 0;

  for (let i = 1; i < walkable.length - 1 && added < maxWells; i++) {
    const cur = walkable[i];
    const nxt = walkable[i + 1];
    const gap = nxt.x - (cur.x + cur.width);
    if (gap < 80 || gap > 450) continue;

    const wx = Math.round(cur.x + cur.width + gap * 0.5);
    if (wx < Math.max(280, getSafeZoneX(level) + 100) || wx > level.width - 280) continue;
    if (Math.hypot(wx - level.player.position.x, cur.y - level.player.position.y) < 220) continue;
    if (Math.hypot(wx - level.door.x, nxt.y - level.door.y) < 220) continue;

    const polarity: 'attract' | 'repel' = (z + added) % 2 === 0 ? 'attract' : 'repel';
    const wy =
      polarity === 'attract'
        ? Math.max(150, Math.round(Math.min(cur.y, nxt.y) - 105))
        : Math.min(level.height - 150, Math.round(Math.max(cur.y, nxt.y) + 25));

    const existingOverlap = (level.gravityWells ?? []).some(
      (w) => Math.hypot(w.x - wx, w.y - wy) < 360
    );
    if (existingOverlap) continue;

    const well: GravityWell = {
      x: wx,
      y: wy,
      radius: 140 + (deterministicHash(z, 600 + i) % 31),
      strength: 420 + (deterministicHash(z, 700 + i) % 201),
      polarity
    };

    const candidate: LevelData = {
      ...level,
      gravityWells: [...(level.gravityWells ?? []), well]
    };
    const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
    if (verified) {
      level = candidate;
      sim = verified;
      added++;
    }
  }

  return { level, simulation: sim };
}

function addLocalGravityZones(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  period: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (period < 4 || current.entanglement || current.collapse || current.screenWrap) {
    return { level: current, simulation: currentSim };
  }

  // Select ~50% of Period 4-7 levels deterministically
  const selected = deterministicHash(z, 811) % 10 < 5;
  if (!selected) {
    return { level: current, simulation: currentSim };
  }

  const walkable = getWalkablePlatforms(current);
  if (walkable.length < 4) {
    return { level: current, simulation: currentSim };
  }

  const midIdx = Math.floor(walkable.length / 2);
  const anchor = walkable[midIdx];
  const nextPlat = walkable[midIdx + 1];
  const zoneX = Math.max(
    Math.max(280, getSafeZoneX(current) + 80),
    Math.round(anchor.x + anchor.width * 0.5)
  );
  const zoneW = Math.min(340, Math.max(220, Math.round(nextPlat.x - zoneX + 80)));
  if (zoneX + zoneW > current.door.x - 200) {
    return { level: current, simulation: currentSim };
  }

  const zoneY = Math.max(90, Math.round(Math.min(anchor.y, nextPlat.y) - 220));
  const zoneH = Math.min(current.height - zoneY - 70, 320);
  if (zoneH < 160) {
    return { level: current, simulation: currentSim };
  }

  const preferInverted = deterministicHash(z, 919) % 2 === 0;
  const proposals: LocalGravityZone[] = preferInverted
    ? [
        {
          x: zoneX,
          y: zoneY,
          width: zoneW,
          height: Math.min(200, zoneH),
          gravitySign: -1,
          gravityScale: 0.9
        },
        {
          x: zoneX,
          y: zoneY,
          width: zoneW,
          height: zoneH,
          gravitySign: 1,
          gravityScale: 0.78
        }
      ]
    : [
        {
          x: zoneX,
          y: zoneY,
          width: zoneW,
          height: zoneH,
          gravitySign: 1,
          gravityScale: 0.75 + (deterministicHash(z, 937) % 16) / 100
        }
      ];

  for (const zone of proposals) {
    const candidate: LevelData = {
      ...current,
      localGravityZones: [...(current.localGravityZones ?? []), zone]
    };
    const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
    if (verified) {
      return { level: candidate, simulation: verified };
    }
  }

  return { level: current, simulation: currentSim };
}

function addCosmicClone(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  period: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (
    period < 5 ||
    current.entanglement ||
    current.timeLoop ||
    current.collapse ||
    current.noblePlayground ||
    current.height > 1250 ||
    (current.pressurePlates?.length ?? 0) > 0
  ) {
    return { level: current, simulation: currentSim };
  }

  // Select ~70% of eligible Period 5-7 fast sprint levels deterministically
  const selected = deterministicHash(z, 1087) % 10 < 7;
  if (!selected) {
    return { level: current, simulation: currentSim };
  }

  const cosmicClone: CosmicCloneConfig = {
    delayMs: 1450 + (deterministicHash(z, 1103) % 201),
    startAfterMs: 400
  };

  const candidate: LevelData = {
    ...current,
    cosmicClone
  };
  const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
  if (!verified) {
    return { level: current, simulation: currentSim };
  }

  return { level: candidate, simulation: verified };
}

/**
 * Deterministically enriches a generated campaign level with Epic 07 zero-button
 * kinetic mechanics and muscled spike density, accepting each addition ONLY if
 * 60Hz simulation, authorGhost validity, zero wall penetration, anti-shortcut,
 * and zero-optional-powerups invariants all hold.
 */
export function enrichGeneratedLevel(
  level: LevelData,
  z: number,
  baseSimulation: SimulationResult
): EnrichmentResult {
  const period = getPeriodForLevel(z).period;
  const checkBlockingPowerups = hasBlockingPowerup(level);

  let state: EnrichmentResult = { level, simulation: baseSimulation };
  state = addMuscledSpikes(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addDirectionalBumpers(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addRhythmLasers(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addGravityWells(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addLocalGravityZones(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addCosmicClone(state.level, state.simulation, z, period, checkBlockingPowerups);

  return state;
}
