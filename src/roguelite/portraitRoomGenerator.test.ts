import { describe, expect, it } from 'vitest';
import { getHorizontalGap, isReachable } from '../generator/kinematics';
import type { LevelData, Platform } from '../types';
import {
  ALL_PORTRAIT_TEMPLATES,
  MAX_CLIMB_DX,
  MAX_CLIMB_UP_DY,
  MIN_SPAWN_TO_DOOR_DISTANCE,
  PORTRAIT_ROOM_HEIGHT,
  PORTRAIT_ROOM_WIDTH,
  type PortraitRoomTemplateId,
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

function getWalkableClimbPlatforms(level: LevelData): Platform[] {
  return level.platforms.filter((p) => p.kind !== 'wall');
}

describe('portraitRoomGenerator (Spec-08)', () => {
  it('is 100% deterministic for the same (seed, roomIndex, z)', () => {
    const a = generatePortraitAcceleratorRoom(1337, 4, 12);
    const b = generatePortraitAcceleratorRoom(1337, 4, 12);
    expect(a).toEqual(b);

    const c = generatePortraitAcceleratorRoom(1337, 5, 13);
    expect(c).not.toEqual(a);
  });

  it('validates 50 seeds x 10 rooms (= 500 rooms) against all Spec-08 invariants', () => {
    const seenTemplates = new Set<string>();
    let roomsChecked = 0;

    for (let s = 1; s <= 50; s++) {
      const seed = s * 7919 + 1337;
      let prevTemplate: string | null = null;

      for (let roomIndex = 0; roomIndex < 10; roomIndex++) {
        const z = roomIndex + 1;
        const room = generatePortraitAcceleratorRoom(seed, roomIndex, z);
        roomsChecked++;

        // 1. Portrait dimensions & camera mode
        expect(room.width).toBe(PORTRAIT_ROOM_WIDTH);
        expect(room.height).toBe(PORTRAIT_ROOM_HEIGHT);
        expect(room.roomCameraMode).toBe('fit');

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

        // 4. Spawn & door inside bounds and Euclidean distance >= 450 px (no trivial shortcut)
        const spawn = room.player.position;
        const door = room.door;
        expect(spawn.x).toBeGreaterThanOrEqual(0);
        expect(spawn.x).toBeLessThanOrEqual(PORTRAIT_ROOM_WIDTH);
        expect(spawn.y).toBeGreaterThanOrEqual(0);
        expect(spawn.y).toBeLessThanOrEqual(PORTRAIT_ROOM_HEIGHT);
        expect(door.x).toBeGreaterThanOrEqual(0);
        expect(door.x).toBeLessThanOrEqual(PORTRAIT_ROOM_WIDTH);
        expect(door.y).toBeGreaterThanOrEqual(0);
        expect(door.y).toBeLessThanOrEqual(PORTRAIT_ROOM_HEIGHT);

        const spawnToDoorDist = Math.hypot(door.x - spawn.x, door.y - spawn.y);
        expect(
          spawnToDoorDist,
          `Seed ${seed} room ${roomIndex}: spawn-to-door distance ${spawnToDoorDist.toFixed(1)} < ${MIN_SPAWN_TO_DOOR_DISTANCE}`
        ).toBeGreaterThanOrEqual(MIN_SPAWN_TO_DOOR_DISTANCE);

        // 5. All platforms within 540x900 bounds & consecutive climb platforms respect kinematics
        for (const p of room.platforms) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x + p.width).toBeLessThanOrEqual(PORTRAIT_ROOM_WIDTH);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.y + p.height).toBeLessThanOrEqual(PORTRAIT_ROOM_HEIGHT);
        }

        const climb = getWalkableClimbPlatforms(room);
        expect(climb.length).toBeGreaterThanOrEqual(5);
        for (let i = 1; i < climb.length; i++) {
          const prev = climb[i - 1];
          const curr = climb[i];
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

        // 6. Zero overlap between spawn, door, and spikes
        expect(
          rectsOverlap(spawn.x - 20, spawn.y - 24, 40, 48, door.x - 20, door.y - 24, 40, 48)
        ).toBe(false);

        for (const spike of room.spikes) {
          const sw = spike.width ?? 32;
          const sh = spike.height ?? 16;
          expect(spike.x).toBeGreaterThanOrEqual(0);
          expect(spike.x + sw).toBeLessThanOrEqual(PORTRAIT_ROOM_WIDTH);
          expect(spike.y).toBeGreaterThanOrEqual(0);
          expect(spike.y + sh).toBeLessThanOrEqual(PORTRAIT_ROOM_HEIGHT);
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
    // All 5 distinct templates must appear across the 500 rooms
    for (const template of ALL_PORTRAIT_TEMPLATES) {
      expect(seenTemplates.has(template), `Template ${template} must appear`).toBe(true);
    }
  });

  it('enforces template unlock thresholds and mechanic signatures', () => {
    // Rooms 0..2 must not pick wormhole_slingshot or matter_bounce
    for (let s = 1; s <= 40; s++) {
      for (let r = 0; r <= 2; r++) {
        const tpl = selectPortraitTemplate(s * 97, r);
        expect(tpl).not.toBe('wormhole_slingshot');
        expect(tpl).not.toBe('matter_bounce');
      }
      // Room 3 must not pick matter_bounce yet
      expect(selectPortraitTemplate(s * 97, 3)).not.toBe('matter_bounce');
    }

    // Verify specific mechanic signatures for each template
    const found: Partial<Record<PortraitRoomTemplateId, LevelData>> = {};
    for (let s = 1; s <= 100 && Object.keys(found).length < 5; s++) {
      for (let r = 4; r <= 9; r++) {
        const room = generatePortraitAcceleratorRoom(s * 31 + 7, r, r + 1);
        const tpl = room.archetype as PortraitRoomTemplateId;
        if (!found[tpl]) found[tpl] = room;
      }
    }

    expect(found.vertical_zigzag?.platforms.some((p) => p.kind === 'wall')).toBe(true);
    expect(found.phase_sprint?.phaseTrigger).toBe('jump');
    expect(found.phase_sprint?.platforms.some((p) => p.phase === 'cyan')).toBe(true);
    expect(found.phase_sprint?.platforms.some((p) => p.phase === 'magenta')).toBe(true);
    expect(found.tunnel_vault?.platforms.some((p) => p.kind === 'wall' && p.width === 60)).toBe(
      true
    );
    expect(
      found.tunnel_vault?.particles.some((p) => p.type === 'tunnel' || p.type === 'speed')
    ).toBe(true);
    expect((found.wormhole_slingshot?.wormholes?.length ?? 0) >= 1).toBe(true);
    expect(
      found.matter_bounce?.platforms.some(
        (p) => p.matterState === 'liquid' || p.matterState === 'plasma'
      )
    ).toBe(true);
    expect(
      found.matter_bounce?.platforms.some((p) => p.matterState === 'cryo' || Boolean(p.decayMs))
    ).toBe(true);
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
