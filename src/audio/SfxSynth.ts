import type { CoherenceTier, ParticleType } from '../types';
import { resumeAudioContextIfNeeded } from './AudioLifecycle';
import { FLOW_COMBO_MAX_STEP, semitonesToHz } from './BgmSequencer';

export interface SfxHost {
  readonly isMuted: boolean;
  readonly sfxGain: GainNode | null;
  readonly bgmGain: GainNode | null;
  readonly bgmDuckGain: GainNode | null;
  readonly bgmBassFilter: BiquadFilterNode | null;
  readonly bgmLeadFilter: BiquadFilterNode | null;
  readonly noiseBuffer: AudioBuffer | null;
  ensureContext(): AudioContext | null;
  createPannedOutput(pan?: number): AudioNode | null;
  getAdaptiveBgmGain(): number;
  getBassCutoffFrequency(): number;
  getLeadFilterCutoffFrequency(): number;
  getQuantizedFrequency(stepOffset: number, octaveShift?: number): number;
  resetFlowCombo(): void;
  resumeContextIfNeeded(ctx: AudioContext): void;
}

const DECOHERENCE_SWEEP_SEC = 0.2;
const DECOHERENCE_RECOVERY_SEC = 0.45;

/**
 * Helpers for leak-free Web Audio SFX node lifetimes.
 * Automatically disconnects transient sources, gains, filters, and stereo panners on end.
 */
export function autoDisconnectOnEnded(
  source: AudioScheduledSourceNode | null | undefined,
  nodes: Array<AudioNode | null | undefined>
): void {
  if (!source) return;
  try {
    source.onended = () => {
      try {
        source.disconnect?.();
      } catch {
        // ignore disconnect race
      }
      for (let i = 0; i < nodes.length; i++) {
        try {
          nodes[i]?.disconnect?.();
        } catch {
          // ignore disconnect race
        }
      }
    };
  } catch {
    // ignore mocks lacking writable onended
  }
}

/**
 * Manages the continuous looped wall-slide bandpass noise voice.
 * Properly stops and disconnects the AudioBufferSourceNode after fade-out when idle
 * instead of leaving an infinite noise loop running for the entire session.
 */
export class WallSlideVoice {
  private noise: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  private panner: StereoPannerNode | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private active = false;

  public isActive(): boolean {
    return this.active;
  }

  public setActive(
    active: boolean,
    ctx: AudioContext | null,
    sfxGain: GainNode | null,
    noiseBuffer: AudioBuffer | null,
    speedRatio = 0.6,
    pan?: number
  ): void {
    if (!active) {
      this.active = false;
      if (this.gain && ctx) {
        try {
          const now = ctx.currentTime;
          this.gain.gain.cancelScheduledValues?.(now);
          this.gain.gain.setTargetAtTime?.(0, now, 0.03);
        } catch {
          // safe fallback
        }
      }
      this.scheduleStop();
      return;
    }

    if (!ctx || !sfxGain || !noiseBuffer) return;
    if (this.stopTimer !== null) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }

    try {
      const now = ctx.currentTime;
      if (!this.noise || !this.gain || !this.filter) {
        if (
          typeof ctx.createBufferSource !== 'function' ||
          typeof ctx.createBiquadFilter !== 'function'
        ) {
          return;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime?.(1400, now);
        filter.Q.setValueAtTime?.(2.4, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);

        noise.connect(filter);
        filter.connect(gain);
        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime?.(Math.max(-0.55, Math.min(0.55, pan ?? 0)), now);
          gain.connect(panner);
          panner.connect(sfxGain);
          this.panner = panner;
        } else {
          gain.connect(sfxGain);
          this.panner = null;
        }

        noise.start(now);
        this.noise = noise;
        this.filter = filter;
        this.gain = gain;
      }

      const clampedSpeed = Math.max(0.15, Math.min(1, speedRatio));
      this.filter?.frequency.setTargetAtTime?.(1100 + clampedSpeed * 900, now, 0.04);
      this.gain?.gain.setTargetAtTime?.(0.032 * clampedSpeed, now, 0.04);
      if (this.panner && pan !== undefined) {
        this.panner.pan.setTargetAtTime?.(Math.max(-0.55, Math.min(0.55, pan)), now, 0.04);
      }
      this.active = true;
    } catch {
      this.active = false;
    }
  }

  private scheduleStop(): void {
    if (!this.noise || this.stopTimer !== null) return;
    this.stopTimer = setTimeout(() => {
      this.stopTimer = null;
      if (!this.active) {
        this.dispose();
      }
    }, 180);
  }

  public dispose(): void {
    if (this.stopTimer !== null) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    this.active = false;
    if (this.noise) {
      try {
        this.noise.stop();
      } catch {
        // already stopped
      }
      try {
        this.noise.disconnect?.();
      } catch {
        // ignore
      }
      this.noise = null;
    }
    try {
      this.filter?.disconnect?.();
      this.gain?.disconnect?.();
      this.panner?.disconnect?.();
    } catch {
      // ignore
    }
    this.filter = null;
    this.gain = null;
    this.panner = null;
  }
}

export function sfxPlayDuplicate(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.22;

    // Channel 1: Left panned
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.exponentialRampToValueAtTime(550, now + duration);

    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Channel 2: Right panned + slightly detuned (binaural beating)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(226, now); // ~6Hz detune for phase beating
    osc2.frequency.exponentialRampToValueAtTime(562, now + duration);

    gain2.gain.setValueAtTime(0.001, now);
    gain2.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Stereo panning if supported, otherwise direct connection
    if (typeof ctx.createStereoPanner === 'function') {
      const panLeft = ctx.createStereoPanner();
      panLeft.pan.setValueAtTime(-0.7, now);
      osc1.connect(gain1);
      gain1.connect(panLeft);
      panLeft.connect(host.sfxGain);

      const panRight = ctx.createStereoPanner();
      panRight.pan.setValueAtTime(0.7, now);
      osc2.connect(gain2);
      gain2.connect(panRight);
      panRight.connect(host.sfxGain);
    } else {
      osc1.connect(gain1);
      gain1.connect(host.sfxGain);
      osc2.connect(gain2);
      gain2.connect(host.sfxGain);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.01);
    osc2.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayParticleCollect(host: SfxHost, type?: ParticleType): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    // Quantized arpeggio onto the active BGM chord degrees (1st, 3rd, 5th, 7th, 9th)
    let freqs: number[];
    if (type === 'timeDilation') {
      freqs = [
        host.getQuantizedFrequency(4, 1),
        host.getQuantizedFrequency(3, 1),
        host.getQuantizedFrequency(2, 1),
        host.getQuantizedFrequency(0, 1)
      ];
    } else if (type === 'speed' || type === 'antiGravity' || type === 'lowGravity') {
      freqs = [
        host.getQuantizedFrequency(0, 1),
        host.getQuantizedFrequency(1, 1),
        host.getQuantizedFrequency(2, 1),
        host.getQuantizedFrequency(3, 1),
        host.getQuantizedFrequency(4, 1)
      ];
    } else {
      freqs = [
        host.getQuantizedFrequency(0, 1),
        host.getQuantizedFrequency(1, 1),
        host.getQuantizedFrequency(2, 1),
        host.getQuantizedFrequency(0, 2)
      ];
    }

    const noteDuration = 0.045;
    freqs.forEach((freq, idx) => {
      const noteStart = now + idx * noteDuration;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteStart);

      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.linearRampToValueAtTime(0.32, noteStart + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, noteStart + noteDuration + 0.06);

      osc.connect(gain);
      gain.connect(host.sfxGain);

      osc.start(noteStart);
      osc.stop(noteStart + noteDuration + 0.07);
    });
  } catch {
    // safe fallback
  }
}

export function sfxPlayVictory(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.45;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(5, now);
    filter.frequency.setValueAtTime(350, now);
    filter.frequency.exponentialRampToValueAtTime(4500, now + duration);
    filter.connect(host.sfxGain);

    // Cascade of harmonic notes
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760];
    const step = duration / notes.length;

    notes.forEach((freq, i) => {
      const noteStart = now + i * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteStart);

      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.linearRampToValueAtTime(0.2, noteStart + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, noteStart + step * 1.5);

      osc.connect(gain);
      gain.connect(filter);

      osc.start(noteStart);
      osc.stop(noteStart + step * 1.6);
    });
  } catch {
    // safe fallback
  }
}

export function sfxPlayDeath(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.28;

    // 1. Noise burst with sweeping lowpass filter
    if (host.noiseBuffer) {
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = host.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, now);
      filter.frequency.exponentialRampToValueAtTime(60, now + duration);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.35, now + 0.005);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(host.sfxGain);

      noiseSource.start(now);
      noiseSource.stop(now + duration + 0.01);
    }

    // 2. Sub-bass punch (pitch drop 130 -> 30 Hz)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(130, now);
    subOsc.frequency.exponentialRampToValueAtTime(30, now + duration);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.3, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    subOsc.connect(subGain);
    subGain.connect(host.sfxGain);

    subOsc.start(now);
    subOsc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayTunnelSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.24;

    const carrier = ctx.createOscillator();
    const carrierGain = ctx.createGain();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(300, now);
    carrier.frequency.exponentialRampToValueAtTime(900, now + duration);

    // FM modulator
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(75, now);
    modulator.frequency.exponentialRampToValueAtTime(150, now + duration);
    modGain.gain.setValueAtTime(120, now);
    modGain.gain.linearRampToValueAtTime(10, now + duration);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    carrierGain.gain.setValueAtTime(0.001, now);
    carrierGain.gain.linearRampToValueAtTime(0.28, now + 0.01);
    carrierGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    carrier.connect(carrierGain);
    carrierGain.connect(host.sfxGain);

    modulator.start(now);
    carrier.start(now);
    modulator.stop(now + duration + 0.01);
    carrier.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayPhaseShiftSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.06;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(8, now);
    filter.connect(host.sfxGain);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(2800, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(filter);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayPauliBlastSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.3;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(10, now);
    filter.frequency.setValueAtTime(2800, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + duration);
    filter.connect(host.sfxGain);

    // Overdriven square wave
    const sqOsc = ctx.createOscillator();
    const sqGain = ctx.createGain();
    sqOsc.type = 'square';
    sqOsc.frequency.setValueAtTime(220, now);
    sqOsc.frequency.exponentialRampToValueAtTime(60, now + duration);

    sqGain.gain.setValueAtTime(0.001, now);
    sqGain.gain.linearRampToValueAtTime(0.35, now + 0.005);
    sqGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    sqOsc.connect(sqGain);
    sqGain.connect(filter);

    // Kinetic sub-bass kick
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(150, now);
    subOsc.frequency.exponentialRampToValueAtTime(35, now + duration);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.3, now + 0.006);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    subOsc.connect(subGain);
    subGain.connect(host.sfxGain);

    sqOsc.start(now);
    subOsc.start(now);
    sqOsc.stop(now + duration + 0.01);
    subOsc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayTimeDilationSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.52;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sine';

    // Pitch sweep downward
    osc1.frequency.setValueAtTime(780, now);
    osc1.frequency.exponentialRampToValueAtTime(170, now + duration);

    // Detuned pair for spatial beating
    osc2.frequency.setValueAtTime(784, now);
    osc2.frequency.exponentialRampToValueAtTime(172, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2000, now);
    filter.frequency.exponentialRampToValueAtTime(350, now + duration);
    filter.Q.setValueAtTime(4, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(host.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.01);
    osc2.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayTimeRestoreSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.24;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + duration);
    filter.Q.setValueAtTime(2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(host.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayDecaySound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.25;

    // Noise crackle bursts
    if (host.noiseBuffer) {
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = host.noiseBuffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(2500, now);
      bandpass.Q.setValueAtTime(6, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.3, now + 0.008);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noiseSource.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(host.sfxGain);

      noiseSource.start(now);
      noiseSource.stop(now + duration + 0.01);
    }

    // Decaying discharge tone
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + duration);

    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.18, now + 0.01);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(host.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayBounceSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.1;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const baseFreq = host.getQuantizedFrequency(undefined, 0);
    const peakFreq = host.getQuantizedFrequency(2, 1);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.linearRampToValueAtTime(peakFreq, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.85, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(host.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlaySynthLandingSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.18;

    const freq = host.getQuantizedFrequency(undefined, 1);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.5, now);
    filter.frequency.setValueAtTime(freq * 4, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.2), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(host.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayMechanicalClick(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.04);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(host.sfxGain);

    osc.start(now);
    osc.stop(now + 0.045);
  } catch {
    // safe fallback
  }
}

export function sfxPlayCoherenceTierUp(host: SfxHost, tier: CoherenceTier): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const notes =
      tier === 'HYPER'
        ? [
            host.getQuantizedFrequency(0, 1),
            host.getQuantizedFrequency(2, 1),
            host.getQuantizedFrequency(4, 1),
            host.getQuantizedFrequency(0, 2)
          ]
        : tier === 'x3'
          ? [
              host.getQuantizedFrequency(0, 1),
              host.getQuantizedFrequency(1, 1),
              host.getQuantizedFrequency(2, 1)
            ]
          : [host.getQuantizedFrequency(0, 1), host.getQuantizedFrequency(2, 1)];

    const spacing = 0.045;
    notes.forEach((freq, idx) => {
      const start = now + idx * spacing;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tier === 'HYPER' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const peak = tier === 'HYPER' ? 0.24 : 0.18;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  } catch {
    // safe fallback
  }
}

export function sfxPlayDiveSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.15;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);

    if (host.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = host.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(400, now + duration);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.16, now + 0.01);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(host.sfxGain);
      noise.start(now);
      noise.stop(now + duration + 0.01);
    }
  } catch {
    // safe fallback
  }
}

export function sfxPlayWaveDashSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.16;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    const root = host.getQuantizedFrequency(0, 1);
    const fifth = host.getQuantizedFrequency(2, 1);
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(root * 0.75, now);
    osc1.frequency.exponentialRampToValueAtTime(fifth * 1.5, now + duration);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(root, now);
    osc2.frequency.exponentialRampToValueAtTime(fifth * 2, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(host.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.01);
    osc2.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayWormholeSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.2;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = host.getQuantizedFrequency(0, 1);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.65, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayGhostSurfSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.14;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const freq = host.getQuantizedFrequency(2, 1);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayDecoherence(host: SfxHost): void {
  host.resetFlowCombo();
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const duration = 0.22;

    // 200 ms downward BGM filter sweep before settling smoothly back to active mix
    if (host.bgmBassFilter) {
      host.bgmBassFilter.frequency.cancelScheduledValues(now);
      host.bgmBassFilter.frequency.setValueAtTime(host.bgmBassFilter.frequency.value, now);
      host.bgmBassFilter.frequency.linearRampToValueAtTime(220, now + DECOHERENCE_SWEEP_SEC);
      host.bgmBassFilter.frequency.linearRampToValueAtTime(
        host.getBassCutoffFrequency(),
        now + DECOHERENCE_SWEEP_SEC + DECOHERENCE_RECOVERY_SEC
      );
    }
    if (host.bgmLeadFilter) {
      host.bgmLeadFilter.frequency.cancelScheduledValues(now);
      host.bgmLeadFilter.frequency.setValueAtTime(host.bgmLeadFilter.frequency.value, now);
      host.bgmLeadFilter.frequency.linearRampToValueAtTime(260, now + DECOHERENCE_SWEEP_SEC);
      host.bgmLeadFilter.frequency.linearRampToValueAtTime(
        host.getLeadFilterCutoffFrequency(),
        now + DECOHERENCE_SWEEP_SEC + DECOHERENCE_RECOVERY_SEC
      );
    }

    if (host.noiseBuffer) {
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = host.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(4, now);
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.linearRampToValueAtTime(260, now + duration);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      noiseGain.gain.linearRampToValueAtTime(0.001, now + duration);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(host.sfxGain);

      noiseSource.start(now);
      noiseSource.stop(now + duration + 0.01);
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.linearRampToValueAtTime(110, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.012);
    gain.gain.linearRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(host.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // safe fallback
  }
}

export function sfxPlayPlasmaChord(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const freqs = [
      host.getQuantizedFrequency(0, 1),
      host.getQuantizedFrequency(2, 1),
      host.getQuantizedFrequency(4, 1),
      host.getQuantizedFrequency(0, 2)
    ];
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.18);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch {
    // safe fallback
  }
}

export function sfxPlayBellViolationChord(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    // Celestial Lydian/Maj9 harmonic chord
    const freqs = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.035;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(start);
      osc.stop(start + 0.68);
    });
  } catch {
    // safe fallback
  }
}

export function sfxPlayTimeLoopTick(host: SfxHost, remainingMs = 500): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const urgency = Math.max(0, Math.min(1, 1 - remainingMs / 1000));
    const freq = 980 + urgency * 420;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11 + urgency * 0.06, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // safe fallback
  }
}

export function sfxPlayTimeLoopRewind(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;
    const sweep = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(220, now);
    sweep.frequency.exponentialRampToValueAtTime(880, now + 0.14);
    sweep.frequency.exponentialRampToValueAtTime(440, now + 0.22);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.0, now);
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.16);

    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

    sweep.connect(filter);
    filter.connect(sweepGain);
    sweepGain.connect(host.sfxGain);
    sweep.start(now);
    sweep.stop(now + 0.24);

    // Subtle harmonic lock-in chime
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(1046.5, now + 0.09);
    chimeGain.gain.setValueAtTime(0.001, now + 0.09);
    chimeGain.gain.linearRampToValueAtTime(0.1, now + 0.11);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    chime.connect(chimeGain);
    chimeGain.connect(host.sfxGain);
    chime.start(now + 0.09);
    chime.stop(now + 0.27);
  } catch {
    // safe fallback
  }
}

export function sfxPlayCollapseSnap(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);

  try {
    const now = ctx.currentTime;

    // 1. Sharp crystalline collapse snap (rapid downward pitch lock)
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(6.0, now);
    bandpass.frequency.setValueAtTime(2400, now);
    bandpass.frequency.exponentialRampToValueAtTime(780, now + 0.085);

    snapOsc.type = 'triangle';
    snapOsc.frequency.setValueAtTime(1680, now);
    snapOsc.frequency.exponentialRampToValueAtTime(520, now + 0.085);

    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.24, now + 0.004);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    snapOsc.connect(bandpass);
    bandpass.connect(snapGain);
    snapGain.connect(host.sfxGain);
    snapOsc.start(now);
    snapOsc.stop(now + 0.095);

    // 2. Eigenstate harmonic lock ping
    const lockOsc = ctx.createOscillator();
    const lockGain = ctx.createGain();
    lockOsc.type = 'sine';
    lockOsc.frequency.setValueAtTime(1046.5, now + 0.025);
    lockOsc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.14);

    lockGain.gain.setValueAtTime(0.001, now + 0.025);
    lockGain.gain.linearRampToValueAtTime(0.12, now + 0.035);
    lockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    lockOsc.connect(lockGain);
    lockGain.connect(host.sfxGain);
    lockOsc.start(now + 0.025);
    lockOsc.stop(now + 0.17);
  } catch {
    // safe fallback
  }
}

export function sfxPlayNearMissWhoosh(host: SfxHost, extreme: boolean, pan?: number): void {
  const ctx = host.ensureContext();
  const out = host.createPannedOutput(pan);
  if (!ctx || !out || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const dur = extreme ? 0.14 : 0.095;
    if (host.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = host.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(extreme ? 4.2 : 2.8, now);
      bp.frequency.setValueAtTime(extreme ? 2800 : 1900, now);
      bp.frequency.exponentialRampToValueAtTime(750, now + dur);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(extreme ? 0.13 : 0.075, now + 0.01);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(out);
      noise.start(now);
      noise.stop(now + dur + 0.01);
    }
    if (extreme) {
      const spark = ctx.createOscillator();
      const sGain = ctx.createGain();
      spark.type = 'triangle';
      const base = host.getQuantizedFrequency(2, 2);
      spark.frequency.setValueAtTime(base, now);
      spark.frequency.exponentialRampToValueAtTime(base * 1.18, now + 0.09);
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(0.09, now + 0.006);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      spark.connect(sGain);
      sGain.connect(out);
      spark.start(now);
      spark.stop(now + 0.13);
    }
  } catch {
    // safe fallback
  }
}

export function sfxPlayCrackedBreakSound(host: SfxHost, pan?: number): void {
  const ctx = host.ensureContext();
  const out = host.createPannedOutput(pan);
  if (!ctx || !out || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const dur = 0.16;
    if (host.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = host.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.2, now);
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(380, now + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(gain);
      gain.connect(out);
      noise.start(now);
      noise.stop(now + dur + 0.01);
    }
    const snap = ctx.createOscillator();
    const sGain = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(260, now);
    snap.frequency.exponentialRampToValueAtTime(75, now + 0.09);
    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    snap.connect(sGain);
    sGain.connect(out);
    snap.start(now);
    snap.stop(now + 0.11);
  } catch {
    // safe fallback
  }
}

export function sfxPlayFusionChord(host: SfxHost, fusionStack = 1): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const root = host.getQuantizedFrequency(0, 0) * Math.min(1.5, 1 + (fusionStack - 1) * 0.08);
    const freqs = [root, root * 1.5];
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.94, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch {
    // safe fallback
  }
}

export function sfxPlayFissionSplit(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const base = host.getQuantizedFrequency(1, 1);
    for (const ratio of [1.22, 0.78]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * ratio, now + 0.12);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // safe fallback
  }
}

export function sfxPlayScreenWrapPhase(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const base = host.getQuantizedFrequency(0, 1);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // safe fallback
  }
}

export function sfxPlayCrystallizeChime(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const freqs = [
      host.getQuantizedFrequency(0, 2),
      host.getQuantizedFrequency(2, 2),
      host.getQuantizedFrequency(3, 2)
    ];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.025;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
    // safe fallback
  }
}

export function sfxPlayCheckpointChime(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const freq = host.getQuantizedFrequency(2, 1);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // safe fallback
  }
}

export function sfxPlayPortalDockChime(host: SfxHost, isBeta: boolean): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const freq = host.getQuantizedFrequency(isBeta ? 2 : 0, 1);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  } catch {
    // safe fallback
  }
}

export function sfxPlayFocusSwitchTick(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.032);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  } catch {
    // safe fallback
  }
}

export function sfxPlayPylonHookClack(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(host.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    // safe fallback
  }
}

export function sfxPlayShieldBlockSound(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    for (const freq of [392, 784, 1176]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.24);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  } catch {
    // safe fallback
  }
}

export function sfxPlayWowIronCollapse(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const silenceGateSec = 0.25;
    const startTime = now + silenceGateSec;
    const dur = 0.72;

    // Hard 250 ms silence gate on BGM before collapse transient
    const duckNode = host.bgmDuckGain ?? host.bgmGain;
    if (duckNode?.gain) {
      const prevGain = host.bgmDuckGain ? 1 : host.getAdaptiveBgmGain();
      duckNode.gain.cancelScheduledValues?.(now);
      duckNode.gain.setValueAtTime?.(0.0001, now);
      duckNode.gain.setValueAtTime?.(0.0001, startTime);
      duckNode.gain.linearRampToValueAtTime?.(prevGain, startTime + 0.55);
    }

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, startTime);
    sub.frequency.exponentialRampToValueAtTime(42, startTime + dur);
    subGain.gain.setValueAtTime(0.001, startTime);
    subGain.gain.linearRampToValueAtTime(0.28, startTime + 0.015);
    subGain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    sub.connect(subGain);
    subGain.connect(host.sfxGain);
    sub.start(startTime);
    sub.stop(startTime + dur + 0.02);

    // Inharmonic metallic bell partials
    const partials = [146.83, 293.66 * 1.41, 440 * 1.18];
    partials.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, startTime);
      osc.frequency.exponentialRampToValueAtTime(f * 0.78, startTime + dur);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.09 / (i + 1), startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur * 0.9);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, startTime);
      lp.frequency.exponentialRampToValueAtTime(280, startTime + dur);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(startTime);
      osc.stop(startTime + dur);
    });
  } catch {
    // safe fallback
  }
}

export function sfxPlayWowSupernovaShockwave(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const dur = 0.8;
    if (host.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = host.noiseBuffer;
      noise.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.8, now);
      bp.frequency.setValueAtTime(220, now);
      bp.frequency.exponentialRampToValueAtTime(3200, now + 0.24);
      bp.frequency.exponentialRampToValueAtTime(420, now + dur);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.18, now + 0.04);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(host.sfxGain);
      autoDisconnectOnEnded(noise, [bp, nGain]);
      noise.start(now);
      noise.stop(now + dur + 0.02);
    }

    const chord = [293.66, 369.99, 440, 554.37, 659.25];
    chord.forEach((freq, idx) => {
      const start = now + idx * 0.03;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.85);
      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(start);
      osc.stop(start + dur);
    });
  } catch {
    // safe fallback
  }
}

export function sfxPlayWowOganessonConstellation(host: SfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx || !host.sfxGain || host.isMuted) return;
  host.resumeContextIfNeeded(ctx);
  try {
    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 493.88, 739.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(gain);
      gain.connect(host.sfxGain);
      osc.start(start);
      osc.stop(start + 0.68);
    });
  } catch {
    // safe fallback
  }
}
