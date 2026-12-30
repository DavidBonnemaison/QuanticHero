import type { ChemicalFamily } from '../data/spectroscopy';
import type { CoherenceTier } from '../types';

export interface FamilyMusicalProfile {
  family: ChemicalFamily;
  label: string;
  mode:
    | 'lydian'
    | 'acid_minor'
    | 'dorian'
    | 'mixolydian'
    | 'phrygian'
    | 'aeolian'
    | 'pentatonic_syncopated';
  baseBpm: number;
  rootHz: number;
  /** Semitone offsets for scale degrees */
  scaleSemitones: readonly number[];
  /** Chord progression root offsets in semitones (4 bars / 4 beats per 16-step bar) */
  progressionSemitones: readonly [number, number, number, number];
  /** Intervals (in semitones from chord root) for 1st, 3rd, 5th, 7th, 9th */
  chordIntervals: readonly [number, number, number, number, number];
  bassOscType: OscillatorType;
  arpOscType: OscillatorType;
  bassFilterCutoff: number;
  bassFilterQ: number;
  useFmArp: boolean;
  syncopated: boolean;
  geigerPulse: boolean;
}

export const FAMILY_MUSICAL_PROFILES: Record<ChemicalFamily, FamilyMusicalProfile> = {
  noble_gas: {
    family: 'noble_gas',
    label: 'Gaz Nobles (Lydien Maj7)',
    mode: 'lydian',
    baseBpm: 108,
    rootHz: 130.81, // C3
    scaleSemitones: [0, 2, 4, 6, 7, 9, 11],
    progressionSemitones: [0, 7, 5, 2], // I - V - IV - II
    chordIntervals: [0, 4, 7, 11, 14], // Maj7(9)
    bassOscType: 'sine',
    arpOscType: 'triangle',
    bassFilterCutoff: 900,
    bassFilterQ: 1.5,
    useFmArp: false,
    syncopated: false,
    geigerPulse: false
  },
  alkali_alkaline_earth: {
    family: 'alkali_alkaline_earth',
    label: 'Métaux Alcalins & Alcalino-Terreux (Acid 128 BPM)',
    mode: 'acid_minor',
    baseBpm: 128,
    rootHz: 110.0, // A2
    scaleSemitones: [0, 2, 3, 5, 7, 8, 10],
    progressionSemitones: [0, 0, 5, 7], // i - i - iv - v
    chordIntervals: [0, 3, 7, 10, 14], // m7(9)
    bassOscType: 'sawtooth',
    arpOscType: 'sawtooth',
    bassFilterCutoff: 1400,
    bassFilterQ: 8,
    useFmArp: false,
    syncopated: false,
    geigerPulse: false
  },
  transition_metal: {
    family: 'transition_metal',
    label: 'Métaux de Transition (Dorien Synthwave)',
    mode: 'dorian',
    baseBpm: 120,
    rootHz: 146.83, // D3
    scaleSemitones: [0, 2, 3, 5, 7, 9, 10],
    progressionSemitones: [0, 5, 7, 10], // i - IV - v - bVII
    chordIntervals: [0, 3, 7, 10, 14], // m7(9)
    bassOscType: 'triangle',
    arpOscType: 'sawtooth',
    bassFilterCutoff: 1200,
    bassFilterQ: 2.5,
    useFmArp: false,
    syncopated: false,
    geigerPulse: false
  },
  nonmetal_halogen: {
    family: 'nonmetal_halogen',
    label: 'Non-Métaux & Halogènes (FM Syncopé)',
    mode: 'pentatonic_syncopated',
    baseBpm: 124,
    rootHz: 164.81, // E3
    scaleSemitones: [0, 3, 5, 7, 10, 12],
    progressionSemitones: [0, 3, 7, 5],
    chordIntervals: [0, 3, 7, 10, 14],
    bassOscType: 'square',
    arpOscType: 'sine',
    bassFilterCutoff: 1100,
    bassFilterQ: 2,
    useFmArp: true,
    syncopated: true,
    geigerPulse: false
  },
  lanthanide_actinide: {
    family: 'lanthanide_actinide',
    label: 'Lanthanides & Actinides (Phrygien & Geiger)',
    mode: 'phrygian',
    baseBpm: 112,
    rootHz: 87.31, // F2
    scaleSemitones: [0, 1, 3, 5, 7, 8, 10],
    progressionSemitones: [0, 1, 3, 1], // i - bII - bIII - bII
    chordIntervals: [0, 3, 7, 10, 13], // m7(b9)
    bassOscType: 'sine',
    arpOscType: 'triangle',
    bassFilterCutoff: 500,
    bassFilterQ: 3,
    useFmArp: false,
    syncopated: false,
    geigerPulse: true
  },
  metalloid: {
    family: 'metalloid',
    label: 'Métalloïdes (Mixolydien Modulaire)',
    mode: 'mixolydian',
    baseBpm: 116,
    rootHz: 98.0, // G2
    scaleSemitones: [0, 2, 4, 5, 7, 9, 10],
    progressionSemitones: [0, 10, 5, 0], // I - bVII - IV - I
    chordIntervals: [0, 4, 7, 10, 14], // 7(9)
    bassOscType: 'triangle',
    arpOscType: 'square',
    bassFilterCutoff: 1300,
    bassFilterQ: 2,
    useFmArp: false,
    syncopated: false,
    geigerPulse: false
  },
  post_transition: {
    family: 'post_transition',
    label: 'Métaux Post-Transition (Éolien Industriel)',
    mode: 'aeolian',
    baseBpm: 114,
    rootHz: 123.47, // B2
    scaleSemitones: [0, 2, 3, 5, 7, 8, 10],
    progressionSemitones: [0, 8, 5, 7], // i - bVI - iv - v
    chordIntervals: [0, 3, 7, 10, 14],
    bassOscType: 'sawtooth',
    arpOscType: 'triangle',
    bassFilterCutoff: 850,
    bassFilterQ: 2,
    useFmArp: false,
    syncopated: true,
    geigerPulse: false
  }
};

export interface BgmLayerGains {
  bass: number;
  arp: number;
  percussion: number;
  lead: number;
}

export const BGM_LAYER_MIX: Record<CoherenceTier, BgmLayerGains> = {
  x1: { bass: 1.0, arp: 0.15, percussion: 0.0, lead: 0.0 },
  x2: { bass: 1.0, arp: 0.75, percussion: 0.35, lead: 0.0 },
  x3: { bass: 1.0, arp: 0.85, percussion: 0.85, lead: 0.35 },
  HYPER: { bass: 1.0, arp: 0.95, percussion: 0.95, lead: 0.9 }
};

export const FLOW_COMBO_MAX_STEP = 11;
const BGM_LAYER_RAMP_SEC = 0.18;
const DECOHERENCE_SWEEP_SEC = 0.2;
const DECOHERENCE_RECOVERY_SEC = 0.45;
const BGM_LEAD_BASE_CUTOFF_HZ = 2400;
const BGM_LEAD_HYPER_BOOST_HZ = 400;
const SUBMERGED_LPF_HZ = 680;
const OPEN_LPF_HZ = 20000;
const TENSION_MAX_GAIN = 0.06;

export function semitonesToHz(baseHz: number, semitones: number): number {
  return baseHz * 2 ** (semitones / 12);
}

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
