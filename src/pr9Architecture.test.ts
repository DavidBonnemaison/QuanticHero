import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Physics: {
      Arcade: {
        Sprite: class MockSprite {
          public body: {
            setSize: ReturnType<typeof vi.fn>;
            setOffset: ReturnType<typeof vi.fn>;
          } | null = {
            setSize: vi.fn(),
            setOffset: vi.fn()
          };
          public width = 64;
          public height = 64;
          public scene = { events: { emit: vi.fn() }, time: { now: 0 } };
          setBounce() {
            return this;
          }
          setCollideWorldBounds() {
            return this;
          }
          play() {
            return this;
          }
          setInteractive() {
            return this;
          }
          on() {
            return this;
          }
        }
      }
    },
    Geom: {
      Rectangle: Object.assign(
        class {
          constructor(
            public x: number,
            public y: number,
            public w: number,
            public h: number
          ) {}
        },
        { Contains: vi.fn(() => false) }
      )
    },
    Math: {
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
    }
  }
}));

import { lintLevelCraft } from './generator/levelCraftLinter';
import { PHYSICS } from './physics/constants';
import Hero from './scenes/Hero';
import { clearDailyIsotopeCache, generateDailyIsotope } from './services/DailyIsotopeService';

describe('PR #9 — Hitbox unity & modern DailyIsotopeService', () => {
  it('aligns Hero physics body size and offset to PHYSICS.HERO_HITBOX_HALF_W/HALF_H', () => {
    expect(PHYSICS.HERO_HITBOX_HALF_W).toBe(16);
    expect(PHYSICS.HERO_HITBOX_HALF_H).toBe(20);
    const mockScene = {
      add: { existing: vi.fn() },
      physics: { add: { existing: vi.fn() } },
      time: { now: 0 },
      events: { emit: vi.fn() }
    };
    const hero = new Hero(mockScene as never, 100, 200, true);
    const body = hero.body as unknown as {
      setSize: ReturnType<typeof vi.fn>;
      setOffset: ReturnType<typeof vi.fn>;
    };
    expect(body.setSize).toHaveBeenCalledWith(32, 40, false);
    expect(body.setOffset).toHaveBeenCalledWith(16, 12);
  });

  it('generates a deterministic lint-clean Daily Isotope via portraitRoomGenerator', async () => {
    clearDailyIsotopeCache();
    const level = await generateDailyIsotope('2026-04-15');
    expect(level.id).toBe('daily:2026-04-15');
    expect(level.platforms.length).toBeGreaterThan(0);
    const errors = lintLevelCraft(level).filter((v) => v.severity === 'error');
    expect(errors).toEqual([]);
  });
});
