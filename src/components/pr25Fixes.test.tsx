import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../store';
import { useHudStore } from '../store/hudBridge';
import ThumbDeck from './ThumbDeck';
import VictoryOverlay from './VictoryOverlay';

describe('ThumbDeck collapse & Victory recap', () => {
  beforeEach(() => {
    useGameStore.setState({ thumbDeckCollapsed: false, touchControlScheme: 'one-thumb' });
    useHudStore.setState({ active: true, hideTopBar: false, victory: null });
  });

  it('toggles the touch pad away and persists the preference', () => {
    render(<ThumbDeck />);
    expect(screen.getByTestId('thumb-deck-pad')).toBeTruthy();
    fireEvent.click(screen.getByTestId('deck-collapse-btn'));
    expect(useGameStore.getState().thumbDeckCollapsed).toBe(true);
    expect(screen.queryByTestId('thumb-deck-pad')).toBeNull();
    expect(screen.getByTestId('thumb-deck').getAttribute('data-collapsed')).toBe('true');
    // Restart stays reachable while collapsed
    expect(screen.getByTestId('deck-restart-btn')).toBeTruthy();
    fireEvent.click(screen.getByTestId('deck-collapse-btn'));
    expect(screen.getByTestId('thumb-deck-pad')).toBeTruthy();
  });

  it('never collapses the 2-thumb scheme (keys are the only input)', () => {
    useGameStore.setState({ thumbDeckCollapsed: true, touchControlScheme: 'two-thumb' });
    render(<ThumbDeck />);
    expect(screen.queryByTestId('deck-collapse-btn')).toBeNull();
    expect(screen.getByTestId('thumb-deck').getAttribute('data-collapsed')).toBe('false');
  });

  it('shows the animated trajectory recap directly on the victory plate', () => {
    useHudStore.setState({
      callbacks: { onNextLevel: vi.fn() },
      victory: {
        levelId: '1',
        z: 1,
        symbol: 'H',
        atom: 'Hydrogen',
        elapsedMs: 5000,
        bestMs: 5000,
        prevBestMs: 0,
        jumps: 3,
        isNewRecord: true,
        medal: 'gold',
        challengeCleared: false,
        nextLevelNumber: 2,
        nextSymbol: 'He',
        nextAtom: 'Helium',
        isDaily: false,
        isDuel: false,
        levelData: {
          id: 1,
          symbol: 'H',
          atom: 'Hydrogen',
          width: 800,
          height: 600,
          player: { position: { x: 50, y: 400 } },
          door: { x: 700, y: 400 },
          platforms: [{ x: 0, y: 450, width: 800, height: 30 }],
          spikes: [],
          particles: []
        },
        ghostTrajectory: 'v1|0,50,400,0,idle,0;500,300,380,0,walk,0;1000,700,400,0,idle,0'
      }
    } as never);
    render(<VictoryOverlay />);
    expect(screen.getByTestId('victory-recap')).toBeTruthy();
    expect(screen.queryByTestId('victory-blueprint-btn')).toBeNull();
  });

  it('shows engraved diagram & hint in expanded ThumbDeck and dims while touching', () => {
    useHudStore.setState({
      levelZ: 10,
      levelHintText: 'Trust the brass resonator to ricochet across the void.',
      levelDiagramKind: 'bumper'
    });
    render(<ThumbDeck />);
    const hint = screen.getByTestId('thumb-deck-hint');
    expect(hint.getAttribute('data-diagram')).toBe('bumper');
    expect(hint.getAttribute('data-dimmed')).toBe('false');

    const pad = screen.getByTestId('thumb-deck-pad');
    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 100, clientY: 100 });
    expect(screen.getByTestId('thumb-deck-hint').getAttribute('data-dimmed')).toBe('true');
    fireEvent.pointerUp(pad, { pointerId: 1 });
    expect(screen.getByTestId('thumb-deck-hint').getAttribute('data-dimmed')).toBe('false');
  });

  it('contains zero leaky Ki/Shō/Ten/Ketsu prefixes in all 118 campaign levels', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const prefixRe = /^(Ki|Shō|Sho|Ten|Ketsu)\s*[—–-]/i;
    const leaky: string[] = [];
    for (let z = 1; z <= 118; z++) {
      const raw = fs.readFileSync(path.resolve(process.cwd(), `src/data/level${z}.json`), 'utf8');
      const data = JSON.parse(raw) as { explanations?: string[] };
      for (const line of data.explanations ?? []) {
        if (prefixRe.test(line)) leaky.push(`Z=${z}: ${line}`);
      }
    }
    expect(leaky).toEqual([]);
  });
});
