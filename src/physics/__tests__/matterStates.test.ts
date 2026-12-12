import { describe, expect, it } from 'vitest';
import { PHYSICS } from '../constants';
import {
  buildBroglieScaffoldSegments,
  canGhostSurf,
  computeWormholeExit,
  getGhostSurfVelocity,
  getLiquidEmergeVelocity,
  getPlasmaBounceVelocity,
  isHeroInWormholeInlet,
  shouldPlungeIntoLiquid,
  stepGasUpdraft,
  stepLiquidBuoyancy
} from '../matterStates';
import { stepHeroControl } from '../stepHeroPhysics';

describe('Spec-09: Matter States, Wormholes, Broglie & Ghost Surfing', () => {
  describe('4 Matter States (liquid, gas, cryo, plasma)', () => {
    it('liquid: floats at surface for normal arrival, plunges on dive or vy > 260', () => {
      expect(shouldPlungeIntoLiquid(120, 1, false, false)).toBe(false);
      expect(shouldPlungeIntoLiquid(260, 1, false, false)).toBe(false);
      expect(shouldPlungeIntoLiquid(261, 1, false, false)).toBe(true);
      expect(shouldPlungeIntoLiquid(100, 1, true, false)).toBe(true);
      expect(shouldPlungeIntoLiquid(100, 1, false, true)).toBe(true);
      // Inverted gravity
      expect(shouldPlungeIntoLiquid(-430, -1, false, false)).toBe(true);
    });

    it('liquid: applies Archimedes buoyancy (vy -= 1650 * dt) and dolphin emerge (vy = -660)', () => {
      const vyAfter = stepLiquidBuoyancy(400, 1, 0.1);
      expect(vyAfter).toBeCloseTo(235, 5);

      const vyInverted = stepLiquidBuoyancy(-400, -1, 0.1);
      expect(vyInverted).toBeCloseTo(-235, 5);

      expect(getLiquidEmergeVelocity(1)).toBe(-660);
      expect(getLiquidEmergeVelocity(-1)).toBe(660);
    });

    it('gas: applies smooth updraft clamped to [-340, 200]', () => {
      // Starting at vy = 100, dt = 0.1 -> 100 - 110 = -10
      expect(stepGasUpdraft(100, 0.1, 1)).toBeCloseTo(-10, 5);
      // Upper clamp at 200 when falling very fast
      expect(stepGasUpdraft(500, 0.05, 1)).toBe(200);
      // Lower clamp at -340 when rising
      expect(stepGasUpdraft(-300, 0.1, 1)).toBe(-340);
    });

    it('cryo: conserves 100% of horizontal sliding velocity (groundDrag = 1.0)', () => {
      const res = stepHeroControl(
        {
          vx: PHYSICS.WALL_RECOIL_VX,
          vy: 0,
          touchingGround: true,
          recoilTimer: 0,
          recoilVx: 0,
          velocityMultiplier: 1,
          upsideDown: 1,
          flipX: false,
          animState: 'right',
          onCryo: true
        },
        { left: false, right: false, jump: false },
        PHYSICS.DELTA_FIXED_MS
      );
      expect(res.vx).toBe(PHYSICS.WALL_RECOIL_VX);

      // Compare with normal solid ground where vx drops to 0
      const solidRes = stepHeroControl(
        {
          vx: PHYSICS.WALL_RECOIL_VX,
          vy: 0,
          touchingGround: true,
          recoilTimer: 0,
          recoilVx: 0,
          velocityMultiplier: 1,
          upsideDown: 1,
          flipX: false,
          animState: 'right',
          onCryo: false
        },
        { left: false, right: false, jump: false },
        PHYSICS.DELTA_FIXED_MS
      );
      expect(solidRes.vx).toBe(0);
    });

    it('plasma: elastic trampoline bounce returns vy = -640 * upsideDown', () => {
      expect(getPlasmaBounceVelocity(1)).toBe(-640);
      expect(getPlasmaBounceVelocity(-1)).toBe(640);
    });
  });

  describe('Momentum-Conserving Wormholes', () => {
    it('reorients (vx=0, vy=650) into outNormalAngleDeg=0 as (vx=650, vy=0)', () => {
      const exit = computeWormholeExit(0, 650, {
        outX: 800,
        outY: 300,
        outNormalAngleDeg: 0
      });
      expect(exit.x).toBe(800);
      expect(exit.y).toBe(300);
      expect(exit.vx).toBe(650);
      expect(exit.vy).toBe(0);
      expect(exit.speed).toBe(650);
    });

    it('enforces minimum exit speed of 250 px/s and supports arbitrary exit angles', () => {
      const exit = computeWormholeExit(10, 0, {
        outX: 400,
        outY: 200,
        outNormalAngleDeg: -90
      });
      expect(exit.speed).toBe(250);
      expect(exit.vx).toBe(0);
      expect(exit.vy).toBe(-250);
    });

    it('detects hero inside wormhole inlet radius', () => {
      const wh = { inX: 200, inY: 300 };
      expect(isHeroInWormholeInlet(210, 305, wh)).toBe(true);
      expect(isHeroInWormholeInlet(260, 300, wh)).toBe(false);
    });
  });

  describe('Broglie Wave-Trail Solidification & Ghost Surfing', () => {
    it('crystallizes up to the last 8 Broglie trail points into solid segments', () => {
      const points = Array.from({ length: 12 }, (_, i) => ({ x: i * 15, y: 300 - i * 5 }));
      const segments = buildBroglieScaffoldSegments(points, 20);
      expect(segments).toHaveLength(8);
      expect(segments[0].x).toBe(4 * 15);
      expect(segments[7].x).toBe(11 * 15);
      expect(segments[7].y).toBe(300 - 11 * 5 + 20);
    });

    it('triggers temporal Ghost Surfing bounce (vy = -520 * upsideDown) once per jump', () => {
      const ghost = { x: 400, y: 300, visible: true, active: true };

      // Descending hero within hitbox -> triggers
      expect(
        canGhostSurf({ x: 410, y: 290, vy: 220, upsideDown: 1, hasSurfedThisJump: false }, ghost)
      ).toBe(true);

      // Ascending hero -> does not trigger
      expect(
        canGhostSurf({ x: 410, y: 290, vy: -220, upsideDown: 1, hasSurfedThisJump: false }, ghost)
      ).toBe(false);

      // Already surfed this jump -> does not trigger
      expect(
        canGhostSurf({ x: 410, y: 290, vy: 220, upsideDown: 1, hasSurfedThisJump: true }, ghost)
      ).toBe(false);

      // Ghost hidden -> does not trigger
      expect(
        canGhostSurf(
          { x: 410, y: 290, vy: 220, upsideDown: 1, hasSurfedThisJump: false },
          { ...ghost, visible: false }
        )
      ).toBe(false);

      expect(getGhostSurfVelocity(1)).toBe(-520);
      expect(getGhostSurfVelocity(-1)).toBe(520);
    });
  });
});
