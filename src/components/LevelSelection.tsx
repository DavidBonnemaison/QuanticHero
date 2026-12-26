import type React from 'react';
import { useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { soundManager } from '../audio/SoundManager';
import { getAllLevelMetadata } from '../data/levels';
import { getElementSpectroscopy, isNobleGas } from '../data/spectroscopy';
import { getStrings } from '../i18n/strings';
import { computeObjectivesCount } from '../mechanics/quantumChallenges';
import { TOTAL_PERIODIC_ELEMENTS, countGoldMedals } from '../services/MedalService';
import { useGameStore } from '../store';
import { hapticFeedback } from '../tools/HapticFeedback';
import formatScore from '../tools/formatScore';
import { isGodMode } from '../tools/godMode';
import { isEntanglementLevelId } from '../tools/levelProgression';
import type { IsotopeMedal } from '../types';
import styles from './LevelSelection.module.css';
import { PeriodicTable, type PeriodicTableElementItem } from './PeriodicTable';

const TOTAL_CAMPAIGN_STARS = TOTAL_PERIODIC_ELEMENTS * 3;

export const LevelSelection: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const godMode = isGodMode();
  const maxLevel = useGameStore((state) => state.maxLevel);
  const maxEntanglementLevel = useGameStore((state) => state.maxEntanglementLevel ?? 110);
  const scores = useGameStore((state) => state.scores);
  const updateCurrentLevel = useGameStore((state) => state.updateCurrentLevel);
  const setSharedLevel = useGameStore((state) => state.setSharedLevel);
  const ghostMode = useGameStore(
    (state) => state.ghostMode ?? (state.ghostEnabled ? 'swarm' : 'off')
  );
  const toggleGhost = useGameStore((state) => state.toggleGhost);
  const locale = useGameStore((state) => state.locale ?? 'en');
  const t = getStrings(locale);

  useEffect(() => {
    useGameStore.getState().setActiveDuel(null);
  }, []);

  const hasPersonalRun = Object.values(scores).some(
    (s) => s.best > 0 && Boolean(s.ghostTrajectory)
  );
  const goldCount = countGoldMedals(scores);
  const totalStars = useMemo(() => {
    let earned = 0;
    for (let z = 1; z <= TOTAL_PERIODIC_ELEMENTS; z++) {
      earned += computeObjectivesCount(scores[z]);
    }
    return earned;
  }, [scores]);
  const ghostLabel = t.ghost[ghostMode];

  const isEntanglementBonusUnlocked =
    godMode || maxLevel >= 10 || location.search.includes('entanglement=1');

  const isDisabled = (id: string | number) => {
    if (godMode) return false;
    const num = Number(id);
    if (isEntanglementLevelId(num)) {
      if (num <= maxLevel) return false;
      return !(isEntanglementBonusUnlocked && num <= maxEntanglementLevel);
    }
    return num > maxLevel;
  };

  const enriched = useMemo<PeriodicTableElementItem[]>(() => {
    return getAllLevelMetadata().map((meta) => {
      const idNum = Number(meta.id);
      const scoreEntry = scores[idNum];
      const medal: IsotopeMedal =
        scoreEntry?.medal ?? (scoreEntry?.best && scoreEntry.best > 0 ? 'bronze' : 'none');
      const cleared = Boolean(scoreEntry && (scoreEntry.best > 0 || scoreEntry.last > 0));
      const hasGold = scoreEntry?.medal === 'gold';
      const challengeCleared = Boolean(scoreEntry?.challengeCleared);
      const objectivesCount = computeObjectivesCount(scoreEntry);
      const disabled = godMode
        ? false
        : isEntanglementLevelId(idNum)
          ? idNum > maxLevel && !(isEntanglementBonusUnlocked && idNum <= maxEntanglementLevel)
          : idNum > maxLevel;

      return {
        id: idNum,
        symbol: meta.symbol,
        atom: meta.atom,
        hue: meta.hue,
        antiHue: meta.antiHue,
        score: scoreEntry ? formatScore(scoreEntry.best) : '00:00:00',
        bestMs: scoreEntry?.best,
        bestJumps: scoreEntry?.bestJumps,
        medal,
        disabled,
        isNobleGas: isNobleGas(idNum),
        isSignature: Boolean(meta.isSignature || isNobleGas(idNum)),
        isEntanglement: isEntanglementLevelId(idNum),
        noblePlayground: meta.noblePlayground,
        parJumps: meta.parJumps,
        authorTime: meta.authorTime,
        cleared,
        hasGold,
        challengeCleared,
        objectivesCount
      };
    });
  }, [godMode, isEntanglementBonusUnlocked, maxEntanglementLevel, maxLevel, scores]);

  const handleSelect = (n: string | number) => {
    if (isDisabled(n)) return;
    setSharedLevel(null);
    updateCurrentLevel(Number(n));
    navigate('/game');
  };

  const handleAtomClick = (id: number) => {
    handleSelect(id);
  };

  return (
    <div className={styles.selectionContainer}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => {
            soundManager.playUiClick('back');
            hapticFeedback.triggerUiTap();
            navigate('/');
          }}
        >
          {t.levelSelection.backToMenu}
        </button>
        <h1 className={styles.title}>
          {t.levelSelection.title}
          {godMode ? ' [GOD]' : ''}
        </h1>
        <button
          type="button"
          className={`${styles.ghostToggle} ${ghostMode !== 'off' ? styles.ghostToggleActive : ''}`}
          onClick={() => {
            soundManager.playUiClick('toggle');
            hapticFeedback.triggerUiTap();
            toggleGhost(hasPersonalRun);
          }}
          title={t.levelSelection.ghostModeTitle(ghostMode)}
          aria-label={
            ghostMode === 'off'
              ? t.levelSelection.ghostDisabled
              : t.levelSelection.ghostEnabled(ghostMode)
          }
        >
          {ghostLabel}
        </button>
      </div>

      <div className={styles.isotopeSummary} data-testid="gold-isotope-counter">
        <span className={styles.summaryPill} data-testid="total-stars-counter">
          <span className={styles.goldStar}>★</span>
          <span>
            {t.levelSelection.totalStars} <strong>{totalStars}</strong> / {TOTAL_CAMPAIGN_STARS}
          </span>
        </span>
        <span className={styles.summaryDivider} aria-hidden="true">
          ·
        </span>
        <span className={styles.summaryPill}>
          <span>
            {t.levelSelection.goldIsotopes} <strong>{goldCount}</strong> / {TOTAL_PERIODIC_ELEMENTS}
          </span>
        </span>
      </div>

      <PeriodicTable
        elements={enriched}
        locale={locale}
        onAtomClick={handleAtomClick}
        onAtomSelect={handleSelect}
      />
    </div>
  );
};

export default LevelSelection;
