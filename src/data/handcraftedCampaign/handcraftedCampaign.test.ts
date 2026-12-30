import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { lintLevelCraft } from '../../generator/levelCraftLinter';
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

describe('Handcrafted Kishōtenketsu Campaign — Periods 1 to 7 (Z=1..118 — Complete Campaign)', () => {
  it('registers all 118 levels Z=1..118 in order and organizes them into 31 narrative arcs', () => {
    expect(HANDCRAFTED_LEVEL_IDS).toEqual(Array.from({ length: 118 }, (_, i) => i + 1));
    expect(isHandcraftedLevel(1)).toBe(true);
    expect(isHandcraftedLevel(19)).toBe(true);
    expect(isHandcraftedLevel(36)).toBe(true);
    expect(isHandcraftedLevel(54)).toBe(true);
    expect(isHandcraftedLevel(55)).toBe(true);
    expect(isHandcraftedLevel(86)).toBe(true);
    expect(isHandcraftedLevel(87)).toBe(true);
    expect(isHandcraftedLevel(102)).toBe(true);
    expect(isHandcraftedLevel(118)).toBe(true);
    expect(isHandcraftedLevel(119)).toBe(false);

    expect(KISHOTENKETSU_ARCS).toHaveLength(31);
    const arcZs = KISHOTENKETSU_ARCS.flatMap((arc) => arc.beats.map((b) => b.z));
    expect(arcZs).toEqual(Array.from({ length: 118 }, (_, i) => i + 1));

    const fourBeatArcs = KISHOTENKETSU_ARCS.filter((arc) => arc.id.startsWith('quatuor-'));
    expect(fourBeatArcs).toHaveLength(28);
    for (const q of fourBeatArcs) {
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

  it('keeps spawn, checkpoints, door, portals, betaSpawn, and betaPortal within bounds and >= 36px clear of spikes', () => {
    for (const z of HANDCRAFTED_LEVEL_IDS) {
      const level = HANDCRAFTED_LEVELS[z];
      const portalCenterX = level.door.x - 48;
      const portalCenterY = level.door.y - 96;
      const points: Array<{ label: string; x: number; y: number }> = [
        { label: 'spawn', x: level.player.position.x, y: level.player.position.y },
        { label: 'door', x: level.door.x, y: level.door.y },
        { label: 'portal', x: portalCenterX, y: portalCenterY }
      ];

      if (level.entanglement?.betaSpawn) {
        points.push({
          label: 'betaSpawn',
          x: level.entanglement.betaSpawn.x,
          y: level.entanglement.betaSpawn.y
        });
      }
      if (level.entanglement?.betaDoor) {
        const isBetaInverted =
          level.entanglement.mode === 'inverted_gravity' ||
          level.entanglement.mode === 'mirror_and_gravity';
        points.push({
          label: 'betaDoor',
          x: level.entanglement.betaDoor.x,
          y: level.entanglement.betaDoor.y
        });
        points.push({
          label: 'betaPortal',
          x: level.entanglement.betaDoor.x - 48,
          y: isBetaInverted
            ? level.entanglement.betaDoor.y + 32
            : level.entanglement.betaDoor.y - 96
        });
      }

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

  it('keeps Noble Gas playgrounds (Z=2 He, Z=10 Ne, Z=18 Ar, Z=36 Kr, Z=54 Xe, Z=86 Rn) deathless with 0 spikes', () => {
    for (const z of [2, 10, 18, 36, 54, 86] as const) {
      const level = HANDCRAFTED_LEVELS[z];
      expect(level.noblePlayground).toBe(true);
      expect(level.spikes).toEqual([]);
    }
  });

  it('protects every inverted localGravityZone with solid overhead ceiling coverage so upside-down heroes cannot hit scene bounds', () => {
    for (const z of HANDCRAFTED_LEVEL_IDS) {
      const level = HANDCRAFTED_LEVELS[z];
      const invertedZones = (level.localGravityZones ?? []).filter((gz) => gz.gravitySign === -1);
      for (const gz of invertedZones) {
        const hasCeiling = level.platforms.some(
          (p) =>
            p.matterState !== 'gas' &&
            p.x <= gz.x &&
            p.x + p.width >= gz.x + gz.width &&
            p.y >= 40 &&
            p.y <= gz.y + 40
        );
        expect(hasCeiling, `Z=${z} inverted gravity zone at x=${gz.x} lacks ceiling catch`).toBe(
          true
        );
      }
    }
  });

  it('encodes each Kishōtenketsu signature mechanic across Periods 1 to 4 (Z=1..36)', () => {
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

    // Quatuor 5: K, Ca, Sc, Ti
    expect(HANDCRAFTED_LEVELS[19].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[19].localGravityZones?.some((g) => g.gravitySign === -1)).toBe(true);
    expect(HANDCRAFTED_LEVELS[19].quantumChallenge?.kind).toBe('zero_jumps');
    expect((HANDCRAFTED_LEVELS[20].localGravityZones?.length ?? 0) >= 2).toBe(true);
    expect(HANDCRAFTED_LEVELS[21].roomCameraMode).toBe('tower');
    expect(HANDCRAFTED_LEVELS[21].quantumChallenge?.kind).toBe('zero_jumps');
    expect(HANDCRAFTED_LEVELS[22].phaseTrigger).toBe('dive');

    // Quatuor 6: V, Cr, Mn, Fe
    expect(HANDCRAFTED_LEVELS[23].entanglement?.portalMode).toBe('single');
    expect(HANDCRAFTED_LEVELS[24].entanglement?.mode).toBe('inverted_gravity');
    expect(HANDCRAFTED_LEVELS[24].particles.some((p) => p.type === 'speed')).toBe(true);
    expect((HANDCRAFTED_LEVELS[25].tetherPylons?.length ?? 0) >= 1).toBe(true);
    expect((HANDCRAFTED_LEVELS[26].gates?.length ?? 0) >= 1).toBe(true);
    expect(HANDCRAFTED_LEVELS[26].pressurePlates?.some((p) => p.requireLock)).toBe(true);
    expect(HANDCRAFTED_LEVELS[26].particles.some((p) => p.type === 'pauli')).toBe(true);

    // Quatuor 7: Co, Ni, Cu, Zn
    expect(HANDCRAFTED_LEVELS[27].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[27].particles.some((p) => p.type === 'condense')).toBe(true);
    expect((HANDCRAFTED_LEVELS[28].gravityWells?.length ?? 0) >= 4).toBe(true);
    expect(HANDCRAFTED_LEVELS[29].roomCameraMode).toBe('fit');
    expect((HANDCRAFTED_LEVELS[29].gravityWells?.length ?? 0) >= 2).toBe(true);
    expect(HANDCRAFTED_LEVELS[29].quantumChallenge?.kind).toBe('zero_jumps');
    expect(HANDCRAFTED_LEVELS[30].particles.some((p) => p.type === 'condense')).toBe(true);

    // Quatuor 8 & Finale: Ga, Ge, As, Se, Br, Kr
    expect(HANDCRAFTED_LEVELS[31].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[31].platforms.some((p) => p.matterState === 'liquid')).toBe(true);
    expect(HANDCRAFTED_LEVELS[31].quantumChallenge?.kind).toBe('zero_jumps');
    expect(HANDCRAFTED_LEVELS[32].platforms.some((p) => p.matterState === 'plasma')).toBe(true);
    expect(HANDCRAFTED_LEVELS[33].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[33].platforms.some((p) => p.matterState === 'liquid')).toBe(true);
    expect(HANDCRAFTED_LEVELS[33].quantumChallenge?.kind).toBe('zero_jumps');
    expect(HANDCRAFTED_LEVELS[34].roomCameraMode).toBe('tower');
    expect((HANDCRAFTED_LEVELS[34].rhythmLasers?.length ?? 0) >= 1).toBe(true);
    expect((HANDCRAFTED_LEVELS[35].rhythmLasers?.length ?? 0) >= 2).toBe(true);
    expect(HANDCRAFTED_LEVELS[36].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[36].noblePlayground).toBe(true);
    expect(Boolean(HANDCRAFTED_LEVELS[36].entanglement)).toBe(true);
  });

  it('keeps generated JSON files and levelMetadata.json synchronized with HANDCRAFTED_LEVELS (Z=1..36)', () => {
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

  it('makes every handcrafted liquid pool a required, enterable dolphin-leap launcher (Z=31..35)', () => {
    // Ordinary jump rise = 450²/(2·700) ≈ 144px; dolphin leap rise ≈ 660²/(2·700) ≈ 311px.
    for (const id of [31, 32, 34, 35]) {
      const plats = HANDCRAFTED_LEVELS[id].platforms;
      const pools = plats.filter((p) => p.matterState === 'liquid');
      expect(pools.length, `Z=${id} has pools`).toBeGreaterThan(0);
      for (const pool of pools) {
        // Enterable: a neighbouring solid ledge sits ABOVE/NEAR the pool surface (drop-in or side-in).
        // Gated: some solid/plasma platform sits 160..270px above the surface within 360px horizontally.
        const gated = plats.some(
          (t) =>
            t !== pool &&
            t.matterState !== 'liquid' &&
            t.matterState !== 'gas' &&
            pool.y - t.y >= 160 &&
            pool.y - t.y <= 270 &&
            Math.abs(t.x + t.width / 2 - (pool.x + pool.width / 2)) <= 360 + pool.width / 2
        );
        expect(gated, `Z=${id} pool@${pool.x},${pool.y} needs a leap-gated target`).toBe(true);
      }
    }
  });

  it('forces the underwater swim on Z=33 (bulkhead hangs into the surface zone, pool is sunken)', () => {
    const plats = HANDCRAFTED_LEVELS[33].platforms;
    const pool = plats.find((p) => p.matterState === 'liquid');
    expect(pool).toBeDefined();
    if (!pool) return;
    const bulkhead = plats.find((p) => p.width <= 20 && p.y + p.height > pool.y - 40);
    expect(bulkhead, 'hanging bulkhead').toBeDefined();
    if (!bulkhead) return;
    // Surface walkers (hero head at pool.y-40) are blocked, submerged swimmers (>= +13px) pass.
    expect(bulkhead.y + bulkhead.height).toBeGreaterThan(pool.y - 40);
    expect(bulkhead.y + bulkhead.height).toBeLessThanOrEqual(pool.y - 12);
    // Sunken: both banks are higher than the pool surface so walking in = plunging in.
    expect(plats.some((p) => p !== pool && p.y < pool.y && p.x + p.width === pool.x)).toBe(true);
  });

  it('encodes each Kishōtenketsu signature mechanic of Period 5 (Z=37..54)', () => {
    // Quatuor 9: four different twin mechanics (inverted gravity, mirror lane, lasers, living floor)
    for (const z of [37, 38, 39, 40]) {
      expect(HANDCRAFTED_LEVELS[z].entanglement, `Z=${z}`).toBeDefined();
    }
    expect(HANDCRAFTED_LEVELS[37].entanglement?.mode).toBe('inverted_gravity');
    expect(HANDCRAFTED_LEVELS[38].entanglement?.mode).toBe('mirror_x');
    expect(HANDCRAFTED_LEVELS[39].entanglement?.mode).toBe('inverted_gravity');
    expect(HANDCRAFTED_LEVELS[39].rhythmLasers?.length).toBe(6);
    expect(HANDCRAFTED_LEVELS[40].entanglement?.mode).toBe('inverted_gravity');
    expect(new Set([37, 38, 39, 40].map((z) => HANDCRAFTED_LEVELS[z].archetype)).size).toBe(4);

    // Quatuor 10: phase alchemy
    for (const z of [41, 42, 43, 44]) {
      expect(
        HANDCRAFTED_LEVELS[z].platforms.some((p) => p.phase === 'cyan'),
        `Z=${z}`
      ).toBe(true);
      expect(
        HANDCRAFTED_LEVELS[z].platforms.some((p) => p.phase === 'magenta'),
        `Z=${z}`
      ).toBe(true);
    }
    expect(HANDCRAFTED_LEVELS[42].pressurePlates?.some((p) => p.requireLock)).toBe(true);
    expect(HANDCRAFTED_LEVELS[44].particles.filter((p) => p.type === 'speed')).toHaveLength(2);

    // Quatuor 11: antimatter clone
    for (const z of [45, 46, 47, 48]) {
      expect(HANDCRAFTED_LEVELS[z].cosmicClone, `Z=${z}`).toBeDefined();
    }
    expect(HANDCRAFTED_LEVELS[48].platforms.some((p) => p.matterState === 'plasma')).toBe(true);

    // Quatuor 12: waves & ricochets
    expect(HANDCRAFTED_LEVELS[49].particles.some((p) => p.type === 'condense')).toBe(true);
    expect(HANDCRAFTED_LEVELS[50].particles.filter((p) => p.type === 'condense')).toHaveLength(2);
    expect((HANDCRAFTED_LEVELS[51].directionalBumpers?.length ?? 0) >= 5).toBe(true);
    expect(HANDCRAFTED_LEVELS[52].rhythmLasers?.length).toBe(2);
    expect(HANDCRAFTED_LEVELS[52].particles.some((p) => p.type === 'condense')).toBe(true);
    expect(HANDCRAFTED_LEVELS[52].platforms.filter((p) => p.matterState === 'plasma')).toHaveLength(
      2
    );

    // Finale: last chase & Xenon noble playground
    expect(HANDCRAFTED_LEVELS[53].cosmicClone).toBeDefined();
    expect(HANDCRAFTED_LEVELS[53].particles.some((p) => p.type === 'condense')).toBe(true);
    expect(HANDCRAFTED_LEVELS[54].noblePlayground).toBe(true);
    expect((HANDCRAFTED_LEVELS[54].directionalBumpers?.length ?? 0) >= 3).toBe(true);
  });

  it('proves solvability of every Period 5 level with a validated authorGhost except bumper/ phase edge cases', () => {
    const missing: number[] = [];
    for (let z = 37; z <= 54; z++) {
      const file = path.resolve(process.cwd(), 'src/data', `level${z}.json`);
      const data = JSON.parse(fs.readFileSync(file, 'utf-8')) as LevelData;
      if (!data.authorGhost) missing.push(z);
    }
    expect(missing, `Z without authorGhost: ${missing.join(',')}`).toEqual([]);
  });

  it('encodes each Kishōtenketsu signature mechanic of Period 6 (Z=55..86)', () => {
    // Quatuor 13: perpetual metronome
    expect(HANDCRAFTED_LEVELS[55].archetype).toBe('perpetual_metronome');
    expect(HANDCRAFTED_LEVELS[56].platforms.some((p) => Boolean(p.movesTo))).toBe(true);
    expect(HANDCRAFTED_LEVELS[56].platforms.some((p) => (p.decayMs ?? 0) > 0)).toBe(true);
    expect(HANDCRAFTED_LEVELS[57].roomCameraMode).toBe('tower');
    expect((HANDCRAFTED_LEVELS[57].rhythmLasers?.length ?? 0) >= 4).toBe(true);
    expect(HANDCRAFTED_LEVELS[58].particles.some((p) => p.type === 'timeDilation')).toBe(true);
    expect(HANDCRAFTED_LEVELS[58].platforms.some((p) => (p.decayMs ?? 0) <= 300)).toBe(true);

    // Quatuor 14: wormhole cannons
    for (const z of [59, 60, 61, 62]) {
      expect((HANDCRAFTED_LEVELS[z].wormholes?.length ?? 0) >= 1, `Z=${z}`).toBe(true);
      expect(
        HANDCRAFTED_LEVELS[z].wormholes?.some((wh) => wh.outNormalAngleDeg !== 0),
        `Z=${z} angled exit`
      ).toBe(true);
    }
    expect(HANDCRAFTED_LEVELS[60].roomCameraMode).toBe('fit');
    expect(HANDCRAFTED_LEVELS[61].platforms.some((p) => p.matterState === 'plasma')).toBe(true);
    expect((HANDCRAFTED_LEVELS[62].wormholes?.length ?? 0) >= 4).toBe(true);
    expect(HANDCRAFTED_LEVELS[62].particles.some((p) => p.type === 'speed')).toBe(true);

    // Quatuor 15: temporal paradoxes (Chrono-Loop)
    for (const z of [63, 64, 65, 66]) {
      expect(HANDCRAFTED_LEVELS[z].timeLoop, `Z=${z}`).toBeDefined();
    }
    expect(HANDCRAFTED_LEVELS[63].pressurePlates?.some((p) => p.requireLock)).toBe(true);
    expect(HANDCRAFTED_LEVELS[64].platforms.some((p) => p.y === 340)).toBe(true);
    expect(HANDCRAFTED_LEVELS[65].particles.some((p) => p.type === 'pauli')).toBe(true);
    expect(HANDCRAFTED_LEVELS[65].door.x).toBeLessThan(HANDCRAFTED_LEVELS[65].width / 2);
    expect(HANDCRAFTED_LEVELS[66].pressurePlates?.some((p) => p.requireLock)).toBe(true);

    // Quatuor 16: decisive pass (clone switch)
    for (const z of [67, 68, 69, 70]) {
      expect(
        HANDCRAFTED_LEVELS[z].particles.some((p) => p.type === 'duplicate'),
        `Z=${z}`
      ).toBe(true);
      expect(
        HANDCRAFTED_LEVELS[z].pressurePlates?.some((p) => p.requireLock),
        `Z=${z}`
      ).toBe(true);
    }
    for (const z of [67, 69, 70]) {
      expect(HANDCRAFTED_LEVELS[z].allowCloneFusion, `Z=${z}`).toBe(false);
    }
    expect(HANDCRAFTED_LEVELS[68].archetype).toBe('midair_assist');
    expect((HANDCRAFTED_LEVELS[70].wormholes?.length ?? 0) >= 1).toBe(true);

    // Quatuor 17: Tungsten anvil (bumpers, gravity wells, torus wrap-dive, triple wormhole cannon)
    expect((HANDCRAFTED_LEVELS[71].directionalBumpers?.length ?? 0) >= 3).toBe(true);
    expect((HANDCRAFTED_LEVELS[71].wormholes?.length ?? 0) >= 3).toBe(true);
    expect((HANDCRAFTED_LEVELS[72].gravityWells?.length ?? 0) >= 3).toBe(true);
    expect((HANDCRAFTED_LEVELS[72].wormholes?.length ?? 0) >= 2).toBe(true);
    expect(HANDCRAFTED_LEVELS[73].screenWrap).toBe('horizontal');
    expect(HANDCRAFTED_LEVELS[73].platforms.some((p) => p.cracked)).toBe(true);
    expect((HANDCRAFTED_LEVELS[73].wormholes?.length ?? 0) >= 1).toBe(true);
    expect((HANDCRAFTED_LEVELS[74].wormholes?.length ?? 0) >= 3).toBe(true);

    // Quatuor 18: fractal antimatter pursuit
    for (const z of [75, 76, 77, 78]) {
      expect(HANDCRAFTED_LEVELS[z].cosmicClone, `Z=${z}`).toBeDefined();
    }
    expect((HANDCRAFTED_LEVELS[75].wormholes?.length ?? 0) >= 3).toBe(true);
    expect((HANDCRAFTED_LEVELS[76].localGravityZones?.length ?? 0) >= 2).toBe(true);
    expect(HANDCRAFTED_LEVELS[77].platforms.some((p) => p.phase === 'cyan')).toBe(true);
    expect(HANDCRAFTED_LEVELS[77].platforms.some((p) => p.phase === 'magenta')).toBe(true);
    expect(HANDCRAFTED_LEVELS[77].particles.some((p) => p.type === 'speed')).toBe(true);
    expect(HANDCRAFTED_LEVELS[78].particles.some((p) => p.type === 'timeDilation')).toBe(true);
    expect((HANDCRAFTED_LEVELS[78].directionalBumpers?.length ?? 0) >= 2).toBe(true);

    // Quatuor 19: Gold & Mercury alchemy
    expect(HANDCRAFTED_LEVELS[79].timeLoop).toBeDefined();
    expect(HANDCRAFTED_LEVELS[79].pressurePlates?.some((p) => p.requireLock)).toBe(true);

    const z80Pools = HANDCRAFTED_LEVELS[80].platforms.filter((p) => p.matterState === 'liquid');
    expect(z80Pools.length).toBeGreaterThanOrEqual(3);
    expect(HANDCRAFTED_LEVELS[80].checkpoints).toHaveLength(2);
    for (const pool of z80Pools) {
      expect(pool.height, `Z=80 deep pool@${pool.x}`).toBeGreaterThanOrEqual(85);
      const hasElevatedWarp = (HANDCRAFTED_LEVELS[80].wormholes ?? []).some(
        (wh) => wh.inX >= pool.x && wh.inX <= pool.x + pool.width && pool.y - wh.inY >= 165
      );
      expect(hasElevatedWarp, `Z=80 elevated dolphin-leap wormhole over pool@${pool.x}`).toBe(true);
    }

    const z81Pool = HANDCRAFTED_LEVELS[81].platforms.find((p) => p.matterState === 'liquid');
    expect(z81Pool).toBeDefined();
    if (z81Pool) {
      const bulkhead = HANDCRAFTED_LEVELS[81].platforms.find(
        (p) => p.width <= 20 && p.y + p.height > z81Pool.y - 40
      );
      expect(bulkhead).toBeDefined();
      if (bulkhead) {
        expect(bulkhead.y + bulkhead.height).toBeGreaterThanOrEqual(z81Pool.y - 36);
        expect(bulkhead.y + bulkhead.height).toBeLessThanOrEqual(z81Pool.y - 14);
      }
      expect(
        (HANDCRAFTED_LEVELS[81].wormholes ?? []).some((wh) => wh.inY >= z81Pool.y),
        'Z=81 submerged wormhole'
      ).toBe(true);
    }

    expect(HANDCRAFTED_LEVELS[82].particles.some((p) => p.type === 'tunnel')).toBe(true);
    expect(HANDCRAFTED_LEVELS[82].particles.some((p) => p.type === 'duplicate')).toBe(true);
    expect(HANDCRAFTED_LEVELS[82].pressurePlates?.some((p) => p.requireLock)).toBe(true);
    expect(HANDCRAFTED_LEVELS[82].allowCloneFusion).toBe(false);

    // Quatuor 20: radioactive twilight & Radon relay
    expect(HANDCRAFTED_LEVELS[83].particles.filter((p) => p.type === 'condense')).toHaveLength(2);
    expect(HANDCRAFTED_LEVELS[83].platforms.some((p) => p.phase === 'cyan')).toBe(true);
    expect(HANDCRAFTED_LEVELS[83].platforms.some((p) => p.phase === 'magenta')).toBe(true);
    expect((HANDCRAFTED_LEVELS[83].wormholes?.length ?? 0) >= 1).toBe(true);

    expect(HANDCRAFTED_LEVELS[84].entanglement?.mode).toBe('inverted_gravity');
    expect(HANDCRAFTED_LEVELS[84].particles.some((p) => p.type === 'timeDilation')).toBe(true);
    expect(HANDCRAFTED_LEVELS[84].platforms.some((p) => (p.decayMs ?? 0) > 0)).toBe(true);

    expect(HANDCRAFTED_LEVELS[85].checkpoints).toHaveLength(2);
    expect(HANDCRAFTED_LEVELS[85].particles.some((p) => p.type === 'timeDilation')).toBe(true);
    expect(HANDCRAFTED_LEVELS[85].particles.some((p) => p.type === 'condense')).toBe(true);
    expect((HANDCRAFTED_LEVELS[85].directionalBumpers?.length ?? 0) >= 3).toBe(true);
    expect((HANDCRAFTED_LEVELS[85].wormholes?.length ?? 0) >= 2).toBe(true);

    expect(HANDCRAFTED_LEVELS[86].noblePlayground).toBe(true);
    expect(HANDCRAFTED_LEVELS[86].timeLoop).toBeDefined();
    expect(HANDCRAFTED_LEVELS[86].spikes).toEqual([]);
  });

  it('proves solvability of every simulator-supported Period 6 level with a validated authorGhost', () => {
    // Allowlist: multi-loop Chrono-Loop puzzles, horizontal wrap+dive puzzle (Z=73), and Liquid levels (unmodeled by 60Hz single-pass validator)
    const manualPuzzleLevels = new Set([63, 64, 65, 66, 73, 79, 80, 81]);
    const missing: number[] = [];
    for (let z = 55; z <= 86; z++) {
      if (manualPuzzleLevels.has(z)) continue;
      const file = path.resolve(process.cwd(), 'src/data', `level${z}.json`);
      const data = JSON.parse(fs.readFileSync(file, 'utf-8')) as LevelData;
      if (!data.authorGhost) missing.push(z);
    }
    expect(missing, `Z without authorGhost: ${missing.join(',')}`).toEqual([]);
  });

  it('implements Period 7 signature mechanics across Q21-Q28 (Z=87..118)', () => {
    expect(HANDCRAFTED_LEVELS[88].archetype).toBe('conservation_cage');
    expect(HANDCRAFTED_LEVELS[89].collapse).toBeDefined();
    expect(HANDCRAFTED_LEVELS[90].collapse).toBeDefined();
    expect(HANDCRAFTED_LEVELS[92].observerBeams).toBeUndefined();
    expect(HANDCRAFTED_LEVELS[92].platforms.some((p) => (p.decayMs ?? 0) > 0)).toBe(true);
    expect(HANDCRAFTED_LEVELS[99].collapse).toBeDefined();
    expect(HANDCRAFTED_LEVELS[100].timeLoop).toBeDefined();
    expect(HANDCRAFTED_LEVELS[100].surfableGhost).toBe(true);
    expect(HANDCRAFTED_LEVELS[102].rhythmLasers?.length).toBeGreaterThan(0);

    // Wave 2 (Q25-Q28: Z=103..118)
    expect(HANDCRAFTED_LEVELS[103].phaseTrigger).toBe('dive');
    expect(HANDCRAFTED_LEVELS[105].platforms.some((p) => p.matterState === 'liquid')).toBe(true);
    expect(HANDCRAFTED_LEVELS[107].localGravityZones?.length).toBeGreaterThanOrEqual(3);
    expect(HANDCRAFTED_LEVELS[108].collapse).toBeDefined();
    expect(HANDCRAFTED_LEVELS[110].entanglement?.revealAtX).toBeDefined();
    expect(HANDCRAFTED_LEVELS[110].entanglement?.tetherPhysical).toBe(true);
    expect(HANDCRAFTED_LEVELS[112].entanglement?.mode).toBe('mirror_and_gravity');
    expect(HANDCRAFTED_LEVELS[113].entanglement?.mode).toBe('mirror_and_gravity');
    expect(HANDCRAFTED_LEVELS[114].entanglement?.mode).toBe('mirror_and_gravity');
    expect(HANDCRAFTED_LEVELS[115].observerBeams).toBeUndefined();
    expect(HANDCRAFTED_LEVELS[115].platforms.some((p) => (p.decayMs ?? 0) > 0)).toBe(true);
    expect(HANDCRAFTED_LEVELS[116].collapse).toBeDefined();
    expect(HANDCRAFTED_LEVELS[116].cosmicClone).toBeDefined();
    expect(HANDCRAFTED_LEVELS[117].checkpoints?.length).toBeGreaterThanOrEqual(2);
    expect(HANDCRAFTED_LEVELS[117].phaseTrigger).toBe('dive');
    expect(HANDCRAFTED_LEVELS[118].archetype).toBe('quantum_apotheosis');
    expect(HANDCRAFTED_LEVELS[118].surfableGhost).toBe(true);
  });

  it('proves solvability of every simulator-supported Period 7 level with a validated authorGhost', () => {
    // Allowlist: non-simulator-modeled manual puzzles (Z=91 altY superposition, Z=96/101/102 multi-loop puzzles, Z=105 liquid buoyancy tower)
    const manualPuzzleLevels = new Set([91, 96, 101, 102, 105]);
    const missing: number[] = [];
    for (let z = 87; z <= 118; z++) {
      if (manualPuzzleLevels.has(z)) continue;
      const file = path.resolve(process.cwd(), 'src/data', `level${z}.json`);
      const data = JSON.parse(fs.readFileSync(file, 'utf-8')) as LevelData;
      if (!data.authorGhost) missing.push(z);
    }
    expect(missing, `Z without authorGhost: ${missing.join(',')}`).toEqual([]);
  });

  it('capitalizes in the final third (Z=79..118) on all underused mechanics introduced earlier', () => {
    const t3 = Array.from({ length: 40 }, (_, i) => HANDCRAFTED_LEVELS[79 + i]);

    expect(t3.some((l) => l.platforms.some((p) => p.cracked))).toBe(true);
    expect(t3.some((l) => Boolean(l.screenWrap))).toBe(true);
    expect(t3.some((l) => l.phaseTrigger === 'wall')).toBe(true);
    expect(t3.some((l) => l.platforms.some((p) => p.matterState === 'liquid'))).toBe(true);
    expect(t3.some((l) => l.platforms.some((p) => p.matterState === 'gas'))).toBe(true);
    expect(t3.some((l) => l.platforms.some((p) => p.matterState === 'plasma'))).toBe(true);
    expect(t3.some((l) => (l.localGravityZones?.length ?? 0) > 0)).toBe(true);
    expect(t3.some((l) => l.particles.some((p) => p.type === 'tunnel'))).toBe(true);
    expect(t3.some((l) => (l.gravityWells?.length ?? 0) > 0)).toBe(true);
    expect(t3.some((l) => l.allowCloneFusion === true)).toBe(true);
    expect(t3.some((l) => l.entanglement?.allowHeroCollision === true)).toBe(true);
    expect(t3.some((l) => (l.tetherPylons?.length ?? 0) > 0)).toBe(true);
  });

  it('prevents Level 3 corking and Phaser 64x64 UP-THROUGH solid penetration across rebalanced/enriched levels', () => {
    const z3 = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'src/data/level3.json'), 'utf-8')
    ) as LevelData;
    const ground = z3.platforms.find((p) => p.y === 1340 && p.width >= 600);
    expect(ground).toBeDefined();
    const walls = z3.platforms.filter((p) => p.kind === 'wall');
    const lowerLeftWall = walls.find((p) => p.x < 300 && p.y + p.height > 1100);
    const lowerRightWall = walls.find((p) => p.x > 300 && p.y + p.height > 1100);
    expect(lowerLeftWall).toBeDefined();
    expect(lowerRightWall).toBeDefined();
    if (!ground || !lowerLeftWall || !lowerRightWall) {
      throw new Error('Missing expected Level 3 structural geometry');
    }
    // Doorway must have >= 100 px vertical clearance for the 64 px hero
    expect(ground.y - (lowerLeftWall.y + lowerLeftWall.height)).toBeGreaterThanOrEqual(100);
    // Chimney inner width must be >= 165 px (no cramped pinch)
    expect(lowerRightWall.x - (lowerLeftWall.x + lowerLeftWall.width)).toBeGreaterThanOrEqual(165);
    // No floating platform corking the lower chimney shaft
    const floatingCork = z3.platforms.filter(
      (p) =>
        p.kind !== 'wall' &&
        p.y < ground.y &&
        p.y + p.height < ground.y &&
        p.y > lowerLeftWall.y &&
        p.x + p.width > lowerLeftWall.x + lowerLeftWall.width &&
        p.x < lowerRightWall.x
    );
    expect(floatingCork).toEqual([]);

    // Z=93 alternating ledges must have zero horizontal overhang between consecutive steps
    const z93 = HANDCRAFTED_LEVELS[93];
    const z93Ledges = z93.platforms.filter((p) => p.kind !== 'wall');
    for (let i = 1; i < z93Ledges.length; i++) {
      const a = z93Ledges[i - 1];
      const b = z93Ledges[i];
      const horizOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      expect(
        horizOverlap,
        `Z=93 ledge #${i - 1} overhangs ledge #${i} by ${horizOverlap}px`
      ).toBeLessThanOrEqual(0);
    }

    // Z=57 alternating ledges must have zero horizontal overhang between consecutive steps
    const z57 = HANDCRAFTED_LEVELS[57];
    for (let i = 1; i < z57.platforms.length; i++) {
      const a = z57.platforms[i - 1];
      const b = z57.platforms[i];
      const horizOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      expect(
        horizOverlap,
        `Z=57 ledge #${i - 1} overhangs ledge #${i} by ${horizOverlap}px`
      ).toBeLessThanOrEqual(0);
    }

    // Strict 64x64 Arcade Physics UP-THROUGH check on rebalanced & enriched authorGhosts
    const halfW = 32;
    const halfH = 32;
    const levelsToAudit = [
      57, 60, 84, 94, 97, 98, 99, 100, 103, 104, 106, 108, 109, 110, 111, 112, 113, 114, 115, 116,
      117, 118
    ];
    for (const id of levelsToAudit) {
      const lvl = JSON.parse(
        fs.readFileSync(path.resolve(process.cwd(), 'src/data', `level${id}.json`), 'utf-8')
      ) as LevelData;
      expect(lvl.authorGhost, `Z=${id} must have an authorGhost`).toBeDefined();
      const parts = (lvl.authorGhost ?? '').replace(/^v1\|/, '').split(';');
      let x = Number(parts[0].split(',')[1]);
      let y = Number(parts[0].split(',')[2]);
      const hasTunnel = (lvl.particles ?? []).some((p) => p.type === 'tunnel');
      for (let i = 1; i < parts.length; i++) {
        const f = parts[i].split(',');
        const prevY = y;
        x += Number(f[1]);
        y += Number(f[2]);
        if (y >= prevY) continue;
        for (let pi = 0; pi < lvl.platforms.length; pi++) {
          const p = lvl.platforms[pi];
          if (
            p.matterState === 'gas' ||
            p.matterState === 'liquid' ||
            p.phase ||
            p.ephemeral ||
            p.movesTo ||
            p.cracked ||
            p.decayMs ||
            p.superposition
          ) {
            continue;
          }
          const w = p.width ?? 200;
          const h = p.height ?? 20;
          if (hasTunnel && w <= 80 && h >= 100 && p.kind !== 'wall') continue;
          const ox = Math.min(x + halfW, p.x + w) - Math.max(x - halfW, p.x);
          const oy = Math.min(y + halfH, p.y + h) - Math.max(y - halfH, p.y);
          expect(
            ox > 20 && oy > 10,
            `Z=${id} f=${i} (${Math.round(x)},${Math.round(y)}) penetrates UP-THROUGH plat#${pi} (${p.x},${p.y},${w}x${h}) by ${Math.round(ox)}x${Math.round(oy)}`
          ).toBe(false);
        }
      }
    }
  });

  it('passes levelCraftLinter with zero violations across all 118 levels and keeps Z=3 plaque-free with a valid authorGhost', () => {
    for (let z = 1; z <= 118; z++) {
      const diskPath = path.resolve(process.cwd(), 'src/data', `level${z}.json`);
      const disk = JSON.parse(fs.readFileSync(diskPath, 'utf-8')) as LevelData;
      const violations = lintLevelCraft(disk);
      expect(
        violations,
        `Z=${z} craft violations: ${violations.map((v) => `${v.rule}: ${v.message}`).join('; ')}`
      ).toEqual([]);
    }

    const level3 = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'src/data', 'level3.json'), 'utf-8')
    ) as LevelData;
    expect(
      level3.platforms.some((p) => p.y === 1326 && p.height <= 16),
      'Z=3 must not contain a redundant 14px ground plaque'
    ).toBe(false);
    expect(validateAuthorGhost(level3).valid, 'Z=3 authorGhost must be valid').toBe(true);
    expect(
      validateGhostNoWallPenetration(level3).valid,
      'Z=3 authorGhost must not penetrate walls'
    ).toBe(true);
  });
});
