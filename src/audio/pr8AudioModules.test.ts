import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioLifecycle } from './AudioLifecycle';
import { BgmSequencer, CONCENTRATION_TREBLE_FACTOR } from './BgmSequencer';
import { FAMILY_ROOM_REVERB_SPECS, ReverbBus } from './ReverbBus';
import { WallSlideVoice, autoDisconnectOnEnded } from './SfxSynth';

function makeAudioNode() {
  return {
    connect: vi.fn(),
    disconnect: vi.fn()
  };
}

function makeGain(initial = 1) {
  return {
    ...makeAudioNode(),
    gain: {
      value: initial,
      setValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn()
    }
  };
}

function makeMockCtx() {
  const ctx = {
    state: 'suspended',
    currentTime: 5,
    sampleRate: 44100,
    destination: makeAudioNode(),
    resume: vi.fn(async () => {
      ctx.state = 'running';
    }),
    suspend: vi.fn(async () => {
      ctx.state = 'suspended';
    }),
    createGain: vi.fn(() => makeGain(1)),
    createConvolver: vi.fn(() => ({ ...makeAudioNode(), buffer: null as AudioBuffer | null })),
    createBiquadFilter: vi.fn(() => ({
      ...makeAudioNode(),
      type: 'bandpass',
      frequency: { value: 1000, setValueAtTime: vi.fn(), setTargetAtTime: vi.fn() },
      Q: { value: 1, setValueAtTime: vi.fn() }
    })),
    createStereoPanner: vi.fn(() => ({
      ...makeAudioNode(),
      pan: { value: 0, setValueAtTime: vi.fn(), setTargetAtTime: vi.fn() }
    })),
    createBuffer: vi.fn((channels: number, length: number, sampleRate: number) => ({
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: vi.fn(() => new Float32Array(length))
    })),
    createBufferSource: vi.fn(() => ({
      ...makeAudioNode(),
      buffer: null as AudioBuffer | null,
      loop: false,
      onended: null as (() => void) | null,
      start: vi.fn(),
      stop: vi.fn()
    }))
  };
  return ctx;
}

describe('PR #8 — Modular Audio & La Symphonie de la Gravure', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('AudioLifecycle unlocks on gesture, resumes interrupted state, and suspends when hidden', async () => {
    const ctx = makeMockCtx();
    ctx.state = 'interrupted';
    const onHidden = vi.fn();
    const onResumed = vi.fn();
    const lifecycle = new AudioLifecycle();
    lifecycle.attach({
      ensureContext: () => ctx as unknown as AudioContext,
      onHidden,
      onResumed
    });

    window.dispatchEvent(new Event('pointerdown'));
    await Promise.resolve();
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.state).toBe('running');
    expect(onResumed).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onHidden).toHaveBeenCalledTimes(1);
    expect(ctx.suspend).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    lifecycle.dispose();
  });

  it('ReverbBus caches all 7 family IRs, attaches BGM send post-filter, and bypasses wet sends when muted/reduced', () => {
    const ctx = makeMockCtx();
    const master = makeGain(0.4);
    const sfx = makeGain(1);
    const postFilter = makeAudioNode();
    const bus = new ReverbBus();

    bus.setup(
      ctx as unknown as AudioContext,
      master as unknown as GainNode,
      sfx as unknown as GainNode,
      'noble_gas',
      true
    );
    bus.attachBgmPostFilterSource(
      ctx as unknown as AudioContext,
      postFilter as unknown as AudioNode,
      'noble_gas'
    );

    expect(postFilter.connect).toHaveBeenCalledWith(bus.getBgmSendGain());
    expect(bus.getSfxSendGain()?.gain.setValueAtTime).toHaveBeenCalledWith(0, 5);
    expect(bus.getBgmSendGain()?.gain.setValueAtTime).toHaveBeenCalledWith(0, 5);
    expect(bus.isBypassed()).toBe(true);

    bus.setBypassed(ctx as unknown as AudioContext, false);
    expect(bus.getSfxSendGain()?.gain.setTargetAtTime).toHaveBeenCalledWith(
      FAMILY_ROOM_REVERB_SPECS.noble_gas.wetSend,
      5,
      0.04
    );

    const families = Object.keys(FAMILY_ROOM_REVERB_SPECS) as Array<
      keyof typeof FAMILY_ROOM_REVERB_SPECS
    >;
    for (const family of families) {
      bus.applyFamily(ctx as unknown as AudioContext, family);
    }
    const callsAfterFirstPass = ctx.createBuffer.mock.calls.length;
    for (const family of families) {
      bus.applyFamily(ctx as unknown as AudioContext, family);
    }
    expect(ctx.createBuffer.mock.calls.length).toBe(callsAfterFirstPass);
    bus.clearCache();
  });

  it('BgmSequencer clamps hitch drift, aligns bgm:beat to audio time, and engages Concentration Bubble after 4 deaths', () => {
    const ctx = makeMockCtx();
    const seq = new BgmSequencer();
    const steps: number[] = [];

    seq.start(
      ctx as unknown as AudioContext,
      (_t, step) => steps.push(step),
      () => 120
    );

    // Simulate 10-second main thread stall -> must clamp instead of bursting 80 steps
    ctx.currentTime = 15;
    seq.tick(
      ctx as unknown as AudioContext,
      (_t, step) => steps.push(step),
      () => 120
    );
    expect(steps.length).toBeLessThanOrEqual(2);

    // Audio-time-aligned beat dispatch (80 ms ahead)
    const beatSpy = vi.fn();
    seq.scheduleAlignedBeat(ctx as unknown as AudioContext, ctx.currentTime + 0.08, beatSpy);
    expect(beatSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(80);
    expect(beatSpy).toHaveBeenCalledTimes(1);

    // Concentration Bubble engages on 4th death at a checkpoint
    expect(seq.recordDeath()).toBe(false);
    expect(seq.recordDeath()).toBe(false);
    expect(seq.recordDeath()).toBe(false);
    expect(seq.recordDeath()).toBe(true);
    expect(seq.isConcentrationSoftened()).toBe(true);
    expect(seq.getTrebleScale()).toBe(CONCENTRATION_TREBLE_FACTOR);

    expect(seq.resetConcentration()).toBe(true);
    expect(seq.isConcentrationSoftened()).toBe(false);
    expect(seq.getTrebleScale()).toBe(1);

    seq.stop();
  });

  it('WallSlideVoice and autoDisconnectOnEnded stop and disconnect nodes cleanly', () => {
    const ctx = makeMockCtx();
    const sfx = makeGain(1);
    const buffer = ctx.createBuffer(1, 128, 44100) as unknown as AudioBuffer;
    const voice = new WallSlideVoice();

    voice.setActive(
      true,
      ctx as unknown as AudioContext,
      sfx as unknown as GainNode,
      buffer,
      0.7,
      0.2
    );
    expect(voice.isActive()).toBe(true);
    const src = ctx.createBufferSource.mock.results[0]?.value;

    voice.setActive(false, ctx as unknown as AudioContext, sfx as unknown as GainNode, buffer);
    expect(voice.isActive()).toBe(false);
    vi.advanceTimersByTime(220);
    expect(src.stop).toHaveBeenCalledTimes(1);
    expect(src.disconnect).toHaveBeenCalledTimes(1);

    const extraGain = makeGain(1);
    const transient = ctx.createBufferSource() as unknown as AudioBufferSourceNode & {
      onended: (() => void) | null;
      disconnect: ReturnType<typeof vi.fn>;
    };
    autoDisconnectOnEnded(transient, [extraGain as unknown as AudioNode]);
    transient.onended?.();
    expect(transient.disconnect).toHaveBeenCalledTimes(1);
    expect(extraGain.disconnect).toHaveBeenCalledTimes(1);
  });
});
