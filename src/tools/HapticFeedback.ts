import { useGameStore } from '../store';
import { gameEvents } from './gameEvents';

export type HapticPattern = number | number[] | readonly number[];

export const HAPTIC_PATTERNS = {
  jump: 10,
  duplicate: [25, 40, 35],
  collect: [15, 20, 15],
  death: 70,
  complete: [30, 50, 60, 50, 100],
  wallBounce: 8,
  bumper: [12, 18, 8],
  phaseShift: 6,
  plate: [10, 14, 6],
  shatter: 20,
  dive: 14,
  tierUp: [8, 24, 14],
  uiTap: 5,
  medalStamp: [14, 24, 18],
  fusion: [10, 16, 18],
  fission: [14, 16, 10],
  checkpoint: [8, 18, 12],
  pylonHook: 10,
  shieldBlock: [14, 18, 10],
  wowIronCollapse: [30, 40, 50, 30, 80],
  wowSupernovaShockwave: [20, 20, 60, 30, 40],
  wowOganessonConstellation: [12, 24, 14, 24, 18, 24, 30]
} as const;

const TIER_RANK: Record<string, number> = { x1: 0, x2: 1, x3: 2, HYPER: 3 };

export class HapticFeedback {
  private isEnabled = true;
  private isInitialized = false;
  private lastTierRank = 0;
  private unsubStore: (() => void) | null = null;
  private unsubEvents: Array<() => void> = [];

  /**
   * Check if Vibration API is available in the current runtime environment.
   * Returns true only on platforms supporting navigator.vibrate (e.g. Android Chrome).
   */
  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    );
  }

  /**
   * Initialize subscriptions to GameEventBus and Zustand store.
   */
  public init(): void {
    if (this.isInitialized) return;
    this.isInitialized = true;
    this.lastTierRank = 0;

    // Sync enabled state from Zustand store
    this.isEnabled = useGameStore.getState().hapticsEnabled ?? true;
    this.unsubStore = useGameStore.subscribe((state) => {
      this.isEnabled = state.hapticsEnabled;
    });

    // Subscribe to gameEvents directly
    this.unsubEvents.push(
      gameEvents.on('hero:jump', () => {
        this.vibrate(HAPTIC_PATTERNS.jump);
      }),
      gameEvents.on('hero:duplicate', () => {
        this.vibrate(HAPTIC_PATTERNS.duplicate);
      }),
      gameEvents.on('particle:collect', () => {
        this.vibrate(HAPTIC_PATTERNS.collect);
      }),
      gameEvents.on('hero:death', () => {
        this.lastTierRank = 0;
        this.vibrate(HAPTIC_PATTERNS.death);
      }),
      gameEvents.on('level:complete', () => {
        this.vibrate(HAPTIC_PATTERNS.complete);
      }),
      gameEvents.on('hero:wall_bounce', () => {
        this.vibrate(HAPTIC_PATTERNS.wallBounce);
      }),
      gameEvents.on('bumper:hit', () => {
        this.vibrate(HAPTIC_PATTERNS.bumper);
      }),
      gameEvents.on('phase:shift', () => {
        this.vibrate(HAPTIC_PATTERNS.phaseShift);
      }),
      gameEvents.on('plate:trigger', () => {
        this.vibrate(HAPTIC_PATTERNS.plate);
      }),
      gameEvents.on('platform:shatter', () => {
        this.vibrate(HAPTIC_PATTERNS.shatter);
      }),
      gameEvents.on('platform:cracked_break', () => {
        this.vibrate(HAPTIC_PATTERNS.shatter);
      }),
      gameEvents.on('hero:dive', () => {
        this.vibrate(HAPTIC_PATTERNS.dive);
      }),
      gameEvents.on('hero:near_miss', ({ extreme }) => {
        this.vibrate(extreme ? [6, 12, 8] : [4, 14, 4]);
      }),
      gameEvents.on('hero:fusion', () => {
        this.vibrate(HAPTIC_PATTERNS.fusion);
      }),
      gameEvents.on('hero:fission', () => {
        this.vibrate(HAPTIC_PATTERNS.fission);
      }),
      gameEvents.on('checkpoint:reach', () => {
        this.vibrate(HAPTIC_PATTERNS.checkpoint);
      }),
      gameEvents.on('tether:pylon_hook', () => {
        this.vibrate(HAPTIC_PATTERNS.pylonHook);
      }),
      gameEvents.on('accelerator:shield_block', () => {
        this.vibrate(HAPTIC_PATTERNS.shieldBlock);
      }),
      gameEvents.on('wow:iron_collapse', () => {
        this.vibrate(HAPTIC_PATTERNS.wowIronCollapse);
      }),
      gameEvents.on('wow:supernova_shockwave', () => {
        this.vibrate(HAPTIC_PATTERNS.wowSupernovaShockwave);
      }),
      gameEvents.on('wow:oganesson_constellation', () => {
        this.vibrate(HAPTIC_PATTERNS.wowOganessonConstellation);
      }),
      gameEvents.on('coherence:changed', ({ tier, raw, decoherence }) => {
        const rank = TIER_RANK[tier] ?? 0;
        if (raw === 0 || decoherence) {
          this.lastTierRank = 0;
          return;
        }
        if (rank > this.lastTierRank) {
          this.vibrate(HAPTIC_PATTERNS.tierUp);
        }
        this.lastTierRank = rank;
      })
    );
  }

  /**
   * Returns whether haptic feedback is currently enabled.
   */
  public getIsEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Enable or disable haptic feedback.
   */
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (useGameStore.getState().hapticsEnabled !== enabled) {
      useGameStore.getState().setHapticsEnabled(enabled);
    }
  }

  /**
   * Safely trigger vibration with graceful fallback if unsupported or permission denied.
   */
  public vibrate(pattern: HapticPattern): boolean {
    if (!this.isEnabled || !this.isSupported()) {
      return false;
    }

    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } })
      .userActivation;
    if (ua && ua.hasBeenActive === false) {
      return false;
    }

    try {
      const p = Array.isArray(pattern) ? [...pattern] : pattern;
      return navigator.vibrate(p as number | number[]);
    } catch {
      // Graceful degradation on permission denied or unsupported environments
      return false;
    }
  }

  /**
   * Direct trigger helpers
   */
  public triggerJump(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.jump);
  }

  public triggerDuplicate(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.duplicate);
  }

  public triggerCollect(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.collect);
  }

  public triggerDeath(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.death);
  }

  public triggerComplete(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.complete);
  }

  public triggerBumper(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.bumper);
  }

  public triggerUiTap(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.uiTap);
  }

  public triggerMedalStamp(): boolean {
    return this.vibrate(HAPTIC_PATTERNS.medalStamp);
  }

  /**
   * Clean up all event and store subscriptions.
   */
  public destroy(): void {
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }
    this.unsubEvents.forEach((unsub) => unsub());
    this.unsubEvents = [];
    this.lastTierRank = 0;
    this.isInitialized = false;
  }
}

export const hapticFeedback = new HapticFeedback();
export default hapticFeedback;
