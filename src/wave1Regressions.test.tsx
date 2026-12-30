import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TrajectoryPreview from './components/TrajectoryPreview';
import { JuiceController } from './scenes/systems/JuiceController';
import { clearDailyIsotopeCache, generateDailyIsotope } from './services/DailyIsotopeService';
import { useGameStore } from './store';
import { gameEvents } from './tools/gameEvents';
import type { LevelData } from './types';

describe('Wave 1 P0 regressions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearDailyIsotopeCache();
  });

  it('toggles TrajectoryPreview reducedEffects prop without hook order errors', () => {
    const sampleLevel: LevelData = {
      id: '1',
      symbol: 'H',
      atom: 'Hydrogen',
      width: 640,
      height: 480,
      hue: '#111827',
      antiHue: '#06b6d4',
      player: { position: { x: 80, y: 380 } },
      door: { x: 560, y: 380 },
      platforms: [{ x: 40, y: 420, width: 560, height: 24 }],
      spikes: [],
      particles: []
    };

    const { rerender } = render(<TrajectoryPreview level={sampleLevel} reducedEffects={true} />);

    expect(() =>
      rerender(<TrajectoryPreview level={sampleLevel} reducedEffects={false} />)
    ).not.toThrow();

    expect(() =>
      rerender(<TrajectoryPreview level={sampleLevel} reducedEffects={true} />)
    ).not.toThrow();
  });

  it('survives localStorage QuotaExceededError and caps dailyHistory ghosts at 30 days', () => {
    const originalSetItem = Storage.prototype.setItem;
    let throwOnce = true;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string
    ) {
      if (throwOnce && key === 'qtmhro') {
        throwOnce = false;
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      }
      return originalSetItem.call(this, key, value);
    });

    const store = useGameStore.getState();
    for (let day = 1; day <= 35; day++) {
      const dd = String(day <= 31 ? day : day - 31).padStart(2, '0');
      const mm = day <= 31 ? '01' : '02';
      expect(() =>
        store.recordDailyScore(`2026-${mm}-${dd}`, 5000 + day, 3, 'gold', `v1|ghost-${day}`)
      ).not.toThrow();
    }

    const history = useGameStore.getState().dailyHistory ?? {};
    const ghostsRemaining = Object.values(history).filter((e) => Boolean(e.ghostTrajectory)).length;
    expect(ghostsRemaining).toBeLessThanOrEqual(30);
    expect(history['2026-02-04']?.ghostTrajectory).toBe('v1|ghost-35');
  });

  it('deduplicates concurrent generateDailyIsotope calls for the same date key', async () => {
    clearDailyIsotopeCache();
    const [r1, r2] = await Promise.all([
      generateDailyIsotope('2026-12-30'),
      generateDailyIsotope('2026-12-30')
    ]);
    // Both concurrent calls resolve to the exact same generated LevelData instance
    expect(r1).toBe(r2);
    expect(r1.width).toBeGreaterThan(0);
  });

  it('attaches JuiceController camera and graphics dynamically after construction', () => {
    const mockGraphics = {
      clear: vi.fn(),
      setDepth: vi.fn(),
      fillStyle: vi.fn(),
      fillRect: vi.fn(),
      lineStyle: vi.fn(),
      strokeCircle: vi.fn(),
      destroy: vi.fn()
    };
    const mockCamera = {
      shake: vi.fn(),
      flash: vi.fn(),
      midPoint: { x: 200, y: 200 }
    };
    const mockScene = {
      add: { graphics: vi.fn(() => mockGraphics) },
      cameras: { main: mockCamera }
    };

    const juice = new JuiceController(null);
    juice.attach(mockScene);
    expect(mockScene.add.graphics).toHaveBeenCalledTimes(1);

    gameEvents.emit('hero:death', { x: 100, y: 200, remaining: 3 });
    juice.update(16);
    expect(mockGraphics.clear).toHaveBeenCalled();
    juice.destroy();
  });
});
