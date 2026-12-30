import Phaser from 'phaser';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { soundManager } from '../audio/SoundManager';
import { computeViewportSize, getInitialViewportSize } from '../config';
import { getStrings } from '../i18n/strings';
import {
  AcceleratorRunManager,
  type AcceleratorRunState
} from '../roguelite/AcceleratorRunManager';
import {
  type MutationRarity,
  findPotentialSynergies,
  getMutationById
} from '../roguelite/mutations';
import BootScene from '../scenes/BootScene';
import GameScene from '../scenes/GameScene';
import PreloadScene from '../scenes/PreloadScene';
import {
  buildAcceleratorShareText,
  shareAcceleratorCard
} from '../services/AcceleratorCardGenerator';
import { formatCardTime } from '../services/ReplayCardGenerator';
import { useGameStore } from '../store';
import { hapticFeedback } from '../tools/HapticFeedback';
import { gameEvents } from '../tools/gameEvents';
import styles from './AcceleratorMode.module.css';
import MutationGlyph from './MutationGlyph';

export interface AcceleratorModeProps {
  runManager?: AcceleratorRunManager;
  disablePhaser?: boolean;
}

function HeartSvg({ filled }: { filled: boolean }): React.ReactElement {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`${styles.heartIcon} ${filled ? styles.heartFull : styles.heartEmpty}`}
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M8 14s-5.5-3.4-6.8-6.6C.2 4.9 1.6 2 4.4 2c1.6 0 2.9.9 3.6 2.1C8.7 2.9 10 2 11.6 2c2.8 0 4.2 2.9 3.2 5.4C13.5 10.6 8 14 8 14z"
      />
    </svg>
  );
}

function getRarityCardClass(rarity: MutationRarity): string {
  switch (rarity) {
    case 'Exotic':
      return styles.rarityExotic;
    case 'Rare':
      return styles.rarityRare;
    default:
      return styles.rarityCommon;
  }
}

function getRarityBadgeClass(rarity: MutationRarity): string {
  switch (rarity) {
    case 'Exotic':
      return styles.rarityBadgeExotic;
    case 'Rare':
      return styles.rarityBadgeRare;
    default:
      return styles.rarityBadgeCommon;
  }
}

export default function AcceleratorMode({
  runManager: injectedManager,
  disablePhaser = false
}: AcceleratorModeProps): React.ReactElement {
  const navigate = useNavigate();
  const locale = useGameStore((state) => state.locale ?? 'en');
  const t = getStrings(locale);

  const managerRef = useRef<AcceleratorRunManager>(injectedManager ?? new AcceleratorRunManager());
  const gameRef = useRef<Phaser.Game | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [runState, setRunState] = useState<AcceleratorRunState>(() => {
    const mgr = managerRef.current;
    if (mgr.getState().status === 'idle') {
      return mgr.startRun(injectedManager ? mgr.getState().seed : undefined);
    }
    return mgr.getState();
  });
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  const getActiveGameScene = useCallback((): GameScene | null => {
    const game = gameRef.current;
    if (!game?.scene) return null;
    const scene = game.scene.getScene('Game') as GameScene | undefined;
    return scene ?? null;
  }, []);

  // Subscribe to AcceleratorRunManager updates
  useEffect(() => {
    const mgr = managerRef.current;
    return mgr.subscribe((nextState) => {
      setRunState(nextState);
    });
  }, []);

  // Bridge Phaser GameScene events <-> AcceleratorRunManager (Zero-Cut)
  useEffect(() => {
    const mgr = managerRef.current;

    const unsubRoomCleared = gameEvents.on('accelerator:room_cleared', ({ elapsedMs }) => {
      mgr.completeRoom(elapsedMs);
    });

    const unsubLifeLost = gameEvents.on('accelerator:life_lost', ({ deathPos }) => {
      const { gameOver } = mgr.loseLife();
      const scene = getActiveGameScene();
      if (!scene) return;
      if (gameOver) {
        scene.isLevelCompleted = true;
      } else {
        scene.quickRespawn(deathPos);
      }
    });

    return () => {
      unsubRoomCleared();
      unsubLifeLost();
    };
  }, [getActiveGameScene]);

  // Mount Phaser once for the entire Endless Run (Zero-Cut between chambers)
  useEffect(() => {
    if (disablePhaser) return;

    const initialChamber = managerRef.current.getState().currentChamber;
    if (initialChamber) {
      const store = useGameStore.getState();
      store.setActiveDuel(null);
      store.setSharedLevel(initialChamber);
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
    const applyResize = () => {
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

    const handleResize = () => {
      if (resizeRafId !== null || typeof requestAnimationFrame === 'undefined') {
        if (typeof requestAnimationFrame === 'undefined') applyResize();
        return;
      }
      resizeRafId = requestAnimationFrame(applyResize);
    };

    const dpr = getRenderDpr();
    const { width, height } = resolveStageSize();
    const backingW = Math.round(width * dpr);
    const backingH = Math.round(height * dpr);
    const gameConfig: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: stageRef.current ?? 'accelerator-game',
      width: backingW,
      height: backingH,
      backgroundColor: '#F3EFE6',
      scale: {
        mode: Phaser.Scale.NONE,
        parent: stageRef.current ?? 'accelerator-game',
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

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && stageRef.current
        ? new ResizeObserver(() => handleResize())
        : null;
    if (resizeObserver && stageRef.current) {
      resizeObserver.observe(stageRef.current);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      if (resizeRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(resizeRafId);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      useGameStore.getState().setSharedLevel(null);
      if (gameRef.current) {
        try {
          gameRef.current.destroy(true);
        } catch {
          // safe cleanup
        }
        gameRef.current = null;
        window.game = null;
      }
    };
  }, [disablePhaser]);

  const handleChooseMutation = useCallback(
    (choiceIndex: 0 | 1) => {
      soundManager.playUiClick('press');
      hapticFeedback.triggerUiTap();
      const mgr = managerRef.current;
      const nextState = mgr.chooseMutation(choiceIndex);
      if (nextState.currentChamber) {
        const scene = getActiveGameScene();
        if (scene) {
          scene.loadAcceleratorChamber(nextState.currentChamber, mgr.getAggregatedModifiers());
        } else {
          useGameStore.getState().setSharedLevel(nextState.currentChamber);
        }
      }
    },
    [getActiveGameScene]
  );

  const handleNewRun = useCallback(() => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    setCopiedFeedback(false);
    const mgr = managerRef.current;
    const nextState = mgr.startRun();
    if (nextState.currentChamber) {
      const scene = getActiveGameScene();
      if (scene) {
        scene.loadAcceleratorChamber(nextState.currentChamber, mgr.getAggregatedModifiers());
      } else {
        useGameStore.getState().setSharedLevel(nextState.currentChamber);
      }
    }
  }, [getActiveGameScene]);

  // Keyboard shortcuts [1] / [2] during mutation selection
  useEffect(() => {
    if (runState.status !== 'choosing_mutation') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '1' || event.code === 'Digit1' || event.code === 'Numpad1') {
        event.preventDefault();
        handleChooseMutation(0);
      } else if (event.key === '2' || event.code === 'Digit2' || event.code === 'Numpad2') {
        event.preventDefault();
        handleChooseMutation(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [runState.status, handleChooseMutation]);

  const handleDownloadCard = useCallback(async () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    const outcome = await shareAcceleratorCard({
      maxZ: runState.currentZ,
      roomsCleared: runState.roomsCleared,
      totalTimeMs: runState.totalTimeMs,
      mutations: runState.activeMutations,
      isNewRecord: runState.isNewRecord,
      locale
    });
    if (outcome === 'shared' || outcome === 'downloaded') {
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2400);
    }
  }, [runState, locale]);

  const handleCopySummary = useCallback(async () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    const text = buildAcceleratorShareText({
      maxZ: runState.currentZ,
      roomsCleared: runState.roomsCleared,
      totalTimeMs: runState.totalTimeMs,
      mutations: runState.activeMutations,
      isNewRecord: runState.isNewRecord,
      locale
    });
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2400);
    } catch {
      setCopiedFeedback(false);
    }
  }, [runState, locale]);

  const heartSlots = Array.from({ length: Math.max(1, runState.maxLives) }, (_, idx) => idx);
  const flowTier =
    runState.roomsCleared >= 6
      ? 'HYPER'
      : runState.roomsCleared >= 3
        ? 'x3'
        : runState.roomsCleared >= 1
          ? 'x2'
          : '';

  return (
    <div className={styles.viewport} data-testid="accelerator-mode">
      {/* Dedicated Accelerator HUD (1-line compact banner in portrait <= 768px) */}
      <header className={styles.hudBar} data-testid="accelerator-hud">
        <div className={styles.hudLeft}>
          <button
            type="button"
            className={styles.hudExitBtn}
            onClick={() => {
              soundManager.playUiClick('back');
              hapticFeedback.triggerUiTap();
              if (typeof window !== 'undefined' && window.history.length > 1) {
                navigate(-1);
              } else {
                navigate('/modes');
              }
            }}
            data-testid="accelerator-exit-btn"
            aria-label={t.accelerator.backToModes}
          >
            <span className={styles.desktopOnly}>{t.accelerator.backToModes}</span>
            <span className={styles.mobileOnly} aria-hidden="true">
              ◄
            </span>
          </button>
          <span className={styles.elementPill} data-testid="accelerator-z-badge">
            Z = {runState.currentZ}
            <span className={styles.desktopOnly}>
              {' '}
              · {runState.element.symbol} · {runState.element.name}
            </span>
          </span>
        </div>

        <div className={styles.hudCenter}>
          <span className={styles.statChip} data-testid="accelerator-rooms">
            {t.accelerator.roomsLabel(runState.roomsCleared)}
          </span>
          <div
            className={styles.heartsRow}
            aria-label={`${t.accelerator.livesLabel} ${runState.lives}/${runState.maxLives}`}
            data-testid="accelerator-lives"
          >
            <span className={styles.desktopOnly}>{t.accelerator.livesLabel}</span>
            {heartSlots.map((slot) => (
              <HeartSvg key={slot} filled={slot < runState.lives} />
            ))}
          </div>
          <span className={styles.flowChip} data-testid="accelerator-flow-badge">
            {flowTier ? `FLOW ${flowTier}` : 'FLOW'}
          </span>
          <span className={styles.energyChip} data-testid="accelerator-energy-badge">
            {t.accelerator.energyBadge(runState.energyTeV)}
          </span>
          {runState.chaosLevel > 0 && (
            <span className={styles.chaosChip} data-testid="accelerator-chaos-badge">
              {t.accelerator.chaosBadge(runState.chaosLevel)}
            </span>
          )}
          {runState.isFusionSurgeRoom && (
            <span className={styles.surgeRoomChip} data-testid="accelerator-surge-badge">
              {t.accelerator.surgeRoomBadge}
            </span>
          )}
          <span
            className={`${styles.statChip} ${styles.desktopOnly}`}
            data-testid="accelerator-time"
          >
            {formatCardTime(runState.totalTimeMs)}
          </span>
        </div>

        <div className={styles.hudRight}>
          <div className={styles.mutationStrip} data-testid="accelerator-active-mutations">
            <span className={styles.statChip}>
              {t.accelerator.mutationsLabel(runState.activeMutations.length)}
            </span>
            {runState.activeMutations.slice(-4).map((id, index) => (
              <span key={`${id}-${index}`} className={styles.mutationTag}>
                <MutationGlyph id={id} size={15} />
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Live Zero-Cut Phaser Stage */}
      <div id="accelerator-game" ref={stageRef} className={styles.gameStage} />

      {/* Ultra-Fast Mutation Draft Overlay (Zero-Cut over live Phaser, thumb-zone in portrait) */}
      {runState.status === 'choosing_mutation' && runState.pendingChoices && (
        <div
          className={`${styles.overlayBackdrop} ${styles.draftBackdrop}`}
          data-testid="mutation-choice-overlay"
        >
          <div
            className={`${styles.modalPanel} ${styles.draftPanel}`}
            role="dialog"
            aria-modal="true"
          >
            <div className={styles.fusionHeader}>
              <span>
                {t.accelerator.fusionHeader(
                  runState.currentZ,
                  runState.element.symbol,
                  runState.element.name
                )}
              </span>
              {runState.lastFusionDelta > 1 && (
                <span className={styles.surgeBadge}>{t.accelerator.fusionSurgeBadge}</span>
              )}
              {runState.lastRoomBeatPar && (
                <span className={styles.parBonusBadge} data-testid="mutation-par-badge">
                  {t.accelerator.parBonusBadge}
                </span>
              )}
              {runState.surgeHealGranted && (
                <span className={styles.surgeHealBadge} data-testid="mutation-heal-badge">
                  {t.accelerator.surgeHealNotice}
                </span>
              )}
            </div>

            <h2 className={styles.modalTitle}>{t.accelerator.chooseMutationTitle}</h2>
            <p className={styles.modalHint}>{t.accelerator.chooseMutationHint}</p>

            <div className={styles.choicesGrid} data-testid="mutation-choices-grid">
              {runState.pendingChoices.map((mutation, idx) => {
                const choiceIdx = idx as 0 | 1;
                const synergies = findPotentialSynergies(runState.activeMutations, mutation.id);
                const topSynergy = synergies[0];
                return (
                  <button
                    key={mutation.id}
                    type="button"
                    className={`${styles.mutationCard} ${getRarityCardClass(mutation.rarity)} ${
                      topSynergy ? styles.mutationCardSynergy : ''
                    } ${mutation.isOverclock ? styles.mutationCardOverclock : ''}`}
                    onClick={() => handleChooseMutation(choiceIdx)}
                    data-testid={`mutation-choice-${choiceIdx + 1}`}
                  >
                    <div className={styles.cardTopRow}>
                      <span className={styles.keyBadge}>
                        {t.accelerator.keyHint(choiceIdx + 1)}
                      </span>
                      <div className={styles.cardBadgesRight}>
                        {mutation.isOverclock && (
                          <span
                            className={styles.overclockBadge}
                            data-testid={`mutation-overclock-badge-${choiceIdx + 1}`}
                          >
                            {t.accelerator.overclockBadge}
                          </span>
                        )}
                        {topSynergy && (
                          <span
                            className={styles.synergyPulseBadge}
                            data-testid={`mutation-synergy-badge-${choiceIdx + 1}`}
                          >
                            {t.accelerator.synergyBadge}
                          </span>
                        )}
                        <span
                          className={`${styles.rarityBadge} ${getRarityBadgeClass(mutation.rarity)}`}
                          data-testid={`mutation-rarity-${choiceIdx + 1}`}
                        >
                          {t.accelerator.rarityLabel(mutation.rarity)}
                        </span>
                      </div>
                    </div>
                    <div className={styles.cardIconName}>
                      <span className={styles.arcadeIcon}>
                        <MutationGlyph id={mutation.id} size={22} />
                      </span>
                      <span className={styles.cardName}>
                        {locale === 'fr' ? mutation.nameFr : mutation.nameEn}
                      </span>
                    </div>
                    <div className={styles.cardDesc}>
                      {locale === 'fr' ? mutation.descriptionFr : mutation.descriptionEn}
                    </div>
                    {topSynergy && (
                      <div className={styles.synergyBanner} data-testid="mutation-synergy-hint">
                        <span className={styles.synergyBannerTitle}>
                          {t.accelerator.synergyDetected(
                            locale === 'fr' ? topSynergy.nameFr : topSynergy.nameEn
                          )}
                        </span>
                        <span className={styles.synergyBannerBonus}>
                          {locale === 'fr' ? topSynergy.descriptionFr : topSynergy.descriptionEn}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Shareable End-of-Run Summary Overlay */}
      {runState.status === 'gameover' && (
        <div className={styles.overlayBackdrop} data-testid="accelerator-gameover-overlay">
          <div className={styles.modalPanel} role="dialog" aria-modal="true">
            <h2 className={styles.modalTitle}>{t.accelerator.runOverTitle}</h2>
            {runState.isNewRecord && (
              <div className={styles.newRecordPill} data-testid="accelerator-new-record">
                {t.accelerator.newRecordBadge}
              </div>
            )}

            <div className={styles.summaryStatsGrid}>
              <div className={styles.summaryStatBox}>
                <div className={styles.summaryStatLabel}>{t.accelerator.reachedZLabel}</div>
                <div className={styles.summaryStatValue} data-testid="summary-max-z">
                  Z = {runState.currentZ} ({runState.element.symbol})
                </div>
              </div>
              <div className={styles.summaryStatBox}>
                <div className={styles.summaryStatLabel}>{t.accelerator.roomsClearedLabel}</div>
                <div className={styles.summaryStatValue} data-testid="summary-rooms">
                  {runState.roomsCleared}
                </div>
              </div>
              <div className={styles.summaryStatBox}>
                <div className={styles.summaryStatLabel}>{t.accelerator.totalTimeLabel}</div>
                <div className={styles.summaryStatValue} data-testid="summary-time">
                  {formatCardTime(runState.totalTimeMs)}
                </div>
              </div>
            </div>

            <div className={styles.summarySection}>
              <div className={styles.summarySectionTitle}>{t.accelerator.mutationsSection}</div>
              <div className={styles.chipsWrap}>
                {runState.activeMutations.length === 0 ? (
                  <span className={styles.summaryChip}>{t.accelerator.noMutations}</span>
                ) : (
                  runState.activeMutations.map((id, i) => {
                    const def = getMutationById(id);
                    return (
                      <span key={`${id}-${i}`} className={styles.summaryChip}>
                        <MutationGlyph id={id} size={14} className={styles.summaryGlyph} />
                        <span>{def ? (locale === 'fr' ? def.nameFr : def.nameEn) : id}</span>
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            {runState.activeSynergies.length > 0 && (
              <div className={styles.summarySection}>
                <div className={styles.summarySectionTitle}>{t.accelerator.synergiesSection}</div>
                <div className={styles.chipsWrap}>
                  {runState.activeSynergies.map((syn) => (
                    <span key={syn.id} className={`${styles.summaryChip} ${styles.synergyChip}`}>
                      <MutationGlyph id="synergy" size={14} className={styles.summaryGlyph} />
                      <span>{locale === 'fr' ? syn.nameFr : syn.nameEn}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.actionsRow}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => void handleDownloadCard()}
                data-testid="accelerator-download-card"
              >
                {t.accelerator.downloadCard}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => void handleCopySummary()}
                data-testid="accelerator-copy-summary"
              >
                {copiedFeedback ? t.accelerator.summaryCopied : t.accelerator.copySummary}
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleNewRun}
                data-testid="accelerator-new-run"
              >
                {t.accelerator.newRun}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => {
                  soundManager.playUiClick('back');
                  hapticFeedback.triggerUiTap();
                  navigate('/modes');
                }}
                data-testid="accelerator-to-modes"
              >
                {t.accelerator.modesHub}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
