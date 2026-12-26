import type Phaser from 'phaser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import type { LevelData } from '../../types';
import { DiegeticGestureGuide, HINT_MOVE_JUMP, HINT_QUANTUM_ACTION } from './DiegeticGestureGuide';

function createMockScene() {
  const gfx = {
    setDepth: vi.fn(),
    clear: vi.fn(),
    lineStyle: vi.fn(),
    fillStyle: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    strokePath: vi.fn(),
    strokeCircle: vi.fn(),
    fillCircle: vi.fn(),
    destroy: vi.fn()
  };
  return {
    scene: {
      add: { graphics: vi.fn(() => gfx) }
    } as unknown as Phaser.Scene,
    gfx
  };
}

const hydrogenLevel: LevelData = {
  id: '1',
  symbol: 'H',
  atom: 'Hydrogen',
  hue: '#0a1128',
  antiHue: '#e63946',
  width: 1200,
  height: 800,
  player: { position: { x: 100, y: 600 } },
  door: { x: 1100, y: 500 },
  platforms: [{ x: 0, y: 640, width: 300, height: 24 }],
  particles: [],
  spikes: []
};

const phaseLevel: LevelData = {
  ...hydrogenLevel,
  id: '10',
  symbol: 'Ne',
  atom: 'Neon',
  platforms: [{ x: 0, y: 640, width: 300, height: 24, phase: 'cyan' }]
};

describe('DiegeticGestureGuide', () => {
  beforeEach(() => {
    gameEvents.clear();
    useGameStore.setState({
      completedGestureHints: [],
      reducedEffects: false
    });
  });

  it('shows move_jump cue on Z=1, renders drafting strokes, and persists completion after move + jump', () => {
    const { scene, gfx } = createMockScene();
    const guide = new DiegeticGestureGuide();
    guide.attach(scene, hydrogenLevel);

    expect(guide.getActiveHint()).toBe(HINT_MOVE_JUMP);
    guide.update(500, 16, 100, 0);
    expect(gfx.strokePath).toHaveBeenCalled();

    guide.update(600, 16, 160, 180);
    expect(guide.getActiveHint()).toBe(HINT_MOVE_JUMP);

    gameEvents.emit('hero:jump');
    expect(guide.getActiveHint()).toBeNull();
    expect(useGameStore.getState().completedGestureHints).toContain(HINT_MOVE_JUMP);
    guide.destroy();
  });

  it('shows quantum_action cue on phase level and completes on first phase:shift', () => {
    const { scene, gfx } = createMockScene();
    const guide = new DiegeticGestureGuide();
    guide.attach(scene, phaseLevel);

    expect(guide.getActiveHint()).toBe(HINT_QUANTUM_ACTION);
    guide.update(400, 16, 100, 0);
    expect(gfx.strokeCircle).toHaveBeenCalled();

    gameEvents.emit('phase:shift', { phase: 'magenta' });
    expect(guide.getActiveHint()).toBeNull();
    expect(useGameStore.getState().completedGestureHints).toContain(HINT_QUANTUM_ACTION);
    guide.destroy();
  });

  it('skips hints already persisted in completedGestureHints', () => {
    useGameStore.setState({ completedGestureHints: [HINT_MOVE_JUMP, HINT_QUANTUM_ACTION] });
    const { scene } = createMockScene();
    const guide = new DiegeticGestureGuide();
    guide.attach(scene, hydrogenLevel);
    expect(guide.getActiveHint()).toBeNull();
    guide.destroy();
  });
});
