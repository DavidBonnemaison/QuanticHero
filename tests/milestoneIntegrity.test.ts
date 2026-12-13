import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HANDCRAFTED_LEVELS,
  HANDCRAFTED_LEVEL_IDS,
  isHandcraftedLevel
} from '../src/data/handcraftedCampaign';
import { getAllLevelMetadata, getLevelMetadata } from '../src/data/levels';
import { SIGNATURE_LEVELS, SIGNATURE_LEVEL_IDS } from '../src/data/signatureLevels';
import { NOBLE_GAS_LEVELS } from '../src/generator/campaignDirector';
import {
  simulateLevelData,
  validateAuthorGhost,
  validateGhostNoWallPenetration
} from '../src/generator/simulator';
import type { LevelData } from '../src/types';

function loadCampaignLevel(z: number): LevelData {
  const filePath = path.resolve(process.cwd(), 'src/data', `level${z}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LevelData;
}

describe('Spec-06: Horizontal Momentum Campaign Signature Levels & Metadata Contract', () => {
  it('registers all 118 elements in levelMetadata.json with exact handcrafted + signature markers', () => {
    const allMeta = getAllLevelMetadata();
    expect(allMeta).toHaveLength(118);

    const expectedSignatureMetaIds = Array.from(
      new Set([...HANDCRAFTED_LEVEL_IDS, ...SIGNATURE_LEVEL_IDS])
    ).sort((a, b) => a - b);

    const signatureMetaIds: number[] = [];
    for (let z = 1; z <= 118; z++) {
      const meta = getLevelMetadata(z);
      expect(meta, `Missing metadata for level ${z}`).toBeDefined();
      expect(meta?.id).toBe(String(z));
      expect(meta?.symbol.length).toBeGreaterThan(0);
      expect(meta?.atom.length).toBeGreaterThan(0);
      if (isHandcraftedLevel(z)) {
        expect(['fit', 'tower', 'follow']).toContain(meta?.roomCameraMode);
      } else {
        expect(meta?.roomCameraMode).toBe('follow');
      }
      if (meta?.isSignature) {
        signatureMetaIds.push(z);
      }
    }

    expect(signatureMetaIds).toEqual(expectedSignatureMetaIds);
    expect(signatureMetaIds).toHaveLength(expectedSignatureMetaIds.length);
  });

  it('includes all 7 Noble Gases in the signature roster and keeps Periods 1-6 noble playgrounds deathless', () => {
    for (const z of NOBLE_GAS_LEVELS) {
      expect(SIGNATURE_LEVEL_IDS).toContain(z);
      const data = loadCampaignLevel(z);
      if (isHandcraftedLevel(z)) {
        expect(['fit', 'follow']).toContain(data.roomCameraMode);
        if (data.roomCameraMode === 'follow') {
          expect(data.width).toBeGreaterThanOrEqual(1400);
        } else {
          expect(data.width).toBeLessThanOrEqual(660);
        }
      } else {
        expect(data.width).toBeGreaterThanOrEqual(1400);
        expect(data.roomCameraMode).toBe('follow');
      }
      if (z < 118) {
        expect(data.noblePlayground, `Noble Gas Z=${z} noblePlayground`).toBe(true);
        expect(data.spikes, `Noble Gas Z=${z} spikes`).toEqual([]);
      }
    }
  });

  for (const z of SIGNATURE_LEVEL_IDS) {
    const expected = isHandcraftedLevel(z) ? HANDCRAFTED_LEVELS[z] : SIGNATURE_LEVELS[z];

    describe(`Signature Level Z=${z} (${expected.symbol}) — ${expected.archetype ?? 'signature'}`, () => {
      const levelData = loadCampaignLevel(z);

      it('matches the signature/handcrafted definition and passes camera + ghost invariants', () => {
        expect(levelData.id).toBe(String(z));
        expect(levelData.symbol).toBe(expected.symbol);
        expect(levelData.atom).toBe(expected.atom);
        expect(levelData.archetype).toBe(expected.archetype);
        expect(levelData.meta?.path).toBeUndefined();

        if (isHandcraftedLevel(z)) {
          expect(levelData.roomCameraMode).toBe(expected.roomCameraMode);
          if (levelData.roomCameraMode === 'follow') {
            expect(levelData.width).toBeGreaterThanOrEqual(1400);
            expect(levelData.width).toBeLessThanOrEqual(3600);
          } else {
            expect(levelData.width).toBeLessThanOrEqual(660);
          }
          if (levelData.authorGhost) {
            expect(validateAuthorGhost(levelData).valid).toBe(true);
            expect(validateGhostNoWallPenetration(levelData).valid).toBe(true);
          }
        } else {
          expect(levelData.width).toBeGreaterThanOrEqual(1400);
          expect(levelData.width).toBeLessThanOrEqual(3600);
          expect(levelData.height).toBeGreaterThanOrEqual(760);
          expect(levelData.height).toBeLessThanOrEqual(960);
          expect(levelData.roomCameraMode).toBe('follow');

          expect(validateAuthorGhost(levelData).valid).toBe(true);
          expect(validateGhostNoWallPenetration(levelData).valid).toBe(true);
          expect(simulateLevelData(levelData).success).toBe(true);
        }
      });

      it('defines bilingual FR/EN quantumChallenge and realistic par metrics', () => {
        expect(levelData.quantumChallenge).toBeDefined();
        expect(levelData.quantumChallenge?.labelEn.trim().length).toBeGreaterThan(0);
        expect(levelData.quantumChallenge?.labelFr.trim().length).toBeGreaterThan(0);
        expect(levelData.parTimeMs ?? levelData.authorTime ?? 0).toBeGreaterThan(0);
        expect(typeof levelData.parJumps).toBe('number');
        expect(levelData.parJumps).toBeGreaterThanOrEqual(0);
      });
    });
  }
});
