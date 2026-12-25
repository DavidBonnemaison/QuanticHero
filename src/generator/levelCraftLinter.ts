import { decompressTrajectory } from '../tools/GhostRecorder';
import type { LevelData, Platform, Spike } from '../types';

export type CraftRuleId =
  | 'FLUSH_PLAQUE'
  | 'OVERLAPPING_PLATFORMS'
  | 'SPIKE_ON_SPAWN_OR_PORTAL'
  | 'LASER_ON_PORTAL'
  | 'UNPHASED_SPIKE_ON_PHASED_PLATFORM'
  | 'FLOATING_PORTAL_OR_SPAWN'
  | 'DEAD_END_CHIMNEY'
  | 'SOLID_UP_THROUGH_PENETRATION';

export interface CraftViolation {
  rule: CraftRuleId;
  message: string;
}

const HERO_HALF_W = 32;
const HERO_HALF_H = 32;
const PORTAL_OFFSET_X = -48;
const PORTAL_OFFSET_Y = -96;
const PORTAL_SPIKE_RADIUS = 34;
const PORTAL_LASER_RADIUS = 36;

function rectsOverlap(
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

function isStaticSolidPlatform(p: Platform): boolean {
  return (
    p.kind !== 'wall' &&
    p.matterState !== 'gas' &&
    p.matterState !== 'liquid' &&
    !p.movesTo &&
    !p.cracked &&
    !p.ephemeral
  );
}

function isPassThroughForUpThroughCheck(p: Platform, hasTunnel: boolean): boolean {
  if (
    p.matterState === 'gas' ||
    p.matterState === 'liquid' ||
    p.phase ||
    p.ephemeral ||
    p.cracked ||
    p.movesTo ||
    (p.decayMs ?? 0) > 0
  ) {
    return true;
  }
  if (hasTunnel && p.width <= 80 && p.height >= 100 && p.kind !== 'wall') {
    return true;
  }
  return false;
}

function getSpikeBox(sp: Spike): { x: number; y: number; w: number; h: number } {
  return {
    x: sp.x,
    y: sp.y,
    w: sp.width ?? 32,
    h: sp.height ?? 18
  };
}

/**
 * Audits a level for structural, visual, hitbox, and craft defects that break
 * player immersion or diverge from Phaser's 4-sided 64×64 Arcade Physics.
 */
export function lintLevelCraft(level: LevelData): CraftViolation[] {
  const violations: CraftViolation[] = [];
  const platforms = level.platforms ?? [];
  const spikes = level.spikes ?? [];
  const lasers = level.rhythmLasers ?? [];
  const hasTunnel = (level.particles ?? []).some((pt) => pt.type === 'tunnel');

  const portals: Array<{ label: string; x: number; y: number }> = [
    {
      label: 'door',
      x: level.door.x + PORTAL_OFFSET_X,
      y: level.door.y + PORTAL_OFFSET_Y
    }
  ];
  if (level.entanglement?.betaDoor) {
    portals.push({
      label: 'betaDoor',
      x: level.entanglement.betaDoor.x + PORTAL_OFFSET_X,
      y: level.entanglement.betaDoor.y + PORTAL_OFFSET_Y
    });
  }

  // 1. FLOATING_PORTAL_OR_SPAWN: spawn & door coordinates must be within world bounds
  if (
    level.door.x < 0 ||
    level.door.x > level.width ||
    level.door.y < 0 ||
    level.door.y > level.height
  ) {
    violations.push({
      rule: 'FLOATING_PORTAL_OR_SPAWN',
      message: `Door at (${level.door.x}, ${level.door.y}) is outside world bounds ${level.width}x${level.height}`
    });
  }
  if (
    level.player.position.x < 0 ||
    level.player.position.x > level.width ||
    level.player.position.y < 0 ||
    level.player.position.y > level.height
  ) {
    violations.push({
      rule: 'FLOATING_PORTAL_OR_SPAWN',
      message: `Spawn at (${level.player.position.x}, ${level.player.position.y}) is outside world bounds ${level.width}x${level.height}`
    });
  }

  // 2. FLUSH_PLAQUE: thin inert plaque sitting flush on a wider solid platform
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (
      p.kind === 'wall' ||
      p.matterState === 'gas' ||
      p.matterState === 'liquid' ||
      p.movesTo ||
      p.cracked ||
      p.ephemeral ||
      (p.decayMs ?? 0) > 0 ||
      p.phase ||
      p.height > 20
    ) {
      continue;
    }
    for (let j = 0; j < platforms.length; j++) {
      if (i === j) continue;
      const other = platforms[j];
      if (!isStaticSolidPlatform(other)) continue;
      if (
        Math.abs(p.y + p.height - other.y) <= 4 &&
        other.x <= p.x + 2 &&
        other.x + other.width >= p.x + p.width - 2 &&
        other.width > p.width
      ) {
        violations.push({
          rule: 'FLUSH_PLAQUE',
          message: `plat#${i} (${p.x},${p.y},${p.width}x${p.height}) sits flush as a redundant plaque on plat#${j} (${other.x},${other.y},${other.width}x${other.height})`
        });
        break;
      }
    }
  }

  // 3. OVERLAPPING_PLATFORMS: same-phase static solid platforms overlapping > 6 px on both axes
  for (let i = 0; i < platforms.length; i++) {
    const a = platforms[i];
    if (!isStaticSolidPlatform(a)) continue;
    for (let j = i + 1; j < platforms.length; j++) {
      const b = platforms[j];
      if (!isStaticSolidPlatform(b)) continue;
      if ((a.phase ?? '') !== (b.phase ?? '')) continue;
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (overlapX > 6 && overlapY > 6) {
        violations.push({
          rule: 'OVERLAPPING_PLATFORMS',
          message: `plat#${i} (${a.x},${a.y},${a.width}x${a.height}) overlaps plat#${j} (${b.x},${b.y},${b.width}x${b.height}) by ${overlapX}x${overlapY}px`
        });
      }
    }
  }

  // 4. SPIKE_ON_SPAWN_OR_PORTAL: non-superposed spikes overlapping hero spawn or portal ring
  const spawnX = level.player.position.x;
  const spawnY = level.player.position.y;
  for (let i = 0; i < spikes.length; i++) {
    const sp = spikes[i];
    if (sp.superposition) continue;
    const box = getSpikeBox(sp);
    if (rectsOverlap(box.x, box.y, box.w, box.h, spawnX - 24, spawnY - 28, 48, 56)) {
      violations.push({
        rule: 'SPIKE_ON_SPAWN_OR_PORTAL',
        message: `spike#${i} (${box.x},${box.y},${box.w}x${box.h}) overlaps hero spawn (${spawnX},${spawnY})`
      });
    }
    for (const portal of portals) {
      if (
        rectsOverlap(
          box.x,
          box.y,
          box.w,
          box.h,
          portal.x - PORTAL_SPIKE_RADIUS,
          portal.y - PORTAL_SPIKE_RADIUS,
          PORTAL_SPIKE_RADIUS * 2,
          PORTAL_SPIKE_RADIUS * 2
        )
      ) {
        violations.push({
          rule: 'SPIKE_ON_SPAWN_OR_PORTAL',
          message: `spike#${i} (${box.x},${box.y},${box.w}x${box.h}) overlaps ${portal.label} portal ring (${portal.x},${portal.y})`
        });
      }
    }
  }

  // 5. LASER_ON_PORTAL: rhythm lasers intersecting portal ring
  for (const laser of lasers) {
    for (const portal of portals) {
      if (
        rectsOverlap(
          laser.x,
          laser.y,
          laser.width,
          laser.height,
          portal.x - PORTAL_LASER_RADIUS,
          portal.y - PORTAL_LASER_RADIUS,
          PORTAL_LASER_RADIUS * 2,
          PORTAL_LASER_RADIUS * 2
        )
      ) {
        violations.push({
          rule: 'LASER_ON_PORTAL',
          message: `laser '${laser.id}' (${laser.x},${laser.y},${laser.width}x${laser.height}) intersects ${portal.label} portal ring (${portal.x},${portal.y})`
        });
      }
    }
  }

  // 6. UNPHASED_SPIKE_ON_PHASED_PLATFORM: only flag spikes with phase === undefined (keep opposite-phase spikes allowed!)
  for (let i = 0; i < spikes.length; i++) {
    const sp = spikes[i];
    if (sp.phase !== undefined || sp.superposition) continue;
    const box = getSpikeBox(sp);
    for (let j = 0; j < platforms.length; j++) {
      const p = platforms[j];
      if (p.phase !== 'cyan' && p.phase !== 'magenta') continue;
      const onY = Math.abs(box.y + box.h - p.y) <= 4;
      const onX = box.x + box.w > p.x + 2 && box.x < p.x + p.width - 2;
      if (onY && onX) {
        violations.push({
          rule: 'UNPHASED_SPIKE_ON_PHASED_PLATFORM',
          message: `spike#${i} (${box.x},${box.y}) has no phase while resting on ${p.phase} plat#${j} (${p.x},${p.y})`
        });
        break;
      }
    }
  }

  // 7. DEAD_END_CHIMNEY: facing vertical neon walls with gap too narrow for 64x64 hero
  const verticalWalls = platforms.filter((p) => p.kind === 'wall' && p.height >= 160);
  for (let i = 0; i < verticalWalls.length; i++) {
    for (let j = i + 1; j < verticalWalls.length; j++) {
      const a = verticalWalls[i];
      const b = verticalWalls[j];
      const leftWall = a.x <= b.x ? a : b;
      const rightWall = a.x <= b.x ? b : a;
      const bandTop = Math.max(leftWall.y, rightWall.y);
      const bandBot = Math.min(leftWall.y + leftWall.height, rightWall.y + rightWall.height);
      if (bandBot - bandTop < 140) continue;
      const innerGap = rightWall.x - (leftWall.x + leftWall.width);
      if (innerGap > 0 && innerGap < 80) {
        violations.push({
          rule: 'DEAD_END_CHIMNEY',
          message: `wall pair (${leftWall.x},${leftWall.y}) / (${rightWall.x},${rightWall.y}) has innerGap=${innerGap}px < 80px`
        });
      }
    }
  }

  // 8. SOLID_UP_THROUGH_PENETRATION: authorGhost must never pass upward through solid non-pass-through platforms
  if (level.authorGhost?.startsWith('v1|')) {
    const frames = decompressTrajectory(level.authorGhost);
    const solidPlatforms = platforms.filter((p) => !isPassThroughForUpThroughCheck(p, hasTunnel));
    for (let k = 1; k < frames.length; k++) {
      const prev = frames[k - 1];
      const curr = frames[k];
      if (curr.y >= prev.y - 2) continue;
      // Ignore vertical screen-wrap teleport frames
      if (Math.abs(curr.y - prev.y) > 200) continue;
      for (let i = 0; i < solidPlatforms.length; i++) {
        const p = solidPlatforms[i];
        const prevInsideX = prev.x > p.x + 8 && prev.x < p.x + p.width - 8;
        const currInsideX = curr.x > p.x + 8 && curr.x < p.x + p.width - 8;
        if (
          prevInsideX &&
          currInsideX &&
          prev.y - HERO_HALF_H >= p.y + p.height - 6 &&
          curr.y + HERO_HALF_H <= p.y + 10
        ) {
          violations.push({
            rule: 'SOLID_UP_THROUGH_PENETRATION',
            message: `authorGhost passes upward from (${prev.x},${prev.y}) to (${curr.x},${curr.y}) through solid plat (${p.x},${p.y},${p.width}x${p.height})`
          });
          break;
        }
      }
    }
  }

  return violations;
}
