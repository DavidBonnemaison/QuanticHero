import Phaser from 'phaser';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import styles from './Game.module.css';
import ShareModal from './components/ShareModal';
import { computeViewportSize, getInitialViewportSize } from './config';
import { getChronoLoopLevelById } from './data/chronoLoopLevels';
import { loadLevel, preloadLevel } from './data/levels';
import { getSchrodingerLevelById } from './data/schrodingerLevels';
import BootScene from './scenes/BootScene';
import GameScene from './scenes/GameScene';
import PreloadScene from './scenes/PreloadScene';
import { generateDailyIsotope } from './services/DailyIsotopeService';
import { useGameStore } from './store';
import { decodeDuelFromUrl } from './tools/levelCodec';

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

    const handleViewportResize = () => {
      const game = gameRef.current;
      if (!game?.scale) return;
      const { width, height } = resolveStageSize();
      if (width > 0 && height > 0) {
        game.scale.resize(width, height);
      }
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
      } else {
        const currentLevel = store.currentLevel || 1;
        await Promise.all([loadLevel(1), loadLevel(currentLevel)]);
        preloadLevel(currentLevel + 1);
      }

      if (cancelled) return;

      const { width, height } = resolveStageSize();

      const gameConfig: Phaser.Types.Core.GameConfig = {
        type: Phaser.AUTO,
        parent: stageRef.current ?? 'game',
        backgroundColor: '#F3EFE6',
        width,
        height,
        scale: {
          mode: Phaser.Scale.RESIZE,
          parent: stageRef.current ?? 'game',
          width,
          height,
          autoCenter: Phaser.Scale.CENTER_BOTH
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
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('orientationchange', handleViewportResize);
      useGameStore.getState().setPendingDuelShare(null);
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

  return (
    <div className={styles.viewport}>
      <div id="game" ref={stageRef} className={styles.gameStage} />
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
