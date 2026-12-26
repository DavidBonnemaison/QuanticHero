import { describe, expect, it } from 'vitest';
import { NEAR_MISS_COOLDOWN_MS, NearMissTracker, computeAabbGapDistance } from './nearMissSystem';

describe('nearMissSystem', () => {
  it('computes exact AABB separation distance and returns 0 when overlapping', () => {
    const gap = computeAabbGapDistance(0, 0, 20, 20, 30, 0, 50, 20);
    expect(gap.dist).toBe(10);
    expect(gap.dirX).toBeLessThan(0);

    const overlap = computeAabbGapDistance(0, 0, 20, 20, 15, 5, 35, 25);
    expect(overlap.dist).toBe(0);
  });

  it('triggers near-miss within 14px, marks extreme below 6px, and ignores overlap hits', () => {
    const tracker = new NearMissTracker();
    const hero = { x: 100, y: 100, halfW: 10, halfH: 10 };

    // 16px gap -> outside threshold
    expect(
      tracker.evaluate(hero, [{ id: 's1', x: 136, y: 100, width: 20, height: 20 }], 1000)
    ).toBeNull();

    // Overlap (0px gap) -> hit, not near-miss
    expect(
      tracker.evaluate(hero, [{ id: 's1', x: 115, y: 100, width: 20, height: 20 }], 1000)
    ).toBeNull();

    // 10px gap -> standard near-miss
    const normal = tracker.evaluate(
      hero,
      [{ id: 's1', x: 130, y: 100, width: 20, height: 20 }],
      1000
    );
    expect(normal).not.toBeNull();
    expect(normal?.distPx).toBeCloseTo(10, 5);
    expect(normal?.extreme).toBe(false);

    // Cooldown suppresses retrigger within 900ms
    expect(
      tracker.evaluate(hero, [{ id: 's1', x: 124, y: 100, width: 20, height: 20 }], 1500)
    ).toBeNull();

    // 4px gap after cooldown -> extreme near-miss
    const extreme = tracker.evaluate(
      hero,
      [{ id: 's1', x: 124, y: 100, width: 20, height: 20 }],
      1000 + NEAR_MISS_COOLDOWN_MS + 10
    );
    expect(extreme?.extreme).toBe(true);
    expect(extreme?.distPx).toBeCloseTo(4, 5);

    tracker.reset();
    const afterReset = tracker.evaluate(
      hero,
      [{ id: 's1', x: 124, y: 100, width: 20, height: 20 }],
      1050
    );
    expect(afterReset).not.toBeNull();
  });
});
