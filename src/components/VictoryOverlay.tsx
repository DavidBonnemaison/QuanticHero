import type React from 'react';
import { useEffect, useState } from 'react';
import { soundManager } from '../audio/SoundManager';
import { getNarrativeForLevel } from '../data/cosmicNarrative';
import { getLocalizedElementName } from '../data/elementNamesFr';
import { getStrings } from '../i18n/strings';
import { getMedalDisplayInfo } from '../services/MedalService';
import { shareReplayCard } from '../services/ReplayCardGenerator';
import { useGameStore } from '../store';
import { type HudCallbacks, type VictoryOverlayPayload, useHudStore } from '../store/hudBridge';
import { hapticFeedback } from '../tools/HapticFeedback';
import formatScore from '../tools/formatScore';
import { useReducedMotion } from '../tools/useReducedMotion';
import TrajectoryPreview from './TrajectoryPreview';
import styles from './VictoryOverlay.module.css';

interface VictoryOverlayCardProps {
  victory: VictoryOverlayPayload;
  callbacks: HudCallbacks;
}

const VictoryOverlayCard: React.FC<VictoryOverlayCardProps> = ({ victory, callbacks }) => {
  const locale = useGameStore((s) => s.locale ?? 'en');
  const reducedEffects = useReducedMotion();
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const isFr = locale === 'fr';
  const t = getStrings(locale);
  const medalInfo = getMedalDisplayInfo(victory.medal, locale);
  const localizedAtom = getLocalizedElementName(victory.z, victory.atom, locale);
  const explanations =
    locale === 'fr' && victory.z
      ? getNarrativeForLevel(victory.z, 'fr')
      : victory.levelData?.explanations && victory.levelData.explanations.length > 0
        ? victory.levelData.explanations
        : victory.z
          ? getNarrativeForLevel(victory.z, locale)
          : [];

  const handleShareCard = async () => {
    if (!victory.levelData || sharing) return;
    setSharing(true);
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    try {
      const res = await shareReplayCard({
        level: victory.levelData,
        timeMs: victory.elapsedMs,
        jumps: victory.jumps,
        medal: victory.medal,
        ghostTrajectory: victory.ghostTrajectory
      });
      setShareNote(
        res === 'shared' ? t.levelFinished.cardSharedToast : t.levelFinished.cardDownloadedToast
      );
    } catch {
      setShareNote(t.levelFinished.cardErrorToast);
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className={styles.plate}>
      <div className={styles.eyebrow}>{t.levelFinished.plateEyebrow}</div>
      <div className={styles.header}>
        <span className={styles.symbol}>{victory.symbol}</span>
        <span className={styles.atom}>{localizedAtom}</span>
      </div>

      <div className={styles.badgeRow}>
        <span className={`${styles.badge} ${victory.medal === 'gold' ? styles.badgeGold : ''}`}>
          {medalInfo.shortLabel}
        </span>
        {victory.isNewRecord && <span className={styles.badge}>{t.hud.newRecord}</span>}
        {victory.challengeCleared && (
          <span className={styles.badge}>◆ {isFr ? 'DÉFI' : 'CHALLENGE'}</span>
        )}
        {victory.pureSpectrum && (
          <span
            className={`${styles.badge} ${styles.badgeGold}`}
            data-testid="victory-pure-spectrum"
          >
            ✦ {isFr ? 'SPECTRE PUR' : 'PURE SPECTRUM'}
          </span>
        )}
      </div>

      {victory.levelData && victory.ghostTrajectory && (
        <div className={styles.recap} data-testid="victory-recap">
          <TrajectoryPreview
            level={victory.levelData}
            ghostTrajectory={victory.ghostTrajectory}
            rivalTrajectory={victory.rivalTrajectory}
            reducedEffects={reducedEffects}
            compact
          />
        </div>
      )}

      <div className={styles.stats}>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>{isFr ? 'TEMPS' : 'TIME'}</span>
          <span className={styles.statValue}>{formatScore(victory.elapsedMs)}</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>{isFr ? 'RECORD' : 'BEST'}</span>
          <span className={styles.statValue}>{formatScore(victory.bestMs)}</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>{isFr ? 'SAUTS' : 'JUMPS'}</span>
          <span className={styles.statValue}>{victory.jumps}</span>
        </div>
      </div>

      {showBlueprint && explanations.length > 0 && (
        <div className={styles.blueprintDrawer} data-testid="victory-blueprint-drawer">
          {explanations.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}

      {shareNote && <div className={styles.toast}>{shareNote}</div>}

      <div className={styles.actions}>
        {victory.nextLevelNumber !== null ? (
          <button
            type="button"
            className={styles.nextBtn}
            onClick={() => callbacks.onNextLevel?.()}
            data-testid="victory-next-btn"
          >
            {isFr ? `SUIVANT : ${victory.nextSymbol ?? ''}` : `NEXT: ${victory.nextSymbol ?? ''}`} ▸
          </button>
        ) : (
          <button
            type="button"
            className={styles.nextBtn}
            onClick={() => callbacks.onExitToLevels?.()}
            data-testid="victory-next-btn"
          >
            {t.levelFinished.levels}
          </button>
        )}

        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={() => callbacks.onFullRestart?.()}
          data-testid="victory-retry-btn"
        >
          {t.hud.retryButton}
        </button>

        {explanations.length > 0 && (
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => setShowBlueprint((v) => !v)}
            data-testid="victory-blueprint-btn"
          >
            {t.levelFinished.patentPlateButton}
          </button>
        )}

        {victory.levelData && (
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => void handleShareCard()}
            disabled={sharing}
          >
            {t.levelFinished.shareCard}
          </button>
        )}

        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={() => callbacks.onExitToLevels?.()}
        >
          {t.levelFinished.levels}
        </button>
      </div>
    </div>
  );
};

export const VictoryOverlay: React.FC = () => {
  const victory = useHudStore((s) => s.victory);
  const callbacks = useHudStore((s) => s.callbacks);

  useEffect(() => {
    if (!victory) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.code === 'Space' || ev.code === 'Enter') {
        ev.preventDefault();
        if (victory.nextLevelNumber !== null) {
          callbacks.onNextLevel?.();
        } else {
          callbacks.onExitToLevels?.();
        }
      } else if (ev.code === 'KeyR') {
        ev.preventDefault();
        callbacks.onFullRestart?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [victory, callbacks]);

  if (!victory) return null;

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" data-testid="victory-overlay">
      <VictoryOverlayCard key={victory.levelId} victory={victory} callbacks={callbacks} />
    </div>
  );
};

export default VictoryOverlay;
