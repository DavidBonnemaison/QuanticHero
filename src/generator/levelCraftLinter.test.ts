import { describe, expect, it } from 'vitest';
import { HANDCRAFTED_LEVELS } from '../data/handcraftedCampaign';
import { compressTrajectory } from '../tools/GhostRecorder';
import type { LevelData } from '../types';
import { lintLevelCraft } from './levelCraftLinter';

function makeBaseLevel(overrides: Partial<LevelData> = {}): LevelData {
  return {
    id: 'test',
    symbol: 'Ts',
    atom: 'Test',
    period: 1,
    width: 800,
    height: 600,
    hue: '#000000',
    antiHue: '#00ffff',
    player: { position: { x: 100, y: 468 } },
    door: { x: 700, y: 468 },
    platforms: [{ x: 0, y: 500, width: 800, height: 26 }],
    spikes: [],
    particles: [],
    ...overrides
  };
}

describe('levelCraftLinter', () => {
  it('flags redundant thin FLUSH_PLAQUE platforms sitting flush on wider solid decks', () => {
    const lvl = makeBaseLevel({
      platforms: [
        { x: 0, y: 500, width: 600, height: 26 },
        { x: 248, y: 486, width: 120, height: 14 }
      ]
    });
    const violations = lintLevelCraft(lvl);
    expect(violations.some((v) => v.rule === 'FLUSH_PLAQUE')).toBe(true);
  });

  it('flags same-phase OVERLAPPING_PLATFORMS exceeding 6 px on both axes', () => {
    const lvl = makeBaseLevel({
      platforms: [
        { x: 100, y: 400, width: 200, height: 24 },
        { x: 250, y: 410, width: 150, height: 24 }
      ]
    });
    const violations = lintLevelCraft(lvl);
    expect(violations.some((v) => v.rule === 'OVERLAPPING_PLATFORMS')).toBe(true);
  });

  it('flags SPIKE_ON_SPAWN_OR_PORTAL and ignores superposed spikes', () => {
    const onSpawn = makeBaseLevel({
      spikes: [{ x: 90, y: 482, width: 32, height: 18 }]
    });
    expect(lintLevelCraft(onSpawn).some((v) => v.rule === 'SPIKE_ON_SPAWN_OR_PORTAL')).toBe(true);

    const superposedOnPortal = makeBaseLevel({
      spikes: [
        {
          x: 640,
          y: 360,
          width: 32,
          height: 18,
          superposition: { altX: 640, altY: 120, periodMs: 2400, lockDurationMs: 3000 }
        }
      ]
    });
    expect(
      lintLevelCraft(superposedOnPortal).some((v) => v.rule === 'SPIKE_ON_SPAWN_OR_PORTAL')
    ).toBe(false);
  });

  it('flags LASER_ON_PORTAL on both primary door and betaDoor', () => {
    const lvl = makeBaseLevel({
      rhythmLasers: [
        { id: 'bad', x: 650, y: 300, width: 14, height: 160, periodBeats: 4, activeBeats: [0, 1] }
      ]
    });
    expect(lintLevelCraft(lvl).some((v) => v.rule === 'LASER_ON_PORTAL')).toBe(true);

    const betaLvl = makeBaseLevel({
      entanglement: {
        mode: 'mirror_x',
        portalMode: 'dual',
        betaSpawn: { x: 700, y: 468 },
        betaDoor: { x: 200, y: 468 }
      },
      rhythmLasers: [
        {
          id: 'bad_beta',
          x: 150,
          y: 300,
          width: 14,
          height: 160,
          periodBeats: 4,
          activeBeats: [0, 1]
        }
      ]
    });
    expect(lintLevelCraft(betaLvl).some((v) => v.rule === 'LASER_ON_PORTAL')).toBe(true);
  });

  it('flags UNPHASED_SPIKE_ON_PHASED_PLATFORM but allows intentional opposite-phase spikes (Z=8, Z=22)', () => {
    const unphased = makeBaseLevel({
      platforms: [{ x: 100, y: 400, width: 200, height: 24, phase: 'cyan' }],
      spikes: [{ x: 180, y: 382, width: 32, height: 18 }]
    });
    expect(
      lintLevelCraft(unphased).some((v) => v.rule === 'UNPHASED_SPIKE_ON_PHASED_PLATFORM')
    ).toBe(true);

    const oppositePhase = makeBaseLevel({
      platforms: [{ x: 100, y: 400, width: 200, height: 24, phase: 'cyan' }],
      spikes: [{ x: 180, y: 382, width: 32, height: 18, phase: 'magenta' }]
    });
    expect(
      lintLevelCraft(oppositePhase).some((v) => v.rule === 'UNPHASED_SPIKE_ON_PHASED_PLATFORM')
    ).toBe(false);

    expect(lintLevelCraft(HANDCRAFTED_LEVELS[8])).toEqual([]);
    expect(lintLevelCraft(HANDCRAFTED_LEVELS[22])).toEqual([]);
  });

  it('flags FLOATING_PORTAL_OR_SPAWN when spawn or door is out of bounds', () => {
    const outDoor = makeBaseLevel({ door: { x: 850, y: 468 } });
    expect(lintLevelCraft(outDoor).some((v) => v.rule === 'FLOATING_PORTAL_OR_SPAWN')).toBe(true);

    const outSpawn = makeBaseLevel({ player: { position: { x: -10, y: 468 } } });
    expect(lintLevelCraft(outSpawn).some((v) => v.rule === 'FLOATING_PORTAL_OR_SPAWN')).toBe(true);
  });

  it('flags DEAD_END_CHIMNEY when facing vertical walls are narrower than 80 px', () => {
    const lvl = makeBaseLevel({
      platforms: [
        { x: 200, y: 100, width: 22, height: 300, kind: 'wall' },
        { x: 280, y: 100, width: 22, height: 300, kind: 'wall' }
      ]
    });
    expect(lintLevelCraft(lvl).some((v) => v.rule === 'DEAD_END_CHIMNEY')).toBe(true);
  });

  it('flags SOLID_UP_THROUGH_PENETRATION when authorGhost jumps upward through a solid platform', () => {
    const badGhost = compressTrajectory([
      { timeMs: 0, x: 200, y: 450, flipX: false, animState: 'jump' },
      { timeMs: 100, x: 200, y: 340, flipX: false, animState: 'jump' }
    ]);
    const lvl = makeBaseLevel({
      platforms: [{ x: 100, y: 390, width: 200, height: 24 }],
      authorGhost: badGhost,
      authorTime: 100
    });
    expect(lintLevelCraft(lvl).some((v) => v.rule === 'SOLID_UP_THROUGH_PENETRATION')).toBe(true);
  });

  it('reports zero craft violations on plaque-free Level 3 (Li)', () => {
    expect(lintLevelCraft(HANDCRAFTED_LEVELS[3])).toEqual([]);
  });
});
