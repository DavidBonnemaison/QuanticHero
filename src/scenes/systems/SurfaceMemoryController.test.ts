import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import {
  FROST_LIFE_MS,
  FROST_POOL_SIZE,
  PUDDLE_LIFE_MS,
  SCORCH_LIFE_MS,
  SurfaceMemoryController
} from './SurfaceMemoryController';

function createMockScene() {
  const graphics = {
    clear: vi.fn(),
    fillStyle: vi.fn(),
    fillRect: vi.fn(),
    fillCircle: vi.fn(),
    setDepth: vi.fn().mockReturnThis(),
    setScrollFactor: vi.fn().mockReturnThis(),
    destroy: vi.fn()
  };
  const scene = {
    add: {
      graphics: vi.fn(() => graphics)
    }
  } as unknown as Phaser.Scene;
  return { scene, graphics };
}

describe('SurfaceMemoryController', () => {
  it('caps frost marks at pool size and reuses oldest slots without growing', () => {
    const { scene, graphics } = createMockScene();
    const ctrl = new SurfaceMemoryController(scene);

    for (let i = 0; i < FROST_POOL_SIZE + 10; i++) {
      ctrl.addFrostMark(i * 12, 100, i * 60, 12, 0.5, false);
    }

    expect(ctrl.getActiveCounts().frost).toBe(FROST_POOL_SIZE);
    ctrl.update((FROST_POOL_SIZE + 10) * 60, 16, false);
    expect(graphics.clear).toHaveBeenCalledTimes(1);
    expect(graphics.fillRect).toHaveBeenCalled();
  });

  it('expires frost, puddle, and scorch marks after their lifetimes', () => {
    const { scene } = createMockScene();
    const ctrl = new SurfaceMemoryController(scene);

    expect(ctrl.addFrostMark(10, 20, 0, 12, 0.5, false)).toBe(true);
    expect(ctrl.addDampPuddle(30, 20, 0, 18, false)).toBe(true);
    expect(ctrl.addScorchMark(50, 20, 0, 16, false, false)).toBe(true);
    expect(ctrl.getActiveCounts()).toEqual({
      frost: 1,
      droplets: 0,
      puddles: 1,
      scorches: 1,
      wisps: 1
    });

    ctrl.update(SCORCH_LIFE_MS + 10, 16, false);
    expect(ctrl.getActiveCounts().scorches).toBe(0);
    expect(ctrl.getActiveCounts().wisps).toBe(0);
    expect(ctrl.getActiveCounts().puddles).toBe(1);
    expect(ctrl.getActiveCounts().frost).toBe(1);

    ctrl.update(PUDDLE_LIFE_MS + 10, 16, false);
    expect(ctrl.getActiveCounts().puddles).toBe(0);
    expect(ctrl.getActiveCounts().frost).toBe(1);

    ctrl.update(FROST_LIFE_MS + 10, 16, false);
    expect(ctrl.getActiveCounts().frost).toBe(0);
  });

  it('skips spawning and clears marks under reduced motion', () => {
    const { scene, graphics } = createMockScene();
    const ctrl = new SurfaceMemoryController(scene);

    expect(ctrl.addFrostMark(10, 20, 0, 12, 0.5, true)).toBe(false);
    expect(ctrl.addWetDroplet(10, 20, 0, 0, 50, true, true)).toBe(false);
    expect(ctrl.addDampPuddle(10, 20, 0, 18, true)).toBe(false);
    expect(ctrl.addScorchMark(10, 20, 0, 16, false, true)).toBe(false);
    expect(ctrl.getActiveCounts().frost).toBe(0);

    expect(ctrl.addFrostMark(10, 20, 0, 12, 0.5, false)).toBe(true);
    ctrl.update(100, 16, true);
    expect(ctrl.getActiveCounts().frost).toBe(0);
    expect(graphics.clear).toHaveBeenCalled();
  });

  it('resets and destroys cleanly', () => {
    const { scene, graphics } = createMockScene();
    const ctrl = new SurfaceMemoryController(scene);
    ctrl.addFrostMark(10, 20, 0, 12, 0.5, false);
    ctrl.addScorchMark(40, 20, 0, 16, false, false);
    ctrl.reset();
    expect(ctrl.getActiveCounts()).toEqual({
      frost: 0,
      droplets: 0,
      puddles: 0,
      scorches: 0,
      wisps: 0
    });
    ctrl.destroy();
    expect(graphics.destroy).toHaveBeenCalledTimes(1);
  });
});
