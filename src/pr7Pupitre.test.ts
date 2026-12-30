import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Math: {
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
      Linear: (a: number, b: number, t: number) => a + (b - a) * t
    }
  }
}));

import { CameraDirector } from './scenes/systems/CameraDirector';
import { HorizonSightlines } from './scenes/systems/HorizonSightlines';
import type { HudController } from './scenes/systems/HudController';
import type { GameSceneContext } from './scenes/systems/types';
import { useGameStore } from './store';
import { formatCheckpointDelta, useHudStore } from './store/hudBridge';

describe('PR #7 — Pupitre, Camera Leap-Zoom, HorizonSightlines & Diapason splits', () => {
  beforeEach(() => {
    useGameStore.setState({ reducedEffects: false, checkpointSplits: {} });
    useHudStore.getState().reset();
  });

  it('raises portrait single-hero zoom floor to >= 0.68', () => {
    const ctx = {
      levelData: { id: '1', width: 1400, height: 700, roomCameraMode: 'follow' }
    } as unknown as GameSceneContext;
    const director = new CameraDirector(ctx, {} as unknown as HudController);

    expect(director.getSingleHeroZoom(390)).toBeGreaterThanOrEqual(0.68);
    expect(director.getSingleHeroZoom(320)).toBe(0.68);
    expect(director.getSingleHeroZoom(800)).toBe(1.0);
  });

  it('keeps zoom constant during fast airborne portrait jumps (no shortened-jump illusion) while framing the facing side', () => {
    const cam = {
      width: 390,
      height: 600,
      zoom: 0.72,
      midPoint: { x: 195, y: 300 },
      followOffset: { x: 0, y: 0, set: vi.fn() },
      setZoom: vi.fn(function (this: { zoom: number }, z: number) {
        this.zoom = z;
      })
    };
    const ctx = {
      levelData: { id: '1', width: 1400, height: 700, roomCameraMode: 'follow' },
      isEntangled: false,
      heroes: [
        {
          id: 'alpha',
          x: 200,
          y: 300,
          active: true,
          isFocused: true,
          upsideDown: 1,
          flipX: false,
          body: {
            velocity: { x: 340, y: -220 },
            touching: { down: false, up: false },
            blocked: { down: false, up: false }
          }
        }
      ],
      cameras: { main: cam },
      syncHudTransform: vi.fn()
    } as unknown as GameSceneContext;
    const director = new CameraDirector(ctx, {} as unknown as HudController);

    const baseZoom = director.getSingleHeroZoom(390);
    for (let i = 0; i < 20; i++) {
      director.updateFraming(16);
    }
    expect(cam.zoom).toBeCloseTo(baseZoom, 2);
    expect(cam.followOffset.x).toBeLessThan(-50);
  });

  it('projects off-screen upcoming platforms, spikes, and portal on right edge via HorizonSightlines', () => {
    const gfx = {
      setScrollFactor: vi.fn(),
      setDepth: vi.fn(),
      clear: vi.fn(),
      fillStyle: vi.fn(),
      fillRect: vi.fn(),
      lineStyle: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      strokePath: vi.fn(),
      strokeCircle: vi.fn(),
      fillCircle: vi.fn(),
      destroy: vi.fn()
    };
    const ctx = {
      add: { graphics: vi.fn(() => gfx) },
      cameras: {
        main: {
          width: 390,
          height: 600,
          worldView: { x: 0, y: 0, width: 540, height: 830 }
        }
      },
      isPaused: false,
      isLevelCompleted: false,
      levelData: {
        roomCameraMode: 'follow',
        platforms: [{ x: 640, y: 400, width: 100, height: 20 }],
        spikes: [{ x: 700, y: 420, width: 32, height: 20 }],
        rhythmLasers: [],
        door: { x: 900, y: 360 }
      }
    } as unknown as GameSceneContext;

    const sightlines = new HorizonSightlines();
    sightlines.attach(ctx);
    sightlines.update(ctx, 1);

    expect(gfx.fillRect).toHaveBeenCalledTimes(1); // platform tick
    expect(gfx.strokePath).toHaveBeenCalledTimes(1); // spike chevron
    expect(gfx.strokeCircle).toHaveBeenCalledTimes(1); // portal ring

    sightlines.destroy();
    expect(gfx.destroy).toHaveBeenCalledTimes(1);
  });

  it('formats Diapason checkpoint deltas and keeps only best split times per checkpoint', () => {
    expect(formatCheckpointDelta(-180)).toBe('−0.18s');
    expect(formatCheckpointDelta(90)).toBe('+0.09s');
    expect(formatCheckpointDelta(0)).toBe('−0.00s');

    const store = useGameStore.getState();
    store.recordCheckpointSplit('10', 0, 5200);
    store.recordCheckpointSplit('10', 0, 6100); // slower -> ignored
    store.recordCheckpointSplit('10', 0, 4850); // faster -> saved
    expect(useGameStore.getState().checkpointSplits['10']?.[0]).toBe(4850);

    useHudStore.getState().showCheckpointSplit(0, -350);
    const split = useHudStore.getState().checkpointSplit;
    expect(split?.ahead).toBe(true);
    expect(split?.label).toBe('−0.35s');
  });
});
