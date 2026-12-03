import { describe, expect, it } from 'vitest';
import { getElementSpectroscopy } from '../data/spectroscopy';
import type { Platform } from '../types';
import { isReachable } from './kinematics';
import {
  PATTERN_ENTRY_BOTTOM_OFFSET,
  PATTERN_EXIT_TOP_OFFSET,
  PATTERN_MAX_HEIGHT,
  PATTERN_MIN_HEIGHT,
  PORTRAIT_PATTERNS,
  PORTRAIT_WIDTH
} from './portraitPatterns';
import {
  generatePortraitTowerLevel,
  mulberry32,
  validatePortraitLevel
} from './portraitTowerGenerator';

const REQUIRED_SPEC_06_PATTERN_IDS = [
  // Period 1-2
  'zigzag_sprint',
  'neon_chimney',
  'dive_slalom',
  'cryo_slide_drop',
  'bumper_pinball',
  'phase_stairs',
  'phase_wall_climb',
  // Period 3
  'tunnel_wall_vault',
  'vertical_tunnel_drop',
  'phase_spike_corridor',
  'rhythm_laser_gate',
  'horizontal_wrap_shortcut',
  // Period 4
  'local_gravity_ceiling',
  'gravity_well_slingshot',
  'liquid_plasma_bounce',
  'clone_plate_elevator',
  'pauli_catapult_shaft',
  // Period 5-7
  'decay_rush_tower',
  'wormhole_vertical_loop',
  'broglie_gap_climb',
  'dilation_collapse_shaft',
  'cosmic_chase_sprint',
  'schrodinger_bridge_floor',
  'conservation_bait_run'
] as const;

function canClimbFromEntryToExit(platforms: Platform[], entryY: number, exitY: number): boolean {
  const walkable = platforms.filter((p) => p.kind !== 'wall');
  const startIdx = walkable.findIndex((p) => Math.abs(p.y - entryY) <= 2);
  const goalIdx = walkable.findIndex((p) => Math.abs(p.y - exitY) <= 2);
  if (startIdx === -1 || goalIdx === -1) return false;

  const visited = new Set<number>([startIdx]);
  const queue: number[] = [startIdx];

  while (queue.length > 0) {
    const curr = queue.shift() as number;
    if (curr === goalIdx) return true;
    for (let next = 0; next < walkable.length; next++) {
      if (visited.has(next)) continue;
      if (isReachable(walkable[curr], walkable[next])) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

describe('PORTRAIT_PATTERNS library', () => {
  it('provides at least 24 distinct vertical portrait patterns covering all Spec-06 IDs', () => {
    expect(PORTRAIT_PATTERNS.length).toBeGreaterThanOrEqual(24);
    const ids = PORTRAIT_PATTERNS.map((p) => p.id);
    expect(new Set(ids).size).toBe(PORTRAIT_PATTERNS.length);
    for (const requiredId of REQUIRED_SPEC_06_PATTERN_IDS) {
      expect(ids).toContain(requiredId);
    }
  });

  it('enforces exact 540px width and 420..560px height bounds for every pattern', () => {
    for (const pattern of PORTRAIT_PATTERNS) {
      expect(pattern.width).toBe(PORTRAIT_WIDTH);
      expect(pattern.height).toBeGreaterThanOrEqual(PATTERN_MIN_HEIGHT);
      expect(pattern.height).toBeLessThanOrEqual(PATTERN_MAX_HEIGHT);
      expect(pattern.minPeriod).toBeGreaterThanOrEqual(1);
      expect(pattern.minPeriod).toBeLessThanOrEqual(7);
      expect(pattern.families.length).toBeGreaterThan(0);
    }
  });

  it('guarantees ballistic reachability from entry to exit and safe entry/exit zones on every pattern', () => {
    for (const pattern of PORTRAIT_PATTERNS) {
      const offsetY = 300;
      const out = pattern.build(offsetY, mulberry32(42), 0);
      const entryY = offsetY + pattern.height - PATTERN_ENTRY_BOTTOM_OFFSET;
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET;

      expect(
        canClimbFromEntryToExit(out.platforms, entryY, exitY),
        `Pattern "${pattern.id}" must be ballistically climbable from entry to exit`
      ).toBe(true);

      const entryPt = { x: pattern.entryX, y: entryY - 32 };
      const exitPt = { x: pattern.exitX, y: exitY - 32 };

      for (const spike of out.spikes) {
        const sw = spike.width ?? 32;
        const sh = spike.height ?? 16;
        for (const pt of [entryPt, exitPt]) {
          const dx = Math.max(spike.x - pt.x, 0, pt.x - (spike.x + sw));
          const dy = Math.max(spike.y - pt.y, 0, pt.y - (spike.y + sh));
          expect(
            Math.hypot(dx, dy),
            `Pattern "${pattern.id}" has a spike too close to entry/exit`
          ).toBeGreaterThanOrEqual(36);
        }
      }
    }
  });
});

describe('generatePortraitTowerLevel (1..118)', () => {
  it('generates all 118 elements cleanly with 100% validation pass and zero repetition violations', () => {
    let previousDominant: string | undefined;

    for (let z = 1; z <= 118; z++) {
      const forbidden = previousDominant ? [previousDominant] : [];
      const result = generatePortraitTowerLevel(z, { forbiddenDominantPatterns: forbidden });
      const { level, patternsUsed, dominantPattern } = result;
      const spec = getElementSpectroscopy(z);

      // Zero validation errors
      const errors = validatePortraitLevel(level);
      expect(errors, `Z=${z} (${spec.symbol}) failed validation: ${errors.join('; ')}`).toEqual([]);

      // Zero duplicate patterns within any tower
      expect(
        new Set(patternsUsed).size,
        `Z=${z} has duplicate patterns inside tower: ${patternsUsed.join(', ')}`
      ).toBe(patternsUsed.length);

      // Zero consecutive dominant pattern duplicates
      if (previousDominant) {
        expect(
          dominantPattern,
          `Z=${z} repeated dominant pattern "${dominantPattern}" from Z=${z - 1}`
        ).not.toBe(previousDominant);
      }

      // Period-calibrated floor counts & heights
      if (spec.period <= 2) {
        expect(patternsUsed.length).toBe(2);
        expect(level.height).toBeGreaterThanOrEqual(1400);
        expect(level.height).toBeLessThanOrEqual(1700);
      } else if (spec.period <= 5) {
        expect(patternsUsed.length).toBe(3);
        expect(level.height).toBeGreaterThanOrEqual(1900);
        expect(level.height).toBeLessThanOrEqual(2250);
      } else {
        expect(patternsUsed.length).toBeGreaterThanOrEqual(3);
        expect(patternsUsed.length).toBeLessThanOrEqual(4);
        expect(level.height).toBeGreaterThanOrEqual(2200);
        expect(level.height).toBeLessThanOrEqual(2600);
      }

      // Basic metadata & par checks
      expect(level.id).toBe(String(z));
      expect(level.symbol).toBe(spec.symbol);
      expect(level.roomCameraMode).toBe('tower');
      expect(level.parTimeMs).toBeGreaterThan(0);
      expect(level.parJumps).toBeGreaterThanOrEqual(4);
      expect(level.meta?.path).toBeUndefined();

      previousDominant = dominantPattern;
    }
  });

  it('is strictly deterministic for the same Z and options', () => {
    const a = generatePortraitTowerLevel(26, { forbiddenDominantPatterns: ['neon_chimney'] });
    const b = generatePortraitTowerLevel(26, { forbiddenDominantPatterns: ['neon_chimney'] });
    expect(a).toEqual(b);
  });

  it('validatePortraitLevel catches structural, spike-proximity, challenge, and meta.path violations', () => {
    const { level } = generatePortraitTowerLevel(14);
    const broken = {
      ...level,
      width: 1200,
      roomCameraMode: 'follow' as const,
      quantumChallenge: undefined,
      spikes: [
        ...level.spikes,
        { x: level.player.position.x, y: level.player.position.y, width: 20, height: 16 }
      ],
      meta: {
        seed: 1,
        generatorVersion: 'test',
        path: [{ x: 0, y: 0, t: 0 }]
      }
    };
    const errors = validatePortraitLevel(broken);
    expect(errors.length).toBeGreaterThanOrEqual(5);
  });
});
