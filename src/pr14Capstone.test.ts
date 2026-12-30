import { describe, expect, it } from 'vitest';
import {
  ELEMENT_RESONANCE_MUTATIONS,
  aggregateMutationModifiers,
  getMutationById,
  getUnlockedResonanceMutations,
  rollMutationChoices
} from './roguelite/mutations';
import { generatePortraitAcceleratorRoom } from './roguelite/portraitRoomGenerator';
import { decodeLevelFromUrl, encodeLevelToUrl } from './tools/levelCodec';
import type { LevelData } from './types';

describe('PR #14 — Capstone (Résonances Accélérateur, Chrono Anomalies, #level=)', () => {
  it('unlocks the 6 Element Resonance mutations only when pureSpectra[z] is true', () => {
    expect(ELEMENT_RESONANCE_MUTATIONS).toHaveLength(6);
    expect(getUnlockedResonanceMutations()).toHaveLength(0);
    expect(getUnlockedResonanceMutations({})).toHaveLength(0);

    const unlocked = getUnlockedResonanceMutations({ 6: true, 79: true, 92: true });
    expect(unlocked.map((m) => m.id)).toEqual(['res_carbon', 'res_gold', 'res_uranium']);

    expect(getMutationById('res_carbon')?.requiredPureSpectrumZ).toBe(6);
    const agg = aggregateMutationModifiers(['res_carbon', 'res_gold', 'res_iron']);
    expect(agg.wallBounceBoostMultiplier).toBeGreaterThan(1.2);
    expect(agg.coyoteBonusMs).toBeGreaterThanOrEqual(45);
    expect(agg.shieldChargesPerRoom).toBe(1);
    expect(agg.extraMaxLives).toBe(1);
  });

  it('can draft unlocked resonance mutations without changing pool when pureSpectra is empty', () => {
    const pureAll: Record<number, boolean> = {
      6: true,
      26: true,
      47: true,
      79: true,
      80: true,
      92: true
    };
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const [a, b] = rollMutationChoices([], seed, 4, { pureSpectra: pureAll });
      seen.add(a.id);
      seen.add(b.id);
    }
    const hasAnyResonance = ELEMENT_RESONANCE_MUTATIONS.some((m) => seen.has(m.id));
    expect(hasAnyResonance).toBe(true);

    const [baseA, baseB] = rollMutationChoices([], 123, 2);
    expect(baseA.id.startsWith('res_')).toBe(false);
    expect(baseB.id.startsWith('res_')).toBe(false);
  });

  it('adds optional Chrono-Loop anomaly chambers on deep Accelerator rooms only when enabled and not classicOnly', () => {
    const anomalyRoom = generatePortraitAcceleratorRoom(42, 4, 5, {
      includeChronoAnomalies: true
    });
    expect(anomalyRoom.timeLoop).toEqual({ durationMs: 6500, maxClones: 1 });

    const classicRoom = generatePortraitAcceleratorRoom(42, 4, 5, {
      classicOnly: true,
      includeChronoAnomalies: true
    });
    expect(classicRoom.timeLoop).toBeUndefined();

    const earlyRoom = generatePortraitAcceleratorRoom(42, 2, 3, {
      includeChronoAnomalies: true
    });
    expect(earlyRoom.timeLoop).toBeUndefined();
  });

  it('round-trips custom Atelier levels through #level= URL codec', () => {
    const level: LevelData = {
      id: 999,
      symbol: 'At',
      atom: 'Atelier',
      width: 960,
      height: 540,
      hue: '#f3efe6',
      antiHue: '#52c4d6',
      player: { position: { x: 100, y: 380 } },
      door: { x: 820, y: 380 },
      platforms: [
        { x: 20, y: 420, width: 320, height: 28 },
        { x: 460, y: 420, width: 420, height: 28 }
      ],
      spikes: [{ x: 560, y: 404, width: 40, height: 16 }],
      particles: []
    };

    const encodedUrl = encodeLevelToUrl(level, 'https://quantumhero.app/game');
    expect(encodedUrl).toContain('#custom=');
    const decoded = decodeLevelFromUrl(encodedUrl);
    expect(decoded).not.toBeNull();
    expect(decoded?.platforms.length).toBe(2);
    expect(decoded?.spikes.length).toBe(1);
    expect(decoded?.door.x).toBe(820);

    // Also verify #level= alias support
    const levelAliasUrl = encodedUrl.replace('#custom=', '#level=');
    const decodedAlias = decodeLevelFromUrl(levelAliasUrl);
    expect(decodedAlias?.platforms.length).toBe(2);
    expect(decodedAlias?.door.x).toBe(820);
  });
});
