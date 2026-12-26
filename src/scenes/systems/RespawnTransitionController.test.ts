import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileTouchController } from '../../input/MobileTouchController';
import { SessionSwarmBuffer } from '../../services/GhostManager';
import { useGameStore } from '../../store';
import { GhostRecorder } from '../../tools/GhostRecorder';

vi.mock('phaser', () => ({
  default: {
    Display: {
      Color: {
        HexStringToColor: vi.fn(() => ({ color: 0x00e5ff }))
      }
    },
    Physics: { Arcade: { Sprite: class {} } },
    Math: {
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
    }
  }
}));

import { RespawnTransitionController } from './RespawnTransitionController';
import type { GameSceneContext } from './types';

function makeRespawnContext(): GameSceneContext {
  return {
    levelData: {
      id: '1',
      atom: 'Hydrogen',
      symbol: 'H',
      width: 800,
      height: 600,
      hue: '#070737',
      antiHue: '#00e5ff',
      parTimeMs: 10000,
      parJumps: 3,
      player: { position: { x: 100, y: 400 } },
      door: { x: 700, y: 400 },
      platforms: [],
      spikes: [],
      particles: []
    },
    heroes: [
      {
        x: 420,
        y: 350,
        flipX: false,
        flipY: false,
        isBeta: false,
        isFocused: true,
        active: true,
        body: { enable: true },
        setVelocity: vi.fn(),
        destroy: vi.fn()
      }
    ],
    portalSprite: { x: 652, y: 304 },
    betaPortalSprite: null,
    isEntangled: false,
    isRespawning: false,
    isLevelCompleted: false,
    isTransitioningLevel: false,
    canAdvanceLevel: false,
    nextLevelNumberPending: null,
    deathEchoes: [],
    broglieCrystals: [],
    screenWrapGhosts: [],
    decayPlatforms: [],
    crackedPlatforms: [],
    movingPlatforms: [],
    pressurePlatesList: [],
    gatesMap: new Map(),
    hasPhasePlatforms: false,
    currentPhase: 'cyan',
    touchController: new MobileTouchController(),
    ghostRecorder: new GhostRecorder(),
    swarmBuffer: new SessionSwarmBuffer(),
    ghostHero: null,
    hasAnyGhost: false,
    timerStarted: true,
    startTime: 100,
    dilatedElapsedMs: 3200,
    jumpCount: 2,
    switchCount: 0,
    timerText: { active: true, setText: vi.fn(), setColor: vi.fn() },
    splitDeltaText: { active: true, setText: vi.fn(), setColor: vi.fn() },
    physics: { world: { gravity: { y: -900 }, timeScale: 2 } },
    cameras: {
      main: {
        flash: vi.fn(),
        setZoom: vi.fn(),
        startFollow: vi.fn(),
        fadeOut: vi.fn(),
        fadeIn: vi.fn(),
        once: vi.fn((_ev: string, cb: () => void) => cb())
      }
    },
    add: {
      sprite: vi.fn((x: number, y: number) => ({
        x,
        y,
        alpha: 1,
        setAlpha: vi.fn(function (this: { alpha: number }, a: number) {
          this.alpha = a;
        }),
        setTint: vi.fn(),
        setDepth: vi.fn()
      })),
      circle: vi.fn(() => ({ setDepth: vi.fn(), destroy: vi.fn() }))
    },
    tweens: { add: vi.fn() },
    time: { now: 3300, delayedCall: vi.fn((_ms: number, cb: () => void) => cb()) },
    spawnHeroes: vi.fn(),
    updateEdgePips: vi.fn(),
    restoreEphemeralPlatforms: vi.fn(() => 0),
    spawnSwarmGhosts: vi.fn(),
    showLevelCompleteOverlay: vi.fn(),
    resolveLevelData: vi.fn((n: number) => ({
      id: String(n),
      atom: 'Helium',
      symbol: 'He',
      width: 800,
      height: 600,
      hue: '#070737',
      antiHue: '#00e5ff',
      player: { position: { x: 100, y: 400 } },
      door: { x: 700, y: 400 },
      platforms: [],
      spikes: [],
      particles: []
    })),
    clearLevelObjects: vi.fn(),
    buildLevel: vi.fn(),
    triggerIronCoreCollapse: vi.fn(),
    revealPeriodicTableSilhouette: vi.fn()
  } as unknown as GameSceneContext;
}

describe('RespawnTransitionController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGameStore.getState().resetGame();
    useGameStore.getState().updateCurrentLevel(1);
  });

  it('quickRespawn leaves a Death Echo at 0.14 alpha (depth 2), resets timer/jumps, and flashes camera', () => {
    const ctx = makeRespawnContext();
    const controller = new RespawnTransitionController(ctx);

    controller.quickRespawn({ x: 310, y: 475 });

    expect(ctx.deathEchoes).toHaveLength(1);
    expect(ctx.deathEchoes[0].x).toBe(310);
    expect(ctx.deathEchoes[0].alpha).toBe(0.14);
    expect(
      (ctx.deathEchoes[0] as unknown as { setDepth: ReturnType<typeof vi.fn> }).setDepth
    ).toHaveBeenCalledWith(2);
    expect(ctx.timerStarted).toBe(false);
    expect(ctx.dilatedElapsedMs).toBe(0);
    expect(ctx.jumpCount).toBe(0);
    expect(ctx.spawnHeroes).toHaveBeenCalledTimes(1);
    expect(ctx.cameras.main.flash).toHaveBeenCalledWith(95, 243, 239, 230, false);
    expect(ctx.isRespawning).toBe(false);
  });

  it('quickRespawn preserves chrono, jumps, and ghostRecorder when respawning at an active checkpoint, and resets on fullRestart', () => {
    const ctx = makeRespawnContext();
    ctx.activeCheckpoint = { x: 420, y: 350 };
    ctx.activeCheckpointIndex = 0;
    ctx.ghostRecorder.recordFrame(1500, 220, 350, false, 'right', false);
    const controller = new RespawnTransitionController(ctx);

    controller.quickRespawn({ x: 520, y: 420 });

    expect(ctx.activeCheckpoint).toEqual({ x: 420, y: 350 });
    expect(ctx.timerStarted).toBe(true);
    expect(ctx.startTime).toBe(100);
    expect(ctx.dilatedElapsedMs).toBe(3200);
    expect(ctx.jumpCount).toBe(2);
    expect(ctx.ghostRecorder.getFrames().length).toBeGreaterThan(0);
    expect(ctx.timerText?.setText).not.toHaveBeenCalledWith('00.00s');

    // Full restart resets checkpoint and chrono back to 0
    controller.quickRespawn(undefined, { fullRestart: true });

    expect(ctx.activeCheckpoint).toBeNull();
    expect(ctx.activeCheckpointIndex).toBe(-1);
    expect(ctx.timerStarted).toBe(false);
    expect(ctx.startTime).toBe(0);
    expect(ctx.dilatedElapsedMs).toBe(0);
    expect(ctx.jumpCount).toBe(0);
    expect(ctx.ghostRecorder.getFrames()).toHaveLength(0);
    expect(ctx.timerText?.setText).toHaveBeenCalledWith('00.00s');
  });

  it('killHero transfers focus without calling startFollow when roomCameraMode is fit', () => {
    const ctx = makeRespawnContext();
    ctx.levelData.roomCameraMode = 'fit';
    const remainingClone = {
      x: 200,
      y: 450,
      isFocused: false,
      active: true,
      setFocus: vi.fn((focused: boolean) => {
        remainingClone.isFocused = focused;
      }),
      destroy: vi.fn()
    };
    const dyingHero = {
      x: 360,
      y: 280,
      isFocused: true,
      active: true,
      setFocus: vi.fn(),
      destroy: vi.fn()
    };
    ctx.heroes = [remainingClone, dyingHero] as unknown as GameSceneContext['heroes'];
    const controller = new RespawnTransitionController(ctx);

    controller.killHero(dyingHero as unknown as GameSceneContext['heroes'][number]);

    expect(remainingClone.setFocus).toHaveBeenCalledWith(true);
    expect(ctx.cameras.main.startFollow).not.toHaveBeenCalled();

    // Verify 'follow' mode still follows the remaining clone
    ctx.levelData.roomCameraMode = 'follow';
    remainingClone.isFocused = false;
    const secondDying = { ...dyingHero, destroy: vi.fn() };
    ctx.heroes = [remainingClone, secondDying] as unknown as GameSceneContext['heroes'];
    controller.killHero(secondDying as unknown as GameSceneContext['heroes'][number]);
    expect(ctx.cameras.main.startFollow).toHaveBeenCalledWith(remainingClone, true, 0.1, 0.1);
  });

  it('completeLevel records gold medal & score, then advanceToNextLevel transitions cleanly', () => {
    const ctx = makeRespawnContext();
    const controller = new RespawnTransitionController(ctx);

    controller.completeLevel();

    expect(ctx.isLevelCompleted).toBe(true);
    expect(ctx.nextLevelNumberPending).toBe(2);
    expect(useGameStore.getState().scores[1].medal).toBe('gold');
    expect(ctx.showLevelCompleteOverlay).toHaveBeenCalledTimes(1);

    controller.advanceToNextLevel();
    expect(ctx.clearLevelObjects).toHaveBeenCalledTimes(1);
    expect(ctx.buildLevel).toHaveBeenCalledTimes(1);
    expect(ctx.levelData.id).toBe('2');
  });

  it('completeLevel on a daily:YYYY-MM-DD level records daily score & streak without incrementing maxLevel', () => {
    const ctx = makeRespawnContext();
    ctx.levelData = {
      ...ctx.levelData,
      id: 'daily:2026-11-21',
      symbol: 'Fe',
      atom: 'Iron',
      parTimeMs: 5000,
      parJumps: 3
    };
    useGameStore.getState().setSharedLevel(ctx.levelData);
    useGameStore.setState({ maxLevel: 4 });

    const controller = new RespawnTransitionController(ctx);
    controller.completeLevel();

    const state = useGameStore.getState();
    expect(state.maxLevel).toBe(4);
    expect(state.dailyStreak).toEqual({
      current: 1,
      longest: 1,
      lastCompletedDate: '2026-11-21'
    });
    expect(state.dailyHistory['2026-11-21']).toMatchObject({
      bestMs: 3200,
      bestJumps: 2,
      medal: 'gold'
    });
    expect(ctx.nextLevelNumberPending).toBeNull();
    expect(ctx.showLevelCompleteOverlay).toHaveBeenCalledWith(3200, 3200, 0, null, 'gold', false);
    expect(state.lastRun).toMatchObject({
      kind: 'daily',
      dateKey: '2026-11-21',
      elapsedMs: 3200,
      jumps: 2
    });
  });

  it('records campaign lastRun on completeLevel and clears activeDuel on advanceToNextLevel', () => {
    const ctx = makeRespawnContext();
    useGameStore.getState().setActiveDuel({
      kind: 'campaign',
      levelId: 1,
      challengerName: 'ALPHA',
      challengerTimeMs: 4500,
      challengerJumps: 3,
      ghostTrajectory: 'v1|0,100,400,0,i;4500,700,400,0,r'
    });

    const controller = new RespawnTransitionController(ctx);
    controller.completeLevel();

    const stateAfterComplete = useGameStore.getState();
    expect(stateAfterComplete.lastRun).toMatchObject({
      kind: 'campaign',
      levelId: 1,
      elapsedMs: 3200,
      jumps: 2
    });
    expect(stateAfterComplete.lastRun?.ghostTrajectory.startsWith('v1|')).toBe(true);
    expect(stateAfterComplete.activeDuel?.challengerName).toBe('ALPHA');

    controller.advanceToNextLevel();
    expect(useGameStore.getState().activeDuel).toBeNull();
  });

  it('uses alabaster #F3EFE6 (220 ms) fadeOut and fadeIn on level transitions instead of pure black', () => {
    const ctx = makeRespawnContext();
    const fadeOutSpy = ctx.cameras.main.fadeOut as ReturnType<typeof vi.fn>;
    const fadeInSpy = ctx.cameras.main.fadeIn as ReturnType<typeof vi.fn>;
    let completeCb: (() => void) | null = null;
    (ctx.cameras.main as unknown as { once: ReturnType<typeof vi.fn> }).once = vi.fn(
      (_ev: string, cb: () => void) => {
        completeCb = cb;
      }
    );

    const controller = new RespawnTransitionController(ctx);
    controller.performLevelTransition({ ...ctx.levelData, id: '2' }, 2);

    expect(fadeOutSpy).toHaveBeenCalledWith(220, 243, 239, 230);
    expect(fadeOutSpy).not.toHaveBeenCalledWith(expect.any(Number), 0, 0, 0);
    completeCb?.();
    expect(fadeInSpy).toHaveBeenCalledWith(220, 243, 239, 230);
    expect(fadeInSpy).not.toHaveBeenCalledWith(expect.any(Number), 0, 0, 0);
  });
});
