import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../store';

vi.mock('phaser', () => ({
  default: {
    BlendModes: {
      NORMAL: 0,
      ADD: 1
    },
    Math: {
      FloatBetween: (min: number, max: number) => min + Math.random() * (max - min)
    }
  }
}));

import type Hero from '../scenes/Hero';
import { QuantumEffectsManager } from './QuantumEffectsManager';

describe('QuantumEffectsManager', () => {
  let mockScene: Phaser.Scene;
  let mockGraphics: Record<string, ReturnType<typeof vi.fn>>;
  let mockLoop: { actualFps: number };

  beforeEach(() => {
    useGameStore.setState({
      reducedEffects: false
    });

    mockGraphics = {
      setDepth: vi.fn().mockReturnThis(),
      setBlendMode: vi.fn().mockReturnThis(),
      clear: vi.fn().mockReturnThis(),
      lineStyle: vi.fn().mockReturnThis(),
      strokeCircle: vi.fn().mockReturnThis(),
      lineBetween: vi.fn().mockReturnThis(),
      strokeEllipse: vi.fn().mockReturnThis(),
      fillStyle: vi.fn().mockReturnThis(),
      fillCircle: vi.fn().mockReturnThis(),
      destroy: vi.fn()
    };

    mockLoop = {
      actualFps: 60
    };

    mockScene = {
      add: {
        graphics: vi.fn().mockReturnValue(mockGraphics)
      },
      game: {
        loop: mockLoop
      }
    } as unknown as Phaser.Scene;
  });

  it('initializes with graphics pipeline and normal blend mode (zero additive glow)', () => {
    const qe = new QuantumEffectsManager(mockScene);
    expect(mockScene.add.graphics).toHaveBeenCalled();
    expect(mockGraphics.setDepth).toHaveBeenCalledWith(15);
    expect(mockGraphics.setBlendMode).toHaveBeenCalledWith(0);
    expect(qe.getIsReduced()).toBe(false);
    qe.destroy();
  });

  it('syncs with Zustand store reducedEffects state', () => {
    const qe = new QuantumEffectsManager(mockScene);
    expect(qe.getIsReduced()).toBe(false);

    useGameStore.getState().setReducedEffects(true);
    expect(qe.getIsReduced()).toBe(true);

    useGameStore.getState().setReducedEffects(false);
    expect(qe.getIsReduced()).toBe(false);
    qe.destroy();
  });

  it('renders matte motion ring when a hero is in motion', () => {
    const qe = new QuantumEffectsManager(mockScene);
    const movingHero = {
      active: true,
      x: 100,
      y: 100,
      isFocused: true,
      body: {
        velocity: { x: 120, y: 0 }
      }
    } as unknown as Hero;

    qe.update(1000, 16.6, [movingHero]);

    expect(mockGraphics.clear).toHaveBeenCalled();
    expect(mockGraphics.strokeCircle).toHaveBeenCalled();
    qe.destroy();
  });

  it('does not emit motion rings or dots if hero is stationary (velocity < 20)', () => {
    const qe = new QuantumEffectsManager(mockScene);
    const idleHero = {
      active: true,
      x: 100,
      y: 100,
      isFocused: true,
      body: {
        velocity: { x: 0, y: 0 }
      }
    } as unknown as Hero;

    qe.update(1000, 16.6, [idleHero]);

    expect(mockGraphics.clear).toHaveBeenCalled();
    expect(mockGraphics.strokeCircle).not.toHaveBeenCalled();
    expect(mockGraphics.fillCircle).not.toHaveBeenCalled();
    qe.destroy();
  });

  it('renders subtle motion rings for multiple moving clones without visual clutter', () => {
    const qe = new QuantumEffectsManager(mockScene);
    const hero1 = {
      active: true,
      x: 100,
      y: 100,
      isFocused: true,
      body: { velocity: { x: 100, y: 0 } }
    } as unknown as Hero;
    const hero2 = {
      active: true,
      x: 140,
      y: 100,
      isFocused: false,
      body: { velocity: { x: -100, y: 0 } }
    } as unknown as Hero;

    qe.update(1000, 16.6, [hero1, hero2]);

    expect(mockGraphics.strokeCircle).toHaveBeenCalled();
    qe.destroy();
  });

  it('renders matte portal ellipses and orbital specks at portal', () => {
    const qe = new QuantumEffectsManager(mockScene);
    const portal = {
      active: true,
      x: 250,
      y: 200
    } as unknown as Phaser.Physics.Arcade.Sprite;

    qe.update(1000, 16.6, [], portal);

    expect(mockGraphics.strokeEllipse).toHaveBeenCalled();
    expect(mockGraphics.fillCircle).toHaveBeenCalled();
    qe.destroy();
  });

  it('throttles effects when low FPS (< 50 FPS) is detected over multiple frames', () => {
    const qe = new QuantumEffectsManager(mockScene);
    mockLoop.actualFps = 42; // Low FPS

    for (let i = 0; i < 70; i++) {
      qe.update(1000 + i * 16, 16.6, []);
    }

    expect(qe.getIsAutoThrottled()).toBe(true);
    expect(qe.getIsReduced()).toBe(true);

    // FPS recovers back to 60 FPS
    mockLoop.actualFps = 60;
    for (let i = 0; i < 95; i++) {
      qe.update(2500 + i * 16, 16.6, []);
    }
    expect(qe.getIsAutoThrottled()).toBe(false);

    qe.destroy();
  });

  it('renders 12px distance-driven #6B7685 dashed trail, resets on teleport, and respects FX:LO reduced mode', () => {
    const qe = new QuantumEffectsManager(mockScene);
    const movingHero = {
      active: true,
      x: 200,
      y: 120,
      isFocused: true,
      body: { velocity: { x: 180, y: 0 } }
    } as unknown as Hero;

    qe.update(1000, 16.6, [movingHero], undefined, false, 0);
    expect(mockGraphics.lineBetween).not.toHaveBeenCalled();

    // Travel 38px -> emits 3 points spaced every 12px (2 dashed segments)
    movingHero.x = 238;
    qe.update(1016, 16.6, [movingHero], undefined, false, 0.9);
    expect(mockGraphics.lineStyle).toHaveBeenCalledWith(1.6, 0x6b7685, expect.any(Number));
    expect(mockGraphics.lineBetween).toHaveBeenCalledTimes(2);

    // Teleport (> 160px) resets trail buffer cleanly without adding stray segments
    mockGraphics.lineBetween.mockClear();
    movingHero.x = 500;
    qe.update(1032, 16.6, [movingHero], undefined, false, 0.9);
    expect(mockGraphics.lineBetween).not.toHaveBeenCalled();

    // FX:LO omits trail dashes and keeps minimal motion ring only
    mockGraphics.lineBetween.mockClear();
    mockGraphics.strokeCircle.mockClear();
    useGameStore.getState().setReducedEffects(true);
    movingHero.x = 538;
    qe.update(1048, 16.6, [movingHero], undefined, false, 0.9);
    expect(mockGraphics.lineBetween).not.toHaveBeenCalled();
    expect(mockGraphics.strokeCircle).toHaveBeenCalled();

    qe.destroy();
  });

  it('cleans up resources and graphics on destroy', () => {
    const qe = new QuantumEffectsManager(mockScene);
    qe.destroy();
    expect(mockGraphics.destroy).toHaveBeenCalled();
  });
});
