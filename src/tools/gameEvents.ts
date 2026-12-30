import type { CoherenceTier, ParticleType, PlatformPhase } from '../types';

export interface GameEventPayloads {
  'hero:jump': undefined;
  'hero:land': {
    material: 'solid' | 'cryo' | 'plasma' | 'decay' | 'plate';
    impactStrength: number;
    x: number;
    y: number;
  };
  'hero:duplicate': { count: number };
  'particle:collect': { type: ParticleType };
  'hero:death': { remaining: number; entangledCollapse?: boolean; x?: number; y?: number };
  'hero:portal_docked': { isBeta: boolean };
  'level:complete': { level: number };
  'phase:shift': { phase: PlatformPhase };
  'tunnel:use': { remaining: number; screenEdge?: boolean; x?: number; y?: number };
  'pauli:blast': { hero1Id: number; hero2Id: number; x?: number; y?: number };
  'time:dilation': { active: boolean; durationMs: number };
  'platform:decay': { x: number; y: number };
  'hero:wall_bounce': { x: number; y: number };
  'plate:trigger': { plateId: string; gateId: string };
  'hero:dive': { x: number; y: number };
  'hero:wavedash': { x: number; y: number };
  'hero:focus_switch': { fromId: number; toId: number };
  'hero:near_miss': {
    hazardId: string;
    distPx: number;
    extreme: boolean;
    x: number;
    y: number;
    dirX: number;
    dirY: number;
  };
  'bgm:beat': {
    step: number;
    bpm: number;
    isDownbeat?: boolean;
    coherenceTier?: CoherenceTier;
    chordIndex?: number;
  };
  'bgm:geiger': { step: number; atomicNumber: number };
  'synth:land': { x: number; y: number };
  'tether:collect': { x: number; y: number; type: ParticleType };
  'tether:pylon_hook': { x: number; y: number };
  'hero:fusion': { x: number; y: number; fusionStack: number };
  'hero:fission': { x: number; y: number };
  'platform:cracked_break': { x: number; y: number };
  'platform:shatter': { x: number; y: number };
  'hero:screen_wrap': { axis: 'x' | 'y'; x: number; y: number };
  'platform:plasma_bounce': { x: number; y: number };
  'plasma:bounce': { x: number; y: number };
  'liquid:bounce': { x: number; y: number };
  'bumper:hit': { x: number; y: number; vx?: number; vy?: number };
  'platform:liquid_plunge': { x: number; y: number };
  'platform:liquid_emerge': { x: number; y: number };
  'quantum:pin': { platformId: string; pinned: boolean; cooldownMs: number };
  'hero:wormhole': { wormholeId: string; outX: number; outY: number; speed: number };
  'hero:broglie_crystallize': { count: number; durationMs: number };
  'hero:ghost_surf': { x: number; y: number };
  'checkpoint:reach': { index: number; x: number; y: number };
  'bell:violation': { level: number; deltaMs: number };
  'platform:ephemeral_vanish': { x: number; y: number };
  'platform:ephemeral_restore': { count: number };
  'entanglement:reveal': { revealAtX: number };
  'wow:iron_collapse': { level: number };
  'wow:supernova_shockwave': { level: number };
  'wow:oganesson_constellation': { level: number };
  'wow:noble_celebration': { level: number };
  'coherence:changed': {
    value: number;
    tier: CoherenceTier;
    raw: number;
    styleScore: number;
    decoherence?: boolean;
  };
  'timeloop:rewind': { echoCount: number; cycleMs: number; manual: boolean };
  'timeloop:tick': { remainingMs: number };
  'wavefunction:collapse': {
    id: string;
    kind: 'platform' | 'spike';
    collapsedTo: 'A' | 'B';
    source: 'player' | 'beam' | 'pointer';
    x: number;
    y: number;
  };
  'accelerator:room_cleared': {
    elapsedMs: number;
    jumps: number;
    levelId: string;
  };
  'accelerator:life_lost': {
    deathPos: { x: number; y: number };
  };
  'accelerator:shield_block': {
    remainingCharges: number;
  };
  'accelerator:reflex_dilation': {
    durationMs: number;
  };
  'spectroscope:line_lit': {
    z: number;
    lineIndex: number;
    totalLines: number;
    wavelengthNm: number;
    isPure: boolean;
  };
}

export type GameEventName = keyof GameEventPayloads;
export type GameEventHandler<T extends GameEventName> = (payload: GameEventPayloads[T]) => void;

export class GameEventBus {
  // biome-ignore lint/suspicious/noExplicitAny: generic handler map
  private listeners: Map<GameEventName, Set<GameEventHandler<any>>> = new Map();

  public on<T extends GameEventName>(event: T, handler: GameEventHandler<T>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler);
    return () => this.off(event, handler);
  }

  public off<T extends GameEventName>(event: T, handler: GameEventHandler<T>): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  public emit<T extends GameEventName>(
    ...args: GameEventPayloads[T] extends undefined
      ? [event: T, payload?: undefined]
      : [event: T, payload: GameEventPayloads[T]]
  ): void {
    const [event, payload] = args;
    const handlers = this.listeners.get(event);
    if (handlers) {
      // Create a shallow copy to prevent issues if a handler unregisters during emit
      const copy = Array.from(handlers);
      for (const h of copy) {
        try {
          h(payload);
        } catch (err) {
          console.error(`Error in gameEvent listener for ${event}:`, err);
        }
      }
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}

export const gameEvents = new GameEventBus();
export default gameEvents;
