import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getElementAtmospherePalette } from '../../data/spectroscopy';
import { MobileTouchController } from '../../input/MobileTouchController';
import { SessionSwarmBuffer } from '../../services/GhostManager';
import { GhostRecorder } from '../../tools/GhostRecorder';
import type { LevelData } from '../../types';

vi.mock('phaser', () => {
  class MockSprite {
    public scene: unknown;
    public x: number;
    public y: number;
    public active = true;
    public visible = true;
    public alpha = 1;
    public depth = 0;
    public flipX = false;
    public flipY = false;
    public scaleX = 1;
    public scaleY = 1;
    public body: Record<string, unknown> | null = null;
    public anims = { currentAnim: { key: 'idle' } };
    constructor(scene: unknown, x = 0, y = 0) {
      this.scene = scene;
      this.x = x;
      this.y = y;
    }
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    }
    setVelocity(vx = 0, vy = 0) {
      const vel = (this.body as { velocity?: { x: number; y: number } } | null)?.velocity;
      if (vel) {
        vel.x = vx;
        vel.y = vy;
      }
      return this;
    }
    setVelocityX(vx = 0) {
      const vel = (this.body as { velocity?: { x: number; y: number } } | null)?.velocity;
      if (vel) vel.x = vx;
      return this;
    }
    setVelocityY(vy = 0) {
      const vel = (this.body as { velocity?: { x: number; y: number } } | null)?.velocity;
      if (vel) vel.y = vy;
      return this;
    }
    setBounce() {
      return this;
    }
    setCollideWorldBounds() {
      return this;
    }
    setAlpha(a: number) {
      this.alpha = a;
      return this;
    }
    setTint() {
      return this;
    }
    clearTint() {
      return this;
    }
    setDepth(d: number) {
      this.depth = d;
      return this;
    }
    setScale(sx: number, sy?: number) {
      this.scaleX = sx;
      this.scaleY = sy ?? sx;
      return this;
    }
    setVisible(v: boolean) {
      this.visible = v;
      return this;
    }
    setFlipX(v: boolean) {
      this.flipX = v;
      return this;
    }
    setFlipY(v: boolean) {
      this.flipY = v;
      return this;
    }
    setInteractive() {
      return this;
    }
    on() {
      return this;
    }
    play() {
      return this;
    }
    destroy() {
      this.active = false;
    }
  }
  const Display = {
    Color: {
      HexStringToColor: vi.fn((hex: string) => ({
        color: Number.parseInt(hex.replace('#', ''), 16) || 0x00e5ff
      }))
    }
  };
  const MathMock = {
    Between: vi.fn((min: number, max: number) => Math.floor((min + max) / 2)),
    FloatBetween: vi.fn((min: number, max: number) => (min + max) / 2),
    Clamp: vi.fn((v: number, min: number, max: number) => Math.max(min, Math.min(max, v)))
  };
  const BlendModes = { ADD: 1, NORMAL: 0 };
  const Physics = { Arcade: { Sprite: MockSprite } };
  const GameObjects = { Sprite: MockSprite };
  return {
    default: { Display, Math: MathMock, BlendModes, Physics, GameObjects },
    Display,
    Math: MathMock,
    BlendModes,
    Physics,
    GameObjects
  };
});

import { LevelBuilder } from './LevelBuilder';
import type { GameSceneContext } from './types';

function makeMockObj(x = 0, y = 0) {
  const data = new Map<string, unknown>();
  return {
    x,
    y,
    active: true,
    visible: true,
    alpha: 1,
    depth: 0,
    body: {
      setImmovable: vi.fn(),
      setAllowGravity: vi.fn(),
      checkCollision: { none: false },
      enable: true
    },
    setData: vi.fn((k: string, v: unknown) => data.set(k, v)),
    getData: vi.fn((k: string) => data.get(k)),
    setVisible: vi.fn(),
    setStrokeStyle: vi.fn(),
    setDepth: vi.fn(function (this: { depth: number }, d: number) {
      this.depth = d;
      return this;
    }),
    setAlpha: vi.fn(function (this: { alpha: number }, a: number) {
      this.alpha = a;
      return this;
    }),
    setOrigin: vi.fn(),
    setScrollFactor: vi.fn(),
    setScale: vi.fn(),
    setTint: vi.fn(),
    setFlipY: vi.fn(),
    play: vi.fn(),
    destroy: vi.fn()
  };
}

function makeMockGroup() {
  const children: unknown[] = [];
  return {
    add: vi.fn((obj: unknown) => children.push(obj)),
    clear: vi.fn(() => {
      children.length = 0;
    }),
    getChildren: () => children
  };
}

function makeContext(levelData: LevelData): GameSceneContext {
  return {
    levelData,
    heroes: [],
    gatesMap: new Map(),
    pressurePlatesList: [],
    movingPlatforms: [],
    molecules: [],
    phasePlatforms: [],
    decayPlatforms: [],
    crackedPlatforms: [],
    ephemeralPlatforms: [],
    liquidPlatforms: [],
    gasPlatforms: [],
    broglieCrystals: [],
    screenWrapGhosts: [],
    muralObjects: [],
    discoveryBoxObjects: [],
    edgePips: [],
    deathEchoes: [],
    swarmGhosts: [],
    ghostFrames: [],
    ghostRecorder: new GhostRecorder(),
    swarmBuffer: new SessionSwarmBuffer(),
    touchController: new MobileTouchController(),
    cameras: {
      main: {
        width: 800,
        height: 600,
        setBounds: vi.fn(),
        setBackgroundColor: vi.fn(),
        setZoom: vi.fn(),
        followOffset: { set: vi.fn() }
      }
    },
    physics: {
      world: {
        gravity: { y: 0 },
        timeScale: 1,
        setBounds: vi.fn(),
        setBoundsCollision: vi.fn(),
        colliders: { destroy: vi.fn() }
      },
      add: {
        staticGroup: vi.fn(() => makeMockGroup()),
        group: vi.fn(() => makeMockGroup()),
        existing: vi.fn((obj: Record<string, unknown>) => {
          if (!obj.body) {
            obj.body = {
              setImmovable: vi.fn(),
              setAllowGravity: vi.fn(),
              setGravityY: vi.fn(),
              setBounce: vi.fn(),
              setCollideWorldBounds: vi.fn(),
              setSize: vi.fn(),
              setOffset: vi.fn(),
              setVelocity: vi.fn(),
              velocity: { x: 0, y: 0 },
              touching: { down: false, up: false },
              blocked: { down: false, up: false },
              checkCollision: { none: false },
              enable: true
            };
          }
        }),
        sprite: vi.fn((x: number, y: number) => makeMockObj(x, y)),
        collider: vi.fn(),
        overlap: vi.fn()
      }
    },
    add: {
      existing: vi.fn(),
      rectangle: vi.fn((x: number, y: number) => makeMockObj(x, y)),
      graphics: vi.fn(() => {
        const g = {
          depth: 0,
          setDepth: vi.fn(function (this: { depth: number }, d: number) {
            this.depth = d;
            return this;
          }),
          setAlpha: vi.fn().mockReturnThis(),
          setBlendMode: vi.fn().mockReturnThis(),
          setScrollFactor: vi.fn().mockReturnThis(),
          clear: vi.fn().mockReturnThis(),
          fillStyle: vi.fn().mockReturnThis(),
          lineStyle: vi.fn().mockReturnThis(),
          fillRect: vi.fn().mockReturnThis(),
          strokeRect: vi.fn().mockReturnThis(),
          fillCircle: vi.fn().mockReturnThis(),
          strokeCircle: vi.fn().mockReturnThis(),
          fillTriangle: vi.fn().mockReturnThis(),
          strokeTriangle: vi.fn().mockReturnThis(),
          strokeRoundedRect: vi.fn().mockReturnThis(),
          lineBetween: vi.fn().mockReturnThis(),
          beginPath: vi.fn().mockReturnThis(),
          moveTo: vi.fn().mockReturnThis(),
          lineTo: vi.fn().mockReturnThis(),
          strokePath: vi.fn().mockReturnThis(),
          fillPath: vi.fn().mockReturnThis(),
          closePath: vi.fn().mockReturnThis(),
          arc: vi.fn().mockReturnThis(),
          destroy: vi.fn()
        };
        return g;
      }),
      text: vi.fn((x: number, y: number) => makeMockObj(x, y)),
      circle: vi.fn((x: number, y: number) => makeMockObj(x, y))
    },
    anims: { exists: vi.fn(() => false) },
    events: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
    time: { now: 0, delayedCall: vi.fn() },
    tweens: { add: vi.fn(), killAll: vi.fn() },
    applyPhase: vi.fn(),
    setupInitialCameraFraming: vi.fn(),
    initGhostForLevel: vi.fn(),
    createHUD: vi.fn(),
    showLevelTitle: vi.fn(),
    destroySwarmGhosts: vi.fn(),
    drawTetherPylons: vi.fn(),
    triggerSupernovaShockwave: vi.fn(),
    renderOganessonConstellation: vi.fn()
  } as unknown as GameSceneContext;
}

describe('LevelBuilder', () => {
  const baseLevel: LevelData = {
    id: '4',
    atom: 'Beryllium',
    symbol: 'Be',
    width: 1000,
    height: 600,
    hue: '#070737',
    antiHue: '#00e5ff',
    player: { position: { x: 100, y: 400 } },
    door: { x: 900, y: 400 },
    platforms: [
      { x: 0, y: 500, width: 1000, height: 20 },
      { x: 200, y: 400, width: 100, height: 20, phase: 'cyan' },
      { x: 350, y: 360, width: 100, height: 20, decayMs: 500 },
      { x: 500, y: 320, width: 100, height: 20, cracked: true },
      { x: 620, y: 280, width: 80, height: 20, ephemeral: true },
      { x: 720, y: 320, width: 80, height: 20, movesTo: { x: 820 } }
    ],
    spikes: [{ x: 300, y: 480, width: 40, height: 20 }],
    particles: [{ x: 250, y: 440, type: 'speed' }],
    gates: [{ id: 'g1', x: 780, y: 400, width: 20, height: 100 }],
    pressurePlates: [{ id: 'p1', x: 150, y: 494, width: 40, height: 6, targetGateId: 'g1' }],
    discoveryBox: {
      enabled: true,
      mechanic: 'phase',
      hintSteps: ['JUMP', 'SHIFT']
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds Z0 backdrop, Z4 frame, all platform variants, gates, pressure plates, and spawns hero without mural/DiscoveryBox clutter', () => {
    const ctx = makeContext(baseLevel);
    const builder = new LevelBuilder(ctx);

    builder.buildLevel();

    expect(ctx.cameras.main.setBackgroundColor).toHaveBeenCalledWith(
      getElementAtmospherePalette(4).z0Hex
    );
    expect(ctx.arenaBackdrop).not.toBeNull();
    expect(ctx.ambientMotionLayer).not.toBeNull();
    expect(ctx.viewportFrameGraphics).not.toBeNull();
    expect(ctx.viewportFrameGraphics?.setDepth).toHaveBeenCalledWith(90);
    expect(ctx.hasPhasePlatforms).toBe(true);
    expect(ctx.phasePlatforms).toHaveLength(1);
    expect(ctx.decayPlatforms).toHaveLength(1);
    expect(ctx.crackedPlatforms).toHaveLength(1);
    expect(ctx.ephemeralPlatforms).toHaveLength(1);
    expect(ctx.movingPlatforms).toHaveLength(1);
    expect(ctx.gatesMap.has('g1')).toBe(true);
    expect(ctx.pressurePlatesList).toHaveLength(1);
    expect(ctx.muralObjects).toHaveLength(0);
    expect(ctx.molecules).toHaveLength(0);
    expect(ctx.discoveryBoxObjects).toHaveLength(0);
    expect(ctx.heroes).toHaveLength(1);
    expect(ctx.setupInitialCameraFraming).toHaveBeenCalledTimes(1);
    expect(ctx.createHUD).toHaveBeenCalledTimes(1);
  });

  it('clearLevelObjects resets collections and destroys created objects including Maquette layers', () => {
    const ctx = makeContext(baseLevel);
    const builder = new LevelBuilder(ctx);
    builder.buildLevel();

    builder.clearLevelObjects();

    expect(ctx.heroes).toHaveLength(0);
    expect(ctx.gatesMap.size).toBe(0);
    expect(ctx.pressurePlatesList).toHaveLength(0);
    expect(ctx.movingPlatforms).toHaveLength(0);
    expect(ctx.phasePlatforms).toHaveLength(0);
    expect(ctx.decayPlatforms).toHaveLength(0);
    expect(ctx.discoveryBoxObjects).toHaveLength(0);
    expect(ctx.muralObjects).toHaveLength(0);
    expect(ctx.arenaBackdrop).toBeNull();
    expect(ctx.viewportFrameGraphics).toBeNull();
    expect(ctx.worldPlatformsZ2Graphics).toBeNull();
    expect(ctx.worldPlatformsZ3Graphics).toBeNull();
    expect(ctx.ambientMotionLayer).toBeNull();
    expect(ctx.bohrBackground).toBeNull();
    expect(ctx.destroySwarmGhosts).toHaveBeenCalledTimes(1);
  });

  it('omits DiscoveryBox banners in hudContainer while still destroying active toast overlays on clearLevelObjects', async () => {
    const { showRetroToast } = await import('./HudOverlayRenderer');
    const ctx = makeContext(baseLevel);
    const hudAdd = vi.fn();
    ctx.createHUD = vi.fn(() => {
      ctx.hudContainer = {
        add: hudAdd,
        destroy: vi.fn()
      } as unknown as GameSceneContext['hudContainer'];
    });
    const builder = new LevelBuilder(ctx);
    builder.buildLevel();

    expect(ctx.discoveryBoxObjects).toHaveLength(0);
    expect(hudAdd).not.toHaveBeenCalled();

    (ctx.add.text as ReturnType<typeof vi.fn>).mockClear();
    (ctx.add.rectangle as ReturnType<typeof vi.fn>).mockClear();
    showRetroToast(ctx, 'TUNNELING ! (0 LEFT)');
    const toastObj = (ctx.add.text as ReturnType<typeof vi.fn>).mock.results[0]?.value;
    const pillObj = (ctx.add.rectangle as ReturnType<typeof vi.fn>).mock.results[0]?.value;

    builder.clearLevelObjects();
    expect(toastObj.destroy).toHaveBeenCalled();
    expect(pillObj.destroy).toHaveBeenCalled();
  });

  it('resolves architectural wall-kick faces and identifies orphan spikes needing neutral plinths', async () => {
    const { isSpikeSupportedByPlatform, resolveWallKickSides } = await import('./PlatformFactory');

    const platforms = [
      { x: 0, y: 640, width: 600, height: 26 },
      { x: 6, y: 380, width: 24, height: 286, kind: 'wall' as const },
      { x: 188, y: 865, width: 22, height: 380, kind: 'wall' as const },
      { x: 2115, y: 180, width: 24, height: 266, kind: 'wall' as const }
    ];

    expect(resolveWallKickSides(platforms[1], platforms, 2180)).toBe('right');
    expect(resolveWallKickSides(platforms[2], platforms, 600)).toBe('both');
    expect(resolveWallKickSides(platforms[3], platforms, 2180)).toBe('left');

    // Supported floor spike sitting on solid platform vs orphan floating chasm spike
    expect(
      isSpikeSupportedByPlatform({ x: 100, y: 622, width: 40, height: 18 }, 'up', platforms)
    ).toBe(true);
    expect(
      isSpikeSupportedByPlatform({ x: 350, y: 664, width: 32, height: 16 }, 'up', platforms)
    ).toBe(false);
  });

  it('places power-up particle sprites above ambient/Bohr layers with hitbox parity', async () => {
    const { buildParticles } = await import('./PlatformFactory');
    const setSizeSpy = vi.fn();
    const ctx = makeContext({
      ...baseLevel,
      particles: [{ type: 'speed', x: 180, y: 260 }]
    });
    const origSprite = ctx.physics.add.sprite;
    ctx.physics.add.sprite = vi.fn((...args: Parameters<typeof origSprite>) => {
      const sp = origSprite(...args);
      if (sp.body) {
        (sp.body as unknown as { setSize: ReturnType<typeof vi.fn> }).setSize = setSizeSpy;
      }
      return sp;
    });
    buildParticles(ctx);

    const added = (ctx.particles.add as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(added).toBeDefined();
    expect(added.setDepth).toHaveBeenCalledWith(14.5);
    expect(added.setScale).toHaveBeenCalledWith(0.44, 0.44);
    expect(setSizeSpy).toHaveBeenCalledWith(45, 45);
  });
});
