import { describe, expect, it } from 'vitest';
import type { DirectionalBumper, GravityWell, LocalGravityZone, RhythmLaser } from '../../types';
import {
  GRAVITY_WELL_MAX_ACCEL,
  computeBumperImpulse,
  computeGravityWellAccel,
  isRhythmLaserActive,
  resolveLocalGravity,
  sampleCosmicClonePosition
} from '../zeroButtonMechanics';

describe('zeroButtonMechanics (Spec-04B pure physics)', () => {
  describe('isRhythmLaserActive', () => {
    const laser: RhythmLaser = {
      id: 'laser-1',
      x: 100,
      y: 200,
      width: 240,
      height: 12,
      periodBeats: 4,
      activeBeats: [1, 3]
    };

    it('falls back to 120 BPM (500ms/beat) when bpm is invalid or non-positive', () => {
      // Beat 0: [0, 500ms) -> off until 250ms, telegraph at [250, 500)
      expect(isRhythmLaserActive(laser, 100, 0)).toEqual({
        state: 'off',
        active: false,
        telegraph: false
      });
      expect(isRhythmLaserActive(laser, 250, -60)).toEqual({
        state: 'telegraph',
        active: false,
        telegraph: true
      });
      // Beat 1: [500, 1000ms) -> active
      expect(isRhythmLaserActive(laser, 500, Number.NaN)).toEqual({
        state: 'active',
        active: true,
        telegraph: false
      });
    });

    it('telegraphs exactly 250ms before an active beat and turns active on the beat', () => {
      // At 120 BPM, beat duration = 500ms; beat 1 starts at 500ms
      expect(isRhythmLaserActive(laser, 249, 120)).toEqual({
        state: 'off',
        active: false,
        telegraph: false
      });
      expect(isRhythmLaserActive(laser, 250, 120)).toEqual({
        state: 'telegraph',
        active: false,
        telegraph: true
      });
      expect(isRhythmLaserActive(laser, 499, 120)).toEqual({
        state: 'telegraph',
        active: false,
        telegraph: true
      });
      expect(isRhythmLaserActive(laser, 500, 120)).toEqual({
        state: 'active',
        active: true,
        telegraph: false
      });
      // Beat 2 starts at 1000ms -> off immediately
      expect(isRhythmLaserActive(laser, 1000, 120)).toEqual({
        state: 'off',
        active: false,
        telegraph: false
      });
    });

    it('synchronizes with custom BPM and phaseOffsetBeats', () => {
      // At 60 BPM, beat duration = 1000ms
      const shifted: RhythmLaser = {
        ...laser,
        periodBeats: 2,
        activeBeats: [0],
        phaseOffsetBeats: 1
      };
      // At t = 0 with phaseOffsetBeats = 1 -> beat 1 (inactive), next beat 2%2=0 at t=1000ms
      expect(isRhythmLaserActive(shifted, 749, 60).state).toBe('off');
      expect(isRhythmLaserActive(shifted, 750, 60).state).toBe('telegraph');
      expect(isRhythmLaserActive(shifted, 1000, 60).state).toBe('active');
    });

    it('stays off when activeBeats is empty', () => {
      const inactive: RhythmLaser = { ...laser, activeBeats: [] };
      expect(isRhythmLaserActive(inactive, 500, 120)).toEqual({
        state: 'off',
        active: false,
        telegraph: false
      });
    });
  });

  describe('computeGravityWellAccel', () => {
    const attractWell: GravityWell = {
      x: 200,
      y: 200,
      radius: 100,
      strength: 600,
      polarity: 'attract'
    };

    it('returns zero acceleration outside radius or within dead-zone (d <= 12)', () => {
      expect(computeGravityWellAccel(300, 200, attractWell)).toEqual({ ax: 0, ay: 0 });
      expect(computeGravityWellAccel(350, 200, attractWell)).toEqual({ ax: 0, ay: 0 });
      expect(computeGravityWellAccel(200, 200, attractWell)).toEqual({ ax: 0, ay: 0 });
      expect(computeGravityWellAccel(212, 200, attractWell)).toEqual({ ax: 0, ay: 0 });
    });

    it('pulls hero toward well center for attract polarity proportional to (1 - d / radius) * strength', () => {
      // Hero at (150, 200) -> dx = +50, d = 50, falloff = 0.5, mag = 300
      const res = computeGravityWellAccel(150, 200, attractWell);
      expect(res.ax).toBeCloseTo(300, 5);
      expect(res.ay).toBeCloseTo(0, 5);
    });

    it('pushes hero away from well center for repel polarity', () => {
      const repelWell: GravityWell = { ...attractWell, polarity: 'repel' };
      // Hero at (200, 150) -> dy = +50, repel pushes toward -y
      const res = computeGravityWellAccel(200, 150, repelWell);
      expect(res.ax).toBeCloseTo(0, 5);
      expect(res.ay).toBeCloseTo(-300, 5);
    });

    it('clamps acceleration magnitude to GRAVITY_WELL_MAX_ACCEL', () => {
      const extremeWell: GravityWell = {
        x: 200,
        y: 200,
        radius: 200,
        strength: 99999,
        polarity: 'attract'
      };
      const res = computeGravityWellAccel(180, 200, extremeWell);
      expect(res.ax).toBeCloseTo(GRAVITY_WELL_MAX_ACCEL, 5);
      expect(res.ay).toBeCloseTo(0, 5);
    });
  });

  describe('resolveLocalGravity', () => {
    const zones: LocalGravityZone[] = [
      { x: 100, y: 100, width: 200, height: 150, gravitySign: -1, gravityScale: 0.8 },
      { x: 400, y: 100, width: 100, height: 100, gravitySign: 1 }
    ];

    it('returns zone gravitySign and gravityScale while hero center is inside zone', () => {
      expect(resolveLocalGravity(150, 175, zones)).toEqual({
        active: true,
        gravitySign: -1,
        gravityScale: 0.8
      });
    });

    it('defaults gravityScale to 1 when omitted', () => {
      expect(resolveLocalGravity(450, 150, zones)).toEqual({
        active: true,
        gravitySign: 1,
        gravityScale: 1
      });
    });

    it('immediately restores normal gravity outside all zones', () => {
      expect(resolveLocalGravity(99, 150, zones)).toEqual({
        active: false,
        gravitySign: 1,
        gravityScale: 1
      });
      expect(resolveLocalGravity(350, 150, zones)).toEqual({
        active: false,
        gravitySign: 1,
        gravityScale: 1
      });
    });
  });

  describe('sampleCosmicClonePosition', () => {
    const history = [
      { t: 0, x: 100, y: 400 },
      { t: 500, x: 200, y: 300 },
      { t: 1000, x: 300, y: 200 },
      { t: 1500, x: 400, y: 100 }
    ];

    it('remains inactive when history is empty or before delayMs has elapsed', () => {
      expect(sampleCosmicClonePosition([], 2000, 1500)).toEqual({
        x: 0,
        y: 0,
        active: false
      });
      expect(sampleCosmicClonePosition(history, 1499, 1500)).toEqual({
        x: 100,
        y: 400,
        active: false
      });
    });

    it('respects startAfterMs before activating', () => {
      expect(sampleCosmicClonePosition(history, 1800, 1500, 2000).active).toBe(false);
      const activePos = sampleCosmicClonePosition(history, 2000, 1500, 2000);
      expect(activePos.active).toBe(true);
      expect(activePos.x).toBeCloseTo(200, 5);
      expect(activePos.y).toBeCloseTo(300, 5);
    });

    it('linearly interpolates exact delayed trajectory position', () => {
      // currentMs = 1750, delayMs = 1500 -> targetT = 250 (midpoint between t=0 and t=500)
      const pos = sampleCosmicClonePosition(history, 1750, 1500);
      expect(pos.active).toBe(true);
      expect(pos.x).toBeCloseTo(150, 5);
      expect(pos.y).toBeCloseTo(350, 5);
    });

    it('clamps to last recorded sample if targetT exceeds history end', () => {
      const pos = sampleCosmicClonePosition(history, 4000, 1500);
      expect(pos).toEqual({ x: 400, y: 100, active: true });
    });
  });

  describe('computeBumperImpulse', () => {
    it('computes (cos(angleDeg) * speed, sin(angleDeg) * speed)', () => {
      const diagonal: DirectionalBumper = {
        x: 200,
        y: 300,
        radius: 20,
        angleDeg: -45,
        speed: 620
      };
      const impulse = computeBumperImpulse(diagonal);
      expect(impulse.vx).toBeCloseTo(Math.cos((-45 * Math.PI) / 180) * 620, 5);
      expect(impulse.vy).toBeCloseTo(Math.sin((-45 * Math.PI) / 180) * 620, 5);
      expect(impulse.vx).toBeGreaterThan(0);
      expect(impulse.vy).toBeLessThan(0);
    });

    it('handles cardinal directions (up -90°, right 0°, left 180°)', () => {
      const up = computeBumperImpulse({ x: 0, y: 0, radius: 18, angleDeg: -90, speed: 500 });
      expect(up.vx).toBeCloseTo(0, 5);
      expect(up.vy).toBeCloseTo(-500, 5);

      const left = computeBumperImpulse({ x: 0, y: 0, radius: 18, angleDeg: 180, speed: 400 });
      expect(left.vx).toBeCloseTo(-400, 5);
      expect(left.vy).toBeCloseTo(0, 5);
    });
  });
});
