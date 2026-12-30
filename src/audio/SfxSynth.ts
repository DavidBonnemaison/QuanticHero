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
