import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Display: { Color: { HexStringToColor: vi.fn(() => ({ color: 0x00e5ff })) } },
    Physics: { Arcade: { Sprite: class {} } },
    Math: { Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)) }
  }
}));

import { soundManager } from './audio/SoundManager';
import { hexToNumber, numberToRgb, rgbToHsl } from './scenes/systems/MaquetteRenderer';
import {
  PERIOD_MATERIAL_PROFILES,
  type PeriodNumber,
  getPeriodForZ,
  getPeriodMaterialProfile
} from './scenes/systems/MaterialTextures';
import { NOBLE_GAS_Z, isNobleGasZ } from './scenes/systems/SetPieceController';

describe("PR #13 — Les 7 Matières d'Atelier & Les 7 Gaz Nobles", () => {
  it('defines 7 distinct progressive period material profiles with HSL lightness >= 16%', () => {
    const periods: PeriodNumber[] = [1, 2, 3, 4, 5, 6, 7];
    const seenMotifs = new Set<string>();
    const seenBases = new Set<string>();
    const seenAccents = new Set<string>();

    for (const p of periods) {
      const profile = PERIOD_MATERIAL_PROFILES[p];
      expect(profile).toBeDefined();
      expect(seenMotifs.has(profile.motif)).toBe(false);
      expect(seenBases.has(profile.baseHex)).toBe(false);
      expect(seenAccents.has(profile.accentHex)).toBe(false);
      seenMotifs.add(profile.motif);
      seenBases.add(profile.baseHex);
      seenAccents.add(profile.accentHex);

      for (const hex of [profile.baseHex, profile.accentHex, profile.inkHex]) {
        const { r, g, b } = numberToRgb(hexToNumber(hex));
        const { l } = rgbToHsl(r, g, b);
        expect(l, `Period ${p} color ${hex} lightness`).toBeGreaterThanOrEqual(16);
      }
    }

    expect(getPeriodForZ(1)).toBe(1);
    expect(getPeriodForZ(2)).toBe(1);
    expect(getPeriodForZ(10)).toBe(2);
    expect(getPeriodForZ(18)).toBe(3);
    expect(getPeriodForZ(26)).toBe(4);
    expect(getPeriodForZ(36)).toBe(4);
    expect(getPeriodForZ(54)).toBe(5);
    expect(getPeriodForZ(79)).toBe(6);
    expect(getPeriodForZ(118)).toBe(7);
    expect(getPeriodMaterialProfile(118).motif).toBe('millimeter_cerenkov');
  });

  it('recognizes all 7 Noble Gases (He, Ne, Ar, Kr, Xe, Rn, Og) and excludes non-nobles', () => {
    expect([...NOBLE_GAS_Z]).toEqual([2, 10, 18, 36, 54, 86, 118]);
    for (const z of NOBLE_GAS_Z) {
      expect(isNobleGasZ(z)).toBe(true);
    }
    expect(isNobleGasZ(1)).toBe(false);
    expect(isNobleGasZ(26)).toBe(false);
    expect(isNobleGasZ(79)).toBe(false);
  });

  it('schedules a 250 ms BGM silence gate before the Z=26 Iron Core collapse transient', () => {
    const startedTimes: number[] = [];
    const duckSetValues: Array<{ val: number; at: number }> = [];
    const fakeParam = () => ({
      value: 1,
      cancelScheduledValues: vi.fn(),
      setValueAtTime: vi.fn((val: number, at: number) => {
        duckSetValues.push({ val, at });
      }),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn()
    });
    const fakeOsc = () => ({
      type: 'sine',
      frequency: fakeParam(),
      connect: vi.fn(),
      start: vi.fn((t: number) => startedTimes.push(t)),
      stop: vi.fn()
    });
    const fakeFilter = () => ({
      type: 'lowpass',
      frequency: fakeParam(),
      connect: vi.fn()
    });
    const duckGain = { gain: fakeParam(), connect: vi.fn() };
    const fakeCtx = {
      currentTime: 10,
      state: 'running',
      createOscillator: vi.fn(fakeOsc),
      createGain: vi.fn(() => ({ gain: fakeParam(), connect: vi.fn() })),
      createBiquadFilter: vi.fn(fakeFilter)
    };

    const sm = soundManager as unknown as Record<string, unknown>;
    const prevCtx = sm.ctx;
    const prevSfx = sm.sfxGain;
    const prevDuck = sm.bgmDuckGain;
    const prevMuted = sm.isMuted;

    sm.ctx = fakeCtx;
    sm.sfxGain = { connect: vi.fn() };
    sm.bgmDuckGain = duckGain;
    sm.isMuted = false;
    try {
      soundManager.playWowIronCollapse();
    } finally {
      sm.ctx = prevCtx;
      sm.sfxGain = prevSfx;
      sm.bgmDuckGain = prevDuck;
      sm.isMuted = prevMuted;
    }

    expect(duckSetValues.some((e) => e.val <= 0.001 && Math.abs(e.at - 10) < 0.001)).toBe(true);
    expect(duckSetValues.some((e) => e.val <= 0.001 && Math.abs(e.at - 10.25) < 0.001)).toBe(true);
    expect(startedTimes.length).toBeGreaterThan(0);
    for (const t of startedTimes) {
      expect(t).toBeCloseTo(10.25, 3);
    }
  });
});
