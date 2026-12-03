import { describe, expect, it } from 'vitest';
import type { QuantumChallengeSpec } from '../types';
import {
  QuantumChallengeTracker,
  computeObjectivesCount,
  getQuantumChallengeLabel
} from './quantumChallenges';

describe('QuantumChallengeTracker (Spec-04)', () => {
  it('handles undefined/null challenge specs safely without false positives', () => {
    const tracker = new QuantumChallengeTracker();
    expect(tracker.getLiveStatus(undefined, 'x1')).toBe('pending');
    expect(tracker.getLiveStatus(null, 'HYPER')).toBe('pending');
    expect(tracker.evaluateAtFinish(undefined, 'HYPER')).toBe(false);
    expect(tracker.evaluateAtFinish(null, 'x1')).toBe(false);
  });

  describe('1. max_jumps', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'max_jumps',
      target: 2,
      labelEn: 'Finish in 2 jumps max',
      labelFr: 'Finir en 2 sauts max'
    };

    it('stays active at or below target and fails immediately when exceeded', () => {
      const tracker = new QuantumChallengeTracker();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      tracker.recordJump();
      tracker.recordJump();
      expect(tracker.jumps).toBe(2);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(true);

      tracker.recordJump();
      expect(tracker.jumps).toBe(3);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('failed');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(false);
    });
  });

  describe('2. zero_jumps', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'zero_jumps',
      labelEn: 'Finish without ever jumping (0 jumps)',
      labelFr: 'Finir sans jamais sauter (0 saut)'
    };

    it('succeeds at finish with 0 jumps and fails immediately on first jump', () => {
      const tracker = new QuantumChallengeTracker();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(true);

      tracker.recordJump();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('failed');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(false);
    });
  });

  describe('3. hyper_finish', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'hyper_finish',
      labelEn: 'Cross the portal in HYPER coherence',
      labelFr: 'Franchir le portail en cohérence HYPER'
    };

    it('reports pending below HYPER, succeeded at HYPER, and evaluates final tier', () => {
      const tracker = new QuantumChallengeTracker();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('pending');
      expect(tracker.getLiveStatus(spec, 'x2')).toBe('pending');
      expect(tracker.getLiveStatus(spec, 'x3')).toBe('pending');
      expect(tracker.getLiveStatus(spec, 'HYPER')).toBe('succeeded');

      expect(tracker.evaluateAtFinish(spec, 'x3')).toBe(false);
      expect(tracker.reachedHyperAtFinish).toBe(false);

      expect(tracker.evaluateAtFinish(spec, 'HYPER')).toBe(true);
      expect(tracker.reachedHyperAtFinish).toBe(true);
    });
  });

  describe('4. no_particles', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'no_particles',
      labelEn: 'Collect zero quantum particles',
      labelFr: 'Ne collecter aucune particule quantique'
    };

    it('fails immediately on first particle collected', () => {
      const tracker = new QuantumChallengeTracker();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(true);

      tracker.recordParticleCollected();
      expect(tracker.particlesCollected).toBe(1);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('failed');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(false);
    });
  });

  describe('5. no_ground_after_first_jump', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Never touch solid ground after your first jump',
      labelFr: 'Ne plus toucher le sol solide après le 1er saut'
    };

    it('ignores solid landings before first jump, stays active in air, and fails on solid landing after jump', () => {
      const tracker = new QuantumChallengeTracker();
      // Initial spawn landing before jumping does not count
      tracker.recordSolidLanding();
      expect(tracker.landingsAfterFirstJump).toBe(0);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('pending');

      // First jump -> now active in air
      tracker.recordJump();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(true);

      // Solid platform landing after first jump -> failed immediately
      tracker.recordSolidLanding();
      expect(tracker.landingsAfterFirstJump).toBe(1);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('failed');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(false);
    });
  });

  describe('6. max_loops', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Use at most 1 Chrono-Loop',
      labelFr: 'Utiliser 1 Chrono-Boucle max'
    };

    it('allows up to target loops and fails when exceeded', () => {
      const tracker = new QuantumChallengeTracker();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      tracker.recordLoopUsed();
      expect(tracker.loopsUsed).toBe(1);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(true);

      tracker.recordLoopUsed();
      expect(tracker.loopsUsed).toBe(2);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('failed');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(false);
    });
  });

  describe('7. max_observations', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'max_observations',
      target: 1,
      labelEn: 'Observe wavefunction at most once',
      labelFr: 'Observer la fonction d’onde 1 fois max'
    };

    it('allows up to target observations and fails when exceeded', () => {
      const tracker = new QuantumChallengeTracker();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      tracker.recordObservationUsed();
      expect(tracker.observationsUsed).toBe(1);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(true);

      tracker.recordObservationUsed();
      expect(tracker.observationsUsed).toBe(2);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('failed');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(false);
    });
  });

  describe('8. max_switches', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Switch hero focus 2 times max',
      labelFr: 'Changer de héros 2 fois max'
    };

    it('allows up to target switches and fails when exceeded', () => {
      const tracker = new QuantumChallengeTracker();
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      tracker.recordSwitchUsed();
      tracker.recordSwitchUsed();
      expect(tracker.switchesUsed).toBe(2);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('active');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(true);

      tracker.recordSwitchUsed();
      expect(tracker.switchesUsed).toBe(3);
      expect(tracker.getLiveStatus(spec, 'x1')).toBe('failed');
      expect(tracker.evaluateAtFinish(spec, 'x1')).toBe(false);
    });
  });

  describe('reset() (quickRespawn isolation)', () => {
    it('clears all counters and hyper finish flag with zero residue', () => {
      const tracker = new QuantumChallengeTracker();
      tracker.recordJump();
      tracker.recordParticleCollected();
      tracker.recordSolidLanding();
      tracker.recordLoopUsed();
      tracker.recordObservationUsed();
      tracker.recordSwitchUsed();
      tracker.evaluateAtFinish(
        { kind: 'hyper_finish', labelEn: 'Hyper', labelFr: 'Hyper' },
        'HYPER'
      );

      expect(tracker.getSnapshot()).toEqual({
        jumps: 1,
        particlesCollected: 1,
        landingsAfterFirstJump: 1,
        loopsUsed: 1,
        observationsUsed: 1,
        switchesUsed: 1,
        reachedHyperAtFinish: true
      });

      tracker.reset();

      expect(tracker.getSnapshot()).toEqual({
        jumps: 0,
        particlesCollected: 0,
        landingsAfterFirstJump: 0,
        loopsUsed: 0,
        observationsUsed: 0,
        switchesUsed: 0,
        reachedHyperAtFinish: false
      });
    });
  });
});

describe('computeObjectivesCount & getQuantumChallengeLabel', () => {
  it('computes 0..3 objectives accurately including legacy saves without challengeCleared', () => {
    expect(computeObjectivesCount(undefined)).toBe(0);
    expect(computeObjectivesCount(null)).toBe(0);
    expect(computeObjectivesCount({ best: 0, last: 0 })).toBe(0);
    expect(computeObjectivesCount({ best: 12000, last: 12000 })).toBe(1);
    expect(computeObjectivesCount({ best: 12000, last: 12000, medal: 'silver' })).toBe(1);
    expect(computeObjectivesCount({ best: 8000, last: 8000, medal: 'gold' })).toBe(2);
    expect(
      computeObjectivesCount({ best: 14000, last: 14000, medal: 'bronze', challengeCleared: true })
    ).toBe(2);
    expect(
      computeObjectivesCount({ best: 8000, last: 14000, medal: 'gold', challengeCleared: true })
    ).toBe(3);
  });

  it('returns localized challenge labels for EN and FR', () => {
    const spec: QuantumChallengeSpec = {
      kind: 'zero_jumps',
      labelEn: 'Finish without jumping',
      labelFr: 'Finir sans sauter'
    };
    expect(getQuantumChallengeLabel(spec, 'en')).toBe('Finish without jumping');
    expect(getQuantumChallengeLabel(spec, 'fr')).toBe('Finir sans sauter');
  });
});
