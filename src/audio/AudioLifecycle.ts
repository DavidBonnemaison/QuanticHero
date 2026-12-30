export interface AudioLifecycleCallbacks {
  ensureContext: () => AudioContext | null;
  onResumed?: () => void;
  onHidden?: () => void;
  onVisible?: () => void;
  onUnlocked?: (ctx: AudioContext) => void;
}

export function isContextResumableState(state: string | undefined): boolean {
  return state === 'suspended' || state === 'interrupted';
}

/**
 * Safely resumes a suspended or iOS-interrupted AudioContext without throwing.
 */
export function resumeAudioContextIfNeeded(
  ctx: AudioContext | null | undefined,
  onResumed?: () => void
): void {
  if (!ctx) return;
  const state = ctx.state as string;
  if (!isContextResumableState(state)) return;
  if (typeof ctx.resume !== 'function') return;
  ctx
    .resume()
    .then(() => {
      onResumed?.();
    })
    .catch(() => {
      // Ignore autoplay/interruption rejection until next user gesture
    });
}

/**
 * Centralizes iOS/Safari audio unlock, interrupted-state recovery,
 * and background visibility suspend/resume lifecycle listeners.
 */
export class AudioLifecycle {
  private cleanupFn: (() => void) | null = null;
  private unlockDetached = false;

  public attach(callbacks: AudioLifecycleCallbacks): () => void {
    this.dispose();
    if (typeof window === 'undefined') {
      return () => {};
    }

    const unlockEvents = ['pointerdown', 'touchstart', 'keydown'] as const;
    this.unlockDetached = false;

    const detachUnlockListeners = () => {
      if (this.unlockDetached) return;
      this.unlockDetached = true;
      for (const evt of unlockEvents) {
        window.removeEventListener(evt, unlock);
      }
    };

    const resumeIfNeeded = () => {
      const ctx = callbacks.ensureContext();
      if (!ctx) return;
      const state = ctx.state as string;
      if (isContextResumableState(state)) {
        resumeAudioContextIfNeeded(ctx, () => {
          if ((ctx.state as string) === 'running') {
            detachUnlockListeners();
          }
          callbacks.onResumed?.();
        });
      } else if (state === 'running') {
        detachUnlockListeners();
        callbacks.onResumed?.();
      }
    };

    const unlock = () => {
      const ctx = callbacks.ensureContext();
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
          // Ignore silent buffer prime failure
        }
        resumeIfNeeded();
        callbacks.onUnlocked?.(ctx);
      }
    };

    const onVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.visibilityState === 'hidden') {
        callbacks.onHidden?.();
        const ctx = callbacks.ensureContext();
        if (ctx && typeof ctx.suspend === 'function' && (ctx.state as string) === 'running') {
          ctx.suspend().catch(() => {});
        }
      } else if (document.visibilityState === 'visible') {
        resumeIfNeeded();
        callbacks.onVisible?.();
      }
    };

    const onPageShow = () => {
      resumeIfNeeded();
      callbacks.onVisible?.();
    };

    for (const evt of unlockEvents) {
      window.addEventListener(evt, unlock, { passive: true });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    window.addEventListener('pageshow', onPageShow);

    this.cleanupFn = () => {
      detachUnlockListeners();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      window.removeEventListener('pageshow', onPageShow);
    };

    return () => this.dispose();
  }

  public dispose(): void {
    this.cleanupFn?.();
    this.cleanupFn = null;
  }
}
