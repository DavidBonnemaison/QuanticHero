import Phaser from 'phaser';
import type React from 'react';
import { Suspense, lazy, useEffect, useMemo, useRef } from 'react';
import { useParams } from 'react-router-dom';
import styles from './Game.module.css';
import GameHudOverlay from './components/GameHudOverlay';
import PauseModal from './components/PauseModal';
import ShareModal from './components/ShareModal';
import ThumbDeck from './components/ThumbDeck';
import VictoryOverlay from './components/VictoryOverlay';
import { computeViewportSize, getInitialViewportSize } from './config';
import { getChronoLoopLevelById } from './data/chronoLoopLevels';
import { loadLevel, preloadLevel } from './data/levels';
import { getSchrodingerLevelById } from './data/schrodingerLevels';
import BootScene from './scenes/BootScene';
import GameScene from './scenes/GameScene';
import PreloadScene from './scenes/PreloadScene';
import { generateDailyIsotope } from './services/DailyIsotopeService';
import { useGameStore } from './store';
import { useHudStore } from './store/hudBridge';
import { decodeDuelFromUrl, decodeLevelFromUrl } from './tools/levelCodec';

const CraftWorkshopOverlay = lazy(() => import('./dev/CraftWorkshopOverlay'));

declare global {
  interface Window {
    game: Phaser.Game | null;
  }
}

export interface GameContainerProps {
  isDaily?: boolean;
}

export const GameContainer: React.FC<GameContainerProps> = ({ isDaily = false }) => {
  const gameRef = useRef<Phaser.Game | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { chronoId, schrodingerId } = useParams<{
    chronoId?: string;
    schrodingerId?: string;
  }>();
  const pendingDuelShare = useGameStore((state) => state.pendingDuelShare);
  const setPendingDuelShare = useGameStore((state) => state.setPendingDuelShare);

  useEffect(() => {
    let cancelled = false;
    let decodedCustomLevel = false;

    if (chronoId) {
      const entry = getChronoLoopLevelById(chronoId);
      if (entry) {
        const store = useGameStore.getState();
        store.setActiveDuel(null);
        store.setSharedLevel(entry.levelData);
      }
    } else if (schrodingerId) {
      const entry = getSchrodingerLevelById(schrodingerId);
      if (entry) {
        const store = useGameStore.getState();
        store.setActiveDuel(null);
        store.setSharedLevel(entry.levelData);
      }
    } else if (isDaily) {
      useGameStore.getState().setActiveDuel(null);
    } else if (typeof window !== 'undefined') {
      const hash = window.location.hash;
      const search = window.location.search;
      if (hash.includes('duel=') || search.includes('duel=')) {
        const duel = decodeDuelFromUrl(hash.includes('duel=') ? hash : search);
        if (duel) {
          useGameStore.getState().setActiveDuel(duel);
        }
      } else if (
        hash.includes('custom=') ||
        search.includes('custom=') ||
        hash.includes('level=') ||
        search.includes('level=')
      ) {
        const source = hash.includes('custom=') || hash.includes('level=') ? hash : search;
        const customLevel = decodeLevelFromUrl(source);
        if (customLevel) {
          const store = useGameStore.getState();
          store.setActiveDuel(null);
          store.setSharedLevel(customLevel);
          decodedCustomLevel = true;
        }
      }
    }

    const resolveStageSize = () => {
      const el = stageRef.current;
      if (el && el.clientWidth > 0 && el.clientHeight > 0) {
        return { width: el.clientWidth, height: el.clientHeight };
      }
      if (typeof window !== 'undefined') {
        const computed = computeViewportSize(window.innerWidth, window.innerHeight);
        return { width: computed.width, height: computed.height };
      }
      const fallback = getInitialViewportSize();
      return { width: fallback.width, height: fallback.height };
    };

    const getRenderDpr = () =>
      typeof window !== 'undefined' ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;

    let resizeRafId: number | null = null;
    const applyViewportResize = () => {
      resizeRafId = null;
      const game = gameRef.current;
      if (!game?.scale) return;
      const dpr = getRenderDpr();
      const { width, height } = resolveStageSize();
      if (width > 0 && height > 0) {
        game.registry?.set?.('renderDpr', dpr);
        game.scale.resize(Math.round(width * dpr), Math.round(height * dpr));
        game.scale.setZoom(1 / dpr);
      }
    };

    const handleViewportResize = () => {
      if (resizeRafId !== null || typeof requestAnimationFrame === 'undefined') {
        if (typeof requestAnimationFrame === 'undefined') applyViewportResize();
        return;
      }
      resizeRafId = requestAnimationFrame(applyViewportResize);
    };

    const startPhaser = async () => {
      const store = useGameStore.getState();
      const activeDuel = store.activeDuel;
      const searchParams =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const hashParams =
        typeof window !== 'undefined'
          ? new URLSearchParams(
              window.location.hash.startsWith('#')
                ? window.location.hash.slice(1)
                : window.location.hash
            )
          : null;
      const seedParam =
        searchParams?.get('seed') ||
        searchParams?.get('levelSeed') ||
        hashParams?.get('seed') ||
        hashParams?.get('levelSeed');

      if (!activeDuel && !isDaily && !chronoId && !schrodingerId && seedParam) {
        const seedVal = Number.parseInt(seedParam, 10);
        if (!Number.isNaN(seedVal)) {
          const atomParam = searchParams?.get('atom') || hashParams?.get('atom');
          const atomVal = atomParam ? Number.parseInt(atomParam, 10) : store.currentLevel || 1;
          const { assembleCampaignLevel, assemblePacedLevel } = await import(
            './generator/chunkAssembler'
          );
          if (cancelled) return;
          const paced =
            atomVal <= 10
              ? assembleCampaignLevel(atomVal, seedVal)
              : assemblePacedLevel({ atom: atomVal, seed: seedVal });
          store.setSharedLevel(paced.levelData);
        }
      } else if (activeDuel) {
        if (activeDuel.kind === 'campaign') {
          store.updateCurrentLevel(activeDuel.levelId);
          store.setSharedLevel(null);
          await Promise.all([loadLevel(1), loadLevel(activeDuel.levelId)]);
          preloadLevel(activeDuel.levelId + 1);
        } else if (activeDuel.kind === 'daily') {
          const dailyLevel = await generateDailyIsotope(activeDuel.dateKey);
          if (cancelled) return;
          store.setSharedLevel(dailyLevel);
        } else {
          store.setSharedLevel(activeDuel.level);
        }
      } else if (isDaily) {
        const dailyLevel = await generateDailyIsotope();
        if (cancelled) return;
        store.setSharedLevel(dailyLevel);
      } else if (!decodedCustomLevel) {
        const currentLevel = store.currentLevel || 1;
        await Promise.all([loadLevel(1), loadLevel(currentLevel)]);
        preloadLevel(currentLevel + 1);
      }

      if (cancelled) return;

      const dpr = getRenderDpr();
      const { width, height } = resolveStageSize();
      const backingW = Math.round(width * dpr);
      const backingH = Math.round(height * dpr);

      const gameConfig: Phaser.Types.Core.GameConfig = {
        type: Phaser.AUTO,
        parent: stageRef.current ?? 'game',
        backgroundColor: '#F3EFE6',
        width: backingW,
        height: backingH,
        scale: {
          mode: Phaser.Scale.NONE,
          parent: stageRef.current ?? 'game',
          width: backingW,
          height: backingH,
          zoom: 1 / dpr,
          autoCenter: Phaser.Scale.NO_CENTER
        },
        physics: {
          default: 'arcade',
          arcade: {
            gravity: { x: 0, y: 700 },
            tileBias: 32,
            overlapBias: 12,
            fps: 120,
            fixedStep: true,
            debug: false
          }
        },
        scene: [BootScene, PreloadScene, GameScene]
      };

      const gameInstance = new Phaser.Game(gameConfig);
      gameInstance.registry?.set?.('renderDpr', dpr);
      gameRef.current = gameInstance;
      window.game = gameInstance;
    };

    void startPhaser();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      resizeObserver = new ResizeObserver(() => {
        handleViewportResize();
      });
      resizeObserver.observe(stageRef.current);
    }

    window.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', handleViewportResize);

    return () => {
      cancelled = true;
      if (resizeRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(resizeRafId);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('orientationchange', handleViewportResize);
      useGameStore.getState().setPendingDuelShare(null);
      useHudStore.getState().reset();
      if (chronoId || schrodingerId || isDaily) {
        useGameStore.getState().setSharedLevel(null);
      }
      if (gameRef.current) {
        try {
          gameRef.current.destroy(true);
        } catch {
          // game may have already been destroyed on level completion
        }
        gameRef.current = null;
        window.game = null;
      }
    };
  }, [chronoId, schrodingerId, isDaily]);

  const isCraftMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('craft') === '1';
  }, []);

  return (
    <div className={styles.viewport}>
      <div id="game" ref={stageRef} className={styles.gameStage} />
      <ThumbDeck />
      <GameHudOverlay />
      <PauseModal />
      <VictoryOverlay />
      {isCraftMode && (
        <Suspense fallback={null}>
          <CraftWorkshopOverlay />
        </Suspense>
      )}
      {pendingDuelShare && (
        <ShareModal
          isOpen={true}
          onClose={() => setPendingDuelShare(null)}
          duel={pendingDuelShare.duel}
          isRevenge={pendingDuelShare.isRevenge}
        />
      )}
    </div>
  );
};

export default GameContainer;
