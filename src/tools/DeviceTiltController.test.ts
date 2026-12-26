import { afterEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../store';
import { DeviceTiltController } from './DeviceTiltController';

describe('DeviceTiltController', () => {
  const originalDOE = (window as unknown as { DeviceOrientationEvent?: unknown })
    .DeviceOrientationEvent;

  afterEach(() => {
    (window as unknown as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent =
      originalDOE;
    useGameStore.setState({ reducedEffects: false });
  });

  it('returns zero safely when DeviceOrientationEvent is unavailable', () => {
    (window as unknown as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent = undefined;
    const ctrl = new DeviceTiltController();
    ctrl.start();
    expect(ctrl.getTilt()).toEqual({ tiltX: 0, tiltY: 0 });
    ctrl.dispose();
  });

  it('clamps orientation tilt around portrait neutral 45 deg and honors reducedEffects', () => {
    (window as unknown as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent =
      function MockDOE() {};
    const ctrl = new DeviceTiltController();
    ctrl.start();

    const ev = new Event('deviceorientation') as DeviceOrientationEvent;
    Object.defineProperty(ev, 'gamma', { value: 90 });
    Object.defineProperty(ev, 'beta', { value: 120 });
    window.dispatchEvent(ev);

    expect(ctrl.getTilt()).toEqual({ tiltX: 0.25, tiltY: 0.25 });
    expect(ctrl.getTilt(true)).toEqual({ tiltX: 0, tiltY: 0 });

    ctrl.dispose();
    expect(ctrl.getTilt()).toEqual({ tiltX: 0, tiltY: 0 });
  });
});
