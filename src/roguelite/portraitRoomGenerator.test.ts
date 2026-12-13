import { describe, expect, it } from 'vitest';
import { getHorizontalGap, isReachable } from '../generator/kinematics';
import { simulateLevelData } from '../generator/simulator';
import type { LevelData, Platform } from '../types';
import {
  ALL_PORTRAIT_TEMPLATES,
  MAX_CLIMB_DX,
  MAX_CLIMB_UP_DY,
  MIN_HEADROOM_PX,
  MIN_SPAWN_TO_DOOR_DISTANCE,
  PORTRAIT_ROOM_HEIGHT,
  type PortraitRoomTemplateId,
  SPRINT_ROOM_MAX_WIDTH,
  SPRINT_ROOM_MIN_WIDTH,
  generatePortraitAcceleratorRoom,
  selectPortraitTemplate
} from './portraitRoomGenerator';

function hasAnyNaN(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isNaN(value) || !Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.some(hasAnyNaN);
  }
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some(hasAnyNaN);
  }
  return false;
}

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

function getWalkableSprintPlatforms(level: LevelData): Platform[] {
  return level.platforms.filter(
    (p) => p.kind !== 'wall' && p.matterState !== 'gas' && !(p.width <= 80 && p.height >= 100)
  );
}

describe('portraitRoomGenerator (Accelerator Express Sprint Reforge)', () => {
  it('is 100% deterministic for the same (seed, roomIndex, z)', () => {
    const a = generatePortraitAcceleratorRoom(1337, 4, 12);
    const b = generatePortraitAcceleratorRoom(1337, 4, 12);
    expect(a).toEqual(b);

    const c = generatePortraitAcceleratorRoom(1337, 5, 13);
    expect(c).not.toEqual(a);
  });

  it('validates 50 seeds x 10 rooms (= 500 rooms) against all horizontal sprint, diversity & safety invariants', () => {
    const seenTemplates = new Set<string>();
    const platformCounts = new Set<number>();
    let ascendingCount = 0;
    let descendingCount = 0;
    let roomsChecked = 0;

    for (let s = 1; s <= 50; s++) {
      const seed = s * 7919 + 1337;
      let prevTemplate: string | null = null;

      for (let roomIndex = 0; roomIndex < 10; roomIndex++) {
        const z = roomIndex + 1;
        const room = generatePortraitAcceleratorRoom(seed, roomIndex, z);
        roomsChecked++;

        // 1. Horizontal sprint dimensions & follow camera mode
        expect(room.width).toBeGreaterThanOrEqual(SPRINT_ROOM_MIN_WIDTH);
        expect(room.width).toBeLessThanOrEqual(SPRINT_ROOM_MAX_WIDTH);
        expect(room.height).toBe(PORTRAIT_ROOM_HEIGHT);
        expect(room.roomCameraMode).toBe('follow');

        // 2. Zero NaN / non-finite numbers anywhere
        expect(hasAnyNaN(room)).toBe(false);

        // 3. Template variety & zero consecutive duplicate templates
        expect(room.archetype).toBeDefined();
        const tpl = room.archetype as PortraitRoomTemplateId;
        expect(ALL_PORTRAIT_TEMPLATES).toContain(tpl);
        if (prevTemplate !== null) {
          expect(
            tpl,
            `Seed ${seed} room ${roomIndex} repeated template ${tpl} from room ${roomIndex - 1}`
          ).not.toBe(prevTemplate);
        }
        prevTemplate = tpl;
        seenTemplates.add(tpl);

        // 4. Spawn on left (x ≈ 90), portal on right (x ≈ width - 110), distance >= 900 px
        const spawn = room.player.position;
        const door = room.door;
        expect(spawn.x).toBeGreaterThanOrEqual(70);
        expect(spawn.x).toBeLessThanOrEqual(110);
        expect(spawn.y).toBeGreaterThanOrEqual(0);
        expect(spawn.y).toBeLessThanOrEqual(room.height);

        expect(door.x).toBeGreaterThanOrEqual(room.width - 130);
        expect(door.x).toBeLessThanOrEqual(room.width - 90);
        expect(door.y).toBeGreaterThanOrEqual(0);
        expect(door.y).toBeLessThanOrEqual(room.height);

        if (door.y < spawn.y - 60) ascendingCount++;
        if (door.y > spawn.y + 60) descendingCount++;

        const spawnToDoorDist = Math.hypot(door.x - spawn.x, door.y - spawn.y);
        expect(
          spawnToDoorDist,
          `Seed ${seed} room ${roomIndex}: spawn-to-door distance ${spawnToDoorDist.toFixed(1)} < ${MIN_SPAWN_TO_DOOR_DISTANCE}`
        ).toBeGreaterThanOrEqual(MIN_SPAWN_TO_DOOR_DISTANCE);

        // 5. All platforms within bounds, generous headroom (>= 180px), zero ceiling traps
        for (const p of room.platforms) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x + p.width).toBeLessThanOrEqual(room.width);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.y + p.height).toBeLessThanOrEqual(room.height);
        }

        const sprint = getWalkableSprintPlatforms(room);
        expect(sprint.length).toBeGreaterThanOrEqual(5);
        platformCounts.add(sprint.length);

        for (const p of sprint) {
          expect(
            p.y,
            `Seed ${seed} room ${roomIndex}: platform headroom y=${p.y} < ${MIN_HEADROOM_PX}`
          ).toBeGreaterThanOrEqual(MIN_HEADROOM_PX);
        }

        // Consecutive sprint platforms strictly flow forward left-to-right and satisfy kinematics
        for (let i = 1; i < sprint.length; i++) {
          const prev = sprint[i - 1];
          const curr = sprint[i];
          expect(
            curr.x,
            `Seed ${seed} room ${roomIndex} step ${i}: platforms overlap horizontally (ceiling trap risk)`
          ).toBeGreaterThan(prev.x + prev.width);

          const dy = curr.y - prev.y;
          const dx = getHorizontalGap(prev, curr);
          expect(
            dy,
            `Seed ${seed} room ${roomIndex} step ${i}: dy=${dy} < ${MAX_CLIMB_UP_DY}`
          ).toBeGreaterThanOrEqual(MAX_CLIMB_UP_DY);
          expect(
            dx,
            `Seed ${seed} room ${roomIndex} step ${i}: dx=${dx} > ${MAX_CLIMB_DX}`
          ).toBeLessThanOrEqual(MAX_CLIMB_DX);
          expect(
            isReachable(prev, curr),
            `Seed ${seed} room ${roomIndex} step ${i} must satisfy kinematics.isReachable`
          ).toBe(true);
        }

        // 6. Zero bumpers under platforms & all bumpers launch forward-upward (~45°)
        for (const bumper of room.directionalBumpers ?? []) {
          expect(bumper.y).toBeGreaterThanOrEqual(MIN_HEADROOM_PX);
          expect(bumper.angleDeg).toBeGreaterThanOrEqual(-55);
          expect(bumper.angleDeg).toBeLessThanOrEqual(-35);
          for (const p of room.platforms) {
            const horizontallyUnder =
              bumper.x + bumper.radius > p.x && bumper.x - bumper.radius < p.x + p.width;
            const belowPlatform = bumper.y > p.y;
            expect(
              horizontallyUnder && belowPlatform,
              `Seed ${seed} room ${roomIndex}: bumper at (${bumper.x},${bumper.y}) is under platform (${p.x},${p.y})`
            ).toBe(false);
          }
        }

        // 7. Zero overlap between spawn, door, and spikes
        expect(
          rectsOverlap(spawn.x - 20, spawn.y - 24, 40, 48, door.x - 20, door.y - 24, 40, 48)
        ).toBe(false);

        for (const spike of room.spikes) {
          const sw = spike.width ?? 32;
          const sh = spike.height ?? 16;
          expect(spike.x).toBeGreaterThanOrEqual(0);
          expect(spike.x + sw).toBeLessThanOrEqual(room.width);
          expect(spike.y).toBeGreaterThanOrEqual(0);
          expect(spike.y + sh).toBeLessThanOrEqual(room.height);
          expect(
            rectsOverlap(spawn.x - 24, spawn.y - 28, 48, 56, spike.x, spike.y, sw, sh),
            `Spike overlaps spawn on seed ${seed} room ${roomIndex}`
          ).toBe(false);
          expect(
            rectsOverlap(door.x - 24, door.y - 28, 48, 56, spike.x, spike.y, sw, sh),
            `Spike overlaps door on seed ${seed} room ${roomIndex}`
          ).toBe(false);
        }
      }
    }

    expect(roomsChecked).toBe(500);
    expect(ascendingCount).toBeGreaterThan(20);
    expect(descendingCount).toBeGreaterThan(20);
    expect(platformCounts.size).toBeGreaterThanOrEqual(2);
    // All 8 distinct templates must appear across the 500 rooms
    for (const template of ALL_PORTRAIT_TEMPLATES) {
      expect(seenTemplates.has(template), `Template ${template} must appear`).toBe(true);
    }
  });

  it('proves 100% real 60 Hz physics solvability via simulateLevelData across all 8 templates and representative seeds', () => {
    const seeds = [101, 1337, 2026, 7919, 42424, 9001, 31337];
    const solvedByTemplate = new Map<PortraitRoomTemplateId, number>();

    for (const seed of seeds) {
      for (let roomIndex = 0; roomIndex < 10; roomIndex++) {
        const room = generatePortraitAcceleratorRoom(seed, roomIndex, roomIndex + 1);
        const tpl = room.archetype as PortraitRoomTemplateId;
        const sim = simulateLevelData(room);

        expect(
          sim.success,
          `Seed ${seed} room ${roomIndex} (${tpl}) failed simulateLevelData: ${sim.failureReason ?? 'unknown'}`
        ).toBe(true);

        // Verify fast sprint pacing (under 10s simulated completion)
        expect(sim.totalTimeMs).toBeGreaterThan(1000);
        expect(sim.totalTimeMs).toBeLessThan(10000);

        solvedByTemplate.set(tpl, (solvedByTemplate.get(tpl) ?? 0) + 1);
      }
    }

    // Every single one of the 8 templates must be proven solvable multiple times
    for (const template of ALL_PORTRAIT_TEMPLATES) {
      expect(
        solvedByTemplate.get(template) ?? 0,
        `Template ${template} must be proven solvable by simulateLevelData`
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it('enforces template unlock thresholds and mechanic signatures across all 8 archetypes', () => {
    // Room 0 must not pick wormhole_slingshot or matter_bounce; Room 1 must not pick matter_bounce yet
    for (let s = 1; s <= 40; s++) {
      const tpl0 = selectPortraitTemplate(s * 97, 0);
      expect(tpl0).not.toBe('wormhole_slingshot');
      expect(tpl0).not.toBe('matter_bounce');
      expect(selectPortraitTemplate(s * 97, 1)).not.toBe('matter_bounce');
    }

    // Verify specific mechanic signatures for each of the 8 templates
    const found: Partial<Record<PortraitRoomTemplateId, LevelData>> = {};
    for (let s = 1; s <= 120 && Object.keys(found).length < ALL_PORTRAIT_TEMPLATES.length; s++) {
      for (let r = 2; r <= 9; r++) {
        const room = generatePortraitAcceleratorRoom(s * 31 + 7, r, r + 1);
        const tpl = room.archetype as PortraitRoomTemplateId;
        if (!found[tpl]) found[tpl] = room;
      }
    }

    expect((found.vertical_zigzag?.directionalBumpers?.length ?? 0) >= 1).toBe(true);
    expect(found.vertical_zigzag?.platforms.some((p) => p.kind === 'wall')).toBe(true);
    expect(found.phase_sprint?.phaseTrigger).toBe('jump');
    expect(found.phase_sprint?.platforms.some((p) => p.phase === 'cyan')).toBe(true);
    expect(found.phase_sprint?.platforms.some((p) => p.phase === 'magenta')).toBe(true);
    expect(found.tunnel_vault?.platforms.some((p) => p.width <= 60 && p.height >= 100)).toBe(true);
    expect(found.tunnel_vault?.particles.some((p) => p.type === 'tunnel')).toBe(true);
    expect((found.wormhole_slingshot?.wormholes?.length ?? 0) >= 1).toBe(true);
    expect(
      found.matter_bounce?.platforms.some(
        (p) => p.matterState === 'liquid' || p.matterState === 'plasma'
      )
    ).toBe(true);
    expect(
      found.matter_bounce?.platforms.some((p) => p.matterState === 'cryo' || Boolean(p.decayMs))
    ).toBe(true);
    expect(found.cryo_ski_drop?.platforms.some((p) => p.matterState === 'cryo')).toBe(true);
    expect(
      (found.cryo_ski_drop?.door.y ?? 0) > (found.cryo_ski_drop?.player.position.y ?? 0) + 100
    ).toBe(true);
    expect((found.orbital_slingshot?.gravityWells?.length ?? 0) >= 2).toBe(true);
    expect((found.laser_gauntlet?.rhythmLasers?.length ?? 0) >= 1).toBe(true);
    expect(found.laser_gauntlet?.platforms.some((p) => Boolean(p.movesTo))).toBe(true);
  });

  it('scales intensity for roomIndex 7+ with fast decayMs (450-650ms)', () => {
    let sawFastDecay = false;
    for (let s = 1; s <= 30; s++) {
      const room = generatePortraitAcceleratorRoom(s * 131, 8, 10);
      for (const p of room.platforms) {
        if (p.decayMs !== undefined) {
          expect(p.decayMs).toBeGreaterThanOrEqual(450);
          expect(p.decayMs).toBeLessThanOrEqual(650);
          sawFastDecay = true;
        }
      }
    }
    expect(sawFastDecay).toBe(true);
  });
});
