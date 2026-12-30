export const CONCENTRATION_DEATH_THRESHOLD = 4;
export const CONCENTRATION_TREBLE_FACTOR = 0.8;

/**
 * Coordinates procedural BGM step scheduling with:
 * - Drift clamp to prevent note flamming after main-thread/tab hitches
 * - Audio-time-aligned beat event dispatch (eliminating the 120 ms lookahead lead desync)
 * - Adaptive "Concentration Bubble" softening treble/arp by -20% after 4 deaths on a checkpoint
 */
export class BgmSequencer {
  private timer: ReturnType<typeof setInterval> | null = null;
  private beatTimers = new Set<ReturnType<typeof setTimeout>>();
  private currentStep = 0;
  private nextNoteTime = 0;
  private playing = false;
  private concentrationSoftened = false;
  private deathsAtCheckpoint = 0;

  public isPlaying(): boolean {
    return this.playing;
  }

  public getCurrentStep(): number {
    return this.currentStep;
  }

  public isConcentrationSoftened(): boolean {
    return this.concentrationSoftened;
  }

  public getDeathsAtCheckpoint(): number {
    return this.deathsAtCheckpoint;
  }

  public getTrebleScale(): number {
    return this.concentrationSoftened ? CONCENTRATION_TREBLE_FACTOR : 1;
  }

  public recordDeath(): boolean {
    this.deathsAtCheckpoint += 1;
    if (this.deathsAtCheckpoint >= CONCENTRATION_DEATH_THRESHOLD && !this.concentrationSoftened) {
      this.concentrationSoftened = true;
      return true;
    }
    return false;
  }

  public resetConcentration(): boolean {
    const wasSoftened = this.concentrationSoftened;
    this.deathsAtCheckpoint = 0;
    this.concentrationSoftened = false;
    return wasSoftened;
  }

  public setConcentrationSoftened(active: boolean): void {
    this.concentrationSoftened = active;
    if (!active) {
      this.deathsAtCheckpoint = 0;
    }
  }

  public start(
    ctx: AudioContext | null,
    onTick: (time: number, step: number, stepDuration: number, bpm: number) => void,
    getBpm: () => number
  ): void {
    this.playing = true;
    this.currentStep = 0;
    if (!ctx) return;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.ensureTimer(ctx, onTick, getBpm);
  }

  public ensureTimer(
    ctx: AudioContext | null,
    onTick: (time: number, step: number, stepDuration: number, bpm: number) => void,
    getBpm: () => number
  ): void {
    if (!this.playing || !ctx || this.timer) return;
    this.nextNoteTime = Math.max(this.nextNoteTime, ctx.currentTime + 0.03);
    this.timer = setInterval(() => {
      this.tick(ctx, onTick, getBpm);
    }, 35);
  }

  public pauseTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.clearBeatTimers();
  }

  public stop(): void {
    this.playing = false;
    this.pauseTimer();
  }

  public tick(
    ctx: AudioContext,
    onStep: (time: number, step: number, stepDuration: number, bpm: number) => void,
    getBpm: () => number
  ): void {
    if (!this.playing) return;
    const scheduleAheadTime = 0.12;
    // Clamp severe drift after tab hitch or GC pause to prevent burst flamming
    if (this.nextNoteTime < ctx.currentTime - 0.15) {
      this.nextNoteTime = ctx.currentTime + 0.02;
    }
    const bpm = getBpm();
    const stepDuration = 60 / (Math.max(40, bpm) * 4);
    let safety = 0;
    while (this.nextNoteTime < ctx.currentTime + scheduleAheadTime && safety < 8) {
      onStep(this.nextNoteTime, this.currentStep, stepDuration, bpm);
      this.nextNoteTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % 16;
      safety += 1;
    }
  }

  /**
   * Aligns visual/gameplay beat dispatch with real audio playback time (time - ctx.currentTime)
   * instead of firing 120 ms early at schedule time.
   */
  public scheduleAlignedBeat(ctx: AudioContext, audioTime: number, emit: () => void): void {
    const delayMs = Math.max(0, Math.round((audioTime - ctx.currentTime) * 1000));
    if (delayMs <= 4) {
      emit();
      return;
    }
    const handle = setTimeout(() => {
      this.beatTimers.delete(handle);
      if (this.playing) {
        emit();
      }
    }, delayMs);
    this.beatTimers.add(handle);
  }

  private clearBeatTimers(): void {
    for (const handle of this.beatTimers) {
      clearTimeout(handle);
    }
    this.beatTimers.clear();
  }
}
