import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateAuthorGhost, validateGhostNoWallPenetration } from '../../generator/simulator';
import type { LevelData, Spike } from '../../types';
import { getLevelMetadata } from '../levels';
import { getElementSpectroscopy } from '../spectroscopy';
import {
  HANDCRAFTED_LEVELS,
  HANDCRAFTED_LEVEL_IDS,
  KISHOTENKETSU_ARCS,
  isHandcraftedLevel
} from './index';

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

function minDistanceToSpikes(x: number, y: number, spikes: readonly Spike[]): number {
  let minDist = Number.POSITIVE_INFINITY;
  for (const spike of spikes) {
    const sw = spike.width ?? 32;
    const sh = spike.height ?? 16;
    const d = pointToRectDistance(x, y, spike.x, spike.y, sw, sh);
    if (d < minDist) {
      minDist = d;
    }
  }
  return minDist;
}

describe('Handcrafted Kishōtenketsu Campaign — Periods 1 to 3 (Z=1..18)', () => {
  it('registers all 18 levels Z=1..18 in order and organizes them into Prologue + 4 Kishōtenketsu arcs', () => {
    expect(HANDCRAFTED_LEVEL_IDS).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    expect(isHandcraftedLevel(1)).toBe(true);
    expect(isHandcraftedLevel(18)).toBe(true);
    expect(isHandcraftedLevel(19)).toBe(false);

    expect(KISHOTENKETSU_ARCS).toHaveLength(5);
    const arcZs = KISHOTENKETSU_ARCS.flatMap((arc) => arc.beats.map((b) => b.z));
    expect(arcZs).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));

    const quatuors = KISHOTENKETSU_ARCS.slice(1);
    for (const q of quatuors) {
      expect(q.beats.map((b) => b.role)).toEqual(['ki', 'sho', 'ten', 'ketsu']);
    }
  });

  it('matches getElementSpectroscopy metadata and provides bilingual FR/EN challenges & valid camera framing for all viewport sizes', () => {
    for (const z of HANDCRAFTED_LEVEL_IDS) {
      const level = HANDCRAFTED_LEVELS[z];
      const spec = getElementSpectroscopy(z);

      expect(level.id).toBe(String(z));
      expect(level.symbol).toBe(spec.symbol);
      expect(level.atom).toBe(spec.name);
      expect(level.period).toBe(spec.period);
      expect(level.hue).toBe(spec.hue);
      expect(level.antiHue).toBe(spec.antiHue);

      expect(['fit', 'tower', 'follow']).toContain(level.roomCameraMode);
      if (level.roomCameraMode === 'fit') {
        expect(level.width, `Z=${z} fit width must fit 390px mobile portrait`).toBeLessThanOrEqual(
          660
        );
        expect(level.height, `Z=${z} fit height`).toBeLessThanOrEqual(740);
      } else if (level.roomCameraMode === 'tower') {
        expect(level.width, `Z=${z} tower width`).toBeLessThanOrEqual(640);
        expect(level.height, `Z=${z} tower height`).toBeGreaterThanOrEqual(900);
      } else {
        expect(level.width, `Z=${z} follow width`).toBeGreaterThanOrEqual(1400);
      }

      expect(level.explanations?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(level.quantumChallenge).toBeDefined();
      expect(level.quantumChallenge?.labelEn.trim().length).toBeGreaterThan(5);
      expect(level.quantumChallenge?.labelFr.trim().length).toBeGreaterThan(5);
      expect(level.parTimeMs).toBeGreaterThan(0);
      expect(level.parJumps).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps spawn, checkpoints, door, and rendered portal within bounds and >= 36px clear of spikes', () => {
    for (const z of HANDCRAFTED_LEVEL_IDS) {
      const level = HANDCRAFTED_LEVELS[z];
      const portalCenterX = level.door.x - 48;
      const portalCenterY = level.door.y - 96;
      const points: Array<{ label: string; x: number; y: number }> = [
        { label: 'spawn', x: level.player.position.x, y: level.player.position.y },
        { label: 'door', x: level.door.x, y: level.door.y },
        { label: 'portal', x: portalCenterX, y: portalCenterY }
      ];

      for (const [idx, cp] of (level.checkpoints ?? []).entries()) {
        points.push({ label: `checkpoint[${idx}]`, x: cp.x, y: cp.y });
      }

      for (const pt of points) {
        expect(pt.x, `Z=${z} ${pt.label}.x in bounds`).toBeGreaterThanOrEqual(24);
        expect(pt.x, `Z=${z} ${pt.label}.x in bounds`).toBeLessThanOrEqual(level.width - 24);
        expect(pt.y, `Z=${z} ${pt.label}.y in bounds`).toBeGreaterThanOrEqual(24);
        expect(pt.y, `Z=${z} ${pt.label}.y in bounds`).toBeLessThanOrEqual(level.height - 24);

        const clearance = minDistanceToSpikes(pt.x, pt.y, level.spikes);
        expect(clearance, `Z=${z} ${pt.label} spike clearance`).toBeGreaterThanOrEqual(36);
      }
    }
  });

  it('keeps Noble Gas playgrounds (Z=2 He, Z=10 Ne, Z=18 Ar) deathless with 0 spikes', () => {
    for (const z of [2, 10, 18] as const) {
      const level = HANDCRAFTED_LEVELS[z];
      expect(level.noblePlayground).toBe(true);
      expect(level.spikes).toEqual([]);
    }
  });

  it('encodes each Kishōtenketsu signature mechanic across all 18 levels', () => {
    // Prologue
    expect(HANDCRAFTED_LEVELS[1].platforms.some((p) => p.kind === 'wall')).toBe(true);
    expect(HANDCRAFTED_LEVELS[2].platforms.some((p) => p.matterState === 'gas')).toBe(true);
    expect(HANDCRAFTED_LEVELS[2].platforms.some((p) => p.matterState === 'plasma')).toBe(true);
    expect((HANDCRAFTED_LEVELS[2].directionalBumpers?.length ?? 0) >= 3).toBe(true);

    // Quatuor 1: Li, Be, B, C
    expect(HANDCRAFTED_LEVELS[3].roomCameraMode).toBe('tower');
    expect(
      HANDCRAFTED_LEVELS[3].platforms.filter((p) => p.kind === 'wall').length
    ).toBeGreaterThanOrEqual(4);
    expect(HANDCRAFTED_LEVELS[3].checkpoints?.length).toBe(1);
    expect(HANDCRAFTED_LEVELS[4].particles.some((p) => p.type === 'speed')).toBe(true);
    expect(HANDCRAFTED_LEVELS[4].platforms.some((p) => p.matterState === 'cryo')).toBe(true);
    expect(HANDCRAFTED_LEVELS[5].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[5].allowCloneFusion).toBe(false);
    expect(HANDCRAFTED_LEVELS[5].pressurePlates?.some((p) => p.requireLock)).toBe(true);
    expect(HANDCRAFTED_LEVELS[6].allowCloneFusion).toBe(true);
    expect(HANDCRAFTED_LEVELS[6].pressurePlates ?? []).toHaveLength(0);
    expect(HANDCRAFTED_LEVELS[6].platforms.some((p) => p.cracked)).toBe(true);

    // Quatuor 2: N, O, F, Ne
    expect(HANDCRAFTED_LEVELS[7].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[7].platforms.some((p) => p.phase === 'cyan')).toBe(true);
    expect(HANDCRAFTED_LEVELS[7].platforms.some((p) => p.phase === 'magenta')).toBe(true);
    expect(HANDCRAFTED_LEVELS[8].spikes.some((s) => s.phase === 'cyan')).toBe(true);
    expect(HANDCRAFTED_LEVELS[8].spikes.some((s) => s.phase === 'magenta')).toBe(true);
    expect(
      HANDCRAFTED_LEVELS[9].platforms.every((p) => p.phase === 'cyan' && p.matterState === 'cryo')
    ).toBe(true);
    expect((HANDCRAFTED_LEVELS[9].directionalBumpers?.length ?? 0) >= 1).toBe(true);
    expect(HANDCRAFTED_LEVELS[9].quantumChallenge?.kind).toBe('zero_jumps');
    expect(HANDCRAFTED_LEVELS[10].phaseTrigger).toBe('wall');
    expect((HANDCRAFTED_LEVELS[10].directionalBumpers?.length ?? 0) >= 4).toBe(true);

    // Quatuor 3: Na, Mg, Al, Si
    expect(HANDCRAFTED_LEVELS[11].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[11].particles.filter((p) => p.type === 'tunnel')).toHaveLength(2);
    expect(HANDCRAFTED_LEVELS[12].particles.some((p) => p.type === 'speed')).toBe(true);
    expect(HANDCRAFTED_LEVELS[12].particles.some((p) => p.type === 'tunnel')).toBe(true);
    expect((HANDCRAFTED_LEVELS[12].directionalBumpers?.length ?? 0) >= 1).toBe(true);
    expect(HANDCRAFTED_LEVELS[13].roomCameraMode).toBe('tower');
    expect(HANDCRAFTED_LEVELS[13].platforms.some((p) => p.width > 80 && p.height > 100)).toBe(true);
    expect(
      HANDCRAFTED_LEVELS[13].platforms.some((p) => p.height <= 40 && p.matterState === 'cryo')
    ).toBe(true);
    expect(
      HANDCRAFTED_LEVELS[14].particles.filter((p) => p.type === 'tunnel').length
    ).toBeGreaterThanOrEqual(5);

    // Quatuor 4: P, S, Cl, Ar
    expect(HANDCRAFTED_LEVELS[15].rhythmLasers).toHaveLength(4);
    expect(HANDCRAFTED_LEVELS[16].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[16].screenWrap).toBe('horizontal');
    expect((HANDCRAFTED_LEVELS[16].rhythmLasers?.length ?? 0) >= 1).toBe(true);
    expect(HANDCRAFTED_LEVELS[17].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[17].screenWrap).toBe('horizontal');
    expect(HANDCRAFTED_LEVELS[17].quantumChallenge?.kind).toBe('zero_jumps');
    expect(HANDCRAFTED_LEVELS[18].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[18].screenWrap).toBe('vertical');
    expect(
      HANDCRAFTED_LEVELS[18].platforms.filter((p) => p.cracked && (p.crackedMinVy ?? 0) >= 600)
    ).toHaveLength(3);
  });

  it('keeps generated JSON files and levelMetadata.json synchronized with HANDCRAFTED_LEVELS (Z=1..18)', () => {
    for (const z of HANDCRAFTED_LEVEL_IDS) {
      const def = HANDCRAFTED_LEVELS[z];
      const diskPath = path.resolve(process.cwd(), 'src/data', `level${z}.json`);
      const disk = JSON.parse(fs.readFileSync(diskPath, 'utf-8')) as LevelData;
      const meta = getLevelMetadata(z);

      expect(disk.id).toBe(def.id);
      expect(disk.symbol).toBe(def.symbol);
      expect(disk.roomCameraMode).toBe(def.roomCameraMode);
      expect(disk.width).toBe(def.width);
      expect(disk.height).toBe(def.height);
      expect(disk.archetype).toBe(def.archetype);

      expect(meta?.isSignature).toBe(true);
      expect(meta?.roomCameraMode).toBe(def.roomCameraMode);
      expect(meta?.parJumps).toBe(def.parJumps);

      if (disk.authorGhost) {
        expect(validateAuthorGhost(disk).valid, `Z=${z} authorGhost`).toBe(true);
        expect(validateGhostNoWallPenetration(disk).valid, `Z=${z} wall check`).toBe(true);
      }
    }
  });

  it('keeps Z=3 Li spawn ground flush across full width and Z=18 Ar portal strictly below Slab 3', () => {
    const li = HANDCRAFTED_LEVELS[3];
    const liGround = li.platforms.find((p) => p.y === 1340);
    expect(liGround?.x).toBe(0);
    expect(liGround?.width).toBe(li.width);

    const ar = HANDCRAFTED_LEVELS[18];
    const crackedSlabs = ar.platforms.filter((p) => p.cracked).sort((a, b) => a.y - b.y);
    expect(crackedSlabs).toHaveLength(3);
    const slab3 = crackedSlabs[2];
    const portalCenterY = ar.door.y - 96;
    const portalRingRadius = 44;
    expect(portalCenterY - portalRingRadius).toBeGreaterThan(slab3.y + slab3.height);
  });
});
