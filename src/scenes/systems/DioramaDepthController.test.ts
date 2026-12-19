import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DioramaDepthController,
  MATERIAL_BOUNCE_MAX_STRENGTH,
  PROXIMITY_SHADOW_MAX_ALPHA,
  computeHeroProximityEffects
} from './DioramaDepthController';

describe('DioramaDepthController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('converges smoothly via ~0.08 lerp, stays bounded in [-1, 1], and computes multi-plane offsets', () => {
    const controller = new DioramaDepthController();

    // First step moves ~8% toward hero at right/bottom corner (1, 1)
    const first = controller.update(16.6667, {
      heroX: 390,
      heroY: 844,
      viewCenterX: 195,
      viewCenterY: 422,
      viewWidth: 390,
      viewHeight: 844,
      scrollX: 0,
      scrollY: 0,
      reducedMotion: false
    });
    expect(first.px).toBeGreaterThan(0.05);
    expect(first.px).toBeLessThan(0.15);

    // Extreme coordinates & fast scroll remain strictly clamped to [-1, 1]
    for (let i = 0; i < 90; i++) {
      const vec = controller.update(16.6667, {
        heroX: 9999,
        heroY: 9999,
        viewCenterX: 195,
        viewCenterY: 422,
        viewWidth: 390,
        viewHeight: 844,
        scrollX: i * 50,
        scrollY: i * 50,
        reducedMotion: false
      });
      expect(vec.px).toBeGreaterThanOrEqual(-1);
      expect(vec.px).toBeLessThanOrEqual(1);
      expect(vec.py).toBeGreaterThanOrEqual(-1);
      expect(vec.py).toBeLessThanOrEqual(1);
    }

    expect(controller.getLayerOffset(16)).toEqual({
      dx: -controller.getVector().px * 16,
      dy: -controller.getVector().py * 16
    });
    expect(controller.getZ25ShadowOffset()).toEqual({
      dx: 6 - controller.getVector().px * 4,
      dy: 8 - controller.getVector().py * 4
    });
    expect(controller.getHeroFarShadowOffset()).toEqual({
      dx: 11 - controller.getVector().px * 4.5,
      dy: 16 - controller.getVector().py * 4.5
    });

    const azimuth = controller.getLightAzimuthDeg(600, 0, false);
    expect(azimuth).toBeGreaterThanOrEqual(305);
    expect(azimuth).toBeLessThanOrEqual(325);
  });

  it('freezes parallax strictly to (0, 0) under reducedEffects or prefers-reduced-motion', () => {
    const controller = new DioramaDepthController();

    controller.update(16.67, {
      heroX: 350,
      heroY: 700,
      viewCenterX: 195,
      viewCenterY: 422,
      viewWidth: 390,
      viewHeight: 844,
      reducedMotion: false
    });
    expect(controller.getVector().px).toBeGreaterThan(0);

    const frozen = controller.update(16.67, {
      heroX: 350,
      heroY: 700,
      viewCenterX: 195,
      viewCenterY: 422,
      viewWidth: 390,
      viewHeight: 844,
      reducedMotion: true
    });
    expect(frozen).toEqual({ px: 0, py: 0 });
    expect(controller.getLightAzimuthDeg(500, 0, true)).toBe(315);

    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    const osFrozen = controller.update(16.67, {
      heroX: 350,
      heroY: 700,
      viewCenterX: 195,
      viewCenterY: 422,
      viewWidth: 390,
      viewHeight: 844
    });
    expect(osFrozen).toEqual({ px: 0, py: 0 });
    window.matchMedia = origMatchMedia;
  });

  it('computes proximity contact shadows (< 28 px) and matte material bounce (< 36 px) for wall-kick & bumper', () => {
    const nearWallEffects = computeHeroProximityEffects(
      { x: 46, y: 200 },
      [
        {
          x: 0,
          y: 100,
          width: 24,
          height: 200,
          extrude: 1,
          matterState: 'solid',
          isWallKick: true
        }
      ],
      []
    );
    expect(nearWallEffects.contactShadow).not.toBeNull();
    expect(nearWallEffects.contactShadow?.alpha ?? 0).toBeGreaterThan(0);
    expect(nearWallEffects.contactShadow?.alpha ?? 0).toBeLessThanOrEqual(
      PROXIMITY_SHADOW_MAX_ALPHA
    );
    expect(nearWallEffects.materialBounce).not.toBeNull();
    expect(nearWallEffects.materialBounce?.color).toBe(0x52c4d6);
    expect(nearWallEffects.materialBounce?.strength ?? 0).toBeGreaterThan(0);
    expect(nearWallEffects.materialBounce?.strength ?? 0).toBeLessThanOrEqual(
      MATERIAL_BOUNCE_MAX_STRENGTH
    );

    // Near ochre directional bumper
    const nearBumperEffects = computeHeroProximityEffects(
      { x: 100, y: 100 },
      [],
      [{ x: 145, y: 100, radius: 24 }]
    );
    expect(nearBumperEffects.materialBounce?.color).toBe(0xd9a13b);
    expect(nearBumperEffects.materialBounce?.dirX).toBeGreaterThan(0.9);
  });

  it('produces velocity-driven parallax even when centered in follow camera mode', () => {
    const controller = new DioramaDepthController();
    for (let i = 0; i < 8; i++) {
      controller.update(16.67, {
        heroX: 400,
        heroY: 300,
        heroVx: 300,
        heroVy: -240,
        viewCenterX: 400,
        viewCenterY: 300,
        viewWidth: 800,
        viewHeight: 600,
        scrollX: 120 + i * 5,
        scrollY: 0
      });
    }
    const vec = controller.getVector();
    expect(vec.px).toBeGreaterThan(0.15);
    expect(vec.py).toBeLessThan(-0.08);
    expect(vec.px).toBeLessThanOrEqual(1);
    expect(vec.py).toBeGreaterThanOrEqual(-1);
  });
});
