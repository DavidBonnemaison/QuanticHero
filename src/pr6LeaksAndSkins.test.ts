import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Math: {
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
    },
    Geom: {
      Rectangle: {
        Contains: vi.fn(() => false)
      }
    },
    Physics: {
      Arcade: {
        Sprite: class {}
      }
    }
  }
}));

import { BohrBackgroundRenderer } from './effects/BohrBackgroundRenderer';
import { LevelBuilder } from './scenes/systems/LevelBuilder';
import type { GameSceneContext } from './scenes/systems/types';
import { useGameStore } from './store';

describe('PR #6 — VRAM/DisplayList leak purge & skin pruning', () => {
  beforeEach(() => {
    useGameStore.setState({ heroSkin: 'nucleus' });
  });

  it('destroys levelDecorGraphics, broglie crystal images, and calls time.removeAllEvents on clearLevelObjects', () => {
    const decor1 = { destroy: vi.fn() };
    const decor2 = { destroy: vi.fn() };
    const decor3 = { destroy: vi.fn() };
    const crystalImg = { destroy: vi.fn() };
    const crystalRect = { destroy: vi.fn() };
    const removeAllEvents = vi.fn();

    const ctx = {
      muralObjects: [],
      discoveryBoxObjects: [],
      levelDecorGraphics: [decor1, decor2, decor3],
      broglieCrystals: [{ image: crystalImg, rect: crystalRect }],
      maquettePlatforms: [],
      gatesMap: new Map(),
      phasePlatforms: [],
      phaseSpikes: [],
      decayPlatforms: [],
      crackedPlatforms: [],
      pressurePlatesList: [],
      movingPlatforms: [],
      molecules: [],
      superposedPlatforms: [],
      superposedSpikes: [],
      spikePlinthImages: [],
      liquidPlatforms: [],
      gasPlatforms: [],
      screenWrapGhosts: [],
      edgePips: [],
      heroes: [],
      deathEchoes: [],
      checkpointMarkers: [],
      destroySwarmGhosts: vi.fn(),
      time: { removeAllEvents },
      tweens: { killAll: vi.fn() },
      physics: { world: { colliders: { destroy: vi.fn() } } }
    } as unknown as GameSceneContext;

    const builder = new LevelBuilder(ctx);
    builder.clearLevelObjects();

    expect(decor1.destroy).toHaveBeenCalledTimes(1);
    expect(decor2.destroy).toHaveBeenCalledTimes(1);
    expect(decor3.destroy).toHaveBeenCalledTimes(1);
    expect(ctx.levelDecorGraphics).toHaveLength(0);
    expect(crystalImg.destroy).toHaveBeenCalledTimes(1);
    expect(crystalRect.destroy).toHaveBeenCalledTimes(1);
    expect(removeAllEvents).toHaveBeenCalledTimes(1);
  });

  it('bounds BohrBackgroundRenderer orbital canvas textures via LRU across 25+ level swaps', () => {
    const textureStore = new Map<string, object>();
    const noopCtx = new Proxy(
      {},
      {
        get: () => vi.fn()
      }
    );
    const makeDisplay = () => ({
      setOrigin: vi.fn().mockReturnThis(),
      setDepth: vi.fn().mockReturnThis(),
      setScrollFactor: vi.fn().mockReturnThis(),
      setScale: vi.fn().mockReturnThis(),
      setPosition: vi.fn().mockReturnThis(),
      setAlpha: vi.fn().mockReturnThis(),
      setRotation: vi.fn().mockReturnThis(),
      clear: vi.fn(),
      fillStyle: vi.fn(),
      fillCircle: vi.fn(),
      lineStyle: vi.fn(),
      strokeCircle: vi.fn(),
      destroy: vi.fn()
    });
    const mockScene = {
      textures: {
        exists: (k: string) => textureStore.has(k),
        createCanvas: (k: string) => {
          const obj = { getContext: () => noopCtx, refresh: vi.fn() };
          textureStore.set(k, obj);
          return obj;
        },
        remove: (k: string) => {
          textureStore.delete(k);
        }
      },
      add: {
        image: vi.fn(() => makeDisplay()),
        graphics: vi.fn(() => makeDisplay())
      }
    };

    for (let z = 1; z <= 35; z++) {
      const bohr = new BohrBackgroundRenderer(mockScene as never, z, '#F3EFE6', 195, 422);
      bohr.destroy();
    }

    expect(textureStore.size).toBeLessThanOrEqual(12);
  });

  it('prunes legacy pixel skins to nucleus while preserving classic', () => {
    useGameStore.getState().setHeroSkin('classic');
    expect(useGameStore.getState().heroSkin).toBe('classic');

    useGameStore.getState().setHeroSkin('ninja' as unknown as 'nucleus');
    expect(useGameStore.getState().heroSkin).toBe('nucleus');
  });
});
