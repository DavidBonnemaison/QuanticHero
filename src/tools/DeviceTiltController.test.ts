import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeviceTiltController } from './DeviceTiltController';

describe('DeviceTiltController', () => {
  const originalDeviceOrientation = (window as unknown as { DeviceOrientationEvent?: unknown })
    .DeviceOrientationEvent;

  beforeEach(() => {
    DeviceTiltController.resetSharedPermissionForTests();
  });

  afterEach(() => {
    (window as unknown as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent =
      originalDeviceOrientation;
    DeviceTiltController.resetSharedPermissionForTests();
  });

  it('attaches deviceorientation listener after iOS requestPermission resolves granted', async () => {
    const addSpy = vi.spyOn(window, 'addEventListener');
    const requestPermission = vi.fn().mockResolvedValue('granted');
    (window as unknown as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent = {
      requestPermission
    };

    const menuTilt = new DeviceTiltController();
    menuTilt.start();
    expect(menuTilt.isListening()).toBe(false);

    const granted = await menuTilt.requestPermissionIfNeeded();
    expect(granted).toBe(true);
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(menuTilt.isListening()).toBe(true);
    expect(addSpy).toHaveBeenCalledWith('deviceorientation', expect.any(Function));

    // Shared permission carries over to a fresh GameScene controller instance
    const sceneTilt = new DeviceTiltController();
    sceneTilt.start();
    expect(sceneTilt.isListening()).toBe(true);

    sceneTilt.setEnabled(false);
    expect(sceneTilt.isListening()).toBe(false);
    expect(sceneTilt.getTilt(false)).toEqual({ tiltX: 0, tiltY: 0 });

    menuTilt.dispose();
    sceneTilt.dispose();
    addSpy.mockRestore();
  });

  it('does not attach listener when iOS requestPermission is denied', async () => {
    (window as unknown as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent = {
      requestPermission: vi.fn().mockResolvedValue('denied')
    };
    const tilt = new DeviceTiltController();
    const granted = await tilt.requestPermissionIfNeeded();
    expect(granted).toBe(false);
    expect(tilt.isListening()).toBe(false);
    tilt.dispose();
  });
});
