import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileTouchController } from '../../input/MobileTouchController';
import { SessionSwarmBuffer } from '../../services/GhostManager';
import { useGameStore } from '../../store';

vi.mock('phaser', () => ({
  default: {
    Geom: {
      Rectangle: class {
        static Contains = vi.fn(() => true);
        constructor(
          public x: number,
          public y: number,
          public width: number,
          public height: number
        ) {}
      }
    }
  }
}));

import { HudController } from './HudController';
import { clearActiveOverlays } from './HudOverlayRenderer';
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
    dilatedElapsedMs: 0,
    lastTimerString: '',
    lastTimerColor: '',
    lastShownLevelId: null,
    jumpCount: 2,
    time: { now: 2000 },
    physics: { world: { pause: vi.fn(), resume: vi.fn() } },
    game: { destroy: vi.fn() },
    cameras: {
      main: { width: 800, height: 600, zoom: 1 }
    },
    add: {
      container: vi.fn(() => makeDisplayObj()),
      graphics: vi.fn(() => makeDisplayObj()),
      text: vi.fn((x: number, y: number, txt: string) => makeDisplayObj(x, y, txt)),
      rectangle: vi.fn((x: number, y: number) => makeDisplayObj(x, y)),
      zone: vi.fn((x: number, y: number) => makeDisplayObj(x, y))
    },
    tweens: { add: vi.fn() },
    quickRespawn: vi.fn(),
    applyGhostMode: vi.fn(),
    switchFocusTo: vi.fn(),
    resolveLevelData: vi.fn(),
    advanceToNextLevel: vi.fn()
  } as unknown as GameSceneContext;
}

describe('HudController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useGameStore.getState().resetGame();
  });

  it('creates minimal 44px top bar HUD, updates 00.00s chrono with dirty-checking, and repositions on resize', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);

    hud.createHUD();
    expect(ctx.hudContainer).not.toBeNull();
    expect(ctx.pauseButtonLabel?.text).toBe('≡');
    expect(ctx.pauseButtonBg?.x).toBe(767);
    expect(ctx.levelIdentifierText?.text).toBe('H · Z=1');
    expect(ctx.objectiveIconsText?.text).toBe('○ ☆ ◇');
    expect(ctx.phaseIndicatorText).toBeNull();
    expect(ctx.dilationIndicatorText).toBeNull();
    expect(ctx.timerText.x).toBe(158);
    expect(ctx.timerText.text).toBe('00.00s');

    // Bottom-left 45° dock restart button with crisp dark slate icon over #F6F3EC card
    expect(ctx.thumbRestartBg?.x).toBe(32);
    expect(ctx.thumbRestartBg?.y).toBe(546);
    expect(ctx.thumbRestartBg?.alpha).toBe(0);
    expect(ctx.thumbRestartLabel?.alpha).toBe(1);

    // Dirty-checked timer updates only when string or color changes
    ctx.dilatedElapsedMs = 1230;
    hud.updateTimerAndIndicators();
    expect(ctx.timerText.text).toBe('01.23s');
    const callsAfterFirst = (ctx.timerText.setText as ReturnType<typeof vi.fn>).mock.calls.length;
    hud.updateTimerAndIndicators();
    expect((ctx.timerText.setText as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      callsAfterFirst
    );

    // Reposition on resize
    hud.repositionOnResize(1280, 800);
    expect(ctx.levelIdentifierText?.x).toBe(18);
    expect(ctx.timerText.x).toBe(158);
    expect(ctx.splitDeltaText?.x).toBe(1219);
    expect(ctx.thumbRestartBg?.x).toBe(32);
    expect(ctx.thumbRestartBg?.y).toBe(746);
    expect(ctx.quantumActionBtnBg?.x).toBe(1248);
    expect(ctx.quantumActionBtnBg?.y).toBe(746);
  });

  it('syncHudTransform compensates for camera zoom including pauseModalOverlay', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);
    hud.createHUD();
    hud.setPaused(true);

    ctx.cameras.main.zoom = 0.5;
    hud.syncHudTransform();

    expect(ctx.hudContainer?.setScale).toHaveBeenCalledWith(2);
    expect(ctx.hudContainer?.setPosition).toHaveBeenCalledWith(-400, -300);
    expect(ctx.pauseModalOverlay?.setScale).toHaveBeenCalledWith(2);
    expect(ctx.pauseModalOverlay?.setPosition).toHaveBeenCalledWith(-400, -300);
  });

  it('renders level complete overlay and tracks level title id once without central floating text', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);

    hud.showLevelTitle();
    hud.showLevelTitle();
    expect(ctx.lastShownLevelId).toBe(ctx.levelData.id);
    expect(ctx.add.text).not.toHaveBeenCalled();

    hud.showLevelCompleteOverlay(2500, 2500, 0, 2, 'gold');
    expect(ctx.levelCompleteOverlay).not.toBeNull();
  });

  it('tracks daily level entry id cleanly without spawning central arena title banner', () => {
    const ctx = makeHudContext();
    ctx.cameras.main.width = 390;
    ctx.cameras.main.height = 844;
    ctx.levelData = {
      ...ctx.levelData,
      id: 'daily:2026-11-21',
      symbol: 'Nh',
      atom: 'Nihonium'
    };

    const hud = new HudController(ctx);
    hud.showLevelTitle();

    expect(ctx.lastShownLevelId).toBe('daily:2026-11-21');
    expect(ctx.add.text).not.toHaveBeenCalled();
  });

  it('opens Pause Modal [≡] with all 8 items, freezes physics & timer, consumes pointer, and resumes without drift', () => {
    const ctx = makeHudContext();
    ctx.time.now = 5000;
    ctx.startTime = 1000;
    const hud = new HudController(ctx);
    hud.createHUD();

    const zone = ctx.pauseButtonZone as unknown as {
      listeners: Map<string, Array<(...args: unknown[]) => void>>;
    };
    const handlers = zone.listeners.get('pointerdown') ?? [];
    expect(handlers.length).toBeGreaterThan(0);

    const stopProp = vi.fn();
    ctx.uiPointerConsumed = false;
    handlers[0](null, 0, 0, { stopPropagation: stopProp });

    expect(ctx.uiPointerConsumed).toBe(true);
    expect(stopProp).toHaveBeenCalledTimes(1);
    expect(ctx.isPaused).toBe(true);
    expect(ctx.physics.world.pause).toHaveBeenCalledTimes(1);
    expect(ctx.pauseModalOverlay).not.toBeNull();

    const createdTexts = (ctx.add.text as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[2]);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('RESUME'))).toBe(true);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('RESTART'))).toBe(true);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('SND:'))).toBe(true);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('HAP:'))).toBe(true);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('FX:'))).toBe(true);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('GHOST'))).toBe(true);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('SKIN:'))).toBe(true);
    expect(createdTexts.some((t) => typeof t === 'string' && t.includes('EXIT'))).toBe(true);

    // Advance clock 3000ms while paused and resume -> startTime shifts by +3000ms (zero drift)
    ctx.time.now = 8000;
    hud.setPaused(false);
    expect(ctx.isPaused).toBe(false);
    expect(ctx.pauseModalOverlay).toBeNull();
    expect(ctx.physics.world.resume).toHaveBeenCalledTimes(1);
    expect(ctx.startTime).toBe(4000);
  });

  it('draws recessed bottom Flow groove with zero side-edge purple bars and shows HYPER micro-badge at HYPER tier', async () => {
    const { CoherenceSystem } = await import('../../mechanics/coherenceSystem');
    const ctx = makeHudContext();
    const coherenceSystem = new CoherenceSystem();
    ctx.coherenceSystem = coherenceSystem;
    ctx.lastCoherenceValue = -1;
    ctx.lastCoherenceTier = 'x1';

    const hud = new HudController(ctx);
    hud.createHUD();

    expect(ctx.coherenceBarGraphics).not.toBeNull();
    expect(ctx.coherenceTierText).not.toBeNull();
    expect(ctx.coherenceTierText?.visible).toBe(false);

    coherenceSystem.addCoherence(90);
    hud.updateTimerAndIndicators();
    expect(ctx.coherenceTierText?.visible).toBe(true);
    expect(ctx.coherenceTierText?.text).toBe('HYPER');
    expect(ctx.coherenceTierText?.setColor).toHaveBeenCalledWith('#D9A13B');
    // Section 3.4: Recessed bottom Flow groove; ZERO purple #c084fc or side-edge left/right vertical bars
    expect(ctx.coherenceBarGraphics?.fillStyle).not.toHaveBeenCalledWith(
      0xc084fc,
      expect.anything()
    );
    expect(ctx.coherenceBarGraphics?.fillRect).not.toHaveBeenCalledWith(
      0,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    );
    expect(ctx.coherenceBarGraphics?.fillStyle).toHaveBeenCalledWith(0xd9a13b, expect.any(Number));
    expect(ctx.coherenceBarGraphics?.fillRect).toHaveBeenCalledWith(18, 585, expect.any(Number), 7);

    // With reducedEffects enabled, HYPER badge does not pulse scale
    useGameStore.setState({ reducedEffects: true });
    hud.updateTimerAndIndicators();
    expect(ctx.coherenceTierText?.scaleX).toBe(1);
    useGameStore.setState({ reducedEffects: false });

    hud.showLevelCompleteOverlay(2500, 2500, 0, 2, 'gold');
    const createdTexts = (ctx.add.text as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[2]);
    expect(
      createdTexts.some((txt) => typeof txt === 'string' && txt.includes('COHERENT RUN'))
    ).toBe(true);
    expect(createdTexts.some((txt) => typeof txt === 'string' && txt.includes('SHARE CARD'))).toBe(
      true
    );
  });

  it('renders vertical tower progress gauge on tower levels and hides it on fit levels', () => {
    const ctx = makeHudContext();
    ctx.levelData = {
      ...ctx.levelData,
      width: 540,
      height: 2400,
      roomCameraMode: 'tower',
      checkpoints: [{ x: 270, y: 1200 }]
    };
    const hud = new HudController(ctx);
    hud.createHUD();

    expect(ctx.towerProgressGraphics?.visible).toBe(true);
    expect(ctx.towerProgressGraphics?.fillRect).toHaveBeenCalled();
    expect(ctx.towerProgressGraphics?.fillCircle).toHaveBeenCalled();

    ctx.levelData.roomCameraMode = 'fit';
    hud.updateTowerProgressGauge();
    expect(ctx.towerProgressGraphics?.visible).toBe(false);
  });

  it('triggers shareReplayCard when SHARE CARD button is clicked in the in-canvas overlay', async () => {
    const ReplayCardGenerator = await import('../../services/ReplayCardGenerator');
    const shareSpy = vi
      .spyOn(ReplayCardGenerator, 'shareReplayCard')
      .mockResolvedValue('downloaded');

    const ctx = makeHudContext();
    ctx.ghostRecorder = {
      getSerialized: () => 'v1|0,100,400,0,i;2500,700,400,0,r'
    } as unknown as GameSceneContext['ghostRecorder'];

    const hud = new HudController(ctx);
    hud.showLevelCompleteOverlay(2500, 2500, 0, 2, 'gold');

    const textResults = (ctx.add.text as ReturnType<typeof vi.fn>).mock.results
      .map((r) => r.value)
      .filter(Boolean);
    const shareCardObj = textResults.find(
      (obj: { text?: string }) => typeof obj.text === 'string' && obj.text.includes('SHARE CARD')
    );
    expect(shareCardObj).toBeDefined();

    const handlers = shareCardObj.listeners.get('pointerdown') ?? [];
    expect(handlers.length).toBeGreaterThan(0);
    handlers[0]();

    expect(shareSpy).toHaveBeenCalledTimes(1);
    const [cardInput] = shareSpy.mock.calls[0];
    expect(cardInput.level.id).toBe('1');
    expect(cardInput.timeMs).toBe(2500);
    expect(cardInput.medal).toBe('gold');
    expect(cardInput.ghostTrajectory).toBe('v1|0,100,400,0,i;2500,700,400,0,r');
    shareSpy.mockRestore();
  });

  it('shows unified 64x64 bottom-right Quantum Action button with glyph when active and triggers triggerQuantumAction on tap', () => {
    const ctx = makeHudContext();
    ctx.hasCondenseAbility = false;
    ctx.triggerQuantumAction = vi.fn(() => 'condense' as const);

    const hud = new HudController(ctx);
    hud.createHUD();

    expect(ctx.quantumActionBtnBg?.visible).toBe(false);
    expect(ctx.quantumActionBtnLabel?.visible).toBe(false);
    expect(ctx.quantumActionBtnZone?.visible).toBe(false);

    ctx.hasCondenseAbility = true;
    hud.updateTimerAndIndicators();

    expect(ctx.quantumActionBtnBg?.visible).toBe(true);
    expect(ctx.quantumActionBtnLabel?.visible).toBe(true);
    expect(ctx.quantumActionBtnLabel?.text).toBe('◈');
    expect(ctx.quantumActionBtnZone?.visible).toBe(true);

    hud.repositionOnResize(390, 844);
    expect(ctx.quantumActionBtnBg?.x).toBe(358);
    expect(ctx.quantumActionBtnBg?.y).toBe(790);

    const zone = ctx.quantumActionBtnZone as unknown as {
      listeners: Map<string, Array<() => void>>;
    };
    const handlers = zone.listeners.get('pointerdown') ?? [];
    expect(handlers.length).toBeGreaterThan(0);
    handlers[0]();

    expect(ctx.uiPointerConsumed).toBe(true);
    expect(ctx.triggerQuantumAction).toHaveBeenCalledTimes(1);
  });

  it('sets scrollFactor(0) on all overlay buttons, compensates camera zoom, stops propagation, and blocks advanceToNextLevel on Share Card / Challenge a Friend', async () => {
    const ReplayCardGenerator = await import('../../services/ReplayCardGenerator');
    const shareSpy = vi
      .spyOn(ReplayCardGenerator, 'shareReplayCard')
      .mockResolvedValue('downloaded');

    const ctx = makeHudContext();
    ctx.canAdvanceLevel = true;
    ctx.cameras.main.zoom = 0.5;

    const hud = new HudController(ctx);
    hud.showLevelCompleteOverlay(2500, 2500, 0, 2, 'gold');

    // Overlay container compensates zoom (1 / 0.5 = 2)
    expect(ctx.levelCompleteOverlay?.setScale).toHaveBeenCalledWith(2);
    expect(ctx.levelCompleteOverlay?.setPosition).toHaveBeenCalledWith(-400, -300);

    const rectResults = (ctx.add.rectangle as ReturnType<typeof vi.fn>).mock.results
      .map((r) => r.value)
      .filter(Boolean);
    const [backdrop, , cardBg] = rectResults;
    expect(backdrop.setScrollFactor).toHaveBeenCalledWith(0);
    expect(cardBg.setScrollFactor).toHaveBeenCalledWith(0);
    expect(cardBg.setInteractive).toHaveBeenCalled();

    const textResults = (ctx.add.text as ReturnType<typeof vi.fn>).mock.results
      .map((r) => r.value)
      .filter(Boolean);
    const shareCardBtn = textResults.find(
      (obj: { text?: string }) => typeof obj.text === 'string' && obj.text.includes('SHARE CARD')
    );
    const challengeBtn = textResults.find(
      (obj: { text?: string }) => typeof obj.text === 'string' && obj.text.includes('CHALLENGE')
    );
    const nextBtn = textResults.find(
      (obj: { text?: string }) => typeof obj.text === 'string' && obj.text.includes('NEXT')
    );

    expect(shareCardBtn).toBeDefined();
    expect(challengeBtn).toBeDefined();
    expect(nextBtn).toBeDefined();

    for (const btn of [shareCardBtn, challengeBtn, nextBtn]) {
      expect(btn.setScrollFactor).toHaveBeenCalledWith(0);
    }

    // Clicking Share Card stops propagation and does NOT advance level even if backdrop handler runs
    const stopPropShare = vi.fn();
    ctx.uiPointerConsumed = false;
    shareCardBtn.listeners.get('pointerdown')[0](null, 0, 0, { stopPropagation: stopPropShare });
    backdrop.listeners.get('pointerdown')[0]();
    expect(stopPropShare).toHaveBeenCalledTimes(1);
    expect(ctx.uiPointerConsumed).toBe(true);
    expect(ctx.advanceToNextLevel).not.toHaveBeenCalled();

    // Clicking Challenge a Friend stops propagation and does NOT advance level
    const stopPropChallenge = vi.fn();
    ctx.uiPointerConsumed = false;
    challengeBtn.listeners.get('pointerdown')[0](null, 0, 0, {
      stopPropagation: stopPropChallenge
    });
    backdrop.listeners.get('pointerdown')[0]();
    expect(stopPropChallenge).toHaveBeenCalledTimes(1);
    expect(ctx.uiPointerConsumed).toBe(true);
    expect(ctx.advanceToNextLevel).not.toHaveBeenCalled();

    // Clicking cardBg stops propagation and does NOT advance level
    const stopPropCard = vi.fn();
    ctx.uiPointerConsumed = false;
    cardBg.listeners.get('pointerdown')[0](null, 0, 0, { stopPropagation: stopPropCard });
    backdrop.listeners.get('pointerdown')[0]();
    expect(stopPropCard).toHaveBeenCalledTimes(1);
    expect(ctx.advanceToNextLevel).not.toHaveBeenCalled();

    shareSpy.mockRestore();
  });

  it('lays out 390x844 Maquette Épurée ivory top HUD card with eyebrow/element, chrono + 3 chips, and right [≡] without overlap', () => {
    const ctx = makeHudContext();
    ctx.cameras.main.width = 390;
    ctx.cameras.main.height = 844;
    const hud = new HudController(ctx);
    hud.createHUD();

    // Right slate [≡] button at (357, 30)
    expect(ctx.pauseButtonBg?.x).toBe(357);
    // Left eyebrow & element column at x=18
    expect(ctx.hudEyebrowText?.x).toBe(18);
    expect(ctx.levelIdentifierText?.x).toBe(18);
    // Center chrono at x=118 and strictly increasing non-overlapping objective chips inside [118, 329]
    expect(ctx.timerText.x).toBe(118);
    expect(ctx.splitDeltaText?.x).toBe(329);
    const clearX = ctx.objectiveClearText?.x ?? -1;
    const goldX = ctx.objectiveGoldText?.x ?? -1;
    const chalX = ctx.objectiveChallengeText?.x ?? -1;
    expect(clearX).toBeGreaterThan(118);
    expect(goldX).toBeGreaterThan(clearX);
    expect(chalX).toBeGreaterThan(goldX);
    expect(chalX).toBeLessThan(329);
    // All stay cleanly inside the 60px top cream bar
    expect(ctx.hudEyebrowText?.y).toBeLessThan(60);
    expect(ctx.levelIdentifierText?.y).toBeLessThan(60);
    expect(ctx.timerText.y).toBeLessThan(60);
    expect(ctx.splitDeltaText?.y).toBeLessThan(60);
    expect(ctx.hudBarGraphics?.fillStyle).toHaveBeenCalledWith(0xece7dc, 1);
    expect(ctx.hudBarGraphics?.fillStyle).toHaveBeenCalledWith(0xf6f3ec, 1);
  });

  it('attaches toasts to hudContainer and destroys them via clearActiveOverlays before tween killAll', () => {
    const ctx = makeHudContext();
    const hud = new HudController(ctx);
    hud.createHUD();

    (ctx.add.text as ReturnType<typeof vi.fn>).mockClear();
    (ctx.add.rectangle as ReturnType<typeof vi.fn>).mockClear();
    hud.showLevelTitle();
    expect(ctx.lastShownLevelId).toBe(ctx.levelData.id);
    expect(ctx.add.text).not.toHaveBeenCalled();

    hud.showRetroToast('TUNNELING ! (0 LEFT)');
    const toastObj = (ctx.add.text as ReturnType<typeof vi.fn>).mock.results[0]?.value;
    const shadowObj = (ctx.add.rectangle as ReturnType<typeof vi.fn>).mock.results[0]?.value;
    const pillObj = (ctx.add.rectangle as ReturnType<typeof vi.fn>).mock.results[1]?.value;
    expect(ctx.hudContainer?.add).toHaveBeenCalledWith(shadowObj);
    expect(ctx.hudContainer?.add).toHaveBeenCalledWith(pillObj);
    expect(ctx.hudContainer?.add).toHaveBeenCalledWith(toastObj);

    clearActiveOverlays(ctx);
    expect(toastObj.destroy).toHaveBeenCalledTimes(1);
    expect(shadowObj.destroy).toHaveBeenCalledTimes(1);
    expect(pillObj.destroy).toHaveBeenCalledTimes(1);
  });
});
