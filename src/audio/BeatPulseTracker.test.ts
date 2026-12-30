import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameEvents } from '../tools/gameEvents';
import { BeatPulseTracker, COHERENCE_TIER_WEIGHTS, prefersReducedMotion } from './BeatPulseTracker';

describe('BeatPulseTracker', () => {
  beforeEach(() => {
    gameEvents.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('computes downbeat (1.0) and quarter-beat (0.65) envelopes weighted by CoherenceTier with exp(-dt * 8.5) decay', () => {
    const tracker = new BeatPulseTracker(true);

    // Tier x1 (weight 0.35) downbeat
    gameEvents.emit('bgm:beat', {
      step: 0,
      bpm: 120,
      isDownbeat: true,
      coherenceTier: 'x1',
      chordIndex: 0
    });
    expect(tracker.getBeatEnvelope()).toBeCloseTo(1.0 * COHERENCE_TIER_WEIGHTS.x1, 4);
    expect(tracker.getDownbeatImpulse()).toBeCloseTo(1.0, 4);

    // Exponential decay over 100 ms
    tracker.update(100, 100, { isMuted: false, isBgmPlaying: true, reducedEffects: false });
    expect(tracker.getBeatEnvelope()).toBeCloseTo(0.35 * Math.exp(-0.1 * 8.5), 4);

    // Quarter beat (step 4) in HYPER (weight 1.0)
    tracker.update(200, 16, { isMuted: false, isBgmPlaying: true, reducedEffects: false });
    gameEvents.emit('bgm:beat', {
      step: 4,
      bpm: 128,
      isDownbeat: false,
      coherenceTier: 'HYPER',
      chordIndex: 1
    });
    expect(tracker.getBeatEnvelope()).toBeCloseTo(0.65 * COHERENCE_TIER_WEIGHTS.HYPER, 4);
    expect(tracker.getBpm()).toBe(128);
    expect(tracker.getChordIndex()).toBe(1);

    tracker.destroy();
  });

  it('falls back to 0 beatEnvelope and 4.2s ambientBreath when muted or BGM inactive, updating CSS vars without React', () => {
    const tracker = new BeatPulseTracker(true);
    const setPropSpy = vi.spyOn(document.documentElement.style, 'setProperty');

    tracker.update(0, 16, { isMuted: true, isBgmPlaying: false, reducedEffects: false });
    expect(tracker.getAmbientBreath()).toBeCloseTo(0.5, 4);
    expect(tracker.getBeatEnvelope()).toBe(0);

    // Emitting a beat while muted must keep beatEnvelope at 0
    gameEvents.emit('bgm:beat', {
      step: 0,
      bpm: 120,
      isDownbeat: true,
      coherenceTier: 'HYPER',
      chordIndex: 0
    });
    expect(tracker.getBeatEnvelope()).toBe(0);

    // Peak at T / 4 = 1.05s = 1050 ms -> ambientBreath = 1.0 (no unused 60 Hz :root write)
    tracker.update(1050, 16, { isMuted: true, isBgmPlaying: false, reducedEffects: false });
    expect(tracker.getAmbientBreath()).toBeCloseTo(1.0, 3);
    expect(setPropSpy).toHaveBeenCalledWith('--qh-beat-pulse', '0');
    expect(setPropSpy).not.toHaveBeenCalledWith('--qh-ambient-breath', expect.anything());

    tracker.destroy();
  });

  it('triggers tierUpPulse on CoherenceTier upgrade and disables all pulses under reducedEffects / prefers-reduced-motion', () => {
    const tracker = new BeatPulseTracker(true);

    gameEvents.emit('coherence:changed', {
      value: 0.4,
      tier: 'x2',
      raw: 40,
      styleScore: 0
    });
    expect(tracker.getTierUpPulse()).toBe(1);

    // Decays smoothly over 280 ms (step in <= 100 ms chunks due to per-frame dt clamp)
    tracker.update(130, 70, { isMuted: false, isBgmPlaying: true, reducedEffects: false });
    tracker.update(200, 70, { isMuted: false, isBgmPlaying: true, reducedEffects: false });
    expect(tracker.getTierUpPulse()).toBeCloseTo(0.5, 2);

    // Suppress under reducedEffects
    tracker.update(300, 16, { isMuted: false, isBgmPlaying: true, reducedEffects: true });
    expect(tracker.getBeatEnvelope()).toBe(0);
    expect(tracker.getTierUpPulse()).toBe(0);

    // OS prefers-reduced-motion check
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    expect(prefersReducedMotion()).toBe(true);
    tracker.update(400, 16, { isMuted: false, isBgmPlaying: true, reducedEffects: false });
    expect(tracker.getBeatEnvelope()).toBe(0);
    window.matchMedia = origMatchMedia;

    tracker.destroy();
  });
});
