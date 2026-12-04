import { describe, expect, it } from 'vitest';
import {
  simulateLevelData,
  validateAuthorGhost,
  validateGhostNoWallPenetration
} from '../../generator/simulator';
import type { Spike } from '../../types';
import { getElementSpectroscopy } from '../spectroscopy';
import { SIGNATURE_LEVELS, SIGNATURE_LEVEL_IDS, isSignatureLevel } from './index';

const EXPECTED_SIGNATURE_IDS = [
  1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 14, 15, 17, 18, 19, 22, 26, 29, 35, 36, 40, 42, 47, 50, 54, 55,
  68, 74, 79, 80, 86, 88, 92, 100, 118
] as const;

const NOBLE_PLAYGROUND_IDS = [2, 10, 18, 36, 54, 86] as const;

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

describe('Spec-05 — 35 Handcrafted Horizontal Signature Levels', () => {
  it('registers the exact 35 signature levels across all 7 periods', () => {
    expect(SIGNATURE_LEVEL_IDS).toHaveLength(35);
    expect(SIGNATURE_LEVEL_IDS).toEqual([...EXPECTED_SIGNATURE_IDS]);

    const coveredPeriods = new Set<number>();
    for (const z of EXPECTED_SIGNATURE_IDS) {
      expect(isSignatureLevel(z)).toBe(true);
      const level = SIGNATURE_LEVELS[z];
      expect(level).toBeDefined();
      coveredPeriods.add(level.period ?? 0);
    }

    expect(Array.from(coveredPeriods).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(isSignatureLevel(5)).toBe(false);
    expect(isSignatureLevel(999)).toBe(false);
  });

  it('matches getElementSpectroscopy metadata and has valid FR/EN quantum challenges', () => {
    for (const z of EXPECTED_SIGNATURE_IDS) {
      const level = SIGNATURE_LEVELS[z];
      const spec = getElementSpectroscopy(z);

      expect(level.id).toBe(String(z));
      expect(level.symbol).toBe(spec.symbol);
      expect(level.atom).toBe(spec.name);
      expect(level.period).toBe(spec.period);
      expect(level.hue).toBe(spec.hue);
      expect(level.antiHue).toBe(spec.antiHue);

      expect(level.quantumChallenge).toBeDefined();
      expect(level.quantumChallenge?.labelEn.trim().length).toBeGreaterThan(5);
      expect(level.quantumChallenge?.labelFr.trim().length).toBeGreaterThan(5);

      expect(level.parTimeMs).toBeGreaterThan(0);
      expect(level.parJumps).toBeGreaterThanOrEqual(0);
    }
  });

  it('enforces fast horizontal momentum dimensions (1400-2800 x 760-960) and follow camera for all 35 levels', () => {
    for (const z of EXPECTED_SIGNATURE_IDS) {
      const level = SIGNATURE_LEVELS[z];
      expect(level.width, `Z=${z} width`).toBeGreaterThanOrEqual(1400);
      expect(level.width, `Z=${z} width`).toBeLessThanOrEqual(2800);
      expect(level.height, `Z=${z} height`).toBeGreaterThanOrEqual(760);
      expect(level.height, `Z=${z} height`).toBeLessThanOrEqual(960);
      expect(level.roomCameraMode, `Z=${z} roomCameraMode`).toBe('follow');
    }
  });

  it('proves 35 / 35 signature levels solvable via 60Hz simulateLevelData with valid v1| authorGhost and zero wall penetration', () => {
    for (const z of EXPECTED_SIGNATURE_IDS) {
      const level = SIGNATURE_LEVELS[z];
      const sim = simulateLevelData(level);
      expect(sim.success, `Z=${z} (${level.symbol}) sim failed: ${sim.failureReason}`).toBe(true);
      expect(sim.authorTime, `Z=${z} authorTime`).toBeGreaterThan(0);

      const withGhost = {
        ...level,
        authorGhost: sim.authorGhost,
        authorTime: sim.authorTime
      };
      const ghostCheck = validateAuthorGhost(withGhost);
      expect(ghostCheck.valid, `Z=${z} authorGhost: ${ghostCheck.reason}`).toBe(true);

      const wallCheck = validateGhostNoWallPenetration(withGhost);
      expect(wallCheck.valid, `Z=${z} wall penetration: ${wallCheck.reason}`).toBe(true);
    }
  }, 30_000);

  it('keeps spawn, checkpoints, and door strictly within bounds and >= 36px clear of spikes', () => {
    for (const z of EXPECTED_SIGNATURE_IDS) {
      const level = SIGNATURE_LEVELS[z];
      const points: Array<{ label: string; x: number; y: number }> = [
        { label: 'spawn', x: level.player.position.x, y: level.player.position.y },
        { label: 'door', x: level.door.x, y: level.door.y }
      ];

      for (const [idx, cp] of (level.checkpoints ?? []).entries()) {
        points.push({ label: `checkpoint[${idx}]`, x: cp.x, y: cp.y });
      }

      for (const pt of points) {
        expect(pt.x, `Z=${z} ${pt.label}.x in bounds`).toBeGreaterThanOrEqual(24);
        expect(pt.x, `Z=${z} ${pt.label}.x in bounds`).toBeLessThanOrEqual(level.width - 24);
        expect(pt.y, `Z=${z} ${pt.label}.y in bounds`).toBeGreaterThanOrEqual(24);
        expect(pt.y, `Z=${z} ${pt.label}.y in bounds`).toBeLessThanOrEqual(level.height - 24);

        const clearance = minDistanceToSpikes(pt.x, pt.y, level.spikes);
        expect(clearance, `Z=${z} ${pt.label} clearance from spikes`).toBeGreaterThanOrEqual(36);
      }
    }
  });

  it('configures zero-death Noble Gas playgrounds properly', () => {
    for (const z of NOBLE_PLAYGROUND_IDS) {
      const level = SIGNATURE_LEVELS[z];
      expect(level.noblePlayground, `Z=${z} noblePlayground`).toBe(true);
      expect(level.spikes, `Z=${z} zero spikes`).toHaveLength(0);
    }
  });

  it('includes the exact signature mechanics announced in Spec-05', () => {
    // Period 1
    expect(SIGNATURE_LEVELS[1].platforms.some((p) => p.kind === 'wall')).toBe(true);
    expect(SIGNATURE_LEVELS[1].quantumChallenge?.kind).toBe('max_jumps');
    expect(SIGNATURE_LEVELS[2].platforms.some((p) => p.matterState === 'gas')).toBe(true);
    expect((SIGNATURE_LEVELS[2].directionalBumpers?.length ?? 0) > 0).toBe(true);

    // Period 2
    expect(SIGNATURE_LEVELS[3].checkpoints?.length).toBe(1);
    expect(SIGNATURE_LEVELS[3].quantumChallenge?.kind).toBe('no_ground_after_first_jump');
    expect(SIGNATURE_LEVELS[4].player.position.y).toBeLessThan(SIGNATURE_LEVELS[4].door.y);
    expect(SIGNATURE_LEVELS[6].allowCloneFusion).toBe(true);
    expect(SIGNATURE_LEVELS[8].platforms.some((p) => p.phase === 'cyan')).toBe(true);
    expect(SIGNATURE_LEVELS[8].platforms.some((p) => p.phase === 'magenta')).toBe(true);
    expect(
      SIGNATURE_LEVELS[9].platforms.every((p) => p.phase === 'cyan' && p.matterState === 'cryo')
    ).toBe(true);
    expect(SIGNATURE_LEVELS[9].quantumChallenge?.kind).toBe('zero_jumps');
    expect(SIGNATURE_LEVELS[10].phaseTrigger).toBe('wall');
    expect((SIGNATURE_LEVELS[10].directionalBumpers?.length ?? 0) > 0).toBe(true);

    // Period 3
    expect(SIGNATURE_LEVELS[11].spikes.some((s) => s.phase === 'magenta')).toBe(true);
    expect(SIGNATURE_LEVELS[12].particles.some((p) => p.type === 'tunnel')).toBe(true);
    expect(SIGNATURE_LEVELS[12].platforms.some((p) => p.matterState === 'cryo')).toBe(true);
    expect(
      SIGNATURE_LEVELS[14].particles.filter((p) => p.type === 'tunnel').length
    ).toBeGreaterThanOrEqual(3);
    expect((SIGNATURE_LEVELS[15].rhythmLasers?.length ?? 0) > 0).toBe(true);
    expect(SIGNATURE_LEVELS[17].screenWrap).toBe('horizontal');
    expect(SIGNATURE_LEVELS[18].screenWrap).toBe('vertical');
    expect(
      SIGNATURE_LEVELS[18].platforms.some((p) => p.cracked && (p.crackedMinVy ?? 0) >= 700)
    ).toBe(true);

    // Period 4
    expect((SIGNATURE_LEVELS[19].localGravityZones?.length ?? 0) > 0).toBe(true);
    expect(SIGNATURE_LEVELS[22].phaseTrigger).toBe('dive');
    expect(SIGNATURE_LEVELS[26].particles.some((p) => p.type === 'pauli')).toBe(true);
    expect((SIGNATURE_LEVELS[26].gates?.length ?? 0) > 0).toBe(true);
    expect((SIGNATURE_LEVELS[26].pressurePlates?.length ?? 0) > 0).toBe(true);
    expect((SIGNATURE_LEVELS[29].gravityWells?.length ?? 0) > 0).toBe(true);
    expect(SIGNATURE_LEVELS[35].platforms.some((p) => p.matterState === 'liquid')).toBe(true);
    expect(SIGNATURE_LEVELS[35].platforms.some((p) => p.matterState === 'plasma')).toBe(true);
    expect(SIGNATURE_LEVELS[36].entanglement?.mode).toBe('inverted_gravity');

    // Period 5
    expect(SIGNATURE_LEVELS[40].archetype).toBe('living_floor');
    expect(SIGNATURE_LEVELS[40].entanglement?.allowHeroCollision).toBe(true);
    expect(SIGNATURE_LEVELS[42].archetype).toBe('phase_remote');
    expect(SIGNATURE_LEVELS[47].cosmicClone?.delayMs).toBe(1500);
    expect(SIGNATURE_LEVELS[50].particles.some((p) => p.type === 'condense')).toBe(true);
    expect(SIGNATURE_LEVELS[54].platforms.some((p) => p.matterState === 'plasma')).toBe(true);
    expect((SIGNATURE_LEVELS[54].directionalBumpers?.length ?? 0) > 0).toBe(true);
    expect((SIGNATURE_LEVELS[54].gravityWells?.length ?? 0) > 0).toBe(true);

    // Period 6
    expect(SIGNATURE_LEVELS[55].archetype).toBe('perpetual_metronome');
    expect(SIGNATURE_LEVELS[55].platforms.some((p) => p.decayMs === 650)).toBe(true);
    expect(SIGNATURE_LEVELS[68].archetype).toBe('midair_assist');
    expect(SIGNATURE_LEVELS[68].pressurePlates?.some((p) => p.autoSwitchOnTrigger === true)).toBe(
      true
    );
    expect((SIGNATURE_LEVELS[74].wormholes?.length ?? 0) >= 2).toBe(true);
    expect(SIGNATURE_LEVELS[79].timeLoop).toBeDefined();
    expect((SIGNATURE_LEVELS[79].gates?.length ?? 0) > 0).toBe(true);
    expect((SIGNATURE_LEVELS[80].wormholes?.length ?? 0) >= 3).toBe(true);
    expect(SIGNATURE_LEVELS[80].checkpoints?.length).toBe(2);
    expect(SIGNATURE_LEVELS[86].timeLoop).toBeDefined();
    expect(SIGNATURE_LEVELS[86].platforms.some((p) => p.decayMs === 350)).toBe(true);

    // Period 7
    expect(SIGNATURE_LEVELS[88].archetype).toBe('conservation_cage');
    expect(SIGNATURE_LEVELS[88].platforms.some((p) => p.ephemeral === true)).toBe(true);
    expect(SIGNATURE_LEVELS[88].particles.some((p) => p.restoresEphemeral === true)).toBe(true);
    expect(SIGNATURE_LEVELS[88].quantumChallenge?.kind).toBe('no_particles');
    expect((SIGNATURE_LEVELS[92].observerBeams?.length ?? 0) > 0).toBe(true);
    expect(SIGNATURE_LEVELS[92].spikes.some((s) => Boolean(s.superposition))).toBe(true);
    expect(SIGNATURE_LEVELS[92].platforms.some((p) => Boolean(p.superposition))).toBe(true);
    expect(SIGNATURE_LEVELS[100].timeLoop).toBeDefined();
    expect(SIGNATURE_LEVELS[100].surfableGhost).toBe(true);
    expect(SIGNATURE_LEVELS[118].surfableGhost).toBe(true);
    expect(SIGNATURE_LEVELS[118].checkpoints?.length).toBe(2);
    expect((SIGNATURE_LEVELS[118].rhythmLasers?.length ?? 0) > 0).toBe(true);
    expect((SIGNATURE_LEVELS[118].gravityWells?.length ?? 0) > 0).toBe(true);
    expect((SIGNATURE_LEVELS[118].wormholes?.length ?? 0) > 0).toBe(true);
  });
});
