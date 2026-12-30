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
  });
});
