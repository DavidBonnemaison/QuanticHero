import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';
import { SoundManager } from './SoundManager';

function createMockAudioParam(initialValue = 0) {
  return {
    value: initialValue,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn()
  };
}

function createMockAudioNode() {
  return {
    connect: vi.fn(),
    disconnect: vi.fn()
  };
}

function createMockAudioContext() {
  const destination = createMockAudioNode();
  const ctx = {
    state: 'suspended',
    currentTime: 10,
    sampleRate: 44100,
    destination,
    resume: vi.fn().mockImplementation(async () => {
      ctx.state = 'running';
    }),
    close: vi.fn().mockImplementation(async () => {
      ctx.state = 'closed';
    }),
    createGain: vi.fn(() => ({
      ...createMockAudioNode(),
      gain: createMockAudioParam(1)
    })),
    createOscillator: vi.fn(() => ({
      ...createMockAudioNode(),
      type: 'sine',
      frequency: createMockAudioParam(440),
      start: vi.fn(),
      stop: vi.fn()
    })),
    createBiquadFilter: vi.fn(() => ({
      ...createMockAudioNode(),
      type: 'lowpass',
      frequency: createMockAudioParam(1000),
      Q: createMockAudioParam(1)
    })),
    createStereoPanner: vi.fn(() => ({
      ...createMockAudioNode(),
      pan: createMockAudioParam(0)
    })),
    createBufferSource: vi.fn(() => ({
      ...createMockAudioNode(),
      buffer: null as AudioBuffer | null,
      start: vi.fn(),
      stop: vi.fn()
    })),
    createBuffer: vi.fn((channels: number, length: number, sampleRate: number) => ({
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: vi.fn(() => new Float32Array(length))
    }))
  };
  return ctx;
}

describe('SoundManager', () => {
  let soundManager: SoundManager;
  let mockCtx: ReturnType<typeof createMockAudioContext>;

  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.setState({
      currentLevel: 1,
      maxLevel: 1,
      scores: {},
      isMuted: false
    });
    mockCtx = createMockAudioContext();
    soundManager = new SoundManager();
    soundManager.setContext(mockCtx as unknown as AudioContext);
    soundManager.init();
  });

  afterEach(() => {
    soundManager.destroy();
    gameEvents.clear();
    vi.useRealTimers();
  });

  describe('AudioContext setup & Mute controls', () => {
    it('initializes audio graph with master, sfx, and bgm gain nodes', () => {
      expect(mockCtx.createGain).toHaveBeenCalled();
      expect(soundManager.getIsMuted()).toBe(false);
    });

    it('updates masterGain when muted via setMuted', () => {
      soundManager.setMuted(true);
      expect(soundManager.getIsMuted()).toBe(true);

      soundManager.setMuted(false);
      expect(soundManager.getIsMuted()).toBe(false);
    });

    it('syncs mute state with Zustand store changes', () => {
      expect(soundManager.getIsMuted()).toBe(false);
      useGameStore.getState().toggleMute();
      expect(soundManager.getIsMuted()).toBe(true);
      useGameStore.getState().toggleMute();
      expect(soundManager.getIsMuted()).toBe(false);
    });
  });

  describe('Clones count tracking', () => {
    it('sets and retrieves clones count with a minimum of 1', () => {
      expect(soundManager.getClonesCount()).toBe(1);
      soundManager.setClonesCount(3);
      expect(soundManager.getClonesCount()).toBe(3);
      soundManager.setClonesCount(0);
      expect(soundManager.getClonesCount()).toBe(1);
    });
  });

  describe('SFX Synthesis', () => {
    it('plays Jump sound with square wave oscillator sweep', () => {
      soundManager.playJump();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
      expect(mockCtx.createGain).toHaveBeenCalled();
    });

    it('plays Quantum Duplicate with binaural sawtooth oscillators', () => {
      soundManager.playDuplicate();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
      expect(mockCtx.createStereoPanner).toHaveBeenCalled();
    });

    it('plays Particle Collect with sine wave arpeggio chords', () => {
      soundManager.playParticleCollect('speed');
      expect(mockCtx.createOscillator).toHaveBeenCalled();

      soundManager.playParticleCollect('lowGravity');
      expect(mockCtx.createOscillator).toHaveBeenCalled();
    });

    it('plays Victory portal teleport with harmonic cascade and resonant filter', () => {
      soundManager.playVictory();
      expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
    });

    it('plays Death sound with noise burst and sub-bass pitch drop', () => {
      soundManager.playDeath();
      expect(mockCtx.createBufferSource).toHaveBeenCalled();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
      expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
    });

    it('plays Tunnel sound with FM synthesis sweep 300 -> 900 Hz', () => {
      soundManager.playTunnelSound();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
      expect(mockCtx.createGain).toHaveBeenCalled();
    });

    it('plays Phase Shift resonant percussive stereo click', () => {
      soundManager.playPhaseShiftSound();
      expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
    });

    it('plays Pauli Blast overdriven square wave with lowpass resonance', () => {
      soundManager.playPauliBlastSound();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
      expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
    });

    it('plays Time Dilation downward sweep with spatial beating', () => {
      soundManager.playTimeDilationSound();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
      expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
    });

    it('plays Decay sound with noise bursts and discharging oscillator', () => {
      soundManager.playDecaySound();
      expect(mockCtx.createBufferSource).toHaveBeenCalled();
      expect(mockCtx.createBiquadFilter).toHaveBeenCalled();
    });

    it('plays Wall Bounce sound with springy pitch rise and fall', () => {
      soundManager.playBounceSound();
      expect(mockCtx.createOscillator).toHaveBeenCalled();
      expect(mockCtx.createGain).toHaveBeenCalled();
    });

    it('plays Particle Collect with chords for tunnel, pauli, and timeDilation', () => {
      soundManager.playParticleCollect('tunnel');
      soundManager.playParticleCollect('pauli');
      soundManager.playParticleCollect('timeDilation');
      expect(mockCtx.createOscillator).toHaveBeenCalled();
    });
  });

  describe('GameEventBus integration', () => {
    it('responds to hero:jump event', () => {
      const playSpy = vi.spyOn(soundManager, 'playJump');
      gameEvents.emit('hero:jump');
      expect(playSpy).toHaveBeenCalled();
    });

    it('responds to hero:duplicate event and updates clone count', () => {
      const playSpy = vi.spyOn(soundManager, 'playDuplicate');
      gameEvents.emit('hero:duplicate', { count: 3 });
      expect(playSpy).toHaveBeenCalled();
      expect(soundManager.getClonesCount()).toBe(3);
    });

    it('responds to particle:collect event', () => {
      const playSpy = vi.spyOn(soundManager, 'playParticleCollect');
      gameEvents.emit('particle:collect', { type: 'antiGravity' });
      expect(playSpy).toHaveBeenCalledWith('antiGravity');
    });

    it('responds to hero:death event and updates remaining clones', () => {
      const playSpy = vi.spyOn(soundManager, 'playDeath');
      gameEvents.emit('hero:death', { remaining: 2 });
      expect(playSpy).toHaveBeenCalled();
      expect(soundManager.getClonesCount()).toBe(2);
    });

    it('responds to level:complete event', () => {
      const playSpy = vi.spyOn(soundManager, 'playVictory');
      gameEvents.emit('level:complete', { level: 2 });
      expect(playSpy).toHaveBeenCalled();
    });

    it('responds to phase:shift, tunnel:use, pauli:blast, time:dilation, platform:decay, hero:wall_bounce, plate:trigger events exactly once', () => {
      const phaseSpy = vi.spyOn(soundManager, 'playPhaseShiftSound');
      const tunnelSpy = vi.spyOn(soundManager, 'playTunnelSound');
      const pauliSpy = vi.spyOn(soundManager, 'playPauliBlastSound');
      const timeSpy = vi.spyOn(soundManager, 'playTimeDilationSound');
      const restoreSpy = vi.spyOn(soundManager, 'playTimeRestoreSound');
      const decaySpy = vi.spyOn(soundManager, 'playDecaySound');
      const bounceSpy = vi.spyOn(soundManager, 'playBounceSound');
      const clickSpy = vi.spyOn(soundManager, 'playMechanicalClick');

      gameEvents.emit('phase:shift', { phase: 'magenta' });
      expect(phaseSpy).toHaveBeenCalledTimes(1);

      gameEvents.emit('tunnel:use', { remaining: 1 });
      expect(tunnelSpy).toHaveBeenCalledTimes(1);

      gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
      expect(pauliSpy).toHaveBeenCalledTimes(1);

      gameEvents.emit('time:dilation', { active: true, durationMs: 4000 });
      expect(timeSpy).toHaveBeenCalledTimes(1);
      expect(restoreSpy).not.toHaveBeenCalled();

      gameEvents.emit('time:dilation', { active: false, durationMs: 0 });
      expect(timeSpy).toHaveBeenCalledTimes(1);
      expect(restoreSpy).toHaveBeenCalledTimes(1);

      gameEvents.emit('platform:decay', { x: 100, y: 200 });
      expect(decaySpy).toHaveBeenCalledTimes(1);

      gameEvents.emit('hero:wall_bounce', { x: 100, y: 200 });
      expect(bounceSpy).toHaveBeenCalledTimes(1);

      gameEvents.emit('plate:trigger', { plateId: 'p1', gateId: 'g1' });
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Dynamic Procedural BGM', () => {
    it('starts and stops BGM playback', () => {
      expect(soundManager.getIsBgmPlaying()).toBe(false);
      soundManager.startBgm();
      expect(soundManager.getIsBgmPlaying()).toBe(true);

      // Advance timers to trigger scheduling
      vi.advanceTimersByTime(100);
      expect(mockCtx.createOscillator).toHaveBeenCalled();

      soundManager.stopBgm();
      expect(soundManager.getIsBgmPlaying()).toBe(false);
    });

    it('modulates BGM complexity when multiple clones are active', () => {
      soundManager.setClonesCount(3);
      soundManager.startBgm();

      const initialOscCallCount = mockCtx.createOscillator.mock.calls.length;
      vi.advanceTimersByTime(150);

      expect(mockCtx.createOscillator.mock.calls.length).toBeGreaterThan(initialOscCallCount);
      soundManager.stopBgm();
    });
  });

  describe('Spec-07: Musical Synesthesia & Harmonic Quantization', () => {
    it('selects the matching musical profile for all 7 chemical families', () => {
      soundManager.setAtomicNumber(2); // Helium -> Noble Gas
      expect(soundManager.getCurrentFamily()).toBe('noble_gas');
      expect(soundManager.getCurrentProfile().mode).toBe('lydian');

      soundManager.setAtomicNumber(11); // Sodium -> Alkali
      expect(soundManager.getCurrentFamily()).toBe('alkali_alkaline_earth');
      expect(soundManager.getCurrentProfile().baseBpm).toBe(128);
      expect(soundManager.getCurrentProfile().bassOscType).toBe('sawtooth');

      soundManager.setAtomicNumber(26); // Iron -> Transition Metal
      expect(soundManager.getCurrentFamily()).toBe('transition_metal');
      expect(soundManager.getCurrentProfile().mode).toBe('dorian');

      soundManager.setAtomicNumber(17); // Chlorine -> Non-Metal & Halogen
      expect(soundManager.getCurrentFamily()).toBe('nonmetal_halogen');
      expect(soundManager.getCurrentProfile().useFmArp).toBe(true);
      expect(soundManager.getCurrentProfile().syncopated).toBe(true);

      soundManager.setAtomicNumber(92); // Uranium -> Lanthanide & Actinide
      expect(soundManager.getCurrentFamily()).toBe('lanthanide_actinide');
      expect(soundManager.getCurrentProfile().mode).toBe('phrygian');
      expect(soundManager.getCurrentProfile().geigerPulse).toBe(true);

      soundManager.setAtomicNumber(14); // Silicon -> Metalloid
      expect(soundManager.getCurrentFamily()).toBe('metalloid');
      expect(soundManager.getCurrentProfile().mode).toBe('mixolydian');

      soundManager.setAtomicNumber(82); // Lead -> Post-Transition
      expect(soundManager.getCurrentFamily()).toBe('post_transition');
      expect(soundManager.getCurrentProfile().mode).toBe('aeolian');
    });

    it('quantizes playJump, playBounceSound, playSynthLandingSound, and playParticleCollect onto active chord degrees', () => {
      soundManager.setAtomicNumber(10); // Neon (Noble Gas, Lydian Maj7)
      const chord = soundManager.getActiveChordFrequencies();
      expect(chord).toHaveLength(5);

      soundManager.playJump();
      const jumpOsc = mockCtx.createOscillator.mock.results.at(-1)?.value;
      const jumpStartFreq = jumpOsc.frequency.setValueAtTime.mock.calls[0][0];
      expect(chord).toContain(jumpStartFreq);

      soundManager.playSynthLandingSound();
      const landOsc = mockCtx.createOscillator.mock.results.at(-1)?.value;
      const landFreq = landOsc.frequency.setValueAtTime.mock.calls[0][0];
      expect(chord.some((f) => Math.abs(f * 2 - landFreq) < 0.05)).toBe(true);

      soundManager.playBounceSound();
      const bounceOsc = mockCtx.createOscillator.mock.results.at(-1)?.value;
      const bounceFreq = bounceOsc.frequency.setValueAtTime.mock.calls[0][0];
      expect(chord).toContain(bounceFreq);

      const synthSpy = vi.spyOn(soundManager, 'playSynthLandingSound');
      gameEvents.emit('synth:land', { x: 50, y: 100 });
      expect(synthSpy).toHaveBeenCalledTimes(1);
    });

    it('emits bgm:beat on quarter-note steps during BGM playback', () => {
      const beatSpy = vi.fn();
      gameEvents.on('bgm:beat', beatSpy);

      soundManager.setAtomicNumber(57); // Lanthanum (Geiger + Phrygian)
      soundManager.startBgm();
      vi.advanceTimersByTime(150);

      expect(beatSpy).toHaveBeenCalled();
      expect(beatSpy.mock.calls[0][0].step % 4).toBe(0);
      soundManager.stopBgm();
    });
  });

  describe('Spec-03: Adaptive Coherence Audio', () => {
    it('subscribes to coherence:changed and ramps bass lowpass filter from 1.0x to 2.2x with linearRampToValueAtTime', () => {
      soundManager.setAtomicNumber(2); // Noble gas: bassFilterCutoff = 900
      const bassFilter = mockCtx.createBiquadFilter.mock.results[0]?.value;
      expect(bassFilter).toBeDefined();

      expect(soundManager.getBassFilterMultiplier()).toBe(1);
      expect(soundManager.getBassCutoffFrequency()).toBe(900);

      gameEvents.emit('coherence:changed', {
        value: 0.5,
        tier: 'x3',
        raw: 50,
        styleScore: 100
      });
      expect(soundManager.getCoherenceValue()).toBeCloseTo(0.5);
      expect(soundManager.getCoherenceTier()).toBe('x3');
      expect(soundManager.getBassFilterMultiplier()).toBeCloseTo(1.6);
      expect(soundManager.getBassCutoffFrequency()).toBeCloseTo(1440);
      expect(bassFilter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(
        1440,
        expect.any(Number)
      );

      soundManager.setCoherence(1, 'HYPER');
      expect(soundManager.getBassFilterMultiplier()).toBeCloseTo(2.2);
      expect(soundManager.getBassCutoffFrequency()).toBeCloseTo(1980);
      expect(bassFilter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(
        1980,
        expect.any(Number)
      );
    });

    it('activates hi-hat percussion layer from tier x2 during BGM scheduling', () => {
      soundManager.setAtomicNumber(2); // Noble gas (no Geiger)
      soundManager.setCoherence(0.1, 'x1');
      soundManager.startBgm();
      const beforeX1 = mockCtx.createBufferSource.mock.calls.length;
      mockCtx.currentTime += 0.2;
      vi.advanceTimersByTime(100);
      const afterX1 = mockCtx.createBufferSource.mock.calls.length;
      expect(afterX1).toBe(beforeX1);
      soundManager.stopBgm();

      soundManager.setCoherence(0.4, 'x2');
      soundManager.startBgm();
      const beforeX2 = mockCtx.createBufferSource.mock.calls.length;
      mockCtx.currentTime += 0.2;
      vi.advanceTimersByTime(100);
      const afterX2 = mockCtx.createBufferSource.mock.calls.length;
      expect(afterX2).toBeGreaterThan(beforeX2);
      soundManager.stopBgm();
    });

    it('adds +12 semitone upper-octave arpeggio harmony synced to chemical family scale at HYPER tier', () => {
      soundManager.setAtomicNumber(2); // Noble gas: rootHz=130.81, scaleSemitones=[0,2,4,6,7,9,11]
      const profile = soundManager.getCurrentProfile();
      const baseScaleHz = profile.scaleSemitones.map((st) => profile.rootHz * 2 * 2 ** (st / 12));
      const hyperScaleHz = baseScaleHz.map((f) => f * 2); // +12 semitones

      soundManager.setCoherence(0.95, 'HYPER');
      mockCtx.createOscillator.mockClear();

      soundManager.startBgm();
      vi.advanceTimersByTime(300);
      soundManager.stopBgm();

      const scheduledFreqs: number[] = mockCtx.createOscillator.mock.results
        .map((r) => r.value?.frequency?.setValueAtTime?.mock?.calls?.[0]?.[0])
        .filter((f): f is number => typeof f === 'number');

      const hasHyperOctaveNote = scheduledFreqs.some((freq) =>
        hyperScaleHz.some((target) => Math.abs(freq - target) < 0.5)
      );
      expect(hasHyperOctaveNote).toBe(true);
    });

    it('plays subtle decoherence SFX directly and on coherence:changed with decoherence=true', () => {
      const decohereSpy = vi.spyOn(soundManager, 'playDecoherence');

      soundManager.playDecoherence();
      expect(mockCtx.createBufferSource).toHaveBeenCalled();
      expect(mockCtx.createOscillator).toHaveBeenCalled();

      gameEvents.emit('coherence:changed', {
        value: 0,
        tier: 'x1',
        raw: 0,
        styleScore: 120,
        decoherence: true
      });
      expect(decohereSpy).toHaveBeenCalledTimes(2);
    });

    it('plays ascending musical stinger when crossing into higher coherence tiers and plays dive/wavedash SFX', () => {
      const tierUpSpy = vi.spyOn(soundManager, 'playCoherenceTierUp');
      const diveSpy = vi.spyOn(soundManager, 'playDiveSound');
      const waveDashSpy = vi.spyOn(soundManager, 'playWaveDashSound');

      soundManager.setCoherence(0.3, 'x2');
      expect(tierUpSpy).toHaveBeenCalledWith('x2');

      soundManager.setCoherence(0.6, 'x3');
      expect(tierUpSpy).toHaveBeenCalledWith('x3');

      soundManager.setCoherence(0.9, 'HYPER');
      expect(tierUpSpy).toHaveBeenCalledWith('HYPER');

      // Dropping tier must NOT trigger tier-up stinger
      tierUpSpy.mockClear();
      soundManager.setCoherence(0.1, 'x1');
      expect(tierUpSpy).not.toHaveBeenCalled();

      gameEvents.emit('hero:dive', { x: 100, y: 200 });
      expect(diveSpy).toHaveBeenCalledTimes(1);

      gameEvents.emit('hero:wavedash', { x: 100, y: 220 });
      expect(waveDashSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Spec-03 (Epic 07): Flow Harmonic Escalation, 4-Layer BGM Mix & BPM', () => {
    it('exposes getCurrentBpm() from active chemical family profile (plus clone tempo boost)', () => {
      soundManager.setAtomicNumber(2); // Noble Gas -> 108 BPM
      expect(soundManager.getCurrentBpm()).toBe(108);

      soundManager.setAtomicNumber(11); // Alkali -> 128 BPM
      expect(soundManager.getCurrentBpm()).toBe(128);

      soundManager.setAtomicNumber(26); // Transition Metal -> 120 BPM
      expect(soundManager.getCurrentBpm()).toBe(120);

      soundManager.setClonesCount(2);
      expect(soundManager.getCurrentBpm()).toBe(127);

      soundManager.setClonesCount(3);
      expect(soundManager.getCurrentBpm()).toBe(134);
    });

    it('computes strictly ascending frequencies in scaleSemitones (with +12 octave wrap) across all 12 steps and resets on death/decoherence/resetFlowCombo', () => {
      const atomicNumbers = [2, 11, 26, 17, 92, 14, 82]; // All 7 chemical families
      for (const z of atomicNumbers) {
        soundManager.setAtomicNumber(z);
        soundManager.resetFlowCombo();
        const freqs: number[] = [];
        for (let step = 0; step <= 11; step++) {
          freqs.push(soundManager.getFlowHarmonicFrequency(step));
        }
        for (let i = 1; i < freqs.length; i++) {
          expect(freqs[i]).toBeGreaterThan(freqs[i - 1]);
        }
      }

      // Event-driven escalation across all 7 Coherence actions
      soundManager.setAtomicNumber(2);
      soundManager.resetFlowCombo();
      expect(soundManager.getFlowComboStep()).toBe(0);

      gameEvents.emit('hero:wavedash', { x: 0, y: 0 });
      expect(soundManager.getFlowComboStep()).toBe(1);
      gameEvents.emit('hero:wall_bounce', { x: 0, y: 0 });
      expect(soundManager.getFlowComboStep()).toBe(2);
      gameEvents.emit('phase:shift', { phase: 'magenta' });
      expect(soundManager.getFlowComboStep()).toBe(3);
      gameEvents.emit('tunnel:use', { remaining: 1 });
      expect(soundManager.getFlowComboStep()).toBe(4);
      gameEvents.emit('hero:wormhole', { wormholeId: 'w1', outX: 10, outY: 20, speed: 250 });
      expect(soundManager.getFlowComboStep()).toBe(5);
      gameEvents.emit('hero:ghost_surf', { x: 10, y: 20 });
      expect(soundManager.getFlowComboStep()).toBe(6);
      gameEvents.emit('pauli:blast', { hero1Id: 1, hero2Id: 2 });
      expect(soundManager.getFlowComboStep()).toBe(7);

      // Clamped at 11
      for (let i = 0; i < 10; i++) {
        gameEvents.emit('hero:wavedash', { x: 0, y: 0 });
      }
      expect(soundManager.getFlowComboStep()).toBe(11);

      // Resets on hero:death
      gameEvents.emit('hero:death', { remaining: 0 });
      expect(soundManager.getFlowComboStep()).toBe(0);

      // Resets on coherence:changed with raw === 0
      gameEvents.emit('phase:shift', { phase: 'cyan' });
      expect(soundManager.getFlowComboStep()).toBe(1);
      gameEvents.emit('coherence:changed', {
        value: 0,
        tier: 'x1',
        raw: 0,
        styleScore: 0
      });
      expect(soundManager.getFlowComboStep()).toBe(0);
    });

    it('updates 4-layer adaptive BGM mix gains smoothly (180ms ramp) across x1 -> x2 -> x3 -> HYPER and sweeps filters on decoherence', () => {
      // x1 initial mix
      expect(soundManager.getBgmLayerGains()).toEqual({
        bass: 1.0,
        arp: 0.15,
        percussion: 0.0,
        lead: 0.0
      });

      // x2 mix
      gameEvents.emit('coherence:changed', { value: 0.35, tier: 'x2', raw: 35, styleScore: 50 });
      expect(soundManager.getBgmLayerGains()).toEqual({
        bass: 1.0,
        arp: 0.75,
        percussion: 0.35,
        lead: 0.0
      });

      // x3 mix
      gameEvents.emit('coherence:changed', { value: 0.65, tier: 'x3', raw: 65, styleScore: 120 });
      expect(soundManager.getBgmLayerGains()).toEqual({
        bass: 1.0,
        arp: 0.85,
        percussion: 0.85,
        lead: 0.35
      });

      // HYPER mix
      gameEvents.emit('coherence:changed', {
        value: 0.95,
        tier: 'HYPER',
        raw: 95,
        styleScore: 250
      });
      expect(soundManager.getBgmLayerGains()).toEqual({
        bass: 1.0,
        arp: 0.95,
        percussion: 0.95,
        lead: 0.9
      });

      // Verify smoothed 180ms ramp on layer gain nodes
      const createdGains = mockCtx.createGain.mock.results.map((r) => r.value);
      const has180msRamp = createdGains.some((g) =>
        g.gain.linearRampToValueAtTime.mock.calls.some(
          ([target, endTime]: [number, number]) =>
            Math.abs(target - 0.9) < 0.001 &&
            Math.abs(endTime - (mockCtx.currentTime + 0.18)) < 0.001
        )
      );
      expect(has180msRamp).toBe(true);

      // Decoherence triggers 200ms downward filter sweep and returns to x1 mix
      const bassFilter = mockCtx.createBiquadFilter.mock.results[0]?.value;
      bassFilter.frequency.linearRampToValueAtTime.mockClear();

      gameEvents.emit('coherence:changed', {
        value: 0,
        tier: 'x1',
        raw: 0,
        styleScore: 250,
        decoherence: true
      });
      expect(soundManager.getBgmLayerGains()).toEqual({
        bass: 1.0,
        arp: 0.15,
        percussion: 0.0,
        lead: 0.0
      });
      expect(bassFilter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(
        220,
        mockCtx.currentTime + 0.2
      );
    });

    it('remains 100% safe without an AudioContext (headless / muted)', () => {
      const headlessSm = new SoundManager();
      headlessSm.setContext(null);
      headlessSm.setMuted(true);
      expect(() => {
        headlessSm.setCoherence(0.9, 'HYPER');
        expect(headlessSm.getBgmLayerGains().lead).toBe(0.9);
        expect(headlessSm.getCurrentBpm()).toBeGreaterThan(0);
        expect(headlessSm.advanceFlowCombo()).toBeGreaterThan(0);
        headlessSm.playWormholeSound();
        headlessSm.playGhostSurfSound();
        headlessSm.playDecoherence();
        headlessSm.destroy();
      }).not.toThrow();
    });
  });

  describe('destroy', () => {
    it('stops BGM, unhooks listeners, and closes audio context', () => {
      soundManager.startBgm();
      soundManager.destroy();

      expect(soundManager.getIsBgmPlaying()).toBe(false);
      expect(mockCtx.close).toHaveBeenCalled();
    });
  });

  describe('Wave 4 enriched bgm:beat and bgm:geiger signals', () => {
    it('emits enriched bgm:beat payload and fires bgm:geiger only on Z >= 57 for steps mod 4==1 or mod 7==0', async () => {
      const { gameEvents } = await import('../tools/gameEvents');
      const beatPayloads: Array<Record<string, unknown>> = [];
      const geigerPayloads: Array<{ step: number; atomicNumber: number }> = [];
      const unsubBeat = gameEvents.on('bgm:beat', (p) => beatPayloads.push(p));
      const unsubGeiger = gameEvents.on('bgm:geiger', (p) => geigerPayloads.push(p));

      const sm = soundManager as unknown as {
        scheduleStep: (time: number, step: number, stepDuration: number, bpm?: number) => void;
      };

      soundManager.setAtomicNumber(18);
      soundManager.setCoherence(0.9, 'HYPER');
      soundManager.startBgm();
      beatPayloads.length = 0;
      geigerPayloads.length = 0;

      sm.scheduleStep(1.0, 0, 0.125, 128);
      sm.scheduleStep(1.5, 4, 0.125, 128);
      expect(beatPayloads[0]).toMatchObject({
        step: 0,
        isDownbeat: true,
        coherenceTier: 'HYPER',
        chordIndex: 0
      });
      expect(beatPayloads[1]).toMatchObject({
        step: 4,
        isDownbeat: false,
        coherenceTier: 'HYPER',
        chordIndex: expect.any(Number)
      });
      expect(geigerPayloads).toHaveLength(0);

      // Z = 92 (Actinide/heavy geigerPulse profile): fires on step 1, 5, 7, 9, ...
      soundManager.setAtomicNumber(92);
      sm.scheduleStep(2.0, 0, 0.125, 128);
      sm.scheduleStep(2.125, 1, 0.125, 128);
      sm.scheduleStep(2.25, 2, 0.125, 128);
      sm.scheduleStep(2.875, 7, 0.125, 128);
      expect(geigerPayloads).toEqual([
        { step: 0, atomicNumber: 92 },
        { step: 1, atomicNumber: 92 },
        { step: 7, atomicNumber: 92 }
      ]);

      unsubBeat();
      unsubGeiger();
    });
  });

  describe('Wave 4 lab acoustics, foleys, spectroscope & menu ambient', () => {
    it('tracks pause LPF state and silences active wall-slide friction on pause/mute', () => {
      soundManager.setPaused(true);
      expect(soundManager.getIsPaused()).toBe(true);
      soundManager.setPaused(false);
      expect(soundManager.getIsPaused()).toBe(false);

      // Headless noise buffer should let wall-slide activate and silence cleanly
      soundManager.setWallSlideActive(true, 0.7, -0.3);
      expect(soundManager.getIsWallSlideActive()).toBe(true);
      soundManager.setPaused(true);
      expect(soundManager.getIsWallSlideActive()).toBe(false);
      soundManager.setPaused(false);
      soundManager.setWallSlideActive(true, 0.8, 0.25);
      expect(soundManager.getIsWallSlideActive()).toBe(true);
      soundManager.setMuted(true);
      expect(soundManager.getIsWallSlideActive()).toBe(false);
    });

    it('synthesizes material landings, liquid splash, bumper gong, UI clicks & spectroscope notes safely', () => {
      mockCtx.createOscillator.mockClear();
      soundManager.playLand('solid', 0.8, -0.4);
      soundManager.playLand('cryo', 0.9, 0.3);
      soundManager.playLand('plasma', 0.7, 0);
      soundManager.playLand('decay', 0.6, 0.2);
      soundManager.playLand('plate', 0.5, -0.1);
      soundManager.playLiquidSplash(false, -0.2);
      soundManager.playLiquidSplash(true, 0.2);
      soundManager.playBumperGong(0.4);
      soundManager.playUiClick('press');
      soundManager.playUiClick('toggle');
      soundManager.playUiClick('back');
      soundManager.playElementSpectroNote(26);
      expect(mockCtx.createOscillator.mock.calls.length).toBeGreaterThanOrEqual(12);
    });

    it('exposes accurate isAudioActive state and notifies listeners for menu ambient and BGM', async () => {
      mockCtx.state = 'running';
      const states: boolean[] = [];
      const unsub = soundManager.onAudioStateChange((active) => states.push(active));
      expect(soundManager.isAudioActive()).toBe(false);

      soundManager.startMenuAmbient(1);
      expect(soundManager.isAudioActive()).toBe(true);
      soundManager.stopMenuAmbient();
      expect(soundManager.isAudioActive()).toBe(false);

      soundManager.startBgm();
      expect(soundManager.isAudioActive()).toBe(true);
      soundManager.setMuted(true);
      expect(soundManager.isAudioActive()).toBe(false);
      soundManager.stopBgm();
      expect(states).toContain(true);
      expect(states).toContain(false);
      unsub();
    });
  });

  describe('Wave 4 Craft V2: bug fixes, submersion LPF, 7 family room IRs, tension & wow themes', () => {
    it('routes playElementSpectroNote to sfxGain (dry+wet) rather than exclusively reverbSendGain', () => {
      mockCtx.createOscillator.mockClear();
      mockCtx.createGain.mockClear();
      soundManager.playElementSpectroNote(26);
      const gainNodes = mockCtx.createGain.mock.results.map((r) => r.value);
      // Primary envelope gain connects to sfxGain (created at index 1 in setupAudioGraph)
      const mainGain = gainNodes[0];
      expect(mainGain.connect).toHaveBeenCalled();
      const target = mainGain.connect.mock.calls[0][0];
      expect(target).toBe((soundManager as unknown as { sfxGain: unknown }).sfxGain);
    });

    it('routes playTunnelSound FM modulator through modGain into carrier.frequency', () => {
      mockCtx.createOscillator.mockClear();
      mockCtx.createGain.mockClear();
      soundManager.playTunnelSound();
      const carrier = mockCtx.createOscillator.mock.results[0]?.value;
      const modulator = mockCtx.createOscillator.mock.results[1]?.value;
      const modGain = mockCtx.createGain.mock.results[1]?.value;
      expect(modulator.connect).toHaveBeenCalledWith(modGain);
      expect(modGain.connect).toHaveBeenCalledWith(carrier.frequency);
    });

    it('schedules recovery ramps on bgmBassFilter and bgmLeadFilter after playDecoherence sweep', () => {
      soundManager.setAtomicNumber(2);
      soundManager.setCoherence(0.5, 'x2');
      const bassFilter = mockCtx.createBiquadFilter.mock.results[0]?.value;
      const leadFilter = mockCtx.createBiquadFilter.mock.results[1]?.value;
      bassFilter.frequency.linearRampToValueAtTime.mockClear();
      leadFilter.frequency.linearRampToValueAtTime.mockClear();

      soundManager.playDecoherence();
      const now = mockCtx.currentTime;
      expect(bassFilter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(220, now + 0.2);
      expect(bassFilter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(
        soundManager.getBassCutoffFrequency(),
        expect.closeTo(now + 0.65, 5)
      );
      expect(leadFilter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(260, now + 0.2);
      expect(leadFilter.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(
        expect.any(Number),
        expect.closeTo(now + 0.65, 5)
      );
    });

    it('tracks submerged LPF state and resets cleanly on stopBgm', () => {
      expect(soundManager.isSubmergedState()).toBe(false);
      soundManager.setSubmerged(true);
      expect(soundManager.isSubmergedState()).toBe(true);
      soundManager.setSubmerged(false);
      expect(soundManager.isSubmergedState()).toBe(false);

      soundManager.startBgm();
      soundManager.setSubmerged(true);
      expect(soundManager.isSubmergedState()).toBe(true);
      soundManager.stopBgm();
      expect(soundManager.isSubmergedState()).toBe(false);
    });

    it('exposes 7 distinct family room reverb specs and caches procedural IR buffers per family', async () => {
      const { getFamilyRoomReverbSpec } = await import('./SoundManager');
      const families = [
        'noble_gas',
        'alkali_alkaline_earth',
        'transition_metal',
        'nonmetal_halogen',
        'lanthanide_actinide',
        'metalloid',
        'post_transition'
      ] as const;

      const specs = families.map((f) => getFamilyRoomReverbSpec(f));
      expect(new Set(specs.map((s) => `${s.decaySec}-${s.lpfHz}`)).size).toBe(7);

      const convolverCtx = {
        ...createMockAudioContext(),
        createConvolver: vi.fn(() => ({
          ...createMockAudioNode(),
          buffer: null as AudioBuffer | null
        }))
      };
      const sm = new SoundManager();
      sm.setContext(convolverCtx as unknown as AudioContext);
      const callsAfterInit = convolverCtx.createBuffer.mock.calls.length;

      // Switch to transition metal (Z=26) -> builds 1 IR, then back and forth -> cached!
      sm.setAtomicNumber(26);
      const afterIron = convolverCtx.createBuffer.mock.calls.length;
      expect(afterIron).toBeGreaterThan(callsAfterInit);

      sm.setAtomicNumber(1);
      sm.setAtomicNumber(26);
      expect(convolverCtx.createBuffer.mock.calls.length).toBe(afterIron);
      sm.destroy();
    });

    it('keeps continuous harmonic tension silent below threshold and caps gain <= 0.06', () => {
      soundManager.setTensionState({ tetherTension: 0.5, portalProximity: 0 });
      expect(soundManager.getTensionGain()).toBe(0);

      soundManager.setTensionState({ tetherTension: 0.65, portalProximity: 0 });
      expect(soundManager.getTensionGain()).toBe(0);

      soundManager.setTensionState({ tetherTension: 0.85, portalProximity: 0 });
      expect(soundManager.getTensionGain()).toBeGreaterThan(0);
      expect(soundManager.getTensionGain()).toBeLessThanOrEqual(0.06);

      soundManager.setTensionState({ tetherTension: 1, portalProximity: 1 });
      expect(soundManager.getTensionGain()).toBe(0.06);

      soundManager.setMuted(true);
      expect(soundManager.getTensionGain()).toBe(0);
    });

    it('scores newly wired events and all 3 unique wow acoustic signatures safely', () => {
      mockCtx.createOscillator.mockClear();
      expect(() => {
        gameEvents.emit('hero:near_miss', {
          hazardId: 's1',
          distPx: 4,
          extreme: true,
          x: 120,
          y: 240,
          dirX: 1,
          dirY: 0
        });
        gameEvents.emit('platform:cracked_break', { x: 200, y: 300 });
        gameEvents.emit('hero:fusion', { x: 200, y: 200, fusionStack: 2 });
        gameEvents.emit('hero:fission', { x: 200, y: 200 });
        gameEvents.emit('hero:screen_wrap', { axis: 'x', x: 0, y: 100 });
        gameEvents.emit('hero:broglie_crystallize', { count: 1, durationMs: 2000 });
        gameEvents.emit('checkpoint:reach', { index: 0, x: 100, y: 100 });
        gameEvents.emit('hero:portal_docked', { isBeta: true });
        gameEvents.emit('hero:focus_switch', { fromId: 1, toId: 2 });
        gameEvents.emit('tether:pylon_hook', { x: 150, y: 150 });
        gameEvents.emit('accelerator:shield_block', { remainingCharges: 0 });
        gameEvents.emit('wow:iron_collapse', { level: 26 });
        gameEvents.emit('wow:supernova_shockwave', { level: 27 });
        gameEvents.emit('wow:oganesson_constellation', { level: 118 });
      }).not.toThrow();

      expect(mockCtx.createOscillator.mock.calls.length).toBeGreaterThanOrEqual(20);
    });
  });
});
