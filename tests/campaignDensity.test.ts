import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SECRET_MOLECULES } from '../src/data/molecules';
import { SIGNATURE_LEVEL_IDS, isSignatureLevel } from '../src/data/signatureLevels';
import {
  MAX_PORTRAIT_WIDTH_PX,
  validatePortraitLevel
} from '../src/generator/portraitTowerGenerator';
import {
  detectTrivialShortcut,
  simulateLevelData,
  validateAuthorGhost,
  validateGhostNoWallPenetration
} from '../src/generator/simulator';
import type { LevelData } from '../src/types';

function loadCampaignLevel(z: number): LevelData {
  const filePath = path.resolve(process.cwd(), 'src/data', `level${z}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LevelData;
}

describe('Spec-06: Unified Portrait 118 Campaign Density, Variety & Real Molecule Ghosts', () => {
  it('enforces portrait dimensions (width <= 680), roomCameraMode, and 35 signature + 83 towers across all 118 levels', () => {
    let signatureCount = 0;
    let towerCount = 0;
    const dominantPatterns = new Set<string>();
    let prevArchetype: string | null = null;

    for (let z = 1; z <= 118; z++) {
      const data = loadCampaignLevel(z);
      const isSig = isSignatureLevel(z);

      expect(data.width, `Level ${z} width`).toBeGreaterThan(0);
      expect(data.width, `Level ${z} portrait width cap`).toBeLessThanOrEqual(
        MAX_PORTRAIT_WIDTH_PX
      );
      expect(data.roomCameraMode === 'fit' || data.roomCameraMode === 'tower').toBe(true);
      expect(data.meta?.path).toBeUndefined();

      const errors = validatePortraitLevel(data, { isSignature: isSig });
      expect(errors, `Level ${z} validation errors`).toEqual([]);

      if (isSig) {
        signatureCount++;
      } else {
        towerCount++;
        expect(data.width, `Tower Z=${z} width`).toBe(540);
        expect(data.roomCameraMode, `Tower Z=${z} camera mode`).toBe('tower');
        if (data.archetype) {
          dominantPatterns.add(data.archetype);
          expect(
            data.archetype,
            `Level ${z} repeated consecutive dominant pattern "${data.archetype}"`
          ).not.toBe(prevArchetype);
        }
      }

      prevArchetype = data.archetype ?? null;
    }

    expect(signatureCount).toBe(35);
    expect(SIGNATURE_LEVEL_IDS).toHaveLength(35);
    expect(towerCount).toBe(83);
    expect(dominantPatterns.size).toBeGreaterThanOrEqual(18);
  });

  it('scales Period 6-7 portrait towers (Z 55-118 non-signature) to multi-floor heights (2100-2700px) with checkpoints', () => {
    for (let z = 55; z <= 118; z++) {
      if (isSignatureLevel(z)) continue;
      const data = loadCampaignLevel(z);
      expect(data.width).toBe(540);
      expect(data.height).toBeGreaterThanOrEqual(2100);
      expect(data.height).toBeLessThanOrEqual(2700);
      expect(data.checkpoints?.length ?? 0).toBeGreaterThanOrEqual(1);
    }
  });

  it('guarantees all 12 secret molecules have real physically simulated authorGhosts with zero wall penetration', () => {
    expect(SECRET_MOLECULES).toHaveLength(12);
    for (const mol of SECRET_MOLECULES) {
      const ghostCheck = validateAuthorGhost(mol.levelData);
      expect(ghostCheck.valid).toBe(true);

      const wallCheck = validateGhostNoWallPenetration(mol.levelData);
      expect(wallCheck.valid).toBe(true);

      const sim = simulateLevelData(mol.levelData);
      expect(sim.success).toBe(true);
      expect(sim.authorTime).toBeGreaterThan(0);
      expect(mol.levelData.authorGhost).toBe(sim.authorGhost);
    }
  });

  it('enforces rich vertical tower diversity and bilingual quantumChallenge across all 118 levels', () => {
    let towerCamCount = 0;
    let fitCamCount = 0;
    const challengeKinds = new Set<string>();

    for (let z = 1; z <= 118; z++) {
      const data = loadCampaignLevel(z);
      if (data.roomCameraMode === 'tower') towerCamCount++;
      if (data.roomCameraMode === 'fit') fitCamCount++;

      expect(data.quantumChallenge, `Level ${z} missing quantumChallenge`).toBeDefined();
      expect(data.quantumChallenge?.labelEn.trim().length).toBeGreaterThan(0);
      expect(data.quantumChallenge?.labelFr.trim().length).toBeGreaterThan(0);
      if (data.quantumChallenge?.kind) {
        challengeKinds.add(data.quantumChallenge.kind);
      }
    }

    expect(towerCamCount + fitCamCount).toBe(118);
    expect(towerCamCount).toBeGreaterThanOrEqual(95);
    expect(fitCamCount).toBeGreaterThanOrEqual(10);
    expect(challengeKinds.size).toBeGreaterThanOrEqual(4);
  });

  it('detectTrivialShortcut catches synthetic U-turn drop-in and horizontal wrap traps', () => {
    const trappedUTurn: LevelData = {
      id: 'synthetic-uturn',
      symbol: 'Ut',
      atom: 'UTurnTrap',
      uncertainty: 21,
      width: 1950,
      height: 1520,
      hue: '#0d1824',
      antiHue: '#67e8f9',
      player: { position: { x: 180, y: 248 } },
      door: { x: 207, y: 931 },
      platforms: [
        { x: 120, y: 280, width: 220, height: 20 },
        { x: 87, y: 941, width: 240, height: 20 }
      ],
      spikes: [{ x: 0, y: 1505, width: 1950, height: 15 }],
      particles: [],
      authorTime: 15000
    };
    const uTurnRes = detectTrivialShortcut(trappedUTurn);
    expect(uTurnRes.hasShortcut).toBe(true);
    expect(uTurnRes.timeMs).toBeLessThan(2200);

    const trappedWrap: LevelData = {
      id: 'synthetic-wrap',
      symbol: 'Wr',
      atom: 'WrapTrap',
      uncertainty: 13,
      width: 2400,
      height: 1200,
      hue: '#0d1824',
      antiHue: '#67e8f9',
      screenWrap: 'horizontal',
      player: { position: { x: 2220, y: 468 } },
      door: { x: 200, y: 500 },
      platforms: [
        { x: 2100, y: 500, width: 240, height: 20 },
        { x: 80, y: 520, width: 240, height: 20 }
      ],
      spikes: [{ x: 0, y: 1185, width: 2400, height: 15 }],
      particles: [],
      authorTime: 12000
    };
    const wrapRes = detectTrivialShortcut(trappedWrap);
    expect(wrapRes.hasShortcut).toBe(true);
    expect(wrapRes.policy).toBeDefined();
  });

  it('guarantees 0 / 83 generated portrait towers have trivial shortcuts', () => {
    for (let z = 1; z <= 118; z++) {
      if (isSignatureLevel(z)) continue;
      const data = loadCampaignLevel(z);
      const shortcut = detectTrivialShortcut(data);
      expect(
        shortcut.hasShortcut,
        `Tower Level ${z} shortcut: ${shortcut.policy} (${shortcut.timeMs}ms)`
      ).toBe(false);
    }
  }, 30_000);
});
