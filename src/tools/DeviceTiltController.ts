import { isReducedMotionActive } from '../audio/BeatPulseTracker';

export interface TiltVector {
  tiltX: number;
  tiltY: number;
}

const MAX_TILT = 0.25;
const PORTRAIT_NEUTRAL_BETA_DEG = 45;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Optional mobile device-orientation tilt sensor feeding subtle parallax bias
 * into the 2.5D diorama. Clamped to [-0.25, 0.25], neutralized when reduced
 * motion is enabled or when unavailable (desktop / headless tests).
 */
export class DeviceTiltController {
  private static sharedPermissionGranted = false;
  private tiltX = 0;
  private tiltY = 0;
  private listening = false;
  private enabled = true;
  private handler: ((e: DeviceOrientationEvent) => void) | null = null;

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      (
        window as unknown as {
          DeviceOrientationEvent?: unknown;
        }
      ).DeviceOrientationEvent
    );
  }

  public requiresPermission(): boolean {
    if (typeof window === 'undefined') return false;
    const ctor = (
      window as unknown as {
        DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
      }
    ).DeviceOrientationEvent;
    return typeof ctor?.requestPermission === 'function';
  }

  public isListening(): boolean {
    return this.listening;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.tiltX = 0;
      this.tiltY = 0;
      this.detachListener();
    } else if (DeviceTiltController.sharedPermissionGranted || !this.requiresPermission()) {
      this.start();
    }
  }

  private detachListener(): void {
    if (this.listening && this.handler && typeof window !== 'undefined') {
      window.removeEventListener('deviceorientation', this.handler);
    }
    this.handler = null;
    this.listening = false;
  }

  public start(): void {
    if (!this.enabled || this.listening || typeof window === 'undefined') return;
    if (typeof window.addEventListener !== 'function') return;
    const ctor = (
      window as unknown as {
        DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
      }
    ).DeviceOrientationEvent;
    if (!ctor) return;
    // iOS 13+ requires explicit user-gesture permission; do not auto-prompt on mount
    if (
      typeof ctor.requestPermission === 'function' &&
      !DeviceTiltController.sharedPermissionGranted
    ) {
      return;
    }

    this.handler = (e: DeviceOrientationEvent) => {
      if (!this.enabled || isReducedMotionActive()) {
        this.tiltX = 0;
        this.tiltY = 0;
        return;
      }
      const gamma = typeof e.gamma === 'number' && Number.isFinite(e.gamma) ? e.gamma : 0;
      const beta =
        typeof e.beta === 'number' && Number.isFinite(e.beta)
          ? e.beta - PORTRAIT_NEUTRAL_BETA_DEG
          : 0;
      this.tiltX = clamp((gamma / 30) * MAX_TILT, -MAX_TILT, MAX_TILT);
      this.tiltY = clamp((beta / 30) * MAX_TILT, -MAX_TILT, MAX_TILT);
    };
    window.addEventListener('deviceorientation', this.handler);
    this.listening = true;
  }

  public isPermissionGranted(): boolean {
    return DeviceTiltController.sharedPermissionGranted;
  }

  public async requestPermissionIfNeeded(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const ctor = (
      window as unknown as {
        DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
      }
    ).DeviceOrientationEvent;
    if (!ctor) return false;
    if (typeof ctor.requestPermission !== 'function') {
      DeviceTiltController.sharedPermissionGranted = true;
      this.enabled = true;
      this.start();
      return true;
    }
    try {
      const res = await ctor.requestPermission();
      if (res === 'granted') {
        DeviceTiltController.sharedPermissionGranted = true;
        this.enabled = true;
        this.start();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  public static resetSharedPermissionForTests(): void {
    DeviceTiltController.sharedPermissionGranted = false;
  }

  public getTilt(reducedEffects?: boolean): TiltVector {
    if (!this.enabled || isReducedMotionActive(reducedEffects)) {
      return { tiltX: 0, tiltY: 0 };
    }
    return { tiltX: this.tiltX, tiltY: this.tiltY };
  }

  public dispose(): void {
    this.detachListener();
    this.tiltX = 0;
    this.tiltY = 0;
  }
}

export const deviceTiltController = new DeviceTiltController();

export default DeviceTiltController;
