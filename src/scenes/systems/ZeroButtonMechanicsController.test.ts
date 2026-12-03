import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LevelData } from '../../types';
import type Hero from '../Hero';
import {
  type ZeroButtonMechanicsCallbacks,
  ZeroButtonMechanicsController,
  type ZeroButtonSceneLike
} from './ZeroButtonMechanicsController';

function makeMockGraphics() {
  return {
    setDepth: vi.fn().mockReturnThis(),
    clear: vi.fn().mockReturnThis(),
    fillStyle: vi.fn().mockReturnThis(),
    lineStyle: vi.fn().mockReturnThis(),
    fillRect: vi.fn().mockReturnThis(),
    strokeRect: vi.fn().mockReturnThis(),
    fillCircle: vi.fn().mockReturnThis(),
    strokeCircle: vi.fn().mockReturnThis(),
    beginPath: vi.fn().mockReturnThis(),
    moveTo: vi.fn().mockReturnThis(),
    lineTo: vi.fn().mockReturnThis(),
    strokePath: vi.fn().mockReturnThis(),
    destroy: vi.fn()
  };
}

function makeMockScene(): {
  scene: ZeroButtonSceneLike;
  graphics: ReturnType<typeof makeMockGraphics>;
} {
  const graphics = makeMockGraphics();
  const scene: ZeroButtonSceneLike = {
    add: {
      graphics: vi.fn(() => graphics)
    } as unknown as ZeroButtonSceneLike['add'],
    physics: {
      world: {
        gravity: { y: 700 }
      }
    } as unknown as ZeroButtonSceneLike['physics']
  };
  return { scene, graphics };
}

function makeMockHero(x: number, y: number, id = 1): Hero {
  const velocity = { x: 0, y: 0 };
  const hero = {
    id,
    x,
    y,
    active: true,
    enteredPortal: false,
    isFocused: true,
    upsideDown: 1,
    flipY: false,
    hasJumpedSinceGrounded: true,
    isDiving: true,
    body: { velocity },
    setVelocity: vi.fn((vx: number, vy: number) => {
      velocity.x = vx;
      velocity.y = vy;
    }),
    setFlipY: vi.fn((flip: boolean) => {
      hero.flipY = flip;
    }),
    setGravityInverted: vi.fn((inv: boolean) => {
      hero.upsideDown = inv ? -1 : 1;
      hero.flipY = inv;
    }),
    isPhaseDashInvulnerable: vi.fn(() => false)
  };
  return hero as unknown as Hero;
}

function makeBaseLevel(overrides: Partial<LevelData> = {}): LevelData {
  return {
    id: '42',
    symbol: 'Mo',
    atom: 'Molybdenum',
    width: 480,
    height: 854,
    hue: '#070737',
    antiHue: '#00e5ff',
    player: { position: { x: 100, y: 700 } },
    door: { x: 380, y: 120 },
    platforms: [],
    spikes: [],
    particles: [],
    ...overrides
  };
}

describe('ZeroButtonMechanicsController', () => {
  let controller: ZeroButtonMechanicsController;
  let graphics: ReturnType<typeof makeMockGraphics>;
  let callbacks: ZeroButtonMechanicsCallbacks;

  beforeEach(() => {
    const mock = makeMockScene();
    graphics = mock.graphics;
    controller = new ZeroButtonMechanicsController(mock.scene);
    callbacks = {
      onKillHero: vi.fn(),
      onBumperHit: vi.fn(),
      onLaserTelegraphTick: vi.fn()
    };
  });

  it('triggers telegraph tick once on transition and kills hero only while rhythm laser is active', () => {
    const level = makeBaseLevel({
      rhythmLasers: [
        {
          id: 'rl-1',
          x: 80,
          y: 200,
          width: 200,
          height: 12,
          periodBeats: 2,
          activeBeats: [1]
        }
      ]
    });
    controller.setup(level);
    const hero = makeMockHero(150, 206);

    // Off at 100ms (120 BPM => 500ms/beat)
    controller.update(16, 100, 120, [hero], callbacks);
    expect(callbacks.onKillHero).not.toHaveBeenCalled();
    expect(callbacks.onLaserTelegraphTick).not.toHaveBeenCalled();

    // Telegraph at 300ms (within 250ms of beat 1 at 500ms) -> tick fires once
    controller.update(16, 300, 120, [hero], callbacks);
    controller.update(16, 350, 120, [hero], callbacks);
    expect(callbacks.onKillHero).not.toHaveBeenCalled();
    expect(callbacks.onLaserTelegraphTick).toHaveBeenCalledTimes(1);

    // Active at 520ms -> hero inside beam is killed
    controller.update(16, 520, 120, [hero], callbacks);
    expect(callbacks.onKillHero).toHaveBeenCalledTimes(1);
    expect(callbacks.onKillHero).toHaveBeenCalledWith(hero);
  });

  it('applies radial acceleration from gravity wells to hero velocity', () => {
    const level = makeBaseLevel({
      gravityWells: [{ x: 200, y: 200, radius: 120, strength: 600, polarity: 'attract' }]
    });
    controller.setup(level);
    const hero = makeMockHero(140, 200); // d = 60, falloff = 0.5, ax = +300 px/s²

    controller.update(100, 100, 120, [hero], callbacks);
    // dvx = 300 * 0.1 = 30
    expect(hero.setVelocity).toHaveBeenCalledWith(30, 0);
  });

  it('inverts hero gravity inside a LocalGravityZone and restores it immediately on exit', () => {
    const level = makeBaseLevel({
      localGravityZones: [
        { x: 100, y: 100, width: 150, height: 150, gravitySign: -1, gravityScale: 1 }
      ]
    });
    controller.setup(level);
    const hero = makeMockHero(150, 150);

    // Enter zone -> inverted
    controller.update(16, 100, 120, [hero], callbacks);
    expect(hero.upsideDown).toBe(-1);
    expect(hero.flipY).toBe(true);

    // Leave zone -> immediately restored to normal gravity
    hero.x = 320;
    controller.update(16, 116, 120, [hero], callbacks);
    expect(hero.upsideDown).toBe(1);
    expect(hero.flipY).toBe(false);
  });

  it('trails hero path with Cosmic Clone, kills on contact, and clears cleanly on reset()', () => {
    const level = makeBaseLevel({
      cosmicClone: { delayMs: 1000 }
    });
    controller.setup(level);
    const hero = makeMockHero(100, 400);

    // Record hero moving away then returning to spawn
    controller.update(16, 0, 120, [hero], callbacks);
    expect(controller.getCosmicClonePosition().active).toBe(false);

    hero.x = 250;
    controller.update(16, 500, 120, [hero], callbacks);
    expect(controller.getCosmicClonePosition().active).toBe(false);

    // At t = 1000ms, clone spawns at (100, 400) while hero is at (250, 400) -> no kill
    controller.update(16, 1000, 120, [hero], callbacks);
    const clonePos = controller.getCosmicClonePosition();
    expect(clonePos.active).toBe(true);
    expect(clonePos.x).toBeCloseTo(100, 5);
    expect(clonePos.y).toBeCloseTo(400, 5);
    expect(callbacks.onKillHero).not.toHaveBeenCalled();

    // Hero backtracks onto clone position -> killed
    hero.x = 105;
    controller.update(16, 1016, 120, [hero], callbacks);
    expect(callbacks.onKillHero).toHaveBeenCalledTimes(1);

    // Reset (e.g. quickRespawn) clears ring-buffer and deactivates clone
    controller.reset();
    expect(controller.getCloneHistoryLength()).toBe(0);
    expect(controller.getCosmicClonePosition().active).toBe(false);
  });

  it('launches hero on DirectionalBumper contact with 140ms cooldown and re-arms air jump', () => {
    const level = makeBaseLevel({
      directionalBumpers: [{ x: 200, y: 300, radius: 22, angleDeg: -45, speed: 620 }]
    });
    controller.setup(level);
    const hero = makeMockHero(205, 300);
    hero.hasJumpedSinceGrounded = true;
    hero.isDiving = true;

    // First hit at t = 100ms
    controller.update(16, 100, 120, [hero], callbacks);
    expect(callbacks.onBumperHit).toHaveBeenCalledTimes(1);
    expect(hero.hasJumpedSinceGrounded).toBe(false);
    expect(hero.isDiving).toBe(false);

    // Within 140ms cooldown (t = 200ms) -> ignored
    controller.update(16, 200, 120, [hero], callbacks);
    expect(callbacks.onBumperHit).toHaveBeenCalledTimes(1);

    // After 140ms cooldown (t = 245ms) -> triggers again
    controller.update(16, 245, 120, [hero], callbacks);
    expect(callbacks.onBumperHit).toHaveBeenCalledTimes(2);
  });

  it('cleans up graphics on destroy()', () => {
    controller.setup(makeBaseLevel({ cosmicClone: { delayMs: 1500 } }));
    controller.destroy();
    expect(graphics.destroy).toHaveBeenCalledTimes(1);
    expect(controller.hasAnyMechanic()).toBe(false);
  });
});
