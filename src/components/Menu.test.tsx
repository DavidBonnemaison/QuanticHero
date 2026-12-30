import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDailyIsotopePreview, getPreviousDateKey } from '../services/DailyIsotopeService';
import { useGameStore } from '../store';
import Menu from './Menu';

describe('Menu component (Spec-07 3-Pillar Mobile-First)', () => {
  beforeEach(() => {
    useGameStore.setState({
      currentLevel: 0,
      maxLevel: 1,
      maxEntanglementLevel: 110,
      scores: {},
      isMuted: false,
      hapticsEnabled: true,
      reducedEffects: false,
      locale: 'en',
      dailyHistory: {},
      dailyStreak: { current: 0, longest: 0, lastCompletedDate: null },
      acceleratorBest: null
    });
  });

  const renderWithRouter = () => {
    return render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Menu />} />
          <Route path="/explanation" element={<div>Explanation Page</div>} />
          <Route path="/game" element={<div>Game Page</div>} />
          <Route path="/accelerator" element={<div>Accelerator Page</div>} />
          <Route path="/daily" element={<div>Daily Isotope Page</div>} />
          <Route path="/levels" element={<div>Levels Page</div>} />
          <Route path="/modes" element={<div>Quantum Modes Page</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  it('renders clean Progressive Disclosure for newcomers and reveals all modes in 1 tap', () => {
    renderWithRouter();

    expect(screen.getByRole('heading', { level: 1, name: /quantum hero/i })).toBeInTheDocument();

    // Top bar has exactly SND, TILT, and EN/FR
    const topBar = screen.getByTestId('menu-top-bar');
    expect(topBar.querySelectorAll('button')).toHaveLength(3);
    expect(screen.getByTestId('tilt-toggle')).toBeInTheDocument();
    expect(screen.queryByTestId('skin-toggle')).not.toBeInTheDocument();

    // Campaign + Periodic Table always visible
    const campaignPillar = screen.getByTestId('campaign-pillar-button');
    expect(campaignPillar).toHaveTextContent(/new game/i);
    expect(screen.getByTestId('campaign-stars-counter')).toHaveTextContent('★ 0 / 354');
    expect(screen.getByTestId('periodic-table-button')).toHaveTextContent(/periodic table/i);
    expect(screen.queryByTestId('editor-button')).not.toBeInTheDocument();

    // Secondary modes hidden behind 1-tap disclosure before Z=2
    expect(screen.queryByTestId('accelerator-pillar-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('daily-isotope-card')).not.toBeInTheDocument();
    expect(screen.queryByTestId('quantum-modes-button')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('toggle-all-modes'));
    expect(screen.getByTestId('accelerator-pillar-button')).toHaveTextContent(
      /particle accelerator/i
    );
    expect(screen.getByTestId('daily-isotope-card')).toBeInTheDocument();
    expect(screen.getByTestId('quantum-modes-button')).toHaveTextContent(/chrono & anomalies/i);
  });

  it('navigates to /accelerator on secondary button click without rendering Editor button', () => {
    useGameStore.setState({ maxLevel: 3 });
    renderWithRouter();
    expect(screen.queryByTestId('editor-button')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('quantum-modes-button'));
    expect(screen.getByText('Accelerator Page')).toBeInTheDocument();
  });

  it('navigates directly to /accelerator on Particle Accelerator pillar click and displays best record', () => {
    useGameStore.setState({
      acceleratorBest: {
        maxZ: 12,
        bestScore: 8,
        bestRooms: 8,
        bestTimeMs: 95000,
        mutations: ['double_jump'],
        dateIso: '2026-01-01T00:00:00.000Z'
      }
    });
    renderWithRouter();

    const accelBtn = screen.getByTestId('accelerator-pillar-button');
    expect(screen.getByTestId('accelerator-best-badge')).toHaveTextContent(
      'MAX Z=12 (Mg) · 8 ROOMS'
    );

    fireEvent.click(accelBtn);
    expect(screen.getByText('Accelerator Page')).toBeInTheDocument();
  });

  it('navigates directly to /game and sets current level to 1 on Campaign click without progress', () => {
    renderWithRouter();

    fireEvent.click(screen.getByTestId('campaign-pillar-button'));

    expect(useGameStore.getState().currentLevel).toBe(1);
    expect(screen.getByText('Game Page')).toBeInTheDocument();
  });

  it('displays CONTINUE Z=XX — SYM and global 3-star counter (★ X / 354) when player has progress', () => {
    useGameStore.setState({
      currentLevel: 0,
      maxLevel: 6,
      scores: {
        1: { last: 8000, best: 8000, medal: 'gold', challengeCleared: true }, // 3 stars
        2: { last: 11000, best: 11000, medal: 'silver', challengeCleared: false }, // 1 star
        3: { last: 9000, best: 9000, medal: 'gold', challengeCleared: false } // 2 stars
      }
    });
    renderWithRouter();

    const campaignBtn = screen.getByTestId('campaign-pillar-button');
    expect(campaignBtn).toHaveTextContent('CONTINUE Z=6 — C');
    expect(screen.getByTestId('campaign-stars-counter')).toHaveTextContent('★ 6 / 354');

    fireEvent.click(campaignBtn);
    expect(useGameStore.getState().currentLevel).toBe(6);
    expect(screen.getByText('Game Page')).toBeInTheDocument();
  });

  it('opens confirmation modal on "New Game" when progress exists and preserves progress on Cancel', () => {
    useGameStore.setState({
      currentLevel: 5,
      maxLevel: 8,
      scores: { 1: { last: 10000, best: 10000, medal: 'gold' } }
    });
    renderWithRouter();

    fireEvent.click(screen.getByRole('button', { name: /new game/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/reset all progress and medals\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useGameStore.getState().maxLevel).toBe(8);
  });

  it('resets progress and navigates directly to /game when confirming New Game reset modal', () => {
    useGameStore.setState({
      currentLevel: 5,
      maxLevel: 8,
      scores: { 1: { last: 10000, best: 10000, medal: 'gold' } }
    });
    renderWithRouter();

    fireEvent.click(screen.getByRole('button', { name: /new game/i }));
    fireEvent.click(screen.getByRole('button', { name: /reset & start/i }));

    const state = useGameStore.getState();
    expect(state.currentLevel).toBe(1);
    expect(state.maxLevel).toBe(1);
    expect(state.scores).toEqual({});
    expect(screen.getByText('Game Page')).toBeInTheDocument();
  });

  it('navigates to /levels on "Periodic Table" click', () => {
    renderWithRouter();
    fireEvent.click(screen.getByTestId('periodic-table-button'));
    expect(screen.getByText('Levels Page')).toBeInTheDocument();
  });

  it('toggles EN / FR locale and renders fully localized French labels for all 3 pillars', () => {
    useGameStore.setState({ maxLevel: 3 });
    renderWithRouter();

    const localeToggle = screen.getByTestId('locale-toggle');
    expect(localeToggle).toHaveTextContent('EN/FR');

    fireEvent.click(localeToggle);
    expect(useGameStore.getState().locale).toBe('fr');

    expect(screen.getByTestId('campaign-pillar-button')).toHaveTextContent('CONTINUER Z=3 — Li');
    expect(screen.getByTestId('accelerator-pillar-button')).toHaveTextContent(/accélérateur/i);
    expect(screen.getByTestId('periodic-table-button')).toHaveTextContent(/tableau périodique/i);
    expect(screen.getByTestId('quantum-modes-button')).toHaveTextContent(/chrono & anomalies/i);
    expect(screen.getByRole('button', { name: /nouvelle partie/i })).toBeInTheDocument();
  });

  it('shows install button when beforeinstallprompt event is fired', () => {
    renderWithRouter();

    expect(screen.queryByRole('button', { name: /install app/i })).not.toBeInTheDocument();

    const promptEvent = new Event('beforeinstallprompt');
    Object.assign(promptEvent, {
      prompt: vi.fn(),
      userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' })
    });

    fireEvent(window, promptEvent);

    expect(screen.getByRole('button', { name: /install app/i })).toBeInTheDocument();
  });

  it('renders sound toggle button and toggles mute state on click', () => {
    renderWithRouter();

    const soundButton = screen.getByRole('button', { name: /mute sound/i });
    expect(soundButton).toBeInTheDocument();
    expect(soundButton).toHaveTextContent('SND:ON');

    fireEvent.click(soundButton);
    expect(useGameStore.getState().isMuted).toBe(true);
    expect(screen.getByRole('button', { name: /unmute sound/i })).toHaveTextContent('SND:OFF');

    fireEvent.click(screen.getByRole('button', { name: /unmute sound/i }));
    expect(useGameStore.getState().isMuted).toBe(false);
    expect(screen.getByRole('button', { name: /mute sound/i })).toHaveTextContent('SND:ON');
  });

  it('renders the Daily Isotope card with atom preview, countdown, and navigates to /daily on click', () => {
    const preview = getDailyIsotopePreview();
    useGameStore.setState({ maxLevel: 3 });
    renderWithRouter();

    const dailyCard = screen.getByTestId('daily-isotope-card');
    expect(dailyCard).toHaveTextContent(`DAILY ISOTOPE — ${preview.symbol} ${preview.atom}`);
    expect(screen.getByTestId('daily-countdown')).toHaveTextContent(
      /next in \d{2}:\d{2}:\d{2} utc/i
    );
    expect(screen.queryByTestId('daily-streak-badge')).not.toBeInTheDocument();
    expect(screen.queryByTestId('daily-completed-status')).not.toBeInTheDocument();

    // Verify no E2E forbidden emojis appear anywhere on the Menu
    const forbiddenEmojis = ['🔊', '🔇', '📳', '📴', '✨', '⚡', '👻', '📤', '✏️', '📱'];
    const bodyText = document.body.textContent ?? '';
    for (const emoji of forbiddenEmojis) {
      expect(bodyText).not.toContain(emoji);
    }

    fireEvent.click(dailyCard);
    expect(screen.getByText('Daily Isotope Page')).toBeInTheDocument();
  });

  it('shows streak badge and completed status with best time in EN and FR', () => {
    const preview = getDailyIsotopePreview();
    useGameStore.setState({
      dailyStreak: {
        current: 5,
        longest: 7,
        lastCompletedDate: preview.dateKey
      },
      dailyHistory: {
        [preview.dateKey]: {
          bestMs: 12340,
          bestJumps: 4,
          medal: 'gold'
        }
      }
    });
    renderWithRouter();

    expect(screen.getByTestId('daily-streak-badge')).toHaveTextContent('🔥 5 days');
    expect(screen.getByTestId('daily-completed-status')).toHaveTextContent('Completed ✓');
    expect(screen.getByTestId('daily-completed-status')).toHaveTextContent('00:12:34');

    fireEvent.click(screen.getByTestId('locale-toggle'));
    expect(screen.getByTestId('daily-streak-badge')).toHaveTextContent('🔥 5 jours');
    expect(screen.getByTestId('daily-completed-status')).toHaveTextContent('Complété ✓');
    expect(screen.getByTestId('daily-countdown')).toHaveTextContent(
      /prochain dans \d{2}:\d{2}:\d{2} utc/i
    );
  });

  it('hides expired daily streak badge when lastCompletedDate is older than yesterday', () => {
    const preview = getDailyIsotopePreview();
    const yesterday = getPreviousDateKey(preview.dateKey);
    const twoDaysAgo = getPreviousDateKey(yesterday);

    useGameStore.setState({
      dailyStreak: {
        current: 5,
        longest: 7,
        lastCompletedDate: twoDaysAgo
      }
    });
    const { unmount } = renderWithRouter();
    expect(screen.queryByTestId('daily-streak-badge')).not.toBeInTheDocument();
    unmount();

    // Yesterday's completion still keeps the streak active
    useGameStore.setState({
      dailyStreak: {
        current: 5,
        longest: 7,
        lastCompletedDate: yesterday
      }
    });
    renderWithRouter();
    expect(screen.getByTestId('daily-streak-badge')).toHaveTextContent('🔥 5 days');
  });

  it('does not clear activeDuel on mount when window.location contains a duel link', () => {
    const duel = {
      kind: 'campaign' as const,
      levelId: 2,
      challengerName: 'ALPHA',
      challengerTimeMs: 7000,
      challengerJumps: 3,
      ghostTrajectory: 'v1|0,80,700,0,i;7000,900,300,0,r'
    };
    useGameStore.setState({ activeDuel: duel });
    window.history.replaceState({}, '', '/#duel=testpayload');

    try {
      renderWithRouter();
      expect(useGameStore.getState().activeDuel).toEqual(duel);
    } finally {
      window.history.replaceState({}, '', '/');
    }
  });

  it('omits hero skin toggle from Menu (relocated to in-game Pause modal per Section 6.2)', () => {
    useGameStore.setState({ heroSkin: 'nucleus', locale: 'en' });
    renderWithRouter();

    expect(screen.queryByTestId('skin-toggle')).not.toBeInTheDocument();
  });
});
