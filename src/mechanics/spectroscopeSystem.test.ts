import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';
import { SpectroscopeSystem } from './spectroscopeSystem';

describe('PR #10 — Le Spectroscope Vivant', () => {
  beforeEach(() => {
    gameEvents.clear();
    useGameStore.setState({ pureSpectra: {} });
  });

  afterEach(() => {
    gameEvents.clear();
  });

  it('lights 3-5 Fraunhofer lines on distinct kinetic triggers with 180 ms debounce and marks Pure Spectrum', () => {
    let now = 1000;
    const sys = new SpectroscopeSystem();
    sys.reset(6); // Carbon
    sys.attach(() => now);

    const emitted: Array<{ lineIndex: number; isPure: boolean }> = [];
    gameEvents.on('spectroscope:line_lit', (p) => {
      emitted.push({ lineIndex: p.lineIndex, isPure: p.isPure });
    });

    const total = sys.getTotalLines();
    expect(total).toBeGreaterThanOrEqual(3);
    expect(total).toBeLessThanOrEqual(5);

    // Trigger inside debounce window must only light 1 line
    gameEvents.emit('hero:wavedash', { x: 100, y: 200 });
    now += 40;
    gameEvents.emit('phase:shift', { phase: 'cyan' });
    expect(sys.getLitCount()).toBe(1);

    // Trigger subsequent lines spaced > 180 ms
    for (let i = 1; i < total; i++) {
      now += 220;
      gameEvents.emit('particle:collect', { type: 'speed' });
    }

    expect(sys.isPureSpectrum()).toBe(true);
    expect(emitted[emitted.length - 1]?.isPure).toBe(true);

    sys.detach();
  });

  it('persists Pure Spectrum mastery by atomic number in useGameStore', () => {
    useGameStore.getState().recordPureSpectrum(6);
    useGameStore.getState().recordPureSpectrum(26);
    expect(useGameStore.getState().pureSpectra[6]).toBe(true);
    expect(useGameStore.getState().pureSpectra[26]).toBe(true);
    expect(useGameStore.getState().pureSpectra[1]).toBeUndefined();
  });
});
