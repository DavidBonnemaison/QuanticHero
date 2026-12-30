import { type ChemicalFamily, getChemicalFamily } from '../data/spectroscopy';
import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';
import type { CoherenceTier, ParticleType } from '../types';
import {
  AudioLifecycle,
  isContextResumableState,
  resumeAudioContextIfNeeded
} from './AudioLifecycle';
import {
  BGM_LAYER_MIX,
  type BgmLayerGains,
  BgmSequencer,
  FAMILY_MUSICAL_PROFILES,
  FLOW_COMBO_MAX_STEP,
  type FamilyMusicalProfile,
  semitonesToHz
} from './BgmSequencer';
import {
  FAMILY_ROOM_REVERB_SPECS,
  type FamilyRoomReverbSpec,
  ReverbBus,
  getFamilyRoomReverbSpec
} from './ReverbBus';
import * as SfxSynth from './SfxSynth';
import { WallSlideVoice, autoDisconnectOnEnded } from './SfxSynth';

export {
  BGM_LAYER_MIX,
  FAMILY_MUSICAL_PROFILES,
  FAMILY_ROOM_REVERB_SPECS,
  FLOW_COMBO_MAX_STEP,
  getFamilyRoomReverbSpec
};
export type { BgmLayerGains, FamilyMusicalProfile, FamilyRoomReverbSpec };

const BGM_LAYER_RAMP_SEC = 0.18;
const BGM_LEAD_BASE_CUTOFF_HZ = 2400;
const BGM_LEAD_HYPER_BOOST_HZ = 400;
const SUBMERGED_LPF_HZ = 680;
const OPEN_LPF_HZ = 20000;
const TENSION_MAX_GAIN = 0.06;

export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private readonly audioLifecycle = new AudioLifecycle();
  private readonly reverbBus = new ReverbBus();
  private readonly bgmSequencer = new BgmSequencer();
  private readonly wallSlideVoice = new WallSlideVoice();
  public bgmGain: GainNode | null = null;
  public bgmDuckGain: GainNode | null = null;
  private bgmPauseFilter: BiquadFilterNode | null = null;
  private submersionFilter: BiquadFilterNode | null = null;
  public bgmBassFilter: BiquadFilterNode | null = null;
  public bgmLeadFilter: BiquadFilterNode | null = null;
  private bgmBassLayerGain: GainNode | null = null;
  private bgmArpLayerGain: GainNode | null = null;
  private bgmPercLayerGain: GainNode | null = null;
  private bgmLeadLayerGain: GainNode | null = null;
  public sfxGain: GainNode | null = null;
  public noiseBuffer: AudioBuffer | null = null;

  public isMuted = false;
  private isPaused = false;
  private isSubmerged = false;
  private isMenuAmbientPlaying = false;
  private clonesCount = 1;
  private isInitialized = false;
  private pendingModulation = false;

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

  private get reverbNode(): ConvolverNode | null {
    return this.reverbBus.getReverbNode();
  }
  private get reverbSendGain(): GainNode | null {
    return this.reverbBus.getSfxSendGain();
  }
  private get bgmReverbSendGain(): GainNode | null {
    return this.reverbBus.getBgmSendGain();
  }

  private get isBgmPlaying(): boolean {
    return this.bgmSequencer.isPlaying();
  }
  private get currentStep(): number {
    return this.bgmSequencer.getCurrentStep();
  }

  constructor() {
    this.updateActiveChordFrequencies(0);
  }

  public init(): void {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // Listen for mute / reducedEffects state changes from zustand store
    const initialState = useGameStore.getState();
    this.isMuted = initialState.isMuted;
    this.reverbBus.setBypassed(
      this.ctx,
      initialState.isMuted || Boolean(initialState.reducedEffects)
    );
    this.unsubStore = useGameStore.subscribe((state) => {
      this.setMuted(state.isMuted);
      this.reverbBus.setBypassed(this.ctx, state.isMuted || Boolean(state.reducedEffects));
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
        if (this.bgmSequencer.recordDeath()) {
          this.applyConcentrationBubble();
        }
        this.duckBgm(-8, 0.35);
        this.playDeath();
      }),
      gameEvents.on('level:complete', () => {
        this.setWallSlideActive(false);
        this.setSubmerged(false);
        this.setTensionState({ tetherTension: 0, portalProximity: 0 });
        if (this.bgmSequencer.resetConcentration()) {
          this.applyConcentrationBubble();
        }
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
        if (this.bgmSequencer.resetConcentration()) {
          this.applyConcentrationBubble();
        }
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
      }),
      gameEvents.on('spectroscope:line_lit', ({ z, lineIndex, isPure }) => {
        this.playSpectralLineHarmonic(z, lineIndex, isPure);
      })
    );

    this.audioLifecycle.attach({
      ensureContext: () => this.ctx,
      onUnlocked: (ctx) => {
        if (this.bgmSequencer.isPlaying()) {
          this.bgmSequencer.ensureTimer(
            ctx,
            (time, step, stepDuration, bpm) => this.scheduleStep(time, step, stepDuration, bpm),
            () => this.getCurrentBpm()
          );
        }
      },
      onResumed: () => {
        if (this.bgmSequencer.isPlaying() && this.ctx) {
          this.bgmSequencer.ensureTimer(
            this.ctx,
            (time, step, stepDuration, bpm) => this.scheduleStep(time, step, stepDuration, bpm),
            () => this.getCurrentBpm()
          );
        }
        this.notifyAudioState();
      },
      onHidden: () => {
        this.bgmSequencer.pauseTimer();
      }
    });
  }

  public resumeContextIfNeeded(ctx: AudioContext): void {
    if (isContextResumableState(ctx.state as string)) {
      resumeAudioContextIfNeeded(ctx);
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

    // Subtle procedural lab-room stereo reverb send (7 cached family IRs, bypassed when muted/reduced)
    const reverbBypassed = this.isMuted || Boolean(useGameStore.getState?.()?.reducedEffects);
    this.reverbBus.setup(
      this.ctx,
      this.masterGain,
      this.sfxGain,
      this.currentFamily,
      reverbBypassed
    );

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.setValueAtTime(this.getAdaptiveBgmGain(), this.ctx.currentTime);
    this.bgmDuckGain = this.ctx.createGain();
    this.bgmDuckGain.gain.setValueAtTime(1, this.ctx.currentTime);
    this.bgmGain.connect(this.bgmDuckGain);
    this.bgmDuckGain.connect(this.masterGain);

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
    this.bgmArpLayerGain.gain.setValueAtTime(
      this.bgmLayerGains.arp * this.bgmSequencer.getTrebleScale(),
      this.ctx.currentTime
    );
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
    this.bgmLeadLayerGain.gain.setValueAtTime(
      this.bgmLayerGains.lead * this.bgmSequencer.getTrebleScale(),
      this.ctx.currentTime
    );
    this.bgmLeadLayerGain.connect(this.bgmLeadFilter);

    // Glass-dome pause lowpass + underwater submersion lowpass in series after bgmDuckGain
    let bgmPostFilterNode: AudioNode = this.bgmDuckGain;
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
        bgmPostFilterNode = this.bgmPauseFilter;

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
          bgmPostFilterNode = this.submersionFilter;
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

    // Wire BGM reverb send POST-FILTER so paused/submerged muffling applies to wet tails too
    this.reverbBus.attachBgmPostFilterSource(this.ctx, bgmPostFilterNode, this.currentFamily);

    this.createNoiseBuffer();
  }

  private applyFamilyRoomReverb(family: ChemicalFamily): void {
    this.reverbBus.applyFamily(this.ctx, family);
  }

  public setConcentrationSoftened(active: boolean): void {
    this.bgmSequencer.setConcentrationSoftened(active);
    this.applyConcentrationBubble();
  }

  public isConcentrationSoftened(): boolean {
    return this.bgmSequencer.isConcentrationSoftened();
  }

  private applyConcentrationBubble(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const trebleScale = this.bgmSequencer.getTrebleScale();
    this.rampGainParam(this.bgmArpLayerGain, this.bgmLayerGains.arp * trebleScale, now, 0.35);
    this.rampGainParam(this.bgmLeadLayerGain, this.bgmLayerGains.lead * trebleScale, now, 0.35);
    if (this.bgmLeadFilter) {
      try {
        this.bgmLeadFilter.frequency.cancelScheduledValues?.(now);
        this.bgmLeadFilter.frequency.setValueAtTime?.(this.bgmLeadFilter.frequency.value, now);
        this.bgmLeadFilter.frequency.linearRampToValueAtTime?.(
          this.getLeadFilterCutoffFrequency(),
          now + 0.35
        );
      } catch {
        // safe fallback
      }
    }
  }

  public getAdaptiveBgmGain(): number {
    return Number((0.26 + this.coherenceValue * 0.14).toFixed(4));
  }

  public getLeadFilterCutoffFrequency(): number {
    const base =
      BGM_LEAD_BASE_CUTOFF_HZ + (this.coherenceTier === 'HYPER' ? BGM_LEAD_HYPER_BOOST_HZ : 0);
    return Math.round(base * this.bgmSequencer.getTrebleScale());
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
    this.reverbBus.setBypassed(
      this.ctx,
      muted || Boolean(useGameStore.getState?.()?.reducedEffects)
    );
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

  public createPannedOutput(pan?: number): AudioNode | null {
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

      const trebleScale = this.bgmSequencer.getTrebleScale();
      this.rampGainParam(this.bgmBassLayerGain, this.bgmLayerGains.bass, now, BGM_LAYER_RAMP_SEC);
      this.rampGainParam(
        this.bgmArpLayerGain,
        this.bgmLayerGains.arp * trebleScale,
        now,
        BGM_LAYER_RAMP_SEC
      );
      this.rampGainParam(
        this.bgmPercLayerGain,
        this.bgmLayerGains.percussion,
        now,
        BGM_LAYER_RAMP_SEC
      );
      this.rampGainParam(
        this.bgmLeadLayerGain,
        this.bgmLayerGains.lead * trebleScale,
        now,
        BGM_LAYER_RAMP_SEC
      );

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
    this.resumeContextIfNeeded(ctx);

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
    this.resumeContextIfNeeded(ctx);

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
    this.resumeContextIfNeeded(ctx);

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
      this.wallSlideVoice.setActive(false, this.ctx, null, null);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    this.resumeContextIfNeeded(ctx);
    this.wallSlideVoice.setActive(true, ctx, this.sfxGain, this.noiseBuffer, speedRatio, pan);
  }

  public getIsWallSlideActive(): boolean {
    return this.wallSlideVoice.isActive();
  }

  public playLiquidSplash(emerge: boolean, pan?: number): void {
    const ctx = this.ensureContext();
    const out = this.createPannedOutput(pan);
    if (!ctx || !out || this.isMuted) return;
    this.resumeContextIfNeeded(ctx);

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
    this.resumeContextIfNeeded(ctx);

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
    this.resumeContextIfNeeded(ctx);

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
    this.resumeContextIfNeeded(ctx);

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
      gain.connect(this.sfxGain);
      autoDisconnectOnEnded(osc, [harmonic, gain, hGain]);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.36);
      harmonic.stop(now + 0.18);
    } catch {
      // safe fallback
    }
  }

  public playSpectralLineHarmonic(atomicNumber: number, lineIndex: number, isPure = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    this.resumeContextIfNeeded(ctx);
    try {
      const z = Math.max(1, Math.min(118, Math.round(atomicNumber)));
      const family = getChemicalFamily(z);
      const profile = FAMILY_MUSICAL_PROFILES[family];
      const baseHz = semitonesToHz(profile.rootHz, 12 + (lineIndex % 5) * 2);
      const now = ctx.currentTime;
      const ratios = isPure ? [1, 1.25, 1.5, 2] : [1, 1.5];
      ratios.forEach((ratio, idx) => {
        const start = now + idx * (isPure ? 0.045 : 0);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(baseHz * ratio, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(isPure ? 0.075 : 0.06, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, start + (isPure ? 0.55 : 0.28));
        osc.connect(gain);
        gain.connect(this.sfxGain as GainNode);
        autoDisconnectOnEnded(osc, [gain]);
        osc.start(start);
        osc.stop(start + (isPure ? 0.58 : 0.3));
      });
    } catch {
      // safe fallback
    }
  }

  public startMenuAmbient(atomicNumber = this.atomicNumber): void {
    if (this.isMenuAmbientPlaying || this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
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
    SfxSynth.sfxPlayDuplicate(this);
  }

  public playParticleCollect(type?: ParticleType): void {
    SfxSynth.sfxPlayParticleCollect(this, type);
  }

  public playVictory(): void {
    SfxSynth.sfxPlayVictory(this);
  }

  public playDeath(): void {
    SfxSynth.sfxPlayDeath(this);
  }

  public playTunnelSound(): void {
    SfxSynth.sfxPlayTunnelSound(this);
  }

  public playPhaseShiftSound(): void {
    SfxSynth.sfxPlayPhaseShiftSound(this);
  }

  public playPauliBlastSound(): void {
    SfxSynth.sfxPlayPauliBlastSound(this);
  }

  public playTimeDilationSound(): void {
    SfxSynth.sfxPlayTimeDilationSound(this);
  }

  public playTimeRestoreSound(): void {
    SfxSynth.sfxPlayTimeRestoreSound(this);
  }

  public playDecaySound(): void {
    SfxSynth.sfxPlayDecaySound(this);
  }

  public playBounceSound(): void {
    SfxSynth.sfxPlayBounceSound(this);
  }

  public playSynthLandingSound(): void {
    SfxSynth.sfxPlaySynthLandingSound(this);
  }

  public playMechanicalClick(): void {
    SfxSynth.sfxPlayMechanicalClick(this);
  }

  public startBgm(): void {
    if (this.bgmSequencer.isPlaying()) return;
    this.stopMenuAmbient();
    if (this.isPaused) {
      this.setPaused(false);
    }
    const ctx = this.ensureContext();
    if (ctx && isContextResumableState(ctx.state as string)) {
      resumeAudioContextIfNeeded(ctx, () => this.notifyAudioState());
    }
    this.bgmSequencer.start(
      ctx,
      (time, step, stepDuration, bpm) => this.scheduleStep(time, step, stepDuration, bpm),
      () => this.getCurrentBpm()
    );
    this.notifyAudioState();
  }

  public stopBgm(): void {
    this.bgmSequencer.stop();
    this.pendingModulation = false;
    this.setWallSlideActive(false);
    this.setSubmerged(false);
    this.stopTensionDrone();
    this.notifyAudioState();
  }

  public getIsBgmPlaying(): boolean {
    return this.bgmSequencer.isPlaying();
  }

  private scheduleBgmTick(): void {
    if (!this.ctx || !this.bgmGain || !this.bgmSequencer.isPlaying()) return;
    this.bgmSequencer.tick(
      this.ctx,
      (time, step, stepDuration, bpm) => this.scheduleStep(time, step, stepDuration, bpm),
      () => this.getCurrentBpm()
    );
  }

  private scheduleStep(time: number, step: number, stepDuration: number, bpm = 118): void {
    if (!this.ctx || !this.bgmGain) return;

    const profile = FAMILY_MUSICAL_PROFILES[this.currentFamily];
    const quartetBeat = (Math.max(1, this.atomicNumber) - 1) % 4; // 0=Ki, 1=Shō, 2=Ten, 3=Ketsu
    const rawChordIndex = Math.floor(step / 4) % profile.progressionSemitones.length;
    const chordIndex =
      quartetBeat === 2
        ? (rawChordIndex + 1) % profile.progressionSemitones.length // Ten twist inversion
        : rawChordIndex;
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
          autoDisconnectOnEnded(bridgeOsc, [bridgeGain]);
          bridgeOsc.start(time);
          bridgeOsc.stop(time + 0.3);
        } catch {
          // safe fallback
        }
      }
    }

    if (step % 4 === 0) {
      const beatPayload = {
        step,
        bpm,
        isDownbeat: step === 0,
        coherenceTier: this.coherenceTier,
        chordIndex
      };
      this.bgmSequencer.scheduleAlignedBeat(this.ctx, time, () => {
        gameEvents.emit('bgm:beat', beatPayload);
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
    SfxSynth.sfxPlayCoherenceTierUp(this, tier);
  }

  public playDiveSound(): void {
    SfxSynth.sfxPlayDiveSound(this);
  }

  public playWaveDashSound(): void {
    SfxSynth.sfxPlayWaveDashSound(this);
  }

  public playWormholeSound(): void {
    SfxSynth.sfxPlayWormholeSound(this);
  }

  public playGhostSurfSound(): void {
    SfxSynth.sfxPlayGhostSurfSound(this);
  }

  public playDecoherence(): void {
    SfxSynth.sfxPlayDecoherence(this);
  }

  public playPlasmaChord(): void {
    SfxSynth.sfxPlayPlasmaChord(this);
  }

  public playBellViolationChord(): void {
    SfxSynth.sfxPlayBellViolationChord(this);
  }

  public playTimeLoopTick(remainingMs = 500): void {
    SfxSynth.sfxPlayTimeLoopTick(this, remainingMs);
  }

  public playTimeLoopRewind(): void {
    SfxSynth.sfxPlayTimeLoopRewind(this);
  }

  public playCollapseSnap(): void {
    SfxSynth.sfxPlayCollapseSnap(this);
  }

  public playNearMissWhoosh(extreme: boolean, pan?: number): void {
    SfxSynth.sfxPlayNearMissWhoosh(this, extreme, pan);
  }

  public playCrackedBreakSound(pan?: number): void {
    SfxSynth.sfxPlayCrackedBreakSound(this, pan);
  }

  public playFusionChord(fusionStack = 1): void {
    SfxSynth.sfxPlayFusionChord(this, fusionStack);
  }

  public playFissionSplit(): void {
    SfxSynth.sfxPlayFissionSplit(this);
  }

  public playScreenWrapPhase(): void {
    SfxSynth.sfxPlayScreenWrapPhase(this);
  }

  public playCrystallizeChime(): void {
    SfxSynth.sfxPlayCrystallizeChime(this);
  }

  public playCheckpointChime(): void {
    SfxSynth.sfxPlayCheckpointChime(this);
  }

  public playPortalDockChime(isBeta: boolean): void {
    SfxSynth.sfxPlayPortalDockChime(this, isBeta);
  }

  public playFocusSwitchTick(): void {
    SfxSynth.sfxPlayFocusSwitchTick(this);
  }

  public playPylonHookClack(): void {
    SfxSynth.sfxPlayPylonHookClack(this);
  }

  public playShieldBlockSound(): void {
    SfxSynth.sfxPlayShieldBlockSound(this);
  }

  public playWowIronCollapse(): void {
    SfxSynth.sfxPlayWowIronCollapse(this);
  }

  public playWowSupernovaShockwave(): void {
    SfxSynth.sfxPlayWowSupernovaShockwave(this);
  }

  public playWowOganessonConstellation(): void {
    SfxSynth.sfxPlayWowOganessonConstellation(this);
  }

  public destroy(): void {
    this.stopBgm();
    this.stopMenuAmbient();
    this.stopTensionDrone();
    this.wallSlideVoice.dispose();
    this.audioLifecycle.dispose();
    this.bgmSequencer.resetConcentration();
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }
    this.unsubEvents.forEach((unsub) => unsub());
    this.unsubEvents = [];
    this.audioStateListeners.clear();
    this.reverbBus.clearCache();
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
