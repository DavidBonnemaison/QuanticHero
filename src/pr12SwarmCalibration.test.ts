import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Display: {
      Color: {
        HexStringToColor: vi.fn(() => ({ color: 0x00e5ff }))
      }
    },
    Physics: { Arcade: { Sprite: class {} } },
    Math: {
      Clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
    }
  }
}));

import {
  MAX_SWARM_ATTEMPTS,
  SWARM_VICTORY_FAIL_TINT,
  SWARM_VICTORY_MAX_PLAYBACK_MS,
  SWARM_VICTORY_WIN_TINT,
  SessionSwarmBuffer,
  type SwarmAttempt,
  calibrateSwarmPlayback,
  getVictorySwarmTint
} from './services/GhostManager';
import type { GhostFrame } from './tools/GhostRecorder';

function makeTimeline(durationMs: number, stepMs = 500, xOffset = 0): GhostFrame[] {
  const frames: GhostFrame[] = [];
  for (let t = 0; t <= durationMs; t += stepMs) {
    frames.push({
      timeMs: t,
      x: 100 + xOffset + t * 0.01,
      y: 320,
      flipX: false,
      animState: 'right'
    });
  }
  if (frames[frames.length - 1].timeMs !== durationMs) {
    frames.push({
      timeMs: durationMs,
      x: 100 + xOffset + durationMs * 0.01,
      y: 320,
      flipX: false,
      animState: 'idle'
    });
  }
  return frames;
}

describe('PR #12 — Apothéose Swarm Replay Calibrée', () => {
  it('short level (5 s): plays full run at >= 2.5x in <= 3.5 s', () => {
    const attempts: SwarmAttempt[] = [
      { frames: makeTimeline(4200, 200, 10), isVictory: false, durationMs: 4200 },
      { frames: makeTimeline(5000, 200, 0), isVictory: true, durationMs: 5000 }
    ];

    const calibrated = calibrateSwarmPlayback(attempts);
    expect(calibrated.slicedFromCheckpoint).toBe(false);
    expect(calibrated.attempts).toHaveLength(2);
    expect(calibrated.playbackSpeed).toBeGreaterThanOrEqual(2.5);
    expect(calibrated.effectiveMaxMs / calibrated.playbackSpeed).toBeLessThanOrEqual(
      SWARM_VICTORY_MAX_PLAYBACK_MS + 1
    );
  });

  it('medium level (18 s): compresses dynamically to finish strictly within <= 3.5 s', () => {
    const attempts: SwarmAttempt[] = Array.from({ length: 6 }, (_, i) => ({
      frames: makeTimeline(15000 + i * 500, 500, i),
      isVictory: i === 5,
      durationMs: 15000 + i * 500
    }));

    const calibrated = calibrateSwarmPlayback(attempts);
    expect(calibrated.slicedFromCheckpoint).toBe(false);
    expect(calibrated.effectiveMaxMs).toBe(17500);
    expect(calibrated.playbackSpeed).toBeCloseTo(17500 / SWARM_VICTORY_MAX_PLAYBACK_MS, 2);
    expect(calibrated.effectiveMaxMs / calibrated.playbackSpeed).toBeLessThanOrEqual(
      SWARM_VICTORY_MAX_PLAYBACK_MS + 1
    );
  });

  it('long hard level (180 s, 40 deaths, last checkpoint at 162 s): caps to 12, slices final CP segment, replays in <= 3.5 s', () => {
    const attempts: SwarmAttempt[] = [];
    for (let i = 0; i < 40; i++) {
      const dur = 165000 + (i % 10) * 1000;
      attempts.push({
        frames: makeTimeline(dur, 1000, i),
        isVictory: false,
        durationMs: dur
      });
    }
    attempts.push({
      frames: makeTimeline(180000, 1000, 99),
      isVictory: true,
      durationMs: 180000
    });

    const calibrated = calibrateSwarmPlayback(attempts, { lastCheckpointTimeMs: 162000 });
    expect(calibrated.attempts.length).toBeLessThanOrEqual(MAX_SWARM_ATTEMPTS);
    expect(calibrated.attempts.length).toBe(12);
    expect(calibrated.slicedFromCheckpoint).toBe(true);
    expect(calibrated.attempts.some((a) => a.isVictory)).toBe(true);
    for (const attempt of calibrated.attempts) {
      expect(attempt.frames[0].timeMs).toBe(0);
    }
    // Winning segment is 180s - 162s = 18s (not 180s!)
    expect(calibrated.effectiveMaxMs).toBe(18000);
    expect(calibrated.effectiveMaxMs / calibrated.playbackSpeed).toBeLessThanOrEqual(
      SWARM_VICTORY_MAX_PLAYBACK_MS + 1
    );
  });

  it('uses graphite filament tint for failed runs and brass/gold ribbon for victory', () => {
    expect(getVictorySwarmTint(false)).toBe(SWARM_VICTORY_FAIL_TINT);
    expect(getVictorySwarmTint(true)).toBe(SWARM_VICTORY_WIN_TINT);
    expect(SWARM_VICTORY_FAIL_TINT).not.toBe(SWARM_VICTORY_WIN_TINT);
  });

  it('preserves immediate Next interruption by destroying swarm ghosts', async () => {
    const { RespawnTransitionController } = await import(
      './scenes/systems/RespawnTransitionController'
    );
    const destroySwarmGhosts = vi.fn();
    const fakeCtx = {
      destroySwarmGhosts,
      isTransitioningLevel: false,
      canAdvanceLevel: true,
      lastCheckpointTimeMs: 4200,
      swarmBuffer: new SessionSwarmBuffer(),
      levelData: { id: 1, height: 600, player: { position: { x: 100, y: 100 } } },
      clearLevelObjects: vi.fn(),
      buildLevel: vi.fn()
    };
    const controller = new RespawnTransitionController(fakeCtx as never);
    controller.performLevelTransition(
      { id: 2, height: 600, player: { position: { x: 80, y: 120 } } } as never,
      2
    );
    expect(destroySwarmGhosts).toHaveBeenCalledTimes(1);
    expect(fakeCtx.lastCheckpointTimeMs).toBe(0);
  });
});
