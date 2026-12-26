import { type ChemicalFamily, getChemicalFamily } from '../data/spectroscopy';
import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';
import type { CoherenceTier, ParticleType } from '../types';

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

export interface FamilyRoomReverbSpec {
  decaySec: number;
  lpfHz: number;
  wetSend: number;
  bgmSend: number;
}

export const FAMILY_ROOM_REVERB_SPECS: Record<ChemicalFamily, FamilyRoomReverbSpec> = {
  noble_gas: { decaySec: 0.62, lpfHz: 3400, wetSend: 0.22, bgmSend: 0.11 },
  alkali_alkaline_earth: { decaySec: 0.36, lpfHz: 2200, wetSend: 0.15, bgmSend: 0.07 },
  transition_metal: { decaySec: 0.48, lpfHz: 3100, wetSend: 0.18, bgmSend: 0.09 },
  nonmetal_halogen: { decaySec: 0.3, lpfHz: 3800, wetSend: 0.14, bgmSend: 0.06 },
  lanthanide_actinide: { decaySec: 0.72, lpfHz: 1900, wetSend: 0.24, bgmSend: 0.12 },
  metalloid: { decaySec: 0.28, lpfHz: 2900, wetSend: 0.13, bgmSend: 0.06 },
  post_transition: { decaySec: 0.44, lpfHz: 2400, wetSend: 0.17, bgmSend: 0.08 }
};

export function getFamilyRoomReverbSpec(family: ChemicalFamily): FamilyRoomReverbSpec {
  return FAMILY_ROOM_REVERB_SPECS[family];
}

function semitonesToHz(baseHz: number, semitones: number): number {
  return baseHz * 2 ** (semitones / 12);
}

export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSendGain: GainNode | null = null;
  private bgmReverbSendGain: GainNode | null = null;
  private familyReverbCache = new Map<ChemicalFamily, AudioBuffer>();
  private bgmGain: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private bgmPauseFilter: BiquadFilterNode | null = null;
  private submersionFilter: BiquadFilterNode | null = null;
  private bgmBassFilter: BiquadFilterNode | null = null;
  private bgmLeadFilter: BiquadFilterNode | null = null;
  private bgmBassLayerGain: GainNode | null = null;
  private bgmArpLayerGain: GainNode | null = null;
  private bgmPercLayerGain: GainNode | null = null;
  private bgmLeadLayerGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isMuted = false;
  private isPaused = false;
  private isSubmerged = false;
  private isBgmPlaying = false;
  private isMenuAmbientPlaying = false;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private currentStep = 0;
  private nextNoteTime = 0;
  private clonesCount = 1;
  private isInitialized = false;
  private pendingModulation = false;

  private wallSlideNoise: AudioBufferSourceNode | null = null;
  private wallSlideFilter: BiquadFilterNode | null = null;
  private wallSlideGain: GainNode | null = null;
  private wallSlidePanner: StereoPannerNode | null = null;
  private wallSlideActive = false;

  private tensionOsc: OscillatorNode | null = null;
  private tensionFilter: BiquadFilterNode | null = null;
  private tensionGain: GainNode | null = null;
  private currentTensionGain = 0;

  private menuAmbientOsc1: OscillatorNode | null = null;
  private menuAmbientOsc2: OscillatorNode | null = null;
  private menuAmbientGain: GainNode | null = null;

  private atomicNumber = 1;
  private currentFamily: ChemicalFamily = getChemicalFamily(1);
  private activeChordFrequencies: number[] = [];
  private sfxDegreeCursor = 0;

  private coherenceValue = 0;
  private coherenceTier: CoherenceTier = 'x1';
  private bgmLayerGains: BgmLayerGains = { ...BGM_LAYER_MIX.x1 };
  private flowComboStep = 0;

  private unsubStore: (() => void) | null = null;
  private unsubEvents: Array<() => void> = [];
  private audioStateListeners = new Set<(active: boolean) => void>();
  private cleanupLifecycleListeners: (() => void) | null = null;

  constructor() {
    this.updateActiveChordFrequencies(0);
  }

  public init(): void {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // Listen for mute state changes from zustand store
    this.isMuted = useGameStore.getState().isMuted;
    this.unsubStore = useGameStore.subscribe((state) => {
      this.setMuted(state.isMuted);
    });

    // Subscribe to gameEvents
    this.unsubEvents.push(
      gameEvents.on('hero:jump', () => this.playJump()),
      gameEvents.on('hero:land', ({ material, impactStrength, x }) => {
        this.playLand(material, impactStrength, this.computePanFromWorldX(x));
      }),
      gameEvents.on('hero:duplicate', ({ count }) => {
        this.setClonesCount(count);
        this.playDuplicate();
      }),
      gameEvents.on('particle:collect', ({ type }) => {
        this.playParticleCollect(type);
      }),
      gameEvents.on('hero:death', ({ remaining }) => {
        this.setClonesCount(remaining);
        this.resetFlowCombo();
        this.setWallSlideActive(false);
        this.setSubmerged(false);
        this.setTensionState({ tetherTension: 0, portalProximity: 0 });
        this.duckBgm(-8, 0.35);
        this.playDeath();
      }),
      gameEvents.on('level:complete', () => {
        this.setWallSlideActive(false);
        this.setSubmerged(false);
        this.setTensionState({ tetherTension: 0, portalProximity: 0 });
        this.duckBgm(-7, 0.45);
        this.playVictory();
      }),
      gameEvents.on('phase:shift', () => {
        this.onFlowAction();
        this.playPhaseShiftSound();
      }),
      gameEvents.on('tunnel:use', () => {
        this.onFlowAction();
        this.playTunnelSound();
      }),
      gameEvents.on('pauli:blast', () => {
        this.onFlowAction();
        this.duckBgm(-5, 0.25);
        this.playPauliBlastSound();
      }),
      gameEvents.on('bumper:hit', ({ x }) => {
        this.playBumperGong(this.computePanFromWorldX(x));
      }),
      gameEvents.on('platform:liquid_plunge', ({ x }) => {
        this.playLiquidSplash(false, this.computePanFromWorldX(x));
      }),
      gameEvents.on('platform:liquid_emerge', ({ x }) => {
        this.playLiquidSplash(true, this.computePanFromWorldX(x));
      }),
      gameEvents.on('time:dilation', ({ active }) => {
        if (active) {
          this.playTimeDilationSound();
        } else {
          this.playTimeRestoreSound();
        }
      }),
      gameEvents.on('platform:decay', () => {
        this.playDecaySound();
      }),
      gameEvents.on('hero:wall_bounce', () => {
        this.onFlowAction();
        this.playBounceSound();
      }),
      gameEvents.on('plate:trigger', () => {
        this.playMechanicalClick();
      }),
      gameEvents.on('synth:land', () => {
        this.playSynthLandingSound();
      }),
      gameEvents.on('platform:plasma_bounce', () => {
        this.playPlasmaChord();
      }),
      gameEvents.on('bell:violation', () => {
        this.playBellViolationChord();
      }),
      gameEvents.on('hero:dive', () => {
        this.playDiveSound();
      }),
      gameEvents.on('hero:wavedash', () => {
        this.onFlowAction();
        this.playWaveDashSound();
      }),
      gameEvents.on('hero:wormhole', () => {
        this.onFlowAction();
        this.playWormholeSound();
      }),
      gameEvents.on('hero:ghost_surf', () => {
        this.onFlowAction();
        this.playGhostSurfSound();
      }),
      gameEvents.on('hero:near_miss', ({ extreme, x }) => {
        this.playNearMissWhoosh(extreme, this.computePanFromWorldX(x));
      }),
      gameEvents.on('platform:cracked_break', ({ x }) => {
        this.playCrackedBreakSound(this.computePanFromWorldX(x));
      }),
      gameEvents.on('hero:fusion', ({ fusionStack }) => {
        this.playFusionChord(fusionStack);
      }),
      gameEvents.on('hero:fission', () => {
        this.playFissionSplit();
      }),
      gameEvents.on('hero:screen_wrap', () => {
        this.playScreenWrapPhase();
      }),
      gameEvents.on('hero:broglie_crystallize', () => {
        this.playCrystallizeChime();
      }),
      gameEvents.on('checkpoint:reach', () => {
        this.playCheckpointChime();
      }),
      gameEvents.on('hero:portal_docked', ({ isBeta }) => {
        this.playPortalDockChime(isBeta);
      }),
      gameEvents.on('hero:focus_switch', () => {
        this.playFocusSwitchTick();
      }),
      gameEvents.on('tether:pylon_hook', () => {
        this.playPylonHookClack();
      }),
      gameEvents.on('accelerator:shield_block', () => {
        this.playShieldBlockSound();
      }),
      gameEvents.on('accelerator:reflex_dilation', () => {
        this.playTimeDilationSound();
      }),
      gameEvents.on('accelerator:room_cleared', () => {
        this.playCoherenceTierUp('x3');
      }),
      gameEvents.on('accelerator:life_lost', () => {
        this.playDeath();
      }),
      gameEvents.on('wow:iron_collapse', () => {
        this.duckBgm(-6, 0.55);
        this.playWowIronCollapse();
      }),
      gameEvents.on('wow:supernova_shockwave', () => {
        this.duckBgm(-7, 0.65);
        this.playWowSupernovaShockwave();
      }),
      gameEvents.on('wow:oganesson_constellation', () => {
        this.playWowOganessonConstellation();
      }),
      gameEvents.on('coherence:changed', ({ value, tier, raw, decoherence }) => {
        if (raw === 0 || decoherence) {
          this.resetFlowCombo();
        }
        this.setCoherence(value, tier);
        if (decoherence) {
          this.playDecoherence();
        }
      }),
      gameEvents.on('timeloop:tick', ({ remainingMs }) => {
        this.playTimeLoopTick(remainingMs);
      }),
      gameEvents.on('timeloop:rewind', () => {
        this.playTimeLoopRewind();
      }),
      gameEvents.on('wavefunction:collapse', () => {
        this.playCollapseSnap();
      })
    );

    // Setup user gesture unlock & iOS Safari visibility/pageshow recovery
    if (typeof window !== 'undefined') {
      const unlockEvents = ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'] as const;
      const resumeIfNeeded = () => {
        const ctx = this.ctx;
        if (!ctx) return;
        const state = ctx.state as string;
        if (state === 'suspended' || state === 'interrupted') {
          ctx
            .resume()
            .then(() => {
              if (this.isBgmPlaying && this.ctx) {
                this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.03);
              }
              this.notifyAudioState();
            })
            .catch(() => {});
        }
      };

      const unlock = () => {
        const ctx = this.ensureContext();
        if (ctx) {
          try {
            if (
              typeof ctx.createBuffer === 'function' &&
              typeof ctx.createBufferSource === 'function'
            ) {
              const silent = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
              const src = ctx.createBufferSource();
              src.buffer = silent;
              src.connect(ctx.destination);
              src.start(0);
            }
          } catch {
            // ignore prime failure
          }
          resumeIfNeeded();
        }
        if (this.isBgmPlaying && ctx && !this.bgmTimer) {
          this.nextNoteTime = ctx.currentTime + 0.05;
          this.bgmTimer = setInterval(() => {
            this.scheduleBgmTick();
          }, 35);
        }
        for (const evt of unlockEvents) {
          window.removeEventListener(evt, unlock);
        }
      };

      const onVisibilityChange = () => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          resumeIfNeeded();
        }
      };
      const onPageShow = () => resumeIfNeeded();

      for (const evt of unlockEvents) {
        window.addEventListener(evt, unlock, { once: true });
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisibilityChange);
      }
      window.addEventListener('pageshow', onPageShow);

      this.cleanupLifecycleListeners = () => {
        for (const evt of unlockEvents) {
          window.removeEventListener(evt, unlock);
        }
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', onVisibilityChange);
        }
        window.removeEventListener('pageshow', onPageShow);
      };
    }
  }

  public ensureContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        try {
          this.ctx = new AudioCtxClass();
          this.setupAudioGraph();
        } catch {
          this.ctx = null;
        }
      }
    }
    return this.ctx;
  }

  public setContext(ctx: AudioContext | null): void {
    this.ctx = ctx;
    if (ctx) {
      this.setupAudioGraph();
    }
  }

  private setupAudioGraph(): void {
    if (!this.ctx) return;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.4, this.ctx.currentTime);
    if (typeof this.ctx.createDynamicsCompressor === 'function') {
      try {
        this.masterCompressor = this.ctx.createDynamicsCompressor();
        this.masterCompressor.threshold?.setValueAtTime?.(-14, this.ctx.currentTime);
        this.masterCompressor.knee?.setValueAtTime?.(12, this.ctx.currentTime);
        this.masterCompressor.ratio?.setValueAtTime?.(4, this.ctx.currentTime);
        this.masterCompressor.attack?.setValueAtTime?.(0.005, this.ctx.currentTime);
        this.masterCompressor.release?.setValueAtTime?.(0.12, this.ctx.currentTime);
        this.masterGain.connect(this.masterCompressor);
        this.masterCompressor.connect(this.ctx.destination);
      } catch {
        this.masterCompressor = null;
        this.masterGain.connect(this.ctx.destination);
      }
    } else {
      this.masterCompressor = null;
      this.masterGain.connect(this.ctx.destination);
    }

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(1, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);

    // Subtle procedural lab-room stereo reverb send (7 cached family IRs)
    if (
      typeof this.ctx.createConvolver === 'function' &&
      typeof this.ctx.createBuffer === 'function'
    ) {
      try {
        const spec = getFamilyRoomReverbSpec(this.currentFamily);
        const ir = this.getOrCreateFamilyReverbBuffer(this.currentFamily);
        this.reverbNode = this.ctx.createConvolver();
        if (ir) {
          this.reverbNode.buffer = ir;
        }
        this.reverbSendGain = this.ctx.createGain();
        this.reverbSendGain.gain.setValueAtTime(spec.wetSend, this.ctx.currentTime);
        this.sfxGain.connect(this.reverbSendGain);
        this.reverbSendGain.connect(this.reverbNode);
        this.reverbNode.connect(this.masterGain);
      } catch {
        this.reverbNode = null;
        this.reverbSendGain = null;
      }
    } else {
      this.reverbNode = null;
      this.reverbSendGain = null;
    }

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.setValueAtTime(this.getAdaptiveBgmGain(), this.ctx.currentTime);
    this.bgmDuckGain = this.ctx.createGain();
    this.bgmDuckGain.gain.setValueAtTime(1, this.ctx.currentTime);
    this.bgmGain.connect(this.bgmDuckGain);
    this.bgmDuckGain.connect(this.masterGain);

    if (this.reverbNode) {
      try {
        const spec = getFamilyRoomReverbSpec(this.currentFamily);
        this.bgmReverbSendGain = this.ctx.createGain();
        this.bgmReverbSendGain.gain.setValueAtTime(spec.bgmSend, this.ctx.currentTime);
        this.bgmDuckGain.connect(this.bgmReverbSendGain);
        this.bgmReverbSendGain.connect(this.reverbNode);
      } catch {
        this.bgmReverbSendGain = null;
      }
    } else {
      this.bgmReverbSendGain = null;
    }

    const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
    // NOTE: bgmBassFilter must remain the 0th createBiquadFilter() call for unit tests
    this.bgmBassFilter = this.ctx.createBiquadFilter();
    this.bgmBassFilter.type = 'lowpass';
    this.bgmBassFilter.Q.setValueAtTime(profile.bassFilterQ, this.ctx.currentTime);
    this.bgmBassFilter.frequency.setValueAtTime(
      this.getBassCutoffFrequency(),
      this.ctx.currentTime
    );

    // 4-layer adaptive BGM bus (x1 -> x2 -> x3 -> HYPER)
    this.bgmBassLayerGain = this.ctx.createGain();
    this.bgmBassLayerGain.gain.setValueAtTime(this.bgmLayerGains.bass, this.ctx.currentTime);
    this.bgmBassFilter.connect(this.bgmBassLayerGain);
    this.bgmBassLayerGain.connect(this.bgmGain);

    this.bgmArpLayerGain = this.ctx.createGain();
    this.bgmArpLayerGain.gain.setValueAtTime(this.bgmLayerGains.arp, this.ctx.currentTime);
    this.bgmArpLayerGain.connect(this.bgmGain);

    this.bgmPercLayerGain = this.ctx.createGain();
    this.bgmPercLayerGain.gain.setValueAtTime(this.bgmLayerGains.percussion, this.ctx.currentTime);
    this.bgmPercLayerGain.connect(this.bgmGain);

    // NOTE: bgmLeadFilter remains the 1st createBiquadFilter() call
    this.bgmLeadFilter = this.ctx.createBiquadFilter();
    this.bgmLeadFilter.type = 'lowpass';
    this.bgmLeadFilter.Q.setValueAtTime(1.2, this.ctx.currentTime);
    this.bgmLeadFilter.frequency.setValueAtTime(
      this.getLeadFilterCutoffFrequency(),
      this.ctx.currentTime
    );
    this.bgmLeadFilter.connect(this.bgmGain);

    this.bgmLeadLayerGain = this.ctx.createGain();
    this.bgmLeadLayerGain.gain.setValueAtTime(this.bgmLayerGains.lead, this.ctx.currentTime);
    this.bgmLeadLayerGain.connect(this.bgmLeadFilter);

    // Glass-dome pause lowpass + underwater submersion lowpass in series after bgmDuckGain
    if (typeof this.ctx.createBiquadFilter === 'function') {
      try {
        this.bgmDuckGain.disconnect?.(this.masterGain);
        this.bgmPauseFilter = this.ctx.createBiquadFilter();
        this.bgmPauseFilter.type = 'lowpass';
        this.bgmPauseFilter.Q.setValueAtTime(0.8, this.ctx.currentTime);
        this.bgmPauseFilter.frequency.setValueAtTime(
          this.isPaused ? 460 : OPEN_LPF_HZ,
          this.ctx.currentTime
        );
        this.bgmDuckGain.connect(this.bgmPauseFilter);

        try {
          this.submersionFilter = this.ctx.createBiquadFilter();
          this.submersionFilter.type = 'lowpass';
          this.submersionFilter.Q.setValueAtTime(0.9, this.ctx.currentTime);
          this.submersionFilter.frequency.setValueAtTime(
            this.isSubmerged ? SUBMERGED_LPF_HZ : OPEN_LPF_HZ,
            this.ctx.currentTime
          );
          this.bgmPauseFilter.connect(this.submersionFilter);
          this.submersionFilter.connect(this.masterGain);
        } catch {
          this.submersionFilter = null;
          this.bgmPauseFilter.connect(this.masterGain);
        }
      } catch {
        this.bgmPauseFilter = null;
        this.submersionFilter = null;
        this.bgmDuckGain.connect(this.masterGain);
      }
    } else {
      this.bgmPauseFilter = null;
      this.submersionFilter = null;
    }

    this.createNoiseBuffer();
  }

  private getOrCreateFamilyReverbBuffer(family: ChemicalFamily): AudioBuffer | null {
    const cached = this.familyReverbCache.get(family);
    if (cached) return cached;
    if (!this.ctx || typeof this.ctx.createBuffer !== 'function') return null;
    try {
      const spec = getFamilyRoomReverbSpec(family);
      const sr = this.ctx.sampleRate || 44100;
      const irLen = Math.max(128, Math.floor(sr * spec.decaySec));
      const ir = this.ctx.createBuffer(2, irLen, sr);
      const alpha = Math.min(1, (2 * Math.PI * spec.lpfHz) / sr);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const t = i / irLen;
          const env = (1 - t) ** 2.8;
          const white = Math.random() * 2 - 1;
          lp += alpha * (white - lp);
          data[i] = lp * env;
        }
      }
      this.familyReverbCache.set(family, ir);
      return ir;
    } catch {
      return null;
    }
  }

  private applyFamilyRoomReverb(family: ChemicalFamily): void {
    const spec = getFamilyRoomReverbSpec(family);
    if (this.reverbNode && this.ctx) {
      const ir = this.getOrCreateFamilyReverbBuffer(family);
      if (ir) {
        try {
          this.reverbNode.buffer = ir;
        } catch {
          // ignore buffer swap error
        }
      }
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.rampGainParam(this.reverbSendGain, spec.wetSend, now, 0.25);
      this.rampGainParam(this.bgmReverbSendGain, spec.bgmSend, now, 0.25);
    }
  }

  private getAdaptiveBgmGain(): number {
    return Number((0.26 + this.coherenceValue * 0.14).toFixed(4));
  }

  private getLeadFilterCutoffFrequency(): number {
    return BGM_LEAD_BASE_CUTOFF_HZ + (this.coherenceTier === 'HYPER' ? BGM_LEAD_HYPER_BOOST_HZ : 0);
  }

  private rampGainParam(
    node: GainNode | null,
    target: number,
    now: number,
    durationSec: number
  ): void {
    if (!node) return;
    try {
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value, now);
      node.gain.linearRampToValueAtTime(target, now + durationSec);
    } catch {
      // safe fallback
    }
  }

  private getTierRank(tier: CoherenceTier): number {
    switch (tier) {
      case 'HYPER':
        return 3;
      case 'x3':
        return 2;
      case 'x2':
        return 1;
      default:
        return 0;
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    try {
      const bufferSize = this.ctx.sampleRate * 0.5; // 0.5s noise
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    } catch {
      this.noiseBuffer = null;
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.4, now, 0.02);
    }
    if (muted) {
      this.setWallSlideActive(false);
      this.setTensionState({ tetherTension: 0, portalProximity: 0 });
    }
    this.notifyAudioState();
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.setWallSlideActive(false);
      this.setTensionState({ tetherTension: 0, portalProximity: 0 });
    }
    if (this.bgmPauseFilter && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        const targetHz = paused ? 460 : OPEN_LPF_HZ;
        this.bgmPauseFilter.frequency.cancelScheduledValues?.(now);
        this.bgmPauseFilter.frequency.setValueAtTime?.(this.bgmPauseFilter.frequency.value, now);
        this.bgmPauseFilter.frequency.linearRampToValueAtTime?.(targetHz, now + 0.18);
      } catch {
        // safe fallback
      }
    }
  }

  public getIsPaused(): boolean {
    return this.isPaused;
  }

  public isSubmergedState(): boolean {
    return this.isSubmerged;
  }

  public setSubmerged(submerged: boolean): void {
    if (this.isSubmerged === submerged) return;
    this.isSubmerged = submerged;
    if (this.submersionFilter && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        const targetHz = submerged ? SUBMERGED_LPF_HZ : OPEN_LPF_HZ;
        this.submersionFilter.frequency.cancelScheduledValues?.(now);
        this.submersionFilter.frequency.setValueAtTime?.(
          this.submersionFilter.frequency.value,
          now
        );
        this.submersionFilter.frequency.linearRampToValueAtTime?.(targetHz, now + 0.14);
      } catch {
        // safe fallback
      }
    }
    if (submerged && !this.isMuted && !this.isPaused) {
      this.playSubmersionBubbles();
    }
  }

  private playSubmersionBubbles(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || this.isMuted) return;
    try {
      const now = ctx.currentTime;
      const freqs = [290, 410, 520];
      for (let i = 0; i < freqs.length; i++) {
        const start = now + i * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i], start);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.45, start + 0.06);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.036, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.07);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.08);
      }
    } catch {
      // safe fallback
    }
  }

  public getTensionGain(): number {
    return this.currentTensionGain;
  }

  public setTensionState(state: { tetherTension: number; portalProximity: number }): void {
    const tetherRaw = Number.isFinite(state.tetherTension) ? state.tetherTension : 0;
    const portalRaw = Number.isFinite(state.portalProximity) ? state.portalProximity : 0;
    const tetherActive = Math.max(0, Math.min(1, (tetherRaw - 0.65) / 0.35));
    const portalActive = Math.max(0, Math.min(1, portalRaw));
    const combined = Math.max(tetherActive, portalActive * 0.75);

    if (combined <= 0 || this.isMuted || this.isPaused) {
      this.currentTensionGain = 0;
      if (this.tensionGain && this.ctx) {
        try {
          const now = this.ctx.currentTime;
          this.tensionGain.gain.cancelScheduledValues?.(now);
          this.tensionGain.gain.setTargetAtTime?.(0, now, 0.06);
        } catch {
          // safe fallback
        }
      }
      return;
    }

    const targetGain = Math.min(TENSION_MAX_GAIN, Number((combined * TENSION_MAX_GAIN).toFixed(4)));
    this.currentTensionGain = targetGain;

    const ctx = this.ctx;
    if (!ctx || !this.bgmDuckGain) return;
    try {
      const now = ctx.currentTime;
      const fifthFreq = this.getQuantizedFrequency(2, 0);
      const seventhFreq = this.getQuantizedFrequency(3, 0);
      const targetFreq = fifthFreq + (seventhFreq - fifthFreq) * Math.min(1, combined * 0.6);

      if (!this.tensionOsc || !this.tensionGain || !this.tensionFilter) {
        if (
          typeof ctx.createOscillator !== 'function' ||
          typeof ctx.createBiquadFilter !== 'function'
        ) {
          return;
        }
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(targetFreq, now);
        filter.type = 'lowpass';
        filter.Q.setValueAtTime?.(1.6, now);
        filter.frequency.setValueAtTime?.(950, now);
        gain.gain.setValueAtTime(0.0001, now);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.bgmDuckGain);
        osc.start(now);

        this.tensionOsc = osc;
        this.tensionFilter = filter;
        this.tensionGain = gain;
      }

      this.tensionOsc.frequency.setTargetAtTime?.(targetFreq, now, 0.08);
      this.tensionFilter.frequency.setTargetAtTime?.(950 + combined * 650, now, 0.08);
      this.tensionGain.gain.cancelScheduledValues?.(now);
      this.tensionGain.gain.setTargetAtTime?.(targetGain, now, 0.06);
    } catch {
      // safe fallback
    }
  }

  private stopTensionDrone(): void {
    this.currentTensionGain = 0;
    if (this.tensionOsc) {
      try {
        this.tensionOsc.stop?.();
        this.tensionOsc.disconnect?.();
      } catch {
        // safe
      }
      this.tensionOsc = null;
    }
    this.tensionFilter = null;
    this.tensionGain = null;
  }

  public duckBgm(amountDb = -6, durationSec = 0.28): void {
    const duckNode = this.bgmDuckGain ?? this.bgmGain;
    if (!duckNode || !this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const baseGain = this.bgmDuckGain ? 1 : this.getAdaptiveBgmGain();
      const duckFactor = 10 ** (Math.min(0, amountDb) / 20);
      const duckedGain = Math.max(0.05, baseGain * duckFactor);
      duckNode.gain.cancelScheduledValues?.(now);
      duckNode.gain.setValueAtTime?.(duckNode.gain.value || baseGain, now);
      duckNode.gain.linearRampToValueAtTime?.(duckedGain, now + 0.02);
      duckNode.gain.linearRampToValueAtTime?.(baseGain, now + Math.max(0.08, durationSec));
    } catch {
      // safe fallback
    }
  }

  public computePanFromWorldX(x: number, viewportWidth = 800): number {
    const half = Math.max(1, viewportWidth * 0.5);
    const norm = (x - half) / half;
    return Math.max(-0.55, Math.min(0.55, norm * 0.55));
  }

  private createPannedOutput(pan?: number): AudioNode | null {
    if (!this.sfxGain) return null;
    if (!this.ctx || pan === undefined || Math.abs(pan) < 0.02) {
      return this.sfxGain;
    }
    if (typeof this.ctx.createStereoPanner !== 'function') {
      return this.sfxGain;
    }
    try {
      const panner = this.ctx.createStereoPanner();
      const clamped = Math.max(-0.55, Math.min(0.55, pan));
      panner.pan.setValueAtTime?.(clamped, this.ctx.currentTime);
      panner.connect(this.sfxGain);
      return panner;
    } catch {
      return this.sfxGain;
    }
  }

  public isAudioActive(): boolean {
    if (this.isMuted) return false;
    const running = !this.ctx || this.ctx.state === 'running';
    return running && (this.isBgmPlaying || this.isMenuAmbientPlaying);
  }

  public onAudioStateChange(listener: (active: boolean) => void): () => void {
    this.audioStateListeners.add(listener);
    return () => {
      this.audioStateListeners.delete(listener);
    };
  }

  private notifyAudioState(): void {
    const active = this.isAudioActive();
    for (const listener of this.audioStateListeners) {
      try {
        listener(active);
      } catch {
        // ignore listener errors
      }
    }
  }

  public setClonesCount(count: number): void {
    this.clonesCount = Math.max(1, count);
  }

  public getClonesCount(): number {
    return this.clonesCount;
  }

  /**
   * Returns the adaptive bass lowpass filter cutoff multiplier (1.0 -> 2.2)
   * driven by normalized Quantum Coherence in [0, 1].
   */
  public getBassFilterMultiplier(): number {
    return Number((1.0 + this.coherenceValue * 1.2).toFixed(4));
  }

  public getBassCutoffFrequency(): number {
    const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
    return Math.min(
      18000,
      Number((profile.bassFilterCutoff * this.getBassFilterMultiplier()).toFixed(2))
    );
  }

  public setCoherence(value: number, tier: CoherenceTier): void {
    const prevTier = this.coherenceTier;
    const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
    this.coherenceValue = clamped;
    this.coherenceTier = tier;
    this.bgmLayerGains = { ...BGM_LAYER_MIX[tier] };

    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.bgmBassFilter) {
        try {
          const targetCutoff = this.getBassCutoffFrequency();
          this.bgmBassFilter.frequency.cancelScheduledValues(now);
          this.bgmBassFilter.frequency.setValueAtTime(this.bgmBassFilter.frequency.value, now);
          this.bgmBassFilter.frequency.linearRampToValueAtTime(targetCutoff, now + 0.08);
        } catch {
          // safe fallback
        }
      }
      if (this.bgmGain) {
        try {
          const targetGain = this.getAdaptiveBgmGain();
          this.bgmGain.gain.cancelScheduledValues(now);
          this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
          this.bgmGain.gain.linearRampToValueAtTime(targetGain, now + 0.1);
        } catch {
          // safe fallback
        }
      }

      this.rampGainParam(this.bgmBassLayerGain, this.bgmLayerGains.bass, now, BGM_LAYER_RAMP_SEC);
      this.rampGainParam(this.bgmArpLayerGain, this.bgmLayerGains.arp, now, BGM_LAYER_RAMP_SEC);
      this.rampGainParam(
        this.bgmPercLayerGain,
        this.bgmLayerGains.percussion,
        now,
        BGM_LAYER_RAMP_SEC
      );
      this.rampGainParam(this.bgmLeadLayerGain, this.bgmLayerGains.lead, now, BGM_LAYER_RAMP_SEC);

      if (this.bgmLeadFilter) {
        try {
          const targetLeadCutoff = this.getLeadFilterCutoffFrequency();
          this.bgmLeadFilter.frequency.cancelScheduledValues(now);
          this.bgmLeadFilter.frequency.setValueAtTime(this.bgmLeadFilter.frequency.value, now);
          this.bgmLeadFilter.frequency.linearRampToValueAtTime(
            targetLeadCutoff,
            now + BGM_LAYER_RAMP_SEC
          );
        } catch {
          // safe fallback
        }
      }
    }

    if (this.getTierRank(tier) > this.getTierRank(prevTier)) {
      this.playCoherenceTierUp(tier);
    }
  }

  public getCoherenceValue(): number {
    return this.coherenceValue;
  }

  public getCoherenceTier(): CoherenceTier {
    return this.coherenceTier;
  }

  /**
   * Returns the current 4-layer adaptive BGM mix gains (bass, arp, percussion, lead).
   */
  public getBgmLayerGains(): BgmLayerGains {
    return { ...this.bgmLayerGains };
  }

  /**
   * Returns the active musical BPM from the active chemical family profile (plus clone tempo boost).
   * Defaults to 120 BPM if no profile is matched.
   */
  public getCurrentBpm(): number {
    const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
    const baseBpm = profile?.baseBpm ?? 120;
    const cloneBoost = this.clonesCount >= 3 ? 14 : this.clonesCount >= 2 ? 7 : 0;
    return baseBpm + cloneBoost;
  }

  public getFlowComboStep(): number {
    return this.flowComboStep;
  }

  public resetFlowCombo(): void {
    this.flowComboStep = 0;
  }

  /**
   * Computes a strictly ascending frequency in the active chemical family's `scaleSemitones`
   * (with +12 semitone octave wrapping) for the given flow combo step (0..11).
   */
  public getFlowHarmonicFrequency(step = this.flowComboStep, octaveShift = 1): number {
    const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
    const uniqueScale = profile.scaleSemitones.filter((st) => st < 12);
    const scale = uniqueScale.length > 0 ? uniqueScale : profile.scaleSemitones;
    const clampedStep = Math.max(0, Math.min(FLOW_COMBO_MAX_STEP, Math.floor(step)));
    const degree = clampedStep % scale.length;
    const octaveWrap = Math.floor(clampedStep / scale.length) * 12;
    const semitones = (scale[degree] ?? 0) + octaveWrap;
    return Number(semitonesToHz(profile.rootHz * 2 ** octaveShift, semitones).toFixed(2));
  }

  /**
   * Advances `flowComboStep` (clamped to 0..11) and returns the harmonic frequency for the step.
   */
  public advanceFlowCombo(): number {
    const freq = this.getFlowHarmonicFrequency(this.flowComboStep);
    this.flowComboStep = Math.min(FLOW_COMBO_MAX_STEP, this.flowComboStep + 1);
    return freq;
  }

  private onFlowAction(): void {
    const freq = this.advanceFlowCombo();
    this.playFlowOvertone(freq);
  }

  private playFlowOvertone(freq: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  public setAtomicNumber(z: number): void {
    const clampedZ = Math.max(1, Math.min(118, Math.round(z)));
    const nextFamily = getChemicalFamily(clampedZ);
    const changed = clampedZ !== this.atomicNumber || nextFamily !== this.currentFamily;
    const familyChanged = nextFamily !== this.currentFamily;
    this.atomicNumber = clampedZ;
    this.currentFamily = nextFamily;
    this.updateActiveChordFrequencies(Math.floor(this.currentStep / 4) % 4);

    if (this.isBgmPlaying && changed) {
      this.pendingModulation = true;
      return;
    }

    if (familyChanged) {
      this.applyFamilyRoomReverb(this.currentFamily);
    }

    if (this.bgmBassFilter && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
        this.bgmBassFilter.Q.cancelScheduledValues(now);
        this.bgmBassFilter.Q.setValueAtTime(this.bgmBassFilter.Q.value, now);
        this.bgmBassFilter.Q.linearRampToValueAtTime(profile.bassFilterQ, now + 0.08);

        this.bgmBassFilter.frequency.cancelScheduledValues(now);
        this.bgmBassFilter.frequency.setValueAtTime(this.bgmBassFilter.frequency.value, now);
        this.bgmBassFilter.frequency.linearRampToValueAtTime(
          this.getBassCutoffFrequency(),
          now + 0.08
        );
      } catch {
        // safe fallback
      }
    }
  }

  public getAtomicNumber(): number {
    return this.atomicNumber;
  }

  public getCurrentFamily(): ChemicalFamily {
    return this.currentFamily;
  }

  public getCurrentProfile(): FamilyMusicalProfile {
    return FAMILY_MUSICAL_PROFILES[this.currentFamily];
  }

  public getActiveChordFrequencies(): number[] {
    return [...this.activeChordFrequencies];
  }

  private updateActiveChordFrequencies(chordIndex: number): void {
    const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
    const chordRootOffset =
      profile.progressionSemitones[chordIndex % profile.progressionSemitones.length];
    const chordRootHz = semitonesToHz(profile.rootHz, chordRootOffset);
    // 1st, 3rd, 5th, 7th, 9th
    this.activeChordFrequencies = profile.chordIntervals.map((interval) =>
      Number(semitonesToHz(chordRootHz, interval).toFixed(2))
    );
  }

  /**
   * Returns a frequency quantized to the 1st, 3rd, 5th, 7th, or 9th degree
   * of the active BGM chord, shifted by an optional number of octaves.
   */
  public getQuantizedFrequency(degreeIndex?: number, octaveShift = 0): number {
    if (this.activeChordFrequencies.length === 0) {
      this.updateActiveChordFrequencies(0);
    }
    const idx =
      degreeIndex !== undefined
        ? ((degreeIndex % this.activeChordFrequencies.length) +
            this.activeChordFrequencies.length) %
          this.activeChordFrequencies.length
        : this.sfxDegreeCursor++ % this.activeChordFrequencies.length;
    const base = this.activeChordFrequencies[idx] ?? 220;
    return Number((base * 2 ** octaveShift).toFixed(2));
  }

  /**
   * SFX: Jump
   * Balayage de fréquence ascendant quantifié sur l'accord actif de la BGM
   */
  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startFreq = this.getQuantizedFrequency(0, 0);
      const endFreq = this.getQuantizedFrequency(2, 1);
      const warmthJitter = 1 + (Math.random() - 0.5) * 0.24;
      const gainPeak = 0.22 * (1 + (Math.random() - 0.5) * 0.12);

      osc.type = 'square';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.12);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      if (typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.setValueAtTime?.(1.1, now);
        filter.frequency.setValueAtTime?.(2800 * warmthJitter, now);
        filter.frequency.exponentialRampToValueAtTime?.(980 * warmthJitter, now + 0.12);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // safe fallback
    }
  }

  public playLand(
    material: 'solid' | 'cryo' | 'plasma' | 'decay' | 'plate',
    impactStrength: number,
    pan?: number
  ): void {
    const ctx = this.ensureContext();
    const out = this.createPannedOutput(pan);
    if (!ctx || !out || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const s = Math.max(0.25, Math.min(1, impactStrength));
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const jitter = 1 + (Math.random() - 0.5) * 0.05;

      if (material === 'cryo') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(640 * jitter, now + 0.09);
      } else if (material === 'plasma') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(140 * jitter, now + 0.11);
      } else if (material === 'plate') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(260 * jitter, now + 0.07);
      } else if (material === 'decay') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(155 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(75 * jitter, now + 0.085);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(135 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(58 * jitter, now + 0.075);
      }

      const peak = (material === 'cryo' ? 0.1 : 0.15) * s;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {
      // safe fallback
    }
  }

  public setWallSlideActive(active: boolean, speedRatio = 0.6, pan?: number): void {
    if (!active || this.isMuted || this.isPaused) {
      if (this.wallSlideGain && this.ctx) {
        try {
          const now = this.ctx.currentTime;
          this.wallSlideGain.gain.cancelScheduledValues?.(now);
          this.wallSlideGain.gain.setTargetAtTime?.(0, now, 0.03);
        } catch {
          // safe fallback
        }
      }
      this.wallSlideActive = false;
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      if (!this.wallSlideNoise || !this.wallSlideGain || !this.wallSlideFilter) {
        if (
          typeof ctx.createBufferSource !== 'function' ||
          typeof ctx.createBiquadFilter !== 'function'
        ) {
          return;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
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
          panner.connect(this.sfxGain);
          this.wallSlidePanner = panner;
        } else {
          gain.connect(this.sfxGain);
          this.wallSlidePanner = null;
        }

        noise.start(now);
        this.wallSlideNoise = noise;
        this.wallSlideFilter = filter;
        this.wallSlideGain = gain;
      }

      const clampedSpeed = Math.max(0.15, Math.min(1, speedRatio));
      this.wallSlideFilter?.frequency.setTargetAtTime?.(1100 + clampedSpeed * 900, now, 0.04);
      this.wallSlideGain?.gain.setTargetAtTime?.(0.032 * clampedSpeed, now, 0.04);
      if (this.wallSlidePanner && pan !== undefined) {
        this.wallSlidePanner.pan.setTargetAtTime?.(Math.max(-0.55, Math.min(0.55, pan)), now, 0.04);
      }
      this.wallSlideActive = true;
    } catch {
      this.wallSlideActive = false;
    }
  }

  public getIsWallSlideActive(): boolean {
    return this.wallSlideActive;
  }

  public playLiquidSplash(emerge: boolean, pan?: number): void {
    const ctx = this.ensureContext();
    const out = this.createPannedOutput(pan);
    if (!ctx || !out || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      if (emerge) {
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
      } else {
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch {
      // safe fallback
    }
  }

  public playBumperGong(pan?: number): void {
    const ctx = this.ensureContext();
    const out = this.createPannedOutput(pan);
    if (!ctx || !out || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const fundamental = this.getQuantizedFrequency(2, 0);
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(fundamental * 0.96, now);
      osc1.frequency.exponentialRampToValueAtTime(fundamental * 1.01, now + 0.04);
      osc1.frequency.exponentialRampToValueAtTime(fundamental * 0.98, now + 0.24);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(fundamental * 2.01, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(out);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.27);
      osc2.stop(now + 0.27);
    } catch {
      // safe fallback
    }
  }

  public playUiClick(variant: 'press' | 'toggle' | 'back' | 'hover' = 'press'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = variant === 'hover' ? 'sine' : 'triangle';

      const freqStart =
        variant === 'back' ? 420 : variant === 'toggle' ? 680 : variant === 'hover' ? 880 : 540;
      const freqEnd =
        variant === 'back' ? 280 : variant === 'toggle' ? 820 : variant === 'hover' ? 920 : 390;
      const dur = variant === 'hover' ? 0.025 : 0.045;
      const peak = variant === 'hover' ? 0.03 : 0.085;

      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch {
      // safe fallback
    }
  }

  public playElementSpectroNote(atomicNumber: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const z = Math.max(1, Math.min(118, Math.round(atomicNumber)));
      const family = getChemicalFamily(z);
      const profile = FAMILY_MUSICAL_PROFILES[family];
      const scale = profile.scaleSemitones.filter((st) => st < 12);
      const degree = (z - 1) % Math.max(1, scale.length);
      const semitones = (scale[degree] ?? 0) + 12;
      const freq = semitonesToHz(profile.rootHz, semitones);

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const hGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      hGain.gain.setValueAtTime(0.03, now);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      harmonic.connect(hGain);
      hGain.connect(gain);
      gain.connect(this.reverbSendGain ?? this.sfxGain);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.36);
      harmonic.stop(now + 0.18);
    } catch {
      // safe fallback
    }
  }

  public startMenuAmbient(atomicNumber = this.atomicNumber): void {
    if (this.isMenuAmbientPlaying || this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => this.notifyAudioState())
        .catch(() => {});
    }

    try {
      const profile = FAMILY_MUSICAL_PROFILES[getChemicalFamily(atomicNumber)];
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(profile.rootHz * 0.5, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(semitonesToHz(profile.rootHz * 0.5, 7), now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.45);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);

      this.menuAmbientOsc1 = osc1;
      this.menuAmbientOsc2 = osc2;
      this.menuAmbientGain = gain;
      this.isMenuAmbientPlaying = true;
      this.notifyAudioState();
    } catch {
      this.isMenuAmbientPlaying = false;
    }
  }

  public stopMenuAmbient(): void {
    if (!this.isMenuAmbientPlaying && !this.menuAmbientOsc1 && !this.menuAmbientOsc2) return;
    this.isMenuAmbientPlaying = false;
    const osc1 = this.menuAmbientOsc1;
    const osc2 = this.menuAmbientOsc2;
    const gain = this.menuAmbientGain;
    this.menuAmbientOsc1 = null;
    this.menuAmbientOsc2 = null;
    this.menuAmbientGain = null;

    if (this.ctx && gain) {
      try {
        const now = this.ctx.currentTime;
        gain.gain.cancelScheduledValues?.(now);
        gain.gain.setValueAtTime?.(gain.gain.value || 0.02, now);
        gain.gain.linearRampToValueAtTime?.(0.0001, now + 0.12);
        osc1?.stop?.(now + 0.14);
        osc2?.stop?.(now + 0.14);
      } catch {
        try {
          osc1?.stop?.();
          osc2?.stop?.();
        } catch {
          // ignore
        }
      }
    }
    this.notifyAudioState();
  }

  /**
   * SFX: Quantum Duplicate
   * Balayage en dents de scie stéréo déphasé (créant un effet d'interférence binaurale)
   */
  public playDuplicate(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
        panLeft.connect(this.sfxGain);

        const panRight = ctx.createStereoPanner();
        panRight.pan.setValueAtTime(0.7, now);
        osc2.connect(gain2);
        gain2.connect(panRight);
        panRight.connect(this.sfxGain);
      } else {
        osc1.connect(gain1);
        gain1.connect(this.sfxGain);
        osc2.connect(gain2);
        gain2.connect(this.sfxGain);
      }

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.01);
      osc2.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Particle Collect (Speed, Low Gravity, Anti-Gravity, Duplicate)
   * Arpège montant cristallin éclatant en ondes harmoniques (200 ms audible et gratifiant)
   */
  public playParticleCollect(type?: ParticleType): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      // Quantized arpeggio onto the active BGM chord degrees (1st, 3rd, 5th, 7th, 9th)
      let freqs: number[];
      if (type === 'timeDilation') {
        freqs = [
          this.getQuantizedFrequency(4, 1),
          this.getQuantizedFrequency(3, 1),
          this.getQuantizedFrequency(2, 1),
          this.getQuantizedFrequency(0, 1)
        ];
      } else if (type === 'speed' || type === 'antiGravity' || type === 'lowGravity') {
        freqs = [
          this.getQuantizedFrequency(0, 1),
          this.getQuantizedFrequency(1, 1),
          this.getQuantizedFrequency(2, 1),
          this.getQuantizedFrequency(3, 1),
          this.getQuantizedFrequency(4, 1)
        ];
      } else {
        freqs = [
          this.getQuantizedFrequency(0, 1),
          this.getQuantizedFrequency(1, 1),
          this.getQuantizedFrequency(2, 1),
          this.getQuantizedFrequency(0, 2)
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
        gain.connect(this.sfxGain);

        osc.start(noteStart);
        osc.stop(noteStart + noteDuration + 0.07);
      });
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Portal Teleport (Victory)
   * Cascade harmonique ascendante avec filtre passe-bas résonant
   */
  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.45;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(5, now);
      filter.frequency.setValueAtTime(350, now);
      filter.frequency.exponentialRampToValueAtTime(4500, now + duration);
      filter.connect(this.sfxGain);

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

  /**
   * SFX: Death (Collision)
   * Bruit blanc filtré (white noise burst) avec modulation d'amplitude descendante
   */
  public playDeath(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.28;

      // 1. Noise burst with sweeping lowpass filter
      if (this.noiseBuffer) {
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;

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
        noiseGain.connect(this.sfxGain);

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
      subGain.connect(this.sfxGain);

      subOsc.start(now);
      subOsc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Quantum Tunneling
   * Balayage FM sinusoïdal montant (300 Hz -> 900 Hz)
   */
  public playTunnelSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      carrierGain.connect(this.sfxGain);

      modulator.start(now);
      carrier.start(now);
      modulator.stop(now + duration + 0.01);
      carrier.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Phase Shift
   * Clic résonant percutant stéréo
   */
  public playPhaseShiftSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.06;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.setValueAtTime(8, now);
      filter.connect(this.sfxGain);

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

  /**
   * SFX: Pauli Blast
   * Onde carrée surchargée avec filtre résonant passe-bas percutant
   */
  public playPauliBlastSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.3;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(10, now);
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(100, now + duration);
      filter.connect(this.sfxGain);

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
      subGain.connect(this.sfxGain);

      sqOsc.start(now);
      subOsc.start(now);
      sqOsc.stop(now + duration + 0.01);
      subOsc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Time Dilation
   * Balayage descendant avec résonance spatiale
   */
  public playTimeDilationSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      gain.connect(this.sfxGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.01);
      osc2.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Time Dilation Restore
   * Court balayage fréquentiel ascendant de retour au temps normal
   */
  public playTimeRestoreSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Half-life decay
   * Grésillement de désintégration Geiger / court-circuit
   */
  public playDecaySound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.25;

      // Noise crackle bursts
      if (this.noiseBuffer) {
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;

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
        noiseGain.connect(this.sfxGain);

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
      oscGain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Wall Rebound
   * Springy dynamic bounce on neon walls quantized to the active BGM chord
   */
  public playBounceSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.1;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const baseFreq = this.getQuantizedFrequency(undefined, 0);
      const peakFreq = this.getQuantizedFrequency(2, 1);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.linearRampToValueAtTime(peakFreq, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.85, now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Synth Platform Landing ("Corde de Synthé")
   * Warm plucked synth string quantized to the active BGM chord degrees (1st, 3rd, 5th, 7th, 9th)
   */
  public playSynthLandingSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.18;

      const freq = this.getQuantizedFrequency(undefined, 1);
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
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Mechanical Pressure Plate & Gate Click
   * Crisp, metallic contact latch click
   */
  public playMechanicalClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // safe fallback
    }
  }

  /**
   * Procedural Synesthetic BGM
   * Driven by the chemical family of the current atomic number Z
   */
  public startBgm(): void {
    if (this.isBgmPlaying) return;
    this.stopMenuAmbient();
    if (this.isPaused) {
      this.setPaused(false);
    }
    this.isBgmPlaying = true;
    const ctx = this.ensureContext();
    if (!ctx) {
      this.notifyAudioState();
      return;
    }

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => this.notifyAudioState())
        .catch(() => {});
    }

    this.nextNoteTime = ctx.currentTime + 0.05;
    this.currentStep = 0;

    // Scheduler tick every 35ms
    this.bgmTimer = setInterval(() => {
      this.scheduleBgmTick();
    }, 35);
    this.notifyAudioState();
  }

  public stopBgm(): void {
    this.isBgmPlaying = false;
    this.pendingModulation = false;
    this.setWallSlideActive(false);
    this.setSubmerged(false);
    this.stopTensionDrone();
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.notifyAudioState();
  }

  public getIsBgmPlaying(): boolean {
    return this.isBgmPlaying;
  }

  private scheduleBgmTick(): void {
    if (!this.ctx || !this.bgmGain || !this.isBgmPlaying) return;

    const scheduleAheadTime = 0.12;
    if (this.nextNoteTime < this.ctx.currentTime - 0.25) {
      this.nextNoteTime = this.ctx.currentTime + 0.02;
    }

    const bpm = this.getCurrentBpm();
    const stepDuration = 60 / (bpm * 4); // 16th note duration

    while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
      this.scheduleStep(this.nextNoteTime, this.currentStep, stepDuration, bpm);
      this.nextNoteTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % 16;
    }
  }

  private scheduleStep(time: number, step: number, stepDuration: number, bpm = 118): void {
    if (!this.ctx || !this.bgmGain) return;

    const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
    const chordIndex = Math.floor(step / 4) % profile.progressionSemitones.length;
    this.updateActiveChordFrequencies(chordIndex);

    if (step % 4 === 0 && this.pendingModulation) {
      this.pendingModulation = false;
      this.applyFamilyRoomReverb(this.currentFamily);
      if (this.bgmBassFilter) {
        try {
          this.bgmBassFilter.Q.cancelScheduledValues?.(time);
          this.bgmBassFilter.Q.setValueAtTime?.(this.bgmBassFilter.Q.value, time);
          this.bgmBassFilter.Q.linearRampToValueAtTime?.(profile.bassFilterQ, time + 0.16);

          this.bgmBassFilter.frequency.cancelScheduledValues?.(time);
          this.bgmBassFilter.frequency.setValueAtTime?.(this.bgmBassFilter.frequency.value, time);
          this.bgmBassFilter.frequency.linearRampToValueAtTime?.(
            this.getBassCutoffFrequency(),
            time + 0.16
          );
        } catch {
          // safe fallback
        }
      }
      // Delicate harmonic bridge chime when modulating Z -> Z+1 on beat boundary
      if (!this.isMuted && this.sfxGain) {
        try {
          const bridgeOsc = this.ctx.createOscillator();
          const bridgeGain = this.ctx.createGain();
          bridgeOsc.type = 'sine';
          bridgeOsc.frequency.setValueAtTime(this.getQuantizedFrequency(2, 1), time);
          bridgeGain.gain.setValueAtTime(0.001, time);
          bridgeGain.gain.linearRampToValueAtTime(0.055, time + 0.015);
          bridgeGain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
          bridgeOsc.connect(bridgeGain);
          bridgeGain.connect(this.sfxGain);
          bridgeOsc.start(time);
          bridgeOsc.stop(time + 0.3);
        } catch {
          // safe fallback
        }
      }
    }

    if (step % 4 === 0) {
      gameEvents.emit('bgm:beat', {
        step,
        bpm,
        isDownbeat: step === 0,
        coherenceTier: this.coherenceTier,
        chordIndex
      });
    }

    const tierRank = this.getTierRank(this.coherenceTier);
    const arpBus = this.bgmArpLayerGain ?? this.bgmGain;
    const percBus = this.bgmPercLayerGain ?? this.bgmGain;
    const leadBus = this.bgmLeadLayerGain ?? this.bgmGain;

    // 1. Bassline (with family-specific oscillator & adaptive coherence lowpass filter)
    const chordOffset = profile.progressionSemitones[chordIndex];
    const bassNote = semitonesToHz(profile.rootHz / 2, chordOffset);
    const shouldPlayBass =
      step % 4 === 0 ||
      ((this.clonesCount >= 2 || tierRank >= 1) && step % 4 === 2) ||
      (profile.family === 'alkali_alkaline_earth' && (step === 6 || step === 14));

    if (shouldPlayBass) {
      try {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = profile.bassOscType;
        bassOsc.frequency.setValueAtTime(bassNote, time);

        const bassDur = stepDuration * 1.65;
        const bassPeak = 0.22 + this.coherenceValue * 0.08;
        bassGain.gain.setValueAtTime(0.001, time);
        bassGain.gain.linearRampToValueAtTime(bassPeak, time + 0.01);
        bassGain.gain.exponentialRampToValueAtTime(0.001, time + bassDur);

        if (this.bgmBassFilter) {
          bassOsc.connect(bassGain);
          bassGain.connect(this.bgmBassFilter);
        } else {
          const bassFilter = this.ctx.createBiquadFilter();
          bassFilter.type = 'lowpass';
          bassFilter.Q.setValueAtTime(profile.bassFilterQ, time);
          bassFilter.frequency.setValueAtTime(profile.bassFilterCutoff, time);
          bassFilter.frequency.linearRampToValueAtTime(this.getBassCutoffFrequency(), time + 0.02);
          bassOsc.connect(bassFilter);
          bassFilter.connect(bassGain);
          bassGain.connect(this.bgmBassLayerGain ?? this.bgmGain);
        }

        bassOsc.start(time);
        bassOsc.stop(time + bassDur + 0.01);
      } catch {
        // safe
      }
    }

    // 1b. Driving rhythmic kick/pulse on quarter-notes from tier x2+
    if (tierRank >= 1 && step % 4 === 0) {
      try {
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(125, time);
        kickOsc.frequency.exponentialRampToValueAtTime(42, time + 0.085);

        const kickPeak = tierRank >= 3 ? 0.2 : tierRank >= 2 ? 0.16 : 0.12;
        kickGain.gain.setValueAtTime(0.001, time);
        kickGain.gain.linearRampToValueAtTime(kickPeak, time + 0.004);
        kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);

        kickOsc.connect(kickGain);
        kickGain.connect(percBus);
        kickOsc.start(time);
        kickOsc.stop(time + 0.1);
      } catch {
        // safe
      }
    }

    // 2. Arpeggiator (mode-accurate scale & family timbre)
    const scaleNotes = profile.scaleSemitones.map((st) => semitonesToHz(profile.rootHz * 2, st));
    const shouldPlayArp = profile.syncopated
      ? step % 3 === 0 || ((this.clonesCount > 1 || tierRank >= 2) && step % 2 === 1)
      : this.clonesCount > 1 || tierRank >= 2
        ? true
        : step % 2 === 0;

    if (shouldPlayArp && scaleNotes.length > 0) {
      try {
        let noteIndex = (step * 2 + (this.clonesCount - 1)) % scaleNotes.length;
        if ((this.clonesCount >= 3 || tierRank >= 2) && step % 4 === 3) {
          noteIndex = (noteIndex + 3) % scaleNotes.length;
        }
        const freq = scaleNotes[noteIndex];

        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();

        arpOsc.type = this.clonesCount >= 2 ? 'square' : profile.arpOscType;
        arpOsc.frequency.setValueAtTime(freq, time);

        let modOsc: OscillatorNode | null = null;
        if (profile.useFmArp) {
          modOsc = this.ctx.createOscillator();
          const modGain = this.ctx.createGain();
          modOsc.type = 'sine';
          modOsc.frequency.setValueAtTime(freq * 2, time);
          modGain.gain.setValueAtTime(freq * 0.45, time);
          modOsc.connect(modGain);
          modGain.connect(arpOsc.frequency);
        }

        const arpFilter = this.ctx.createBiquadFilter();
        arpFilter.type = 'lowpass';
        const baseArpCutoff = this.clonesCount >= 2 ? 2100 : 1500;
        arpFilter.frequency.setValueAtTime(baseArpCutoff + this.coherenceValue * 1600, time);

        const arpDur = stepDuration * 0.85;
        const peakGain = (this.clonesCount >= 2 ? 0.095 : 0.075) + this.coherenceValue * 0.035;

        arpGain.gain.setValueAtTime(0.001, time);
        arpGain.gain.linearRampToValueAtTime(peakGain, time + 0.005);
        arpGain.gain.exponentialRampToValueAtTime(0.001, time + arpDur);

        arpOsc.connect(arpFilter);
        arpFilter.connect(arpGain);
        arpGain.connect(arpBus);

        if (modOsc) {
          modOsc.start(time);
          modOsc.stop(time + arpDur + 0.01);
        }
        arpOsc.start(time);
        arpOsc.stop(time + arpDur + 0.01);

        // 2b. HYPER tier: bright upper-octave (+12 semitones) harmonic lead synced to family scale
        if (this.coherenceTier === 'HYPER') {
          const hyperFreq = semitonesToHz(freq, 12);
          const hyperOsc = this.ctx.createOscillator();
          const hyperGain = this.ctx.createGain();
          hyperOsc.type = 'triangle';
          hyperOsc.frequency.setValueAtTime(hyperFreq, time);

          hyperGain.gain.setValueAtTime(0.001, time);
          hyperGain.gain.linearRampToValueAtTime(0.11, time + 0.006);
          hyperGain.gain.exponentialRampToValueAtTime(0.001, time + arpDur);

          hyperOsc.connect(hyperGain);
          hyperGain.connect(leadBus);

          hyperOsc.start(time);
          hyperOsc.stop(time + arpDur + 0.01);
        }
      } catch {
        // safe
      }
    }

    // 2c. Rich harmonic chord/lead layer in x3 and HYPER tiers on beat accents
    if (tierRank >= 2 && step % 4 === 0 && this.activeChordFrequencies.length >= 3) {
      try {
        const chordDegrees = [this.activeChordFrequencies[1], this.activeChordFrequencies[2]];
        const padDur = stepDuration * 2.2;
        const padPeak = tierRank >= 3 ? 0.065 : 0.048;
        for (const chordFreq of chordDegrees) {
          const padOsc = this.ctx.createOscillator();
          const padGain = this.ctx.createGain();
          padOsc.type = 'triangle';
          padOsc.frequency.setValueAtTime(chordFreq * 2, time);

          padGain.gain.setValueAtTime(0.001, time);
          padGain.gain.linearRampToValueAtTime(padPeak, time + 0.015);
          padGain.gain.exponentialRampToValueAtTime(0.001, time + padDur);

          padOsc.connect(padGain);
          padGain.connect(leadBus);
          padOsc.start(time);
          padOsc.stop(time + padDur + 0.01);
        }
      } catch {
        // safe
      }
    }

    // 3. Adaptive Coherence Hi-Hat & synthetic snare percussion layer (tier x2 and above)
    if (tierRank >= 1 && step % 2 === 1 && this.noiseBuffer) {
      try {
        const hiHatSource = this.ctx.createBufferSource();
        hiHatSource.buffer = this.noiseBuffer;

        const hiHatFilter = this.ctx.createBiquadFilter();
        hiHatFilter.type = 'highpass';
        hiHatFilter.frequency.setValueAtTime(6500, time);

        const hiHatGain = this.ctx.createGain();
        const isAccent = step % 4 === 3;
        const basePeak = tierRank >= 3 ? 0.11 : tierRank >= 2 ? 0.085 : 0.06;
        const peak = isAccent ? basePeak * 1.25 : basePeak;
        const hatDur = isAccent ? 0.05 : 0.032;

        hiHatGain.gain.setValueAtTime(0.001, time);
        hiHatGain.gain.linearRampToValueAtTime(peak, time + 0.003);
        hiHatGain.gain.exponentialRampToValueAtTime(0.001, time + hatDur);

        hiHatSource.connect(hiHatFilter);
        hiHatFilter.connect(hiHatGain);
        hiHatGain.connect(percBus);

        hiHatSource.start(time);
        hiHatSource.stop(time + hatDur + 0.005);
      } catch {
        // safe
      }
    }

    // 3b. Synthetic snare layer on backbeats (step 4 & 12) from tier x3+
    if (tierRank >= 2 && (step === 4 || step === 12) && this.noiseBuffer) {
      try {
        const snareSource = this.ctx.createBufferSource();
        snareSource.buffer = this.noiseBuffer;

        const snareFilter = this.ctx.createBiquadFilter();
        snareFilter.type = 'bandpass';
        snareFilter.frequency.setValueAtTime(1900, time);
        snareFilter.Q.setValueAtTime(1.8, time);

        const snareGain = this.ctx.createGain();
        const snareDur = 0.085;
        snareGain.gain.setValueAtTime(0.001, time);
        snareGain.gain.linearRampToValueAtTime(0.11, time + 0.004);
        snareGain.gain.exponentialRampToValueAtTime(0.001, time + snareDur);

        snareSource.connect(snareFilter);
        snareFilter.connect(snareGain);
        snareGain.connect(percBus);

        snareSource.start(time);
        snareSource.stop(time + snareDur + 0.008);
      } catch {
        // safe
      }
    }

    // 4. Rhythmic Geiger micro-pulsations for radioactive Lanthanides & Actinides (Z >= 57)
    if (profile.geigerPulse && (step % 4 === 1 || step % 7 === 0)) {
      if (!this.isMuted) {
        gameEvents.emit('bgm:geiger', { step, atomicNumber: this.atomicNumber });
      }
      try {
        const geigerOsc = this.ctx.createOscillator();
        const geigerGain = this.ctx.createGain();
        geigerOsc.type = 'square';
        geigerOsc.frequency.setValueAtTime(3200, time);
        geigerOsc.frequency.exponentialRampToValueAtTime(900, time + 0.015);

        geigerGain.gain.setValueAtTime(0.001, time);
        geigerGain.gain.linearRampToValueAtTime(0.04, time + 0.002);
        geigerGain.gain.exponentialRampToValueAtTime(0.001, time + 0.018);

        geigerOsc.connect(geigerGain);
        geigerGain.connect(this.bgmGain);

        geigerOsc.start(time);
        geigerOsc.stop(time + 0.02);
      } catch {
        // safe
      }
    }
  }

  /**
   * SFX: Ascending musical stinger when crossing into a higher coherence tier (x2, x3, HYPER).
   */
  public playCoherenceTierUp(tier: CoherenceTier): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const notes =
        tier === 'HYPER'
          ? [
              this.getQuantizedFrequency(0, 1),
              this.getQuantizedFrequency(2, 1),
              this.getQuantizedFrequency(4, 1),
              this.getQuantizedFrequency(0, 2)
            ]
          : tier === 'x3'
            ? [
                this.getQuantizedFrequency(0, 1),
                this.getQuantizedFrequency(1, 1),
                this.getQuantizedFrequency(2, 1)
              ]
            : [this.getQuantizedFrequency(0, 1), this.getQuantizedFrequency(2, 1)];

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
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.2);
      });
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Gravitational Dive (punchy downward whoosh)
   */
  public playDiveSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.01);

      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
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
        nGain.connect(this.sfxGain);
        noise.start(now);
        noise.stop(now + duration + 0.01);
      }
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Quantum Wave-Dash (energetic rebound impulse on landing jump)
   */
  public playWaveDashSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.16;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      const root = this.getQuantizedFrequency(0, 1);
      const fifth = this.getQuantizedFrequency(2, 1);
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
      gain.connect(this.sfxGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.01);
      osc2.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Quantum Wormhole Warp
   * Resonant upward spatial phase warp quantized to the active chemical family scale.
   */
  public playWormholeSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.2;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const baseFreq = this.getQuantizedFrequency(0, 1);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 0.65, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 2, now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Ghost Surf resonance shimmer
   */
  public playGhostSurfSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freq = this.getQuantizedFrequency(2, 1);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Quantum Decoherence
   * Subtle downward filtered shimmer, 200 ms BGM lowpass sweep, and soft noise release when coherence drops to 0.
   */
  public playDecoherence(): void {
    this.resetFlowCombo();
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const duration = 0.22;

      // 200 ms downward BGM filter sweep before settling smoothly back to active mix
      if (this.bgmBassFilter) {
        this.bgmBassFilter.frequency.cancelScheduledValues(now);
        this.bgmBassFilter.frequency.setValueAtTime(this.bgmBassFilter.frequency.value, now);
        this.bgmBassFilter.frequency.linearRampToValueAtTime(220, now + DECOHERENCE_SWEEP_SEC);
        this.bgmBassFilter.frequency.linearRampToValueAtTime(
          this.getBassCutoffFrequency(),
          now + DECOHERENCE_SWEEP_SEC + DECOHERENCE_RECOVERY_SEC
        );
      }
      if (this.bgmLeadFilter) {
        this.bgmLeadFilter.frequency.cancelScheduledValues(now);
        this.bgmLeadFilter.frequency.setValueAtTime(this.bgmLeadFilter.frequency.value, now);
        this.bgmLeadFilter.frequency.linearRampToValueAtTime(260, now + DECOHERENCE_SWEEP_SEC);
        this.bgmLeadFilter.frequency.linearRampToValueAtTime(
          this.getLeadFilterCutoffFrequency(),
          now + DECOHERENCE_SWEEP_SEC + DECOHERENCE_RECOVERY_SEC
        );
      }

      if (this.noiseBuffer) {
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;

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
        noiseGain.connect(this.sfxGain);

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
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Plasma Trampoline Bounce (bright shimmering synth chord)
   */
  public playPlasmaChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const freqs = [
        this.getQuantizedFrequency(0, 1),
        this.getQuantizedFrequency(2, 1),
        this.getQuantizedFrequency(4, 1),
        this.getQuantizedFrequency(0, 2)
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
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Bell Inequality Violation (Celestial golden harmonic chord)
   */
  public playBellViolationChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.68);
      });
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Chrono-Loop subtle clockwork tick in the final second of a cycle
   */
  public playTimeLoopTick(remainingMs = 500): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Chrono-Loop temporal rewind sweep when freezing a run into an EchoHero
   */
  public playTimeLoopRewind(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      sweepGain.connect(this.sfxGain);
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
      chimeGain.connect(this.sfxGain);
      chime.start(now + 0.09);
      chime.stop(now + 0.27);
    } catch {
      // safe fallback
    }
  }

  /**
   * SFX: Wavefunction Collapse Snap (Spec-02 Observer)
   * Crisp high-Q resonant snap + rapid crystalline eigenstate lock-in ping
   */
  public playCollapseSnap(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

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
      snapGain.connect(this.sfxGain);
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
      lockGain.connect(this.sfxGain);
      lockOsc.start(now + 0.025);
      lockOsc.stop(now + 0.17);
    } catch {
      // safe fallback
    }
  }

  public playNearMissWhoosh(extreme: boolean, pan?: number): void {
    const ctx = this.ensureContext();
    const out = this.createPannedOutput(pan);
    if (!ctx || !out || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const dur = extreme ? 0.14 : 0.095;
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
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
        const base = this.getQuantizedFrequency(2, 2);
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

  public playCrackedBreakSound(pan?: number): void {
    const ctx = this.ensureContext();
    const out = this.createPannedOutput(pan);
    if (!ctx || !out || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const dur = 0.16;
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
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

  public playFusionChord(fusionStack = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const root = this.getQuantizedFrequency(0, 0) * Math.min(1.5, 1 + (fusionStack - 1) * 0.08);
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
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    } catch {
      // safe fallback
    }
  }

  public playFissionSplit(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const base = this.getQuantizedFrequency(1, 1);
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
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.16);
      }
    } catch {
      // safe fallback
    }
  }

  public playScreenWrapPhase(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const base = this.getQuantizedFrequency(0, 1);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.12);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // safe fallback
    }
  }

  public playCrystallizeChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const freqs = [
        this.getQuantizedFrequency(0, 2),
        this.getQuantizedFrequency(2, 2),
        this.getQuantizedFrequency(3, 2)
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
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    } catch {
      // safe fallback
    }
  }

  public playCheckpointChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const freq = this.getQuantizedFrequency(2, 1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.36);
    } catch {
      // safe fallback
    }
  }

  public playPortalDockChime(isBeta: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const freq = this.getQuantizedFrequency(isBeta ? 2 : 0, 1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // safe fallback
    }
  }

  public playFocusSwitchTick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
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
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // safe fallback
    }
  }

  public playPylonHookClack(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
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
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // safe fallback
    }
  }

  public playShieldBlockSound(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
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
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch {
      // safe fallback
    }
  }

  /**
   * Wow signature Z=26 (Iron Collapse): deep sub-brass metallic bell descent.
   */
  public playWowIronCollapse(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const dur = 0.72;
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + dur);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.28, now + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + dur + 0.02);

      // Inharmonic metallic bell partials
      const partials = [146.83, 293.66 * 1.41, 440 * 1.18];
      partials.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + dur);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09 / (i + 1), now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1400, now);
        lp.frequency.exponentialRampToValueAtTime(280, now + dur);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + dur);
      });
    } catch {
      // safe fallback
    }
  }

  /**
   * Wow signature Z=27 (Supernova Shockwave): sweeping filtered noise + brass-chord bloom.
   */
  public playWowSupernovaShockwave(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const now = ctx.currentTime;
      const dur = 0.8;
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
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
        nGain.connect(this.sfxGain);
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
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + dur);
      });
    } catch {
      // safe fallback
    }
  }

  /**
   * Wow signature Z=118 (Oganesson Constellation): 5-note noble-gas harmonic arpeggio.
   */
  public playWowOganessonConstellation(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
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
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.68);
      });
    } catch {
      // safe fallback
    }
  }

  public destroy(): void {
    this.stopBgm();
    this.stopMenuAmbient();
    this.stopTensionDrone();
    if (this.wallSlideNoise) {
      try {
        this.wallSlideNoise.stop?.();
        this.wallSlideNoise.disconnect?.();
      } catch {
        // safe
      }
      this.wallSlideNoise = null;
    }
    if (this.cleanupLifecycleListeners) {
      this.cleanupLifecycleListeners();
      this.cleanupLifecycleListeners = null;
    }
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }
    this.unsubEvents.forEach((unsub) => unsub());
    this.unsubEvents = [];
    this.audioStateListeners.clear();
    this.familyReverbCache.clear();
    if (this.ctx && this.ctx.state !== 'closed') {
      try {
        this.ctx.close().catch(() => {});
      } catch {
        // safe
      }
    }
    this.ctx = null;
    this.masterGain = null;
    this.masterCompressor = null;
    this.reverbNode = null;
    this.reverbSendGain = null;
    this.bgmReverbSendGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.bgmDuckGain = null;
    this.bgmPauseFilter = null;
    this.submersionFilter = null;
    this.bgmBassFilter = null;
    this.bgmLeadFilter = null;
    this.bgmBassLayerGain = null;
    this.bgmArpLayerGain = null;
    this.bgmPercLayerGain = null;
    this.bgmLeadLayerGain = null;
    this.wallSlideFilter = null;
    this.wallSlideGain = null;
    this.wallSlidePanner = null;
    this.wallSlideActive = false;
    this.isPaused = false;
    this.isSubmerged = false;
    this.pendingModulation = false;
    this.coherenceValue = 0;
    this.coherenceTier = 'x1';
    this.bgmLayerGains = { ...BGM_LAYER_MIX.x1 };
    this.flowComboStep = 0;
    this.isInitialized = false;
  }
}

export const soundManager = new SoundManager();
export default soundManager;
