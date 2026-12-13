import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isHandcraftedLevel } from '../src/data/handcraftedCampaign';
import { SECRET_MOLECULES } from '../src/data/molecules';
import { SIGNATURE_LEVEL_IDS, isSignatureLevel } from '../src/data/signatureLevels';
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

describe('Spec-06: Horizontal Momentum 118 Campaign Density, 60Hz Solvability & Real Ghosts', () => {
  it('enforces campaign camera flow, valid v1| authorGhosts, zero wall penetration, and signature/speedrun balance', () => {
    let signatureCount = 0;
    let speedrunCount = 0;
    const challengeKinds = new Set<string>();

    for (let z = 1; z <= 118; z++) {
      const data = loadCampaignLevel(z);
      const isHandcrafted = isHandcraftedLevel(z);
      const isSig = isSignatureLevel(z);

      expect(data.meta?.path).toBeUndefined();

      if (isHandcrafted) {
        expect(['fit', 'tower', 'follow'], `Level ${z} roomCameraMode`).toContain(
          data.roomCameraMode
        );
        if (data.roomCameraMode === 'follow') {
          expect(data.width, `Level ${z} width`).toBeGreaterThanOrEqual(1400);
        } else {
          expect(data.width, `Level ${z} fit/tower width`).toBeLessThanOrEqual(660);
        }
        if (data.authorGhost) {
          const ghost = validateAuthorGhost(data);
          expect(ghost.valid, `Level ${z} authorGhost: ${ghost.reason}`).toBe(true);
          const wall = validateGhostNoWallPenetration(data);
          expect(wall.valid, `Level ${z} wall penetration: ${wall.reason}`).toBe(true);
        }
      } else {
        expect(data.width, `Level ${z} width`).toBeGreaterThanOrEqual(1400);
        expect(data.roomCameraMode, `Level ${z} roomCameraMode`).toBe('follow');

        const ghost = validateAuthorGhost(data);
        expect(ghost.valid, `Level ${z} authorGhost: ${ghost.reason}`).toBe(true);

        const wall = validateGhostNoWallPenetration(data);
        expect(wall.valid, `Level ${z} wall penetration: ${wall.reason}`).toBe(true);
      }

      expect(data.quantumChallenge, `Level ${z} missing quantumChallenge`).toBeDefined();
      expect(data.quantumChallenge?.labelEn.trim().length).toBeGreaterThan(0);
      expect(data.quantumChallenge?.labelFr.trim().length).toBeGreaterThan(0);
      if (data.quantumChallenge?.kind) {
        challengeKinds.add(data.quantumChallenge.kind);
      }

      if (isSig) {
        signatureCount++;
        if (!isHandcrafted) {
          expect(data.height, `Signature Z=${z} height`).toBeGreaterThanOrEqual(760);
          expect(data.height, `Signature Z=${z} height`).toBeLessThanOrEqual(960);
        }
      } else {
        speedrunCount++;
      }
    }

    expect(signatureCount).toBe(35);
    expect(SIGNATURE_LEVEL_IDS).toHaveLength(35);
    expect(speedrunCount).toBe(83);
    expect(challengeKinds.size).toBeGreaterThanOrEqual(4);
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

  it('guarantees 0 / generated horizontal speedrun levels (outside handcrafted & signature) have trivial shortcuts', () => {
    for (let z = 1; z <= 118; z++) {
      if (isHandcraftedLevel(z) || isSignatureLevel(z)) continue;
      const data = loadCampaignLevel(z);
      const shortcut = detectTrivialShortcut(data);
      expect(
        shortcut.hasShortcut,
        `Generated Level ${z} shortcut: ${shortcut.policy} (${shortcut.timeMs}ms)`
      ).toBe(false);
    }
  }, 30_000);
});
