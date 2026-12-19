import { describe, expect, it, vi } from 'vitest';
import type Hero from './Hero';
import { HeroRenderer, computeHeroVisualState } from './HeroRenderer';

function makeMockGraphics() {
  return {
    clear: vi.fn(),
    setDepth: vi.fn(),
    fillStyle: vi.fn(),
    lineStyle: vi.fn(),
    fillCircle: vi.fn(),
    strokeCircle: vi.fn(),
    fillTriangle: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    fillPath: vi.fn(),
    strokePath: vi.fn(),
    destroy: vi.fn()
  };
}

function makeMockHero(overrides: Partial<Record<string, unknown>> = {}): Hero {
  const hero = {
    x: 200,
    y: 300,
    active: true,
    visible: true,
    alpha: 1,
    scaleX: 1,
    scaleY: 1,
    flipX: false,
    upsideDown: 1,
    isFocused: true,
    isEntangled: false,
    isBeta: false,
    fusionStack: 1,
    tunnelCharges: 0,
    pauliGraceUntil: 0,
    isDiving: false,
    body: {
      width: 64,
      height: 64,
      velocity: { x: 0, y: 0 }
    },
    setAlpha: vi.fn(function (this: { alpha: number }, a: number) {
      this.alpha = a;
      return this;
    }),
    ...overrides
  };
  return hero as unknown as Hero;
}

describe('HeroRenderer & computeHeroVisualState', () => {
  it('expresses phase color, Super-Quanta, tunnel, pauli, lean, dive, entanglement, focus, and inverted gravity', () => {
    const cyanState = computeHeroVisualState(makeMockHero(), 1000, {
      reducedEffects: false,
      hasPhasePlatforms: true,
      activePhase: 'cyan'
    });
    const magentaState = computeHeroVisualState(makeMockHero(), 1000, {
      reducedEffects: false,
      hasPhasePlatforms: true,
      activePhase: 'magenta'
    });
    expect(cyanState.envelopeColor).toBe(0x00e5ff);
    expect(magentaState.envelopeColor).toBe(0xff00e5);

    const superQuanta = computeHeroVisualState(
      makeMockHero({ fusionStack: 2, tunnelCharges: 1, pauliGraceUntil: 2000 }),
      1000,
      { reducedEffects: false }
    );
    expect(superQuanta.isSuperQuanta).toBe(true);
    expect(superQuanta.accentColor).toBe(0xfbbf24);
    expect(superQuanta.hasTunnelCharge).toBe(true);
    expect(superQuanta.hasPauliAura).toBe(true);

    const runningDive = computeHeroVisualState(
      makeMockHero({ isDiving: true, body: { velocity: { x: 300, y: 500 } } }),
      1000,
      { reducedEffects: false }
    );
    expect(runningDive.leanRad).toBeGreaterThan(0);
    expect(runningDive.scaleY).toBeGreaterThan(1.1);
    expect(runningDive.scaleX).toBeLessThan(0.9);

    const betaInverted = computeHeroVisualState(
      makeMockHero({ isEntangled: true, isBeta: true, upsideDown: -1 }),
      1000,
      { reducedEffects: false }
    );
    expect(betaInverted.envelopeColor).toBe(0xec4899);
    expect(betaInverted.upsideDown).toBe(-1);

    const unfocusedClone = computeHeroVisualState(makeMockHero({ isFocused: false }), 1000, {
      reducedEffects: false
    });
    expect(unfocusedClone.alpha).toBeLessThan(0.7);
  });

  it('reduces glow layers and wave segments in FX:LO for 60 FPS mobile performance', () => {
    const hi = computeHeroVisualState(makeMockHero(), 1000, { reducedEffects: false });
    const lo = computeHeroVisualState(makeMockHero(), 1000, { reducedEffects: true });

    expect(hi.glowLayers).toBe(2);
    expect(lo.glowLayers).toBe(1);
    expect(lo.waveSegments).toBeLessThan(hi.waveSegments);
  });

  it('switches live between quantum and classic skins without mutating hero visibility or physics body', () => {
    const gfx = makeMockGraphics();
    const mockScene = {
      add: { graphics: vi.fn(() => gfx) }
    } as unknown as Phaser.Scene;

    const renderer = new HeroRenderer(mockScene);
    const hero = makeMockHero({
      fusionStack: 2,
      tunnelCharges: 1,
      pauliGraceUntil: 5000,
      isDiving: true
    });

    // Quantum mode: draws procedural hero, hides classic sprite via alpha = 0 while preserving visible = true & body
    renderer.render(1000, [hero], { skin: 'quantum', reducedEffects: false });
    expect(hero.alpha).toBe(0);
    expect(hero.visible).toBe(true);
    expect(hero.body?.width).toBe(64);
    expect(hero.body?.height).toBe(64);
    expect(gfx.fillCircle).toHaveBeenCalled();
    expect(gfx.strokePath).toHaveBeenCalled();

    // Live switch to Classic mode: immediately restores sprite alpha and skips procedural drawing
    gfx.fillCircle.mockClear();
    renderer.render(1016, [hero], { skin: 'classic', reducedEffects: false });
    expect(hero.alpha).toBeGreaterThan(0);
    expect(gfx.clear).toHaveBeenCalled();
    expect(gfx.fillCircle).not.toHaveBeenCalled();

    renderer.destroy();
    expect(gfx.destroy).toHaveBeenCalledTimes(1);
  });

  it('Spec-02: renders diegetic phase orbital ring (with shift pulse) and time dilation arc respecting reducedEffects', () => {
    const gfx = makeMockGraphics();
    const mockScene = {
      add: { graphics: vi.fn(() => gfx) }
    } as unknown as Phaser.Scene;

    const renderer = new HeroRenderer(mockScene);
    const hero = makeMockHero();

    const pulsedState = computeHeroVisualState(hero, 1100, {
      reducedEffects: false,
      hasPhasePlatforms: true,
      activePhase: 'magenta',
      phaseShiftAtMs: 1000,
      isTimeDilationActive: true,
      timeDilationRemainingRatio: 0.75
    });
    expect(pulsedState.hasPhaseRing).toBe(true);
    expect(pulsedState.phaseRingColor).toBe(0xff00e5);
    expect(pulsedState.phasePulseProgress).toBeGreaterThan(0);
    expect(pulsedState.isTimeDilationActive).toBe(true);

    // reducedEffects suppresses pulse animation
    const reducedState = computeHeroVisualState(hero, 1100, {
      reducedEffects: true,
      hasPhasePlatforms: true,
      activePhase: 'cyan',
      phaseShiftAtMs: 1000
    });
    expect(reducedState.phasePulseProgress).toBe(0);

    renderer.render(1100, [hero], {
      skin: 'quantum',
      reducedEffects: false,
      hasPhasePlatforms: true,
      activePhase: 'magenta',
      phaseShiftAtMs: 1000,
      isTimeDilationActive: true,
      timeDilationRemainingRatio: 0.75
    });
    expect(gfx.strokeCircle).toHaveBeenCalled();
    expect(gfx.arc).toHaveBeenCalled();
  });

  it('Wave 3 H4 Nucleus: applies elevated #38465C Phase-A, H4.2 Phase-B #43B3C6, Hyper-Coherence, Beta #7E4E88, unfocused #7E8A99, and Super-Quanta x1.25', () => {
    const phaseA = computeHeroVisualState(makeMockHero(), 1000, {
      skin: 'nucleus',
      reducedEffects: false,
      hasPhasePlatforms: true,
      activePhase: 'cyan'
    });
    expect(phaseA.nucleusBodyColor).toBe(0x38465c);
    expect(phaseA.nucleusBodyLitColor).toBe(0x526582);
    expect(phaseA.nucleusBodyShadeColor).toBe(0x202938);
    expect(phaseA.nucleusGrooveColor).toBe(0x52c4d6);
    expect(phaseA.nucleusElectronColor).toBe(0xd9a13b);
    expect(phaseA.nucleusEyeColor).toBe(0xf6f3ec);
    expect(phaseA.alpha).toBe(1);

    // H4.2 canonical Phase-B: #43B3C6 body (#2E8B9E shade, #6CCEE0 lit) + #2F3A4D groove & electron, 80ms flip
    const phaseB = computeHeroVisualState(makeMockHero(), 1040, {
      skin: 'nucleus',
      reducedEffects: false,
      hasPhasePlatforms: true,
      activePhase: 'magenta',
      phaseShiftAtMs: 1000
    });
    expect(phaseB.isPhaseB).toBe(true);
    expect(phaseB.nucleusBodyColor).toBe(0x43b3c6);
    expect(phaseB.nucleusBodyShadeColor).toBe(0x2e8b9e);
    expect(phaseB.nucleusBodyLitColor).toBe(0x6ccee0);
    expect(phaseB.nucleusGrooveColor).toBe(0x2f3a4d);
    expect(phaseB.nucleusElectronColor).toBe(0x2f3a4d);
    expect(phaseB.phaseFlipProgress).toBeCloseTo(0.5, 2);
    expect(phaseB.phasePulseScale).toBeGreaterThan(1);

    // Hyper-Coherence when coherence >= 0.85 or coherenceTier === 'HYPER'
    const hyper = computeHeroVisualState(makeMockHero(), 1000, {
      skin: 'nucleus',
      reducedEffects: false,
      coherence: 0.9,
      coherenceTier: 'HYPER'
    });
    expect(hyper.isHyperCoherent).toBe(true);

    // Beta entangled plum #7E4E88 + #D896B8 groove
    const beta = computeHeroVisualState(makeMockHero({ isEntangled: true, isBeta: true }), 1000, {
      skin: 'nucleus',
      reducedEffects: false
    });
    expect(beta.nucleusBodyColor).toBe(0x7e4e88);
    expect(beta.nucleusGrooveColor).toBe(0xd896b8);

    // Passive unfocused clones desaturated #7E8A99 @ alpha 0.80
    const unfocused = computeHeroVisualState(makeMockHero({ isFocused: false }), 1000, {
      skin: 'nucleus',
      reducedEffects: false
    });
    expect(unfocused.nucleusBodyColor).toBe(0x7e8a99);
    expect(unfocused.alpha).toBeCloseTo(0.8, 2);

    // Super-Quanta x1.25 scale + ochre crown #D9A13B
    const superQuanta = computeHeroVisualState(makeMockHero({ fusionStack: 2 }), 1000, {
      skin: 'nucleus',
      reducedEffects: false
    });
    expect(superQuanta.superScale).toBeCloseTo(1.25, 2);
    expect(superQuanta.accentColor).toBe(0xd9a13b);
  });

  it('Wave 3 H4 Nucleus: anchors floor/wall contact flush with 0.16 shadow, 2-pass 3D ellipse counter-stroke, enlarged electron, Hyper-Coherence, and 220ms decoherence shards', () => {
    const gfx = makeMockGraphics();
    const mockScene = {
      add: { graphics: vi.fn(() => gfx) }
    } as unknown as Phaser.Scene;

    const renderer = new HeroRenderer(mockScene);

    // Floor impact squash anchored flush to floor (y + 20)
    const floorHero = makeMockHero({
      x: 200,
      y: 300,
      squashNormal: 0.7,
      squashTangent: 1 / 0.7,
      contactNormalX: 0,
      contactNormalY: -1,
      impactSquintRemainingMs: 100,
      body: {
        width: 32,
        height: 40,
        velocity: { x: 0, y: 0 },
        touching: { down: true },
        blocked: {}
      }
    });
    renderer.render(1000, [floorHero], { skin: 'nucleus', reducedEffects: false });
    expect(floorHero.alpha).toBe(0);
    expect(gfx.fillPath).toHaveBeenCalled();
    expect(gfx.strokePath).toHaveBeenCalled();
    expect(gfx.fillStyle).toHaveBeenCalledWith(0x262a36, 0.16);
    expect(gfx.lineStyle).toHaveBeenCalledWith(1.25, 0x262a36, 0.3);
    expect(gfx.lineStyle).toHaveBeenCalledWith(1.75, 0xf6f3ec, 0.96);
    expect(gfx.fillCircle).toHaveBeenCalledWith(expect.any(Number), expect.any(Number), 3.75);

    // Verify floor contact edge stays flush at y + 20 = 320 (bottom-most moved vertex <= 321, close to 320)
    const floorYValues = gfx.moveTo.mock.calls.map((c) => c[1] as number);
    expect(Math.max(...floorYValues)).toBeCloseTo(320, 0);

    // Hyper-Coherence double counter-rotating ring & separated inner core
    gfx.fillCircle.mockClear();
    gfx.strokeCircle.mockClear();
    const hyperHero = makeMockHero({ x: 200, y: 300 });
    renderer.render(1200, [hyperHero], {
      skin: 'nucleus',
      reducedEffects: false,
      coherence: 0.92,
      coherenceTier: 'HYPER'
    });
    expect(gfx.fillCircle).toHaveBeenCalledWith(200, 300, 17 * 0.84);
    expect(gfx.strokeCircle).toHaveBeenCalledWith(200, 300, 17 * 0.62);

    // Decoherence: spawns 6-8 shards that expire after 220 ms (zero light burst)
    renderer.triggerDecoherence(200, 300, { count: 7 });
    expect(renderer.getActiveDecoherenceShardCount()).toBe(7);
    renderer.render(1300, [], { skin: 'nucleus', reducedEffects: false });
    expect(renderer.getActiveDecoherenceShardCount()).toBe(7);
    renderer.render(1550, [], { skin: 'nucleus', reducedEffects: false });
    expect(renderer.getActiveDecoherenceShardCount()).toBe(0);
  });

  it('renders Wave 4 double shadow (far Z0/Z1 + proximity contact), matte materialBounce, breathing, and tierUpPulse', () => {
    const gfx = makeMockGraphics();
    const mockScene = {
      add: { graphics: vi.fn(() => gfx) }
    } as unknown as Phaser.Scene;
    const renderer = new HeroRenderer(mockScene);

    const groundedHero = makeMockHero({
      x: 200,
      y: 300,
      body: {
        width: 32,
        height: 40,
        velocity: { x: 0, y: 0 },
        touching: { down: true },
        blocked: {}
      }
    });

    renderer.render(1000, [groundedHero], {
      skin: 'nucleus',
      reducedEffects: false,
      dioramaPx: 0.5,
      dioramaPy: -0.25,
      beatEnvelope: 0.8,
      ambientBreath: 0.9,
      isMuted: false,
      tierUpPulse: 0.7,
      coherenceTier: 'x3',
      contactShadow: { x: 200, y: 320, rx: 14, ry: 3.5, angle: 0, alpha: 0.22 },
      materialBounce: { color: 0x52c4d6, strength: 0.16, dirX: 1, dirY: 0 }
    });

    // Far Z0/Z1 soft circular shadow (alpha 0.10) + proximity contact alpha (0.22) + tierUpPulse ring (#52C4D6)
    expect(gfx.fillStyle).toHaveBeenCalledWith(0x262a36, 0.1);
    expect(gfx.fillStyle).toHaveBeenCalledWith(0x262a36, 0.22);
    expect(gfx.lineStyle).toHaveBeenCalledWith(2, 0x52c4d6, expect.any(Number));
    expect(gfx.strokeCircle).toHaveBeenCalled();

    renderer.destroy();
  });
});
