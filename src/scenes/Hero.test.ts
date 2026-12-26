import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PHYSICS } from '../physics/constants';

vi.mock('phaser', () => {
  class MockSprite {
    public scene: any;
    public x: number;
    public y: number;
    public texture: string;
    public flipX = false;
    public flipY = false;
    public tint = 0;
    public alpha = 1;
    public scaleX = 1;
    public scaleY = 1;
    public body: any;
    public anims: any;

    constructor(scene: any, x: number, y: number, texture: string) {
      this.scene = scene;
      this.x = x;
      this.y = y;
      this.texture = texture;
      this.body = {
        touching: { down: false, up: false, left: false, right: false },
        blocked: { down: false, up: false, left: false, right: false },
        velocity: { x: 0, y: 0 }
      };
      this.anims = {
        currentAnim: { key: 'idle' }
      };
    }

    setScale(sx: number, sy?: number) {
      this.scaleX = sx;
      this.scaleY = sy ?? sx;
      return this;
    }

    setBounce() {
      return this;
    }
    setBounceY() {
      return this;
    }
    setCollideWorldBounds() {
      return this;
    }
    play(anim: string) {
      this.anims.currentAnim = { key: anim };
      return this;
    }
    setInteractive() {
      return this;
    }
    on() {
      return this;
    }
    setTexture(t: string) {
      this.texture = t;
      return this;
    }
    setFlipX(f: boolean) {
      this.flipX = f;
      return this;
    }
    setFlipY(f: boolean) {
      this.flipY = f;
      return this;
    }
    setTint(t: number) {
      this.tint = t;
      return this;
    }
    clearTint() {
      this.tint = 0;
      return this;
    }
    setAlpha(a: number) {
      this.alpha = a;
      return this;
    }
    setVelocityX(vx: number) {
      this.body.velocity.x = vx;
      return this;
    }
    setVelocityY(vy: number) {
      this.body.velocity.y = vy;
      return this;
    }
    setVelocity(vx: number, vy: number) {
      this.body.velocity.x = vx;
      this.body.velocity.y = vy;
      return this;
    }
  }

  return {
    default: {
      Physics: {
        Arcade: {
          Sprite: MockSprite
        }
      }
    }
  };
});

import Hero from './Hero';

describe('Hero Quantum Entanglement Mechanics', () => {
  let mockScene: any;

  beforeEach(() => {
    mockScene = {
      add: { existing: vi.fn() },
      physics: { add: { existing: vi.fn() } },
      events: { emit: vi.fn() }
    };
  });

  it('configures Alpha as default entangled hero without tint', () => {
    const alpha = new Hero(mockScene, 100, 200, true);
    alpha.setEntangled(false, 'mirror_x');

    expect(alpha.isEntangled).toBe(true);
    expect(alpha.isBeta).toBe(false);
    expect(alpha.entanglementMode).toBe('mirror_x');
    expect(alpha.tint).toBe(0);
    expect(alpha.upsideDown).toBe(1);
  });

  it('configures Beta with magenta tint and proper gravity inversion', () => {
    const beta = new Hero(mockScene, 300, 200, true);
    beta.setEntangled(true, 'inverted_gravity');

    expect(beta.isEntangled).toBe(true);
    expect(beta.isBeta).toBe(true);
    expect(beta.entanglementMode).toBe('inverted_gravity');
    expect(beta.tint).toBe(0xec4899);
    expect(beta.upsideDown).toBe(-1);
    expect(beta.flipY).toBe(true);
  });

  it('mirrors horizontal movement for Beta in mirror_x mode', () => {
    const beta = new Hero(mockScene, 300, 200, true);
    beta.setEntangled(true, 'mirror_x');

    // Player presses RIGHT
    beta.updateControl({ right: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });

    // Beta must move LEFT (-vx) and flipX must be true
    expect(beta.body.velocity.x).toBe(-350);
    expect(beta.flipX).toBe(true);

    // Player presses LEFT
    beta.updateControl({ left: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });

    // Beta must move RIGHT (+vx) and flipX must be false
    expect(beta.body.velocity.x).toBe(350);
    expect(beta.flipX).toBe(false);
  });

  it('keeps horizontal direction synchronized for Beta in inverted_gravity mode', () => {
    const beta = new Hero(mockScene, 300, 200, true);
    beta.setEntangled(true, 'inverted_gravity');

    // Player presses RIGHT
    beta.updateControl({ right: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });

    // In pure inverted gravity, horizontal direction is identical to normal hero
    expect(beta.body.velocity.x).toBe(350);
    expect(beta.flipX).toBe(false);
  });

  it('handles inverted ceiling jump for inverted_gravity Beta', () => {
    const beta = new Hero(mockScene, 300, 200, true);
    beta.setEntangled(true, 'inverted_gravity');

    // Resting on ceiling: touching.up is true
    beta.body.touching.up = true;

    // Player presses Jump
    beta.updateControl({ up: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });

    // Since upsideDown is -1, -450 * (-1) = +450 (jumps downwards towards ground)
    expect(beta.body.velocity.y).toBe(450);
  });

  it('freezes hero velocity when enteredPortal is true', () => {
    const hero = new Hero(mockScene, 100, 200, true);
    hero.setEntangled(false, 'mirror_x');
    hero.enteredPortal = true;

    hero.updateControl({ right: { isDown: true }, up: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });

    expect(hero.body.velocity.x).toBe(0);
    expect(hero.body.velocity.y).toBe(0);
  });

  it('handles quantum tunneling charges and alpha pulsing', () => {
    const hero = new Hero(mockScene, 100, 200, true);
    expect(hero.tunnelCharges).toBe(0);

    hero.tunnelCharges = 2;
    hero.updateControl(null, null, { left: false, right: false, jump: false });

    // With tunnelCharges, alpha should have pulsed into translucent range [0.25, 0.75]
    expect(hero.alpha).toBeLessThan(1.0);
    expect(hero.alpha).toBeGreaterThanOrEqual(0.25);

    // Charge decrement
    hero.tunnelCharges -= 1;
    expect(hero.tunnelCharges).toBe(1);

    hero.tunnelCharges -= 1;
    expect(hero.tunnelCharges).toBe(0);
  });

  it('triggers wall bounce recoil when hitting left or right boundaries', () => {
    const hero = new Hero(mockScene, 100, 200, true);
    hero.bounceOffLeftWall();
    expect(hero.recoilVx).toBe(300);
    expect(hero.recoilTimer).toBe(220);

    const hero2 = new Hero(mockScene, 100, 200, true);
    hero2.bounceOffRightWall();
    expect(hero2.recoilVx).toBe(-300);
    expect(hero2.recoilTimer).toBe(220);
  });

  it('stops horizontal velocity at world boundaries when grounded without involuntary recoil or jump', () => {
    const hero = new Hero(mockScene, 10, 400, true);
    hero.body.touching.down = true;
    hero.body.velocity.x = -350;
    hero.bounceOffLeftWall();
    expect(hero.recoilTimer).toBe(0);
    expect(hero.recoilVx).toBe(0);
    expect(hero.body.velocity.x).toBe(0);
    expect(hero.body.velocity.y).toBe(0);

    const heroRight = new Hero(mockScene, 790, 400, true);
    heroRight.body.blocked.down = true;
    heroRight.body.velocity.x = 350;
    heroRight.bounceOffRightWall();
    expect(heroRight.recoilTimer).toBe(0);
    expect(heroRight.recoilVx).toBe(0);
    expect(heroRight.body.velocity.x).toBe(0);
    expect(heroRight.body.velocity.y).toBe(0);
  });

  it('prevents sliding on cryo platforms when standing on a pressure plate', () => {
    const hero = new Hero(mockScene, 200, 400, true);
    hero.body.touching.down = true;
    hero.body.velocity.x = 300;
    hero.onCryo = true;
    hero.onPressurePlate = true;

    hero.updateControl(null, null, { left: false, right: false, jump: false });
    expect(hero.body.velocity.x).toBe(0);
  });

  it('plunges into liquid when pressing down/dive while standing on a liquid surface', () => {
    const hero = new Hero(mockScene, 200, 400, true);
    hero.body.touching.down = true;
    hero.onLiquidSurface = true;

    hero.updateControl({ down: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });
    expect(hero.inLiquid).toBe(true);
    expect(hero.body.velocity.y).toBeGreaterThanOrEqual(320);
  });

  it('does not turn Down held during plunge into an air-dive that cancels buoyancy', () => {
    const hero = new Hero(mockScene, 200, 400, true);
    hero.body.touching.down = false;
    hero.inLiquid = true;
    hero.body.velocity.y = 100;

    hero.updateControl({ down: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });
    expect(hero.body.velocity.y).toBeLessThan(720);
  });

  it('keeps the dolphin leap intact (no air-dive, no jump-cut) until its apex', () => {
    const hero = new Hero(mockScene, 200, 400, true);
    hero.body.touching.down = false;
    hero.dolphinLeap = true;
    hero.body.velocity.y = -660;

    hero.updateControl({ down: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });
    expect(hero.body.velocity.y).toBeLessThanOrEqual(-600);
    expect(hero.dolphinLeap).toBe(true);
  });

  it('applies coherenceSpeedMultiplier (Flow Momentum Boost) to horizontal speed', () => {
    const hero = new Hero(mockScene, 200, 400, true);
    hero.body.touching.down = true;
    hero.coherenceSpeedMultiplier = 1.15;

    hero.updateControl({ right: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });
    expect(hero.body.velocity.x).toBeCloseTo(350 * 1.15, 2);
  });

  it('triggers calibrated micro screen-shake on neon wall bounce when FX:HI and suppresses when FX:LO', async () => {
    const { useGameStore } = await import('../store');
    const shake = vi.fn();
    const sceneWithCam = {
      ...mockScene,
      cameras: { main: { shake } }
    } as any;

    useGameStore.setState({ reducedEffects: false });
    const heroHi = new Hero(sceneWithCam, 100, 200, true);
    heroHi.bounceOffLeftWall(true);
    expect(shake).toHaveBeenCalledTimes(1);
    expect(shake).toHaveBeenCalledWith(75, 0.004);

    useGameStore.setState({ reducedEffects: true });
    const heroLo = new Hero(sceneWithCam, 100, 200, true);
    heroLo.bounceOffRightWall(true);
    expect(shake).toHaveBeenCalledTimes(1);
    useGameStore.setState({ reducedEffects: false });
  });

  it('keeps sprite scaleX/scaleY invariant across jump, downward dive, and high-impact landing constant-volume squash-stretch', () => {
    const circleSpy = vi.fn();
    const rectSpy = vi.fn((x: number, y: number) => ({
      x,
      y,
      setDepth: vi.fn(),
      setAngle: vi.fn(),
      destroy: vi.fn()
    }));
    const sceneWithChips = {
      ...mockScene,
      add: {
        ...mockScene.add,
        rectangle: rectSpy,
        circle: circleSpy
      },
      tweens: { add: vi.fn() }
    };
    const hero = new Hero(sceneWithChips, 200, 200, true);
    hero.body.touching.down = true;

    // 1. Jump -> constant-volume stretch (1.24 / 0.8065 === 1.0)
    hero.updateControl({ up: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });
    expect(hero.scaleX).toBe(1);
    expect(hero.scaleY).toBe(1);
    expect(hero.squashNormal).toBeCloseTo(1.24, 2);
    expect(hero.squashTangent).toBeCloseTo(1 / 1.24, 4);
    expect(hero.squashNormal * hero.squashTangent).toBeCloseTo(1, 6);
    expect(hero.visualScaleX).toBeCloseTo(1 / 1.24, 2);
    expect(hero.visualScaleY).toBeCloseTo(1.24, 2);

    // 2. Mid-air downward dive + airborne tick to capture lastAirborneVy
    hero.body.touching.down = false;
    hero.updateControl({ down: { isDown: true } } as any, null, {
      left: false,
      right: false,
      jump: false
    });
    expect(hero.isDiving).toBe(true);
    expect(hero.body.velocity.y).toBe(720);

    hero.updateControl(null, null, { left: false, right: false, jump: false }, 16);
    expect(hero.lastAirborneVy).toBe(720);

    // 3. Impact landing after downward dash: constant-volume floor squash in [0.68, 0.75], physics scale stays 1
    hero.body.touching.down = true;
    hero.updateControl(null, null, { left: false, right: false, jump: false }, 16);
    expect(hero.isDiving).toBe(false);
    expect(hero.scaleX).toBe(1);
    expect(hero.scaleY).toBe(1);
    expect(hero.squashNormal).toBeGreaterThanOrEqual(0.68);
    expect(hero.squashNormal).toBeLessThanOrEqual(0.75);
    expect(hero.squashNormal * hero.squashTangent).toBeCloseTo(1, 6);
    expect(hero.visualScaleX).toBeCloseTo(hero.squashTangent, 4);
    expect(hero.visualScaleY).toBeCloseTo(hero.squashNormal, 4);
    expect(hero.impactSquintRemainingMs).toBeGreaterThanOrEqual(90);
    expect(hero.impactSquintRemainingMs).toBeLessThanOrEqual(120);
    // Impact shards use matte rectangles (zero glowing circles), scaled by impact strength (4..7)
    expect(rectSpy.mock.calls.length).toBeGreaterThanOrEqual(4);
    expect(rectSpy.mock.calls.length).toBeLessThanOrEqual(7);
    expect(circleSpy).not.toHaveBeenCalled();
  });

  it('recovers elastic squash via damped spring within 120-160 ms, applies wall-slide 0.88 flatten, and preserves 32x40 hitbox', () => {
    const hero = new Hero(mockScene, 200, 200, true);
    hero.body.touching.down = true;

    hero.triggerImpactSquash(0, -1, 700);
    expect(hero.squashNormal).toBeGreaterThanOrEqual(0.68);
    expect(hero.squashNormal * hero.squashTangent).toBeCloseTo(1, 6);

    // Simulate 160 ms in 16 ms frames
    for (let i = 0; i < 10; i++) {
      hero.updateControl(null, null, { left: false, right: false, jump: false }, 16);
      expect(hero.squashNormal * hero.squashTangent).toBeCloseTo(1, 6);
    }
    expect(Math.abs(hero.squashNormal - 1)).toBeLessThan(0.08);
    expect(hero.impactSquintRemainingMs).toBe(0);

    // Wall-slide flatten (0.88 / (1 / 0.88)) anchored to right wall
    hero.body.touching.down = false;
    hero.body.blocked.right = true;
    hero.body.velocity.y = 140;
    hero.updateControl(null, null, { left: false, right: true, jump: false }, 16);
    expect(hero.wallSlideDir).toBe(1);
    expect(hero.squashNormal).toBeCloseTo(0.88, 2);
    expect(hero.squashNormal * hero.squashTangent).toBeCloseTo(1, 6);

    // Immutable Arcade Physics hitbox constants (32x40)
    expect(PHYSICS.HERO_HITBOX_HALF_W).toBe(16);
    expect(PHYSICS.HERO_HITBOX_HALF_H).toBe(20);
  });
});
