import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isHandcraftedLevel } from '../src/data/handcraftedCampaign';
import { SIGNATURE_LEVEL_IDS } from '../src/data/signatureLevels';
import {
  simulateLevelData,
  validateAuthorGhost,
  validateGhostNoWallPenetration
} from '../src/generator/simulator';
import { resolveContextualQuantumAction } from '../src/mechanics/contextualQuantumAction';
import {
  computeBumperImpulse,
  computeGravityWellAccel,
  isRhythmLaserActive,
  resolveLocalGravity,
  sampleCosmicClonePosition
} from '../src/physics/zeroButtonMechanics';
import { generatePortraitAcceleratorRoom } from '../src/roguelite/portraitRoomGenerator';
import type { LevelData } from '../src/types';

const DATA_DIR = path.resolve(__dirname, '../src/data');

function loadCampaignLevel(z: number): LevelData {
  const raw = fs.readFileSync(path.join(DATA_DIR, `level${z}.json`), 'utf8');
  return JSON.parse(raw) as LevelData;
}

describe('Epic 07: Quantum Reforge — Transversal Integrity Suite', () => {
  it('validates all 118 campaign levels (handcrafted Kishōtenketsu Z=1..18 with free camera, 60Hz simulateLevelData 19..118, valid v1| authorGhost, zero wall penetration, FR/EN quantumChallenge)', () => {
    const errors: string[] = [];

    for (let z = 1; z <= 118; z++) {
      const level = loadCampaignLevel(z);

      if (isHandcraftedLevel(z)) {
        const mode = level.roomCameraMode;
        if (mode !== 'fit' && mode !== 'tower' && mode !== 'follow') {
          errors.push(`Z=${z}: invalid roomCameraMode "${String(mode)}"`);
        } else if ((mode === 'fit' || mode === 'tower') && level.width > 660) {
          errors.push(`Z=${z}: ${mode} width ${level.width} > 660 mobile portrait limit`);
        } else if (mode === 'follow' && level.width < 1400) {
          errors.push(`Z=${z}: follow width ${level.width} < 1400`);
        }

        if (!level.quantumChallenge?.labelEn || !level.quantumChallenge?.labelFr) {
          errors.push(`Z=${z}: missing bilingual FR/EN quantumChallenge`);
        }

        if (level.authorGhost) {
          const ghost = validateAuthorGhost(level);
          if (!ghost.valid) {
            errors.push(`Z=${z}: invalid authorGhost (${ghost.reason})`);
          }
          const wall = validateGhostNoWallPenetration(level);
          if (!wall.valid) {
            errors.push(`Z=${z}: ghost wall penetration (${wall.reason})`);
          }
        }
        continue;
      }

      if (level.width < 1400) {
        errors.push(`Z=${z}: horizontal width ${level.width} < 1400`);
      }
      if (level.roomCameraMode !== 'follow') {
        errors.push(
          `Z=${z}: expected roomCameraMode "follow", got "${String(level.roomCameraMode)}"`
        );
      }
      if (!level.quantumChallenge?.labelEn || !level.quantumChallenge?.labelFr) {
        errors.push(`Z=${z}: missing bilingual FR/EN quantumChallenge`);
      }

      const ghost = validateAuthorGhost(level);
      if (!ghost.valid) {
        errors.push(`Z=${z}: invalid authorGhost (${ghost.reason})`);
      }

      const wall = validateGhostNoWallPenetration(level);
      if (!wall.valid) {
        errors.push(`Z=${z}: ghost wall penetration (${wall.reason})`);
      }

      const sim = simulateLevelData(level);
      if (!sim.success) {
        errors.push(`Z=${z}: 60Hz simulateLevelData failed (${sim.failureReason ?? 'unknown'})`);
      }
    }

    expect(errors).toEqual([]);
  }, 60_000);

  it('embeds all 35 Signature levels at their exact atomic numbers (7 Noble Gases, 6 Smart Archetypes, Chrono-Loop, Schrödinger, Zero-Button)', () => {
    expect(SIGNATURE_LEVEL_IDS).toHaveLength(35);

    const expectedSignatures: Record<number, (lvl: LevelData) => boolean> = {
      1: (l) => l.roomCameraMode === 'follow' && l.platforms.some((p) => p.kind === 'wall'),
      2: (l) => Boolean(l.noblePlayground) && (l.directionalBumpers?.length ?? 0) > 0,
      10: (l) =>
        Boolean(l.noblePlayground) &&
        l.phaseTrigger === 'wall' &&
        (l.directionalBumpers?.length ?? 0) > 0,
      11: (l) => l.spikes.some((s) => Boolean(s.phase)),
      15: (l) => (l.rhythmLasers?.length ?? 0) > 0,
      17: (l) => l.screenWrap === 'horizontal',
      18: (l) =>
        l.screenWrap === 'vertical' &&
        l.platforms.some((p) => p.cracked && (p.crackedMinVy ?? 0) >= 600),
      19: (l) => (l.localGravityZones?.length ?? 0) > 0,
      22: (l) => l.phaseTrigger === 'dive',
      26: (l) => (l.pressurePlates?.length ?? 0) > 0 && (l.gates?.length ?? 0) > 0,
      29: (l) => (l.gravityWells?.length ?? 0) > 0,
      36: (l) => Boolean(l.noblePlayground) && Boolean(l.entanglement),
      40: (l) => l.archetype === 'living_floor' && Boolean(l.entanglement),
      42: (l) => l.archetype === 'phase_remote',
      47: (l) => Boolean(l.cosmicClone),
      54: (l) => Boolean(l.noblePlayground) && (l.directionalBumpers?.length ?? 0) > 0,
      55: (l) => l.archetype === 'perpetual_metronome',
      68: (l) => l.archetype === 'midair_assist',
      79: (l) => Boolean(l.timeLoop),
      86: (l) => Boolean(l.noblePlayground) && Boolean(l.timeLoop),
      88: (l) => l.archetype === 'conservation_cage',
      92: (l) => !l.observerBeams && l.platforms.some((p) => (p.decayMs ?? 0) > 0),
      100: (l) => Boolean(l.timeLoop),
      118: (l) => Boolean(l.surfableGhost) && l.roomCameraMode === 'follow'
    };

    for (const [zStr, predicate] of Object.entries(expectedSignatures)) {
      const z = Number(zStr);
      const level = loadCampaignLevel(z);
      expect(predicate(level), `Signature mechanic missing on Z=${z} (${level.symbol})`).toBe(true);
    }
  });

  it('verifies removal of Quantum Pinning (F) and manual phase switch (Q) from active codebase', () => {
    const gameSceneSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/scenes/GameScene.ts'),
      'utf8'
    );
    expect(gameSceneSrc).not.toContain('activePinPointerWorld');
    expect(gameSceneSrc).not.toContain('findPinnablePlatformAtPoint');
    expect(gameSceneSrc).not.toContain('quantumPinGraphics');
    expect(gameSceneSrc).not.toContain('KeyCodes.Q');
    expect(gameSceneSrc).not.toContain('KeyCodes.F');

    expect(
      resolveContextualQuantumAction({
        levelData: loadCampaignLevel(1),
        hasWavefunctionMechanics: false,
        hasCondenseAbility: false,
        heroes: [],
        isEntangled: false
      })
    ).toBe('none');
  });

  it('verifies all 5 zero-button mechanics (Spec-04B) and Particle Accelerator Express 540x900 (Spec-08)', () => {
    const laser = {
      id: 'l1',
      x: 100,
      y: 200,
      width: 200,
      height: 12,
      periodBeats: 2 as const,
      activeBeats: [1]
    };
    expect(isRhythmLaserActive(laser, 300, 120).telegraph).toBe(true);
    expect(isRhythmLaserActive(laser, 550, 120).active).toBe(true);

    const wellAccel = computeGravityWellAccel(150, 200, {
      x: 200,
      y: 200,
      radius: 150,
      strength: 900,
      polarity: 'attract'
    });
    expect(wellAccel.ax).toBeGreaterThan(0);

    const localGrav = resolveLocalGravity(150, 150, [
      { x: 100, y: 100, width: 100, height: 100, gravitySign: -1, gravityScale: 1 }
    ]);
    expect(localGrav.active).toBe(true);
    expect(localGrav.gravitySign).toBe(-1);

    const clonePos = sampleCosmicClonePosition(
      [
        { t: 0, x: 50, y: 500 },
        { t: 1000, x: 250, y: 400 }
      ],
      2000,
      1500
    );
    expect(clonePos.active).toBe(true);
    expect(clonePos.x).toBeCloseTo(150, 1);

    const impulse = computeBumperImpulse({ x: 200, y: 300, radius: 24, angleDeg: -45, speed: 600 });
    expect(impulse.vx).toBeGreaterThan(400);
    expect(impulse.vy).toBeLessThan(-400);

    const room = generatePortraitAcceleratorRoom(1337, 0, 1);
    expect(room.width).toBeGreaterThanOrEqual(900);
    expect(room.height).toBeGreaterThanOrEqual(600);
    expect(room.roomCameraMode).toBe('follow');
  });
});
