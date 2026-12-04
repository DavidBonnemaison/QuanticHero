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
      customLevels: null,
      isMuted: false,
      hapticsEnabled: true,
      reducedEffects: false,
      locale: 'en',
      unlockedMolecules: [],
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
          <Route path="/editor" element={<div>Editor Page</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  it('renders the title, 3 pillars, compact secondary bar, and clean 3-button top bar when no progress exists', () => {
    renderWithRouter();

    expect(screen.getByRole('heading', { level: 1, name: /quantum hero/i })).toBeInTheDocument();

    // Top bar has exactly SND, SKIN, EN/FR
    const topBar = screen.getByTestId('menu-top-bar');
    expect(topBar.querySelectorAll('button')).toHaveLength(3);

    // Pillar 1: Campaign New Game + 0 / 354 stars
    const campaignPillar = screen.getByTestId('campaign-pillar-button');
    expect(campaignPillar).toHaveTextContent(/new game/i);
    expect(screen.getByTestId('campaign-stars-counter')).toHaveTextContent('★ 0 / 354');

    // Pillar 2: Particle Accelerator promoted to 1st rank
    const acceleratorPillar = screen.getByTestId('accelerator-pillar-button');
    expect(acceleratorPillar).toHaveTextContent(/particle accelerator/i);

    // Pillar 3: Daily Isotope
    expect(screen.getByTestId('daily-isotope-card')).toBeInTheDocument();

    // Compact secondary bar
    expect(screen.getByTestId('periodic-table-button')).toHaveTextContent(/periodic table/i);
    expect(screen.getByTestId('quantum-modes-button')).toHaveTextContent(/labs & editor/i);
  });

  it('navigates to /modes on "Labs & Editor" click and /editor on "Level Editor" click', () => {
    const { unmount } = renderWithRouter();
    fireEvent.click(screen.getByTestId('quantum-modes-button'));
    expect(screen.getByText('Quantum Modes Page')).toBeInTheDocument();
    unmount();

    renderWithRouter();
    fireEvent.click(screen.getByTestId('editor-button'));
    expect(screen.getByText('Editor Page')).toBeInTheDocument();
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
      scores: { 1: { last: 10000, best: 10000, medal: 'gold' } },
      unlockedMolecules: ['H2O']
    });
    renderWithRouter();

    fireEvent.click(screen.getByRole('button', { name: /new game/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByText(/reset all progress, medals and unlocked molecules\?/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useGameStore.getState().maxLevel).toBe(8);
    expect(useGameStore.getState().unlockedMolecules).toEqual(['H2O']);
  });

  it('resets progress and navigates directly to /game when confirming New Game reset modal', () => {
    useGameStore.setState({
      currentLevel: 5,
      maxLevel: 8,
      scores: { 1: { last: 10000, best: 10000, medal: 'gold' } },
      unlockedMolecules: ['H2O']
    });
    renderWithRouter();

    fireEvent.click(screen.getByRole('button', { name: /new game/i }));
    fireEvent.click(screen.getByRole('button', { name: /reset & start/i }));

    const state = useGameStore.getState();
    expect(state.currentLevel).toBe(1);
    expect(state.maxLevel).toBe(1);
    expect(state.scores).toEqual({});
    expect(state.unlockedMolecules).toEqual([]);
    expect(screen.getByText('Game Page')).toBeInTheDocument();
  });

  it('navigates to /levels on "Periodic Table" click', () => {
    renderWithRouter();
    fireEvent.click(screen.getByTestId('periodic-table-button'));
    expect(screen.getByText('Levels Page')).toBeInTheDocument();
  });

  it('toggles EN / FR locale and renders fully localized French labels for all 3 pillars', () => {
    useGameStore.setState({ maxLevel: 2 });
    renderWithRouter();

    const localeToggle = screen.getByTestId('locale-toggle');
    expect(localeToggle).toHaveTextContent('EN/FR');

    fireEvent.click(localeToggle);
    expect(useGameStore.getState().locale).toBe('fr');

    expect(screen.getByTestId('campaign-pillar-button')).toHaveTextContent('CONTINUER Z=2 — He');
    expect(screen.getByTestId('accelerator-pillar-button')).toHaveTextContent(/accélérateur/i);
    expect(screen.getByTestId('periodic-table-button')).toHaveTextContent(/tableau périodique/i);
    expect(screen.getByTestId('quantum-modes-button')).toHaveTextContent(/labs & éditeur/i);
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

  it('cycles hero skin through all 13 skins starting from SKIN: HAZMAT', () => {
    useGameStore.setState({ heroSkin: 'hazmat', locale: 'en' });
    renderWithRouter();

    const skinBtn = screen.getByTestId('skin-toggle');
    expect(skinBtn).toHaveTextContent('SKIN: HAZMAT');

    fireEvent.click(skinBtn);
    expect(useGameStore.getState().heroSkin).toBe('pico');
    expect(skinBtn).toHaveTextContent('SKIN: PICO');

    fireEvent.click(skinBtn);
    expect(useGameStore.getState().heroSkin).toBe('gameboy');
    expect(skinBtn).toHaveTextContent('SKIN: GAMEBOY');

    // Cycle remaining 11 clicks back to HAZMAT
    for (let i = 0; i < 11; i++) {
      fireEvent.click(skinBtn);
    }
    expect(useGameStore.getState().heroSkin).toBe('hazmat');
    expect(skinBtn).toHaveTextContent('SKIN: HAZMAT');
  });
});
