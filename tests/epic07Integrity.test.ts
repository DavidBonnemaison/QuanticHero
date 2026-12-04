import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SIGNATURE_LEVELS, SIGNATURE_LEVEL_IDS } from '../src/data/signatureLevels';
import { validatePortraitLevel } from '../src/generator/portraitTowerGenerator';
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
  it('validates all 118 unified portrait campaign levels (width <= 680, fit/tower, quantumChallenge FR/EN, zero overlap)', () => {
    const errors: string[] = [];

    for (let z = 1; z <= 118; z++) {
      const level = loadCampaignLevel(z);
      const isSig = Boolean(SIGNATURE_LEVELS[z]);

      if (level.width > 680) {
        errors.push(`Z=${z}: width ${level.width} exceeds 680`);
      }
      if (level.roomCameraMode !== 'fit' && level.roomCameraMode !== 'tower') {
        errors.push(`Z=${z}: invalid roomCameraMode "${String(level.roomCameraMode)}"`);
      }
      if (!level.quantumChallenge?.labelEn || !level.quantumChallenge?.labelFr) {
        errors.push(`Z=${z}: missing bilingual FR/EN quantumChallenge`);
      }

      const issues = validatePortraitLevel(level, { isSignature: isSig });
      for (const issue of issues) {
        errors.push(`Z=${z}: ${issue}`);
      }
    }

    expect(errors).toEqual([]);
  });

  it('embeds all 35 Signature levels at their exact atomic numbers (7 Noble Gases, 6 Smart Archetypes, Chrono-Loop, Schrödinger, Zero-Button)', () => {
    expect(SIGNATURE_LEVEL_IDS).toHaveLength(35);

    const expectedSignatures: Record<number, (lvl: LevelData) => boolean> = {
      1: (l) => l.roomCameraMode === 'tower',
      2: (l) => Boolean(l.noblePlayground) && (l.directionalBumpers?.length ?? 0) > 0,
      10: (l) =>
        Boolean(l.noblePlayground) &&
        l.phaseTrigger === 'wall' &&
        (l.directionalBumpers?.length ?? 0) > 0,
      11: (l) => l.spikes.some((s) => Boolean(s.phase)),
      15: (l) => (l.rhythmLasers?.length ?? 0) > 0,
      17: (l) => l.screenWrap === 'horizontal' && l.roomCameraMode === 'fit',
      18: (l) =>
        l.screenWrap === 'vertical' && l.platforms.some((p) => (p.crackedMinVy ?? 0) >= 700),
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
      92: (l) => (l.observerBeams?.length ?? 0) > 0,
      100: (l) => Boolean(l.timeLoop),
      118: (l) => Boolean(l.surfableGhost) && l.roomCameraMode === 'tower'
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
    expect(room.width).toBe(540);
    expect(room.height).toBe(900);
    expect(room.roomCameraMode).toBe('fit');
  });
});
