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

function isSpawnPlatform(level: LevelData, plat: Platform): boolean {
  const { x, y } = level.player.position;
  return x >= plat.x - 24 && x <= plat.x + plat.width + 24 && y <= plat.y + 12 && y >= plat.y - 96;
}

function isDoorPlatform(level: LevelData, plat: Platform): boolean {
  const { x, y } = level.door;
  return x >= plat.x - 24 && x <= plat.x + plat.width + 24 && y <= plat.y + 16 && y >= plat.y - 96;
}

function hasPlatformAnchor(level: LevelData, plat: Platform): boolean {
  if (plat.superposition) return true;

  for (const pl of level.pressurePlates ?? []) {
    if (
      rectOverlapsRect(
        plat.x,
        plat.y - 44,
        plat.width,
        plat.height + 54,
        pl.x,
        pl.y,
        pl.width,
        pl.height,
        16
      )
    ) {
      return true;
    }
  }
  for (const g of level.gates ?? []) {
    if (
      rectOverlapsRect(
        plat.x,
        plat.y - 60,
        plat.width,
        plat.height + 80,
        g.x,
        g.y,
        g.width,
        g.height,
        20
      )
    ) {
      return true;
    }
  }
  for (const w of level.wormholes ?? []) {
    if (
      circleOverlapsRect(w.inX, w.inY, 72, plat.x, plat.y, plat.width, plat.height) ||
      circleOverlapsRect(w.outX, w.outY, 72, plat.x, plat.y, plat.width, plat.height)
    ) {
      return true;
    }
  }
  for (const b of level.observerBeams ?? []) {
    if (circleOverlapsRect(b.x, b.y, 64, plat.x, plat.y, plat.width, plat.height)) {
      return true;
    }
  }
  for (const t of level.tetherPylons ?? []) {
    if (circleOverlapsRect(t.x, t.y, t.radius + 44, plat.x, plat.y, plat.width, plat.height)) {
      return true;
    }
  }
  return false;
}

function isSpikeOnPlatform(spike: Spike, plat: Platform): boolean {
  const sw = spike.width ?? 32;
  const sh = spike.height ?? 18;
  return (
    spike.x + sw > plat.x + 2 &&
    spike.x < plat.x + plat.width - 2 &&
    Math.abs(spike.y + sh - plat.y) <= 22
  );
}

function shiftPlatformY(level: LevelData, platIndex: number, rawDy: number): LevelData | null {
  const plat = level.platforms[platIndex];
  const minY = level.collapse ? 300 : 250;
  const maxY = level.height - (level.collapse ? 170 : 130);
  const newY = Math.max(minY, Math.min(maxY, Math.round(plat.y + rawDy)));
  const delta = newY - plat.y;
  if (Math.abs(delta) < 30) return null;

  for (let j = 0; j < level.platforms.length; j++) {
    if (j === platIndex) continue;
    const other = level.platforms[j];
    if (
      rectOverlapsRect(
        plat.x,
        newY,
        plat.width,
        plat.height,
        other.x,
        other.y,
        other.width,
        other.height,
        14
      )
    ) {
      return null;
    }
    // Avoid creating a low head-bonk ceiling directly over/under another platform
    if (
      plat.x < other.x + other.width &&
      plat.x + plat.width > other.x &&
      Math.abs(newY - other.y) < 88
    ) {
      return null;
    }
  }

  for (const g of level.gates ?? []) {
    if (rectOverlapsRect(plat.x, newY, plat.width, plat.height, g.x, g.y, g.width, g.height, 16)) {
      return null;
    }
  }

  const nextSpikes: Spike[] = [];
  for (const s of level.spikes) {
    if (isSpikeOnPlatform(s, plat)) {
      nextSpikes.push({ ...s, y: Math.round(s.y + delta) });
    } else {
      const sw = s.width ?? 32;
      const sh = s.height ?? 18;
      if (rectOverlapsRect(plat.x, newY, plat.width, plat.height, s.x, s.y, sw, sh, 10)) {
        return null;
      }
      nextSpikes.push(s);
    }
  }

  const nextParticles = (level.particles ?? []).map((p) => {
    if (
      p.x >= plat.x - 16 &&
      p.x <= plat.x + plat.width + 16 &&
      p.y <= plat.y + 8 &&
      p.y >= plat.y - 110
    ) {
      return { ...p, y: Math.round(p.y + delta) };
    }
    return p;
  });

  const nextPlatforms = level.platforms.map((p, idx) =>
    idx === platIndex ? { ...p, y: newY } : p
  );
  const nextDoor = isDoorPlatform(level, plat)
    ? { ...level.door, y: Math.round(level.door.y + delta) }
    : level.door;
  const nextCheckpoints = level.checkpoints?.map((cp) => {
    if (
      cp.x >= plat.x - 16 &&
      cp.x <= plat.x + plat.width + 16 &&
      cp.y <= plat.y + 8 &&
      cp.y >= plat.y - 110
    ) {
      return { ...cp, y: Math.round(cp.y + delta) };
    }
    return cp;
  });

  return {
    ...level,
    platforms: nextPlatforms,
    spikes: nextSpikes,
    particles: nextParticles,
    door: nextDoor,
    ...(nextCheckpoints ? { checkpoints: nextCheckpoints } : {})
  };
}

function sculptElevationRollercoaster(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (current.entanglement) {
    return { level: current, simulation: currentSim };
  }

  let level = current;
  let sim = currentSim;
  const leftToRight = level.player.position.x <= level.door.x;
  const minY = level.collapse ? 300 : 250;
  const maxY = level.height - (level.collapse ? 170 : 130);

  const getOrderedWalkables = (lvl: LevelData) =>
    lvl.platforms
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => p.kind !== 'wall' && !p.movesTo && p.matterState !== 'gas')
      .sort((a, b) => (leftToRight ? a.p.x - b.p.x : b.p.x - a.p.x));

  const initialWalkables = getOrderedWalkables(level);
  if (initialWalkables.length < 3) {
    return { level, simulation: sim };
  }

  // Deterministic 3-act rollercoaster wave:
  // Act 1 climbs/plunges 2 tiers to build immediate relief, Act 2 reverses sharply, Act 3 alternates crisply
  const flip = deterministicHash(z, 1301) % 2 === 0 ? 1 : -1;
  const actWave = [-1, -1, 1, 1, -1, 1, -1, 1, -1, 1, 1, -1];

  for (let i = 1; i < initialWalkables.length - 1; i++) {
    const walkables = getOrderedWalkables(level);
    const prev = walkables[i - 1].p;
    const curEntry = walkables[i];
    const cur = curEntry.p;

    if (
      isSpawnPlatform(level, cur) ||
      isDoorPlatform(level, cur) ||
      hasPlatformAnchor(level, cur)
    ) {
      continue;
    }

    const currentStep = Math.abs(cur.y - prev.y);
    const ys = walkables.map((w) => w.p.y);
    const relief = Math.max(...ys) - Math.min(...ys);
    if (currentStep >= 75 && relief >= 180) {
      continue;
    }

    let dir = actWave[(i - 1) % actWave.length] * flip;
    const climbStep = 74 + (deterministicHash(z, 1400 + i) % 32); // 74..105px
    const plungeStep = 82 + (deterministicHash(z, 1500 + i) % 34); // 82..115px
    const primaryStep = dir < 0 ? climbStep : plungeStep;

    let primaryTargetY = Math.max(minY, Math.min(maxY, Math.round(prev.y + dir * primaryStep)));
    if (Math.abs(primaryTargetY - prev.y) < 70) {
      dir = -dir;
      const altStep = dir < 0 ? climbStep : plungeStep;
      primaryTargetY = Math.max(minY, Math.min(maxY, Math.round(prev.y + dir * altStep)));
    }

    const oppositeStep = -dir < 0 ? climbStep : plungeStep;
    const oppositeTargetY = Math.max(minY, Math.min(maxY, Math.round(prev.y - dir * oppositeStep)));
    const gentleTargetY = Math.max(minY, Math.min(maxY, Math.round(prev.y + dir * 72)));

    const candidateTargets = [primaryTargetY, oppositeTargetY, gentleTargetY];
    const tried = new Set<number>();

    for (const targetY of candidateTargets) {
      const dy = targetY - cur.y;
      if (Math.abs(dy) < 30 || tried.has(targetY)) continue;
      tried.add(targetY);

      const candidate = shiftPlatformY(level, curEntry.idx, dy);
      if (!candidate) continue;

      const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
      if (verified) {
        level = candidate;
        sim = verified;
        break;
      }
    }
  }

  // Final act flourish: if the door platform is flat relative to its predecessor or total relief < 180, sculpt it too
  const postWalkables = getOrderedWalkables(level);
  const ys = postWalkables.map((w) => w.p.y);
  const postRelief = Math.max(...ys) - Math.min(...ys);
  const lastEntry = postWalkables[postWalkables.length - 1];
  const beforeLast = postWalkables[postWalkables.length - 2].p;
  if (
    lastEntry &&
    !isSpawnPlatform(level, lastEntry.p) &&
    !hasPlatformAnchor(level, lastEntry.p) &&
    (postRelief < 180 || Math.abs(lastEntry.p.y - beforeLast.y) < 65)
  ) {
    const finaleTargets = [
      Math.max(minY, Math.min(maxY, beforeLast.y - 84)),
      Math.max(minY, Math.min(maxY, beforeLast.y + 92))
    ];
    for (const targetY of finaleTargets) {
      const dy = targetY - lastEntry.p.y;
      if (Math.abs(dy) < 35) continue;
      const candidate = shiftPlatformY(level, lastEntry.idx, dy);
      if (!candidate) continue;
      const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
      if (verified) {
        level = candidate;
        sim = verified;
        break;
      }
    }
  }

  return { level, simulation: sim };
}

function trimPlatformsForVoidLeaps(
  current: LevelData,
  currentSim: SimulationResult,
  z: number,
  checkBlockingPowerups: boolean
): EnrichmentResult {
  if (current.entanglement) {
    return { level: current, simulation: currentSim };
  }

  let level = current;
  let sim = currentSim;

  const getLeftToRightWalkables = (lvl: LevelData) =>
    lvl.platforms
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => p.kind !== 'wall' && !p.movesTo && p.matterState !== 'gas')
      .sort((a, b) => a.p.x - b.p.x);

  const count = getLeftToRightWalkables(level).length;
  for (let i = 0; i < count; i++) {
    const walkables = getLeftToRightWalkables(level);
    const entry = walkables[i];
    if (!entry) continue;
    const plat = entry.p;

    const isSpawn = isSpawnPlatform(level, plat);
    const isDoor = isDoorPlatform(level, plat);
    if (isSpawn && level.discoveryBox?.enabled) continue;
    if (hasPlatformAnchor(level, plat)) continue;

    const prev = i > 0 ? walkables[i - 1].p : null;
    const next = i < walkables.length - 1 ? walkables[i + 1].p : null;
    const leftGap = prev ? plat.x - (prev.x + prev.width) : 999;
    const rightGap = next ? next.x - (plat.x + plat.width) : 999;

    const minWidth = isSpawn || isDoor ? 135 : 125;
    if (plat.width < 145) continue;
    if (plat.width < 190 && Math.min(leftGap, rightGap) >= 165) continue;
    if (Math.min(leftGap, rightGap) >= 215) continue;

    // Preserve comfortable 24px+ margins around spawn, door, particles, spikes, and checkpoints
    let safeMinX = plat.x + plat.width;
    let safeMaxX = plat.x;
    const includeSpan = (minX: number, maxX: number) => {
      safeMinX = Math.min(safeMinX, minX);
      safeMaxX = Math.max(safeMaxX, maxX);
    };

    if (isSpawn) includeSpan(level.player.position.x - 4, level.player.position.x + 4);
    if (isDoor) includeSpan(level.door.x - 4, level.door.x + 4);
    for (const pt of level.particles ?? []) {
      if (
        pt.x >= plat.x - 8 &&
        pt.x <= plat.x + plat.width + 8 &&
        pt.y <= plat.y + 8 &&
        pt.y >= plat.y - 110
      ) {
        includeSpan(pt.x, pt.x);
      }
    }
    for (const s of level.spikes) {
      if (isSpikeOnPlatform(s, plat)) {
        includeSpan(s.x, s.x + (s.width ?? 32));
      }
    }
    for (const cp of level.checkpoints ?? []) {
      if (
        cp.x >= plat.x - 8 &&
        cp.x <= plat.x + plat.width + 8 &&
        cp.y <= plat.y + 8 &&
        cp.y >= plat.y - 110
      ) {
        includeSpan(cp.x, cp.x);
      }
    }

    const maxTrimLeft =
      safeMinX <= safeMaxX
        ? Math.max(0, Math.floor(safeMinX - (plat.x + 24)))
        : plat.width - minWidth;
    const maxTrimRight =
      safeMinX <= safeMaxX
        ? Math.max(0, Math.floor(plat.x + plat.width - 24 - safeMaxX))
        : plat.width - minWidth;

    const widthBudget = plat.width - minWidth;
    const desiredTrim =
      plat.width >= 215
        ? 60 + (deterministicHash(z, 1700 + i) % 26) // 60..85px
        : plat.width >= 185
          ? 45 + (deterministicHash(z, 1700 + i) % 21) // 45..65px
          : 25 + (deterministicHash(z, 1700 + i) % 21); // 25..45px

    const proposals: Array<{ trimLeft: number; trimRight: number }> = [];

    if (plat.width >= 185 && leftGap < 200 && rightGap < 200) {
      let tl = Math.min(65, maxTrimLeft, Math.max(0, 215 - leftGap));
      let tr = Math.min(65, maxTrimRight, Math.max(0, 215 - rightGap));
      if (tl + tr > widthBudget && tl + tr > 0) {
        const scale = widthBudget / (tl + tr);
        tl = Math.floor(tl * scale);
        tr = Math.floor(tr * scale);
      }
      if (tl >= 16 && tr >= 16) {
        proposals.push({ trimLeft: tl, trimRight: tr });
      }
    }

    const addSingleSideProposals = (side: 'left' | 'right', gap: number, maxTrim: number) => {
      if (gap >= 215) return;
      const full = Math.min(desiredTrim, maxTrim, widthBudget, Math.max(0, 225 - gap));
      if (full >= 18) {
        proposals.push(
          side === 'left' ? { trimLeft: full, trimRight: 0 } : { trimLeft: 0, trimRight: full }
        );
      }
      const gentle = Math.min(34, full - 12);
      if (gentle >= 18) {
        proposals.push(
          side === 'left' ? { trimLeft: gentle, trimRight: 0 } : { trimLeft: 0, trimRight: gentle }
        );
      }
    };

    if (rightGap <= leftGap) {
      addSingleSideProposals('right', rightGap, maxTrimRight);
      addSingleSideProposals('left', leftGap, maxTrimLeft);
    } else {
      addSingleSideProposals('left', leftGap, maxTrimLeft);
      addSingleSideProposals('right', rightGap, maxTrimRight);
    }

    for (const { trimLeft, trimRight } of proposals) {
      const newWidth = plat.width - trimLeft - trimRight;
      if (newWidth < minWidth) continue;

      const nextPlatforms = level.platforms.map((p, idx) =>
        idx === entry.idx ? { ...p, x: p.x + trimLeft, width: newWidth } : p
      );
      const candidate: LevelData = { ...level, platforms: nextPlatforms };
      const verified = verifyCandidate(candidate, z, checkBlockingPowerups);
      if (verified) {
        level = candidate;
        sim = verified;
        break;
      }
    }
  }

  return { level, simulation: sim };
}

export function sculptLevelTopology(
  current: LevelData,
  z: number,
  currentSim: SimulationResult,
  checkBlockingPowerups = hasBlockingPowerup(current)
): EnrichmentResult {
  let state: EnrichmentResult = { level: current, simulation: currentSim };
  state = sculptElevationRollercoaster(state.level, state.simulation, z, checkBlockingPowerups);
  state = trimPlatformsForVoidLeaps(state.level, state.simulation, z, checkBlockingPowerups);
  return state;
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
    (p) => !p.decayMs && p.width >= 125 && p.x + p.width > getSafeZoneX(current) + 90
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
  state = sculptLevelTopology(state.level, z, state.simulation, checkBlockingPowerups);
  state = addMuscledSpikes(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addDirectionalBumpers(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addRhythmLasers(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addGravityWells(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addLocalGravityZones(state.level, state.simulation, z, period, checkBlockingPowerups);
  state = addCosmicClone(state.level, state.simulation, z, period, checkBlockingPowerups);

  return state;
}
