import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileTouchController } from '../../input/MobileTouchController';
import { SessionSwarmBuffer } from '../../services/GhostManager';
import { useGameStore } from '../../store';
import { useHudStore } from '../../store/hudBridge';
import {
  HudController,
  formatHudChrono,
  formatLevelIdentifier,
  getObjectiveBadgeStates
} from './HudController';
import type { GameSceneContext } from './types';

function makeDisplayObj(x = 0, y = 0, text = '') {
  const listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  return {
    x,
    y,
    text,
    color: '#ffffff',
    alpha: 1,
    visible: true,
    active: true,
    scaleX: 1,
    scaleY: 1,
    listeners,
    setOrigin: vi.fn(),
    setScrollFactor: vi.fn(),
    setDepth: vi.fn(),
    setAlpha: vi.fn(function (this: { alpha: number }, a: number) {
      this.alpha = a;
    }),
    setVisible: vi.fn(function (this: { visible: boolean }, v: boolean) {
      this.visible = v;
    }),
    setInteractive: vi.fn(),
    setStrokeStyle: vi.fn(),
    setScale: vi.fn(function (this: { scaleX: number; scaleY: number }, sx: number, sy?: number) {
      this.scaleX = sx;
      this.scaleY = sy ?? sx;
    }),
    setPosition: vi.fn(function (this: { x: number; y: number }, nx: number, ny: number) {
      this.x = nx;
      this.y = ny;
    }),
    setText: vi.fn(function (this: { text: string }, t: string) {
      this.text = t;
    }),
    setColor: vi.fn(function (this: { color: string }, c: string) {
      this.color = c;
    }),
    on: vi.fn((ev: string, fn: (...args: unknown[]) => void) => {
      const list = listeners.get(ev) ?? [];
      list.push(fn);
      listeners.set(ev, list);
    }),
    add: vi.fn(),
    clear: vi.fn(),
    fillStyle: vi.fn(),
    fillRect: vi.fn(),
    lineStyle: vi.fn(),
    lineBetween: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    strokePath: vi.fn(),
    fillCircle: vi.fn(),
    strokeCircle: vi.fn(),
    destroy: vi.fn()
  };
}

function makeHudContext(): GameSceneContext {
  return {
    levelData: {
      id: '1',
      atom: 'Hydrogen',
      symbol: 'H',
      width: 540,
      height: 900,
      hue: '#070737',
      antiHue: '#00e5ff',
      roomCameraMode: 'fit',
      parTimeMs: 5000,
      player: { position: { x: 100, y: 400 } },
      door: { x: 440, y: 120 },
      platforms: [],
      spikes: [],
      particles: []
    },
    heroes: [{ x: 150, y: 300, isFocused: true, active: true }],
    isEntangled: false,
    hasPhasePlatforms: true,
    currentPhase: 'cyan',
    hasAnyGhost: false,
    ghostFrames: [],
    swarmBuffer: new SessionSwarmBuffer(),
    touchController: new MobileTouchController(),
    edgePips: [],
    isPaused: false,
    pauseStartedAtMs: 0,
    pauseModalOverlay: null,
    isLevelCompleted: false,
    isTransitioningLevel: false,
    isTimeDilationActive: false,
    timerStarted: true,
    startTime: 1000,
    dilatedElapsedMs: 2500,
    lastTimerString: '',
    lastTimerColor: '',
    lastCoherenceValue: -1,
    lastCoherenceTier: '',
    jumpCount: 3,
    activeCheckpointIndex: -1,
    uiPointerConsumed: false,
    betaPipCamera: {
      setVisible: vi.fn(),
      ignore: vi.fn()
    },
    betaPipFrameGraphics: makeDisplayObj(),
    betaPipLabel: makeDisplayObj(),
    cameras: {
      main: {
        width: 390,
        height: 844,
        zoom: 1,
        centerX: 195,
        centerY: 422
      }
    },
    physics: {
      world: {
        pause: vi.fn(),
        resume: vi.fn()
      }
    },
    time: { now: 5000 },
    add: {
      container: vi.fn(() => makeDisplayObj()),
      graphics: vi.fn(() => makeDisplayObj()),
      rectangle: vi.fn(() => makeDisplayObj()),
      text: vi.fn((_x: number, _y: number, t: string) => makeDisplayObj(0, 0, t)),
      zone: vi.fn(() => makeDisplayObj())
    },
    scene: { restart: vi.fn() },
    game: { destroy: vi.fn() },
    quickRespawn: vi.fn(),
    switchFocusTo: vi.fn(),
    triggerQuantumAction: vi.fn(),
    triggerSecondaryQuantumAction: vi.fn()
  } as unknown as GameSceneContext;
}

describe('HudController (React Retina HUD bridge)', () => {
  beforeEach(() => {
    useHudStore.getState().reset();
    useGameStore.setState({ locale: 'en', scores: {} });
  });

  it('formats chrono and level identifiers cleanly', () => {
    expect(formatHudChrono(0)).toBe('00.00s');
    expect(formatHudChrono(12340)).toBe('12.34s');

    const ctx = makeHudContext();
    expect(formatLevelIdentifier(ctx)).toBe('H · Z=1');

    ctx.levelData.id = 'daily:2026-12-30';
    expect(formatLevelIdentifier(ctx)).toBe('DAILY · H');
  });

  it('populates useHudStore snapshot on createHUD without duplicating canvas HUD nodes', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);
    hud.createHUD();

    const state = useHudStore.getState();
    expect(state.active).toBe(true);
    expect(state.levelIdentifier).toBe('H · Z=1');
    expect(state.timerText).toBe('02.50s');
    expect(state.spectralLines.length).toBeGreaterThan(0);
    expect(ctx.pauseButtonBg).toBeNull();
    expect(ctx.hudBarGraphics).toBeNull();
    expect(ctx.timerText).toBeNull();
    expect(ctx.betaPipCamera?.ignore).toHaveBeenCalledWith(ctx.hudContainer);
    expect(ctx.hudContainer?.add).toHaveBeenCalledWith(ctx.betaPipFrameGraphics);
  });

  it('hides betaPipCamera/frame/label on pause and preserves zero-drift clock on resume', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);
    hud.createHUD();

    hud.setPaused(true);
    expect(ctx.isPaused).toBe(true);
    expect(useHudStore.getState().isPaused).toBe(true);
    expect(ctx.physics.world.pause).toHaveBeenCalledTimes(1);
    expect(ctx.betaPipCamera?.setVisible).toHaveBeenCalledWith(false);
    expect(ctx.betaPipFrameGraphics?.setVisible).toHaveBeenCalledWith(false);
    expect(ctx.betaPipLabel?.setVisible).toHaveBeenCalledWith(false);

    ctx.time.now = 8000;
    hud.setPaused(false);
    expect(ctx.isPaused).toBe(false);
    expect(useHudStore.getState().isPaused).toBe(false);
    expect(ctx.physics.world.resume).toHaveBeenCalledTimes(1);
    expect(ctx.startTime).toBe(4000);
    expect(ctx.betaPipCamera?.setVisible).toHaveBeenLastCalledWith(true);
  });

  it('publishes Zero-Cut victory payload and hides betaPipCamera on level completion', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);
    hud.createHUD();

    hud.showLevelCompleteOverlay(2500, 2500, 0, 2, 'gold', true);
    const v = useHudStore.getState().victory;
    expect(v).not.toBeNull();
    expect(v?.symbol).toBe('H');
    expect(v?.medal).toBe('gold');
    expect(v?.challengeCleared).toBe(true);
    expect(v?.nextLevelNumber).toBe(2);
    expect(v?.isNewRecord).toBe(true);
    expect(ctx.betaPipCamera?.setVisible).toHaveBeenLastCalledWith(false);
  });

  it('routes toast and level banner through useHudStore', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);
    hud.showRetroToast('CHECKPOINT');
    expect(useHudStore.getState().toast?.text).toBe('CHECKPOINT');

    hud.showLevelTitle();
    expect(useHudStore.getState().levelBanner?.symbol).toBe('H');
    expect(useHudStore.getState().levelBanner?.z).toBe(1);
  });

  it('syncHudTransform compensates for camera zoom cleanly', () => {
    const ctx = makeHudContext();
    ctx.cameras.main.zoom = 0.5;
    ctx.hudContainer = makeDisplayObj() as unknown as GameSceneContext['hudContainer'];
    const hud = new HudController(ctx);
    hud.syncHudTransform();
    expect(ctx.hudContainer?.setScale).toHaveBeenCalledWith(2);
  });

  it('returns clean bilingual objective badge states', () => {
    const ctx = makeHudContext();
    const badges = getObjectiveBadgeStates(ctx, false);
    expect(badges.gold.color).toBe('#D9A13B');
  });

  it('updates tower progress gauge and thumb ribbon safely', () => {
    const ctx = makeHudContext();
    ctx.levelData.roomCameraMode = 'tower';
    ctx.towerProgressGraphics =
      makeDisplayObj() as unknown as GameSceneContext['towerProgressGraphics'];
    ctx.thumbRibbonGraphics =
      makeDisplayObj() as unknown as GameSceneContext['thumbRibbonGraphics'];
    const hud = new HudController(ctx);
    hud.updateTowerProgressGauge();
    expect(ctx.towerProgressGraphics.fillRect).toHaveBeenCalled();
    hud.updateThumbRibbon(100);
    expect(ctx.thumbRibbonGraphics.clear).toHaveBeenCalled();
  });
});
