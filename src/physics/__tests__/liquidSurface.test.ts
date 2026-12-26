import { describe, expect, it } from 'vitest';
import {
  createLiquidSurface,
  sampleLiquidSurfaceHeight,
  splashLiquidSurface,
  stepLiquidSurface
} from '../liquidSurface';

describe('liquidSurface (1D spring-damper)', () => {
  it('creates bounded columns resting at equilibrium', () => {
    const surface = createLiquidSurface(200);
    expect(surface.columns.length).toBeGreaterThanOrEqual(8);
    expect(surface.columns.length).toBeLessThanOrEqual(22);
    expect(sampleLiquidSurfaceHeight(surface, 100)).toBe(0);
  });

  it('propagates splash waves outward and settles back toward equilibrium', () => {
    const surface = createLiquidSurface(180, 14);
    splashLiquidSurface(surface, 90, 6);

    for (let i = 0; i < 6; i++) {
      stepLiquidSurface(surface, 16);
    }
    expect(Math.abs(sampleLiquidSurfaceHeight(surface, 90))).toBeGreaterThan(0.5);
    expect(Math.abs(sampleLiquidSurfaceHeight(surface, 60))).toBeGreaterThan(0.05);

    const peak = Math.abs(sampleLiquidSurfaceHeight(surface, 90));
    for (let i = 0; i < 160; i++) {
      stepLiquidSurface(surface, 16);
    }
    expect(Math.abs(sampleLiquidSurfaceHeight(surface, 90))).toBeLessThan(peak * 0.45);
  });

  it('clamps extreme splash velocities and stays numerically stable', () => {
    const surface = createLiquidSurface(120, 12);
    splashLiquidSurface(surface, 60, 999);
    for (let i = 0; i < 40; i++) {
      stepLiquidSurface(surface, 33);
    }
    for (const col of surface.columns) {
      expect(Number.isFinite(col.height)).toBe(true);
      expect(Math.abs(col.height)).toBeLessThanOrEqual(10);
    }
  });
});
