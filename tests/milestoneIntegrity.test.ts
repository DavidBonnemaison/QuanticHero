import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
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
  it('registers all 118 elements in levelMetadata.json with exact 35 handcrafted signature markers', () => {
    const allMeta = getAllLevelMetadata();
    expect(allMeta).toHaveLength(118);

    const signatureMetaIds: number[] = [];
    for (let z = 1; z <= 118; z++) {
      const meta = getLevelMetadata(z);
      expect(meta, `Missing metadata for level ${z}`).toBeDefined();
      expect(meta?.id).toBe(String(z));
      expect(meta?.symbol.length).toBeGreaterThan(0);
      expect(meta?.atom.length).toBeGreaterThan(0);
      expect(meta?.roomCameraMode).toBe('follow');
      if (meta?.isSignature) {
        signatureMetaIds.push(z);
      }
    }

    expect(signatureMetaIds).toEqual([...SIGNATURE_LEVEL_IDS]);
    expect(signatureMetaIds).toHaveLength(35);
  });

  it('includes all 7 Noble Gases in the signature roster and keeps Periods 1-6 noble playgrounds deathless', () => {
    for (const z of NOBLE_GAS_LEVELS) {
      expect(SIGNATURE_LEVEL_IDS).toContain(z);
      const data = loadCampaignLevel(z);
      expect(data.width).toBeGreaterThanOrEqual(1400);
      expect(data.roomCameraMode).toBe('follow');
      if (z < 118) {
        expect(data.noblePlayground, `Noble Gas Z=${z} noblePlayground`).toBe(true);
        expect(data.spikes, `Noble Gas Z=${z} spikes`).toEqual([]);
      }
    }
  });

  for (const z of SIGNATURE_LEVEL_IDS) {
    const expected = SIGNATURE_LEVELS[z];

    describe(`Signature Level Z=${z} (${expected.symbol}) — ${expected.archetype ?? 'signature'}`, () => {
      const levelData = loadCampaignLevel(z);

      it('matches the signature definition, uses horizontal follow flow, and passes 60Hz simulator', () => {
        expect(levelData.id).toBe(String(z));
        expect(levelData.symbol).toBe(expected.symbol);
        expect(levelData.atom).toBe(expected.atom);
        expect(levelData.archetype).toBe(expected.archetype);
        expect(levelData.width).toBeGreaterThanOrEqual(1400);
        expect(levelData.width).toBeLessThanOrEqual(2800);
        expect(levelData.height).toBeGreaterThanOrEqual(760);
        expect(levelData.height).toBeLessThanOrEqual(960);
        expect(levelData.roomCameraMode).toBe('follow');
        expect(levelData.meta?.path).toBeUndefined();

        expect(validateAuthorGhost(levelData).valid).toBe(true);
        expect(validateGhostNoWallPenetration(levelData).valid).toBe(true);
        expect(simulateLevelData(levelData).success).toBe(true);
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
