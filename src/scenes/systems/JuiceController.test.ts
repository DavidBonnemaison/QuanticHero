import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import {
  JUICE_PRESETS,
  type JuiceCameraLike,
  JuiceController,
  type JuiceGraphicsLike,
  type JuiceSceneLike,
  MAX_HIT_STOP_MS,
  REDUCED_EFFECTS_MAX_HIT_STOP_MS
} from './JuiceController';

function createMockGraphics() {
  return {
    clear: vi.fn(),
    setDepth: vi.fn(),
    fillStyle: vi.fn(),
    fillRect: vi.fn(),
    lineStyle: vi.fn(),
    strokeCircle: vi.fn(),
    destroy: vi.fn()
  };
}

function createMockCamera() {
  return {
    shake: vi.fn(),
    flash: vi.fn(),
    midPoint: { x: 320, y: 240 }
  };
}

describe('JuiceController (Spec-03)', () => {
  let graphics: ReturnType<typeof createMockGraphics>;
  let camera: ReturnType<typeof createMockCamera>;
  let scene: JuiceSceneLike;
  let controller: JuiceController;

  beforeEach(() => {
    gameEvents.clear();
    useGameStore.setState({ reducedEffects: false });
    graphics = createMockGraphics();
    camera = createMockCamera();
    scene = {
      add: {
        graphics: vi.fn(() => graphics)
      },
      cameras: {
        main: camera
      }
    };
    controller = new JuiceController(scene, camera);
  });

  afterEach(() => {
    controller.destroy();
    gameEvents.clear();
    useGameStore.setState({ reducedEffects: false });
  });

  it('triggers bounded hit-stop, directional micro-shake, and burst particles on all Spec-03 events', () => {
    // 1. pauli:blast -> 40ms, 0.012/140ms, 14 shards + ring
    gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
    expect(controller.getHitStopRemainingMs()).toBe(JUICE_PRESETS['pauli:blast'].hitStopMs);
    expect(controller.isFrozen()).toBe(true);
    expect(camera.shake).toHaveBeenLastCalledWith(140, 0.012);
    expect(controller.getActiveParticleCount()).toBe(14);
    expect(controller.getActiveRingCount()).toBe(1);

    controller.reset();
    camera.shake.mockClear();

    // 2. tunnel:use -> 28ms, 0.006/80ms
    gameEvents.emit('tunnel:use', { remaining: 1 });
    expect(controller.getHitStopRemainingMs()).toBe(28);
    expect(camera.shake).toHaveBeenLastCalledWith(80, 0.006);
    expect(controller.getActiveParticleCount()).toBe(6);

    controller.reset();
    camera.shake.mockClear();

    // 3. hero:wormhole -> 25ms, 0.007/90ms
    gameEvents.emit('hero:wormhole', { wormholeId: 'w1', outX: 400, outY: 180, speed: 300 });
    expect(controller.getHitStopRemainingMs()).toBe(25);
    expect(camera.shake).toHaveBeenLastCalledWith(90, 0.007);
    expect(controller.getActiveRingCount()).toBe(1);

    controller.reset();
    camera.shake.mockClear();

    // 4. platform:shatter -> 35ms, 0.010/120ms, 10 debris
    gameEvents.emit('platform:shatter', { x: 200, y: 300 });
    expect(controller.getHitStopRemainingMs()).toBe(35);
    expect(camera.shake).toHaveBeenLastCalledWith(120, 0.01);
    expect(controller.getActiveParticleCount()).toBe(10);

    controller.reset();
    camera.shake.mockClear();

    // 5. liquid:bounce & plasma:bounce -> 25ms, 0.006/80ms, 8 droplets/sparks
    gameEvents.emit('liquid:bounce', { x: 100, y: 200 });
    expect(controller.getHitStopRemainingMs()).toBe(25);
    expect(camera.shake).toHaveBeenLastCalledWith(80, 0.006);
    expect(controller.getActiveParticleCount()).toBe(8);

    controller.reset();
    camera.shake.mockClear();

    gameEvents.emit('plasma:bounce', { x: 120, y: 210 });
    expect(controller.getHitStopRemainingMs()).toBe(25);
    expect(camera.shake).toHaveBeenLastCalledWith(80, 0.006);
    expect(controller.getActiveParticleCount()).toBe(8);

    controller.reset();
    camera.shake.mockClear();

    // 6. hero:death -> 45ms, 0.014/150ms
    gameEvents.emit('hero:death', { remaining: 0 });
    expect(controller.getHitStopRemainingMs()).toBe(45);
    expect(camera.shake).toHaveBeenLastCalledWith(150, 0.014);
    expect(camera.flash).toHaveBeenCalled();

    controller.reset();
    camera.shake.mockClear();

    // 7. bumper:hit -> 25ms, 0.007/80ms
    gameEvents.emit('bumper:hit', { x: 150, y: 250 });
    expect(controller.getHitStopRemainingMs()).toBe(25);
    expect(camera.shake).toHaveBeenLastCalledWith(80, 0.007);
    expect(controller.getActiveParticleCount()).toBe(8);
  });

  it('strictly clamps hit-stop to [0, 60] ms and freezes physics via update(deltaMs)', () => {
    controller.triggerHitStop(250);
    expect(controller.getHitStopRemainingMs()).toBe(MAX_HIT_STOP_MS);

    controller.triggerHitStop(-50);
    expect(controller.getHitStopRemainingMs()).toBe(MAX_HIT_STOP_MS);

    // Frame 1: 20ms -> still frozen (40ms remaining)
    expect(controller.update(20)).toBe(true);
    expect(controller.getHitStopRemainingMs()).toBe(40);

    // Frame 2: 25ms -> still frozen (15ms remaining)
    expect(controller.update(25)).toBe(true);
    expect(controller.getHitStopRemainingMs()).toBe(15);

    // Frame 3: 20ms -> frozen on this frame, finishes at 0
    expect(controller.update(20)).toBe(true);
    expect(controller.getHitStopRemainingMs()).toBe(0);

    // Frame 4: 16ms -> no longer frozen
    expect(controller.update(16)).toBe(false);
    expect(controller.isFrozen()).toBe(false);
  });

  it('immediately resets hit-stop to 0 on reset() and level:complete', () => {
    gameEvents.emit('hero:death', { remaining: 0 });
    expect(controller.getHitStopRemainingMs()).toBe(45);

    controller.reset();
    expect(controller.getHitStopRemainingMs()).toBe(0);
    expect(controller.isFrozen()).toBe(false);
    expect(controller.getActiveParticleCount()).toBe(0);
    expect(controller.update(16)).toBe(false);

    gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
    expect(controller.getHitStopRemainingMs()).toBe(40);
    gameEvents.emit('level:complete', { level: 1 });
    expect(controller.getHitStopRemainingMs()).toBe(0);
  });

  it('NEVER calls camera.shake and spawns 0 burst particles when reducedEffects === true', () => {
    useGameStore.setState({ reducedEffects: true });

    gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
    gameEvents.emit('tunnel:use', { remaining: 1 });
    gameEvents.emit('hero:wormhole', { wormholeId: 'w1', outX: 100, outY: 100, speed: 200 });
    gameEvents.emit('platform:shatter', { x: 50, y: 60 });
    gameEvents.emit('liquid:bounce', { x: 50, y: 60 });
    gameEvents.emit('plasma:bounce', { x: 50, y: 60 });
    gameEvents.emit('bumper:hit', { x: 50, y: 60 });
    gameEvents.emit('hero:death', { remaining: 0 });

    expect(camera.shake).not.toHaveBeenCalled();
    expect(camera.flash).not.toHaveBeenCalled();
    expect(controller.getActiveParticleCount()).toBe(0);
    expect(controller.getActiveRingCount()).toBe(0);
    expect(controller.getHitStopRemainingMs()).toBeLessThanOrEqual(REDUCED_EFFECTS_MAX_HIT_STOP_MS);
  });

  it('advances and cleans up burst particles during update() and unsubscribes on destroy()', () => {
    gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
    expect(controller.getActiveParticleCount()).toBe(14);
    expect(controller.getActiveRingCount()).toBe(1);

    controller.update(16);
    expect(graphics.clear).toHaveBeenCalled();
    expect(graphics.strokeCircle).toHaveBeenCalled();
    expect(graphics.fillRect).toHaveBeenCalled();

    // Advance past particle & ring lifetimes
    controller.update(400);
    expect(controller.getActiveParticleCount()).toBe(0);
    expect(controller.getActiveRingCount()).toBe(0);

    controller.destroy();
    expect(graphics.destroy).toHaveBeenCalledTimes(1);

    camera.shake.mockClear();
    gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
    expect(controller.getHitStopRemainingMs()).toBe(0);
    expect(camera.shake).not.toHaveBeenCalled();
  });

  it('is 100% safe when constructed without a scene or camera (headless)', () => {
    const headless = new JuiceController(null, null);
    expect(() => {
      gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
      expect(headless.getHitStopRemainingMs()).toBe(40);
      expect(headless.update(16)).toBe(true);
      headless.reset();
      headless.destroy();
    }).not.toThrow();
  });

  it('anchors bursts to real event coordinates and uses Maquette Épurée colors', () => {
    gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2, x: 111, y: 222 });
    controller.update(16);
    expect(graphics.strokeCircle).toHaveBeenCalledWith(111, 222, expect.any(Number));
    expect(graphics.lineStyle).toHaveBeenCalledWith(3, 0x7e4e88, expect.any(Number));
    expect(JUICE_PRESETS['tunnel:use'].color).toBe(0x52c4d6);
    expect(JUICE_PRESETS['hero:death'].color).toBe(0xc94b32);
    expect(JUICE_PRESETS['bumper:hit'].color).toBe(0xd9a13b);

    controller.reset();
    graphics.strokeCircle.mockClear();
    gameEvents.emit('hero:death', { remaining: 0, x: 55, y: 77 });
    controller.update(16);
    expect(graphics.strokeCircle).toHaveBeenCalledWith(55, 77, expect.any(Number));
    expect(camera.flash).toHaveBeenLastCalledWith(80, 201, 75, 50, false);
  });
});
