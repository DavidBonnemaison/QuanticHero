import Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    BlendModes: {
      NORMAL: 0
    }
  }
}));

import { AmbientMotionLayer } from './AmbientMotionLayer';

function createMockAmbientScene() {
  const createdGraphics: Array<{
    depth: number;
    scrollFactor: number;
    blendMode: number;
    active: boolean;
    clear: ReturnType<typeof vi.fn>;
    lineStyle: ReturnType<typeof vi.fn>;
    fillStyle: ReturnType<typeof vi.fn>;
    fillCircle: ReturnType<typeof vi.fn>;
    strokeCircle: ReturnType<typeof vi.fn>;
    lineBetween: ReturnType<typeof vi.fn>;
    beginPath: ReturnType<typeof vi.fn>;
    moveTo: ReturnType<typeof vi.fn>;
    lineTo: ReturnType<typeof vi.fn>;
    closePath: ReturnType<typeof vi.fn>;
    fillPath: ReturnType<typeof vi.fn>;
    strokePath: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  }> = [];

  const createCanvas = vi.fn();

  const scene = {
    add: {
      graphics: vi.fn(() => {
        const g = {
          depth: 0,
          scrollFactor: 1,
          blendMode: Phaser.BlendModes.NORMAL,
          active: true,
          setDepth: vi.fn(function (this: typeof g, d: number) {
            this.depth = d;
            return this;
          }),
          setScrollFactor: vi.fn(function (this: typeof g, sf: number) {
            this.scrollFactor = sf;
            return this;
          }),
          setBlendMode: vi.fn(function (this: typeof g, bm: number) {
            this.blendMode = bm;
            return this;
          }),
          clear: vi.fn(),
          lineStyle: vi.fn(),
          fillStyle: vi.fn(),
          fillCircle: vi.fn(),
          strokeCircle: vi.fn(),
          lineBetween: vi.fn(),
          beginPath: vi.fn(),
          moveTo: vi.fn(),
          lineTo: vi.fn(),
          closePath: vi.fn(),
          fillPath: vi.fn(),
          strokePath: vi.fn(),
          destroy: vi.fn(function (this: typeof g) {
            this.active = false;
          })
        };
        createdGraphics.push(g);
        return g;
      })
    },
    textures: {
      createCanvas
    }
  };

  return { scene, createdGraphics, createCanvas };
}

describe('AmbientMotionLayer', () => {
  it('creates two BlendModes.NORMAL parallax layers with distinct element palettes and zero CanvasTexture allocation', () => {
    const mockH = createMockAmbientScene();
    const mockNe = createMockAmbientScene();

    const layerH = new AmbientMotionLayer(mockH.scene as unknown as Phaser.Scene, 1);
    const layerNe = new AmbientMotionLayer(mockNe.scene as unknown as Phaser.Scene, 10);

    expect(mockH.createdGraphics).toHaveLength(2);
    expect(mockH.createdGraphics[0].depth).toBe(AmbientMotionLayer.FAR_DEPTH);
    expect(mockH.createdGraphics[0].scrollFactor).toBe(AmbientMotionLayer.FAR_SCROLL_FACTOR);
    expect(mockH.createdGraphics[0].blendMode).toBe(Phaser.BlendModes.NORMAL);
    expect(mockH.createdGraphics[1].depth).toBe(AmbientMotionLayer.MID_DEPTH);
    expect(mockH.createdGraphics[1].scrollFactor).toBe(AmbientMotionLayer.MID_SCROLL_FACTOR);
    expect(mockH.createdGraphics[1].blendMode).toBe(Phaser.BlendModes.NORMAL);

    expect(layerH.getFarMoteCount()).toBe(12);
    expect(layerH.getMidMoteCount()).toBe(22);
    expect(layerH.getSpectralColors()).not.toEqual(layerNe.getSpectralColors());
    expect(mockH.createCanvas).not.toHaveBeenCalled();

    layerH.destroy();
    layerNe.destroy();
  });

  it('continuously drifts ribbons and motes under normal motion and freezes cleanly under reducedEffects', () => {
    const { scene, createdGraphics, createCanvas } = createMockAmbientScene();
    const layer = new AmbientMotionLayer(scene as unknown as Phaser.Scene, 16);

    const posStart = layer.getMoteSamplePosition(0);
    layer.update(
      16,
      50,
      { scrollX: 120, scrollY: 40, width: 390, height: 844, zoom: 0.75 },
      0.3,
      -0.2,
      false
    );
    layer.update(
      66,
      50,
      { scrollX: 140, scrollY: 45, width: 390, height: 844, zoom: 0.75 },
      0.3,
      -0.2,
      false
    );

    const posAfter = layer.getMoteSamplePosition(0);
    expect(layer.getElapsedSec()).toBeCloseTo(0.1, 5);
    expect(posAfter.px).not.toBe(posStart.px);
    expect(posAfter.py).not.toBe(posStart.py);
    // Ribbons drawn on far layer when not reduced
    expect(createdGraphics[0].strokePath).toHaveBeenCalled();
    expect(createCanvas).not.toHaveBeenCalled();

    // Freeze under reducedEffects
    const elapsedBeforeFreeze = layer.getElapsedSec();
    const posFrozenBefore = layer.getMoteSamplePosition(0);
    createdGraphics[0].strokePath.mockClear();

    layer.update(
      116,
      50,
      { scrollX: 140, scrollY: 45, width: 390, height: 844, zoom: 0.75 },
      0.3,
      -0.2,
      true
    );

    expect(layer.getElapsedSec()).toBe(elapsedBeforeFreeze);
    expect(layer.getMoteSamplePosition(0)).toEqual(posFrozenBefore);
    expect(createdGraphics[0].strokePath).not.toHaveBeenCalled();

    layer.destroy();
    expect(createdGraphics[0].destroy).toHaveBeenCalledTimes(1);
    expect(createdGraphics[1].destroy).toHaveBeenCalledTimes(1);
  });
});
