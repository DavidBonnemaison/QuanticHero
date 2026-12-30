import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { soundManager } from '../audio/SoundManager';
import { getLocalizedElementName } from '../data/elementNamesFr';
import { getLevelMetadata } from '../data/levels';
import { getStrings } from '../i18n/strings';
import { computeObjectivesCount } from '../mechanics/quantumChallenges';
import { resolveAcceleratorElement } from '../roguelite/AcceleratorRunManager';
import {
  getDailyIsotopePreview,
  getPreviousDateKey,
  getTimeUntilNextDailyUtc
} from '../services/DailyIsotopeService';
import { TOTAL_PERIODIC_ELEMENTS } from '../services/MedalService';
import { useGameStore } from '../store';
import { deviceTiltController } from '../tools/DeviceTiltController';
import { hapticFeedback } from '../tools/HapticFeedback';
import formatScore from '../tools/formatScore';
import { MAX_CLASSIC_LEVEL } from '../tools/levelProgression';
import { useReducedMotion } from '../tools/useReducedMotion';
import styles from './Menu.module.css';
import QuantumOrbitalBackground from './QuantumOrbitalBackground';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const TOTAL_CAMPAIGN_STARS = TOTAL_PERIODIC_ELEMENTS * 3;
let hasPlayedMenuIntro = false;

function MiniPeriodicIcon(): React.ReactElement {
  return (
    <svg viewBox="0 0 28 18" className={styles.tileMiniIcon} aria-hidden="true">
      <rect x="1" y="1" width="4" height="4" fill="currentColor" opacity="0.6" />
      <rect x="23" y="1" width="4" height="4" fill="currentColor" opacity="0.6" />
      <rect x="1" y="6" width="4" height="4" fill="currentColor" opacity="0.7" />
      <rect x="6" y="6" width="4" height="4" fill="currentColor" opacity="0.55" />
      <rect x="11" y="6" width="4" height="4" fill="currentColor" opacity="0.7" />
      <rect x="17" y="6" width="4" height="4" fill="currentColor" opacity="0.65" />
      <rect x="23" y="6" width="4" height="4" fill="currentColor" opacity="0.85" />
      <rect x="1" y="11" width="4" height="4" fill="currentColor" opacity="0.85" />
      <rect x="6" y="11" width="4" height="4" fill="currentColor" opacity="0.7" />
      <rect x="11" y="11" width="4" height="4" fill="currentColor" opacity="0.85" />
      <rect x="17" y="11" width="4" height="4" fill="currentColor" opacity="0.75" />
      <rect x="23" y="11" width="4" height="4" fill="currentColor" opacity="0.95" />
    </svg>
  );
}

function MiniOrbitIcon(): React.ReactElement {
  return (
    <svg viewBox="0 0 28 18" className={styles.tileMiniIcon} aria-hidden="true">
      <ellipse
        cx="14"
        cy="9"
        rx="11"
        ry="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.7"
      />
      <ellipse
        cx="14"
        cy="9"
        rx="6"
        ry="7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        opacity="0.5"
      />
      <circle cx="14" cy="9" r="2.6" fill="currentColor" opacity="0.9" />
      <circle cx="24" cy="7.5" r="1.6" fill="#52C4D6" />
    </svg>
  );
}

const DailyCountdownLabel: React.FC<{ locale: 'en' | 'fr' }> = ({ locale }) => {
  const [countdown, setCountdown] = useState(() => getTimeUntilNextDailyUtc());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getTimeUntilNextDailyUtc());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const t = getStrings(locale);
  return (
    <span className={styles.dailyCountdown} data-testid="daily-countdown">
      {t.menu.dailyNextIn(countdown.formatted)}
    </span>
  );
};

export default function Menu(): React.ReactElement {
  const navigate = useNavigate();
  const currentLevel = useGameStore((state) => state.currentLevel);
  const maxLevel = useGameStore((state) => state.maxLevel);
  const scores = useGameStore((state) => state.scores);
  const acceleratorBest = useGameStore((state) => state.acceleratorBest ?? null);
  const dailyHistory = useGameStore((state) => state.dailyHistory ?? {});
  const dailyStreak = useGameStore(
    (state) => state.dailyStreak ?? { current: 0, longest: 0, lastCompletedDate: null }
  );
  const updateCurrentLevel = useGameStore((state) => state.updateCurrentLevel);
  const setSharedLevel = useGameStore((state) => state.setSharedLevel);
  const isMuted = useGameStore((state) => state.isMuted);
  const toggleMute = useGameStore((state) => state.toggleMute);
  const tiltEnabled = useGameStore((state) => state.tiltEnabled ?? true);
  const setTiltEnabled = useGameStore((state) => state.setTiltEnabled);
  const reducedEffects = useReducedMotion();
  const locale = useGameStore((state) => state.locale ?? 'en');
  const toggleLocale = useGameStore((state) => state.toggleLocale);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showAllModes, setShowAllModes] = useState(false);
  const [audioActive, setAudioActive] = useState(() => soundManager.isAudioActive());
  const [showIntro, setShowIntro] = useState(() => !hasPlayedMenuIntro && !reducedEffects);

  const t = getStrings(locale);
  const dailyPreview = getDailyIsotopePreview();
  const todayDailyEntry = dailyHistory[dailyPreview.dateKey];
  const isStreakActive =
    dailyStreak.lastCompletedDate === dailyPreview.dateKey ||
    dailyStreak.lastCompletedDate === getPreviousDateKey(dailyPreview.dateKey);
  const effectiveStreak = isStreakActive ? dailyStreak.current : 0;
  const hasProgress = maxLevel > 1 || Object.keys(scores).length > 0;
  const hasClearedPeriod1 =
    maxLevel > 2 ||
    Boolean(scores[2]?.best && scores[2].best > 0) ||
    Boolean(acceleratorBest) ||
    Object.keys(dailyHistory).length > 0 ||
    effectiveStreak > 0;
  const showSecondaryModes = hasClearedPeriod1 || showAllModes;
  const resumeLevel =
    currentLevel >= 1 && currentLevel <= MAX_CLASSIC_LEVEL
      ? currentLevel
      : Math.min(Math.max(maxLevel, 1), MAX_CLASSIC_LEVEL);
  const resumeMeta = getLevelMetadata(resumeLevel);
  const resumeSymbol = resumeMeta?.symbol ?? '?';
  const tiltPermissionRequired =
    deviceTiltController.requiresPermission() && !deviceTiltController.isPermissionGranted?.();
  const effectiveTiltOn = tiltEnabled && !tiltPermissionRequired;

  const totalStars = useMemo(() => {
    let earned = 0;
    for (let z = 1; z <= TOTAL_PERIODIC_ELEMENTS; z++) {
      earned += computeObjectivesCount(scores[z]);
    }
    return earned;
  }, [scores]);

  const acceleratorSymbol = acceleratorBest
    ? resolveAcceleratorElement(acceleratorBest.maxZ).symbol
    : null;
  const acceleratorRooms = acceleratorBest
    ? (acceleratorBest.bestRooms ?? acceleratorBest.bestScore)
    : 0;

  useEffect(() => {
    if (!showIntro) return;
    hasPlayedMenuIntro = true;
    const timer = window.setTimeout(() => setShowIntro(false), 380);
    return () => window.clearTimeout(timer);
  }, [showIntro]);

  useEffect(() => {
    const unsubAudio = soundManager.onAudioStateChange(setAudioActive);
    const startAmbientOnGesture = () => {
      if (!useGameStore.getState().isMuted) {
        soundManager.startMenuAmbient(resumeLevel);
      }
      window.removeEventListener('pointerdown', startAmbientOnGesture);
      window.removeEventListener('keydown', startAmbientOnGesture);
    };
    window.addEventListener('pointerdown', startAmbientOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', startAmbientOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', startAmbientOnGesture);
      window.removeEventListener('keydown', startAmbientOnGesture);
      unsubAudio();
      soundManager.stopMenuAmbient();
    };
  }, [resumeLevel]);

  useEffect(() => {
    const hasActiveDuelLink =
      window.location.hash.includes('duel=') || window.location.search.includes('duel=');
    if (!hasActiveDuelLink) {
      useGameStore.getState().setActiveDuel(null);
    }
    hapticFeedback.init();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerTapFeedback = (variant: 'press' | 'toggle' | 'back' = 'press') => {
    soundManager.playUiClick(variant);
    hapticFeedback.triggerUiTap();
  };

  const startFreshGame = () => {
    triggerTapFeedback('press');
    soundManager.stopMenuAmbient();
    useGameStore.getState().resetGame();
    updateCurrentLevel(1);
    setShowResetConfirm(false);
    navigate('/game');
  };

  const handleContinue = () => {
    triggerTapFeedback('press');
    soundManager.stopMenuAmbient();
    setSharedLevel(null);
    updateCurrentLevel(resumeLevel);
    navigate('/game');
  };

  const handleDailyIsotope = () => {
    triggerTapFeedback('press');
    soundManager.stopMenuAmbient();
    navigate('/daily');
  };

  const handleAccelerator = () => {
    triggerTapFeedback('press');
    soundManager.stopMenuAmbient();
    navigate('/accelerator');
  };

  const handleNewGameClick = () => {
    triggerTapFeedback('press');
    if (hasProgress) {
      setShowResetConfirm(true);
      return;
    }
    startFreshGame();
  };

  const handleGoToLevels = () => {
    triggerTapFeedback('press');
    soundManager.stopMenuAmbient();
    navigate('/levels');
  };

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    triggerTapFeedback('press');
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const handleToggleSound = () => {
    soundManager.init();
    soundManager.ensureContext();
    const willBeMuted = !isMuted;
    toggleMute();
    hapticFeedback.triggerUiTap();
    if (willBeMuted) {
      soundManager.stopMenuAmbient();
    } else {
      soundManager.playUiClick('toggle');
      soundManager.startMenuAmbient(resumeLevel);
    }
  };

  const handleToggleLocale = () => {
    triggerTapFeedback('toggle');
    toggleLocale();
  };

  const handleToggleTilt = () => {
    triggerTapFeedback('toggle');
    const nextEnabled = !effectiveTiltOn;
    if (nextEnabled) {
      void deviceTiltController.requestPermissionIfNeeded().then((granted) => {
        const finalEnabled = granted || !deviceTiltController.requiresPermission();
        setTiltEnabled(finalEnabled);
        deviceTiltController.setEnabled(finalEnabled);
      });
    } else {
      setTiltEnabled(false);
      deviceTiltController.setEnabled(false);
    }
  };

  return (
    <div
      className={`${styles.menuWrapper} ${reducedEffects ? styles.reducedMotion : ''}`}
      data-testid="menu-root"
      onPointerDown={showIntro ? () => setShowIntro(false) : undefined}
    >
      <div className={`${styles.maquetteFrame} ${showIntro ? styles.boardIntro : ''}`}>
        <QuantumOrbitalBackground />

        {/* Clean Top Bar: SND (+ 3-bar engraved equalizer), TILT, and EN/FR */}
        <header className={styles.topControls} data-testid="menu-top-bar">
          <button
            type="button"
            className={styles.topSwitch}
            onClick={handleToggleSound}
            aria-label={isMuted ? t.menu.unmuteSound : t.menu.muteSound}
            title={isMuted ? t.menu.unmuteSound : t.menu.muteSound}
          >
            <span
              className={`${styles.equalizer} ${!audioActive || isMuted || reducedEffects ? styles.eqPaused : ''}`}
              aria-hidden="true"
            >
              <span className={styles.eqBar} />
              <span className={styles.eqBar} />
              <span className={styles.eqBar} />
            </span>
            <span>{isMuted ? t.menu.soundOff : t.menu.soundOn}</span>
          </button>
          <button
            type="button"
            className={styles.topSwitch}
            onClick={handleToggleTilt}
            aria-label={t.hud.tiltToggleLabel}
            title={t.hud.tiltToggleLabel}
            data-testid="tilt-toggle"
            aria-pressed={effectiveTiltOn}
          >
            <span>{effectiveTiltOn ? t.hud.tiltOn : t.hud.tiltOff}</span>
          </button>
          <button
            type="button"
            className={styles.topSwitch}
            onClick={handleToggleLocale}
            aria-label={t.menu.switchLanguageLabel}
            title={t.menu.switchLanguageLabel}
            data-testid="locale-toggle"
          >
            <span className={locale === 'en' ? styles.langActive : styles.langInactive}>EN</span>
            <span className={styles.langDivider}>/</span>
            <span className={locale === 'fr' ? styles.langActive : styles.langInactive}>FR</span>
          </button>
        </header>

        <div className={styles.menuContent}>
          <div className={styles.titleBlock}>
            <h1 className={styles.title}>{t.menu.title}</h1>
          </div>

          {/* 3-Pillar Vertical Stack + 50/50 Bottom Row (V1.3b + Adjustment #1) */}
          <div className={styles.pillarsStack} data-testid="menu-pillars">
            {/* 1. Campaign Primary CTA */}
            <button
              type="button"
              className={`${styles.pillarCard} ${styles.campaignPillar}`}
              onClick={hasProgress ? handleContinue : handleNewGameClick}
              data-testid="campaign-pillar-button"
              style={{ animationDelay: '0ms' }}
            >
              <div className={styles.pillarTopRow}>
                <span className={styles.pillarEyebrow}>{t.menu.campaignLabel}</span>
                <span className={styles.starsBadge} data-testid="campaign-stars-counter">
                  {t.menu.starsCounter(totalStars, TOTAL_CAMPAIGN_STARS)}
                </span>
              </div>
              <div className={styles.pillarMainLabel}>
                {hasProgress ? t.menu.continueCampaign(resumeLevel, resumeSymbol) : t.menu.newGame}
              </div>
            </button>

            {/* 2. Progressive Disclosure: Secondary modes (revealed after Z=2 or in 1 tap) */}
            {showSecondaryModes && (
              <>
                <button
                  type="button"
                  className={`${styles.pillarCard} ${styles.acceleratorPillar}`}
                  onClick={handleAccelerator}
                  data-testid="accelerator-pillar-button"
                  style={{ animationDelay: '45ms' }}
                >
                  <div className={styles.pillarTopRow}>
                    <span className={styles.acceleratorTitle}>{t.menu.acceleratorPillarTitle}</span>
                    <span className={styles.acceleratorArrow} aria-hidden="true">
                      ▸
                    </span>
                  </div>
                  <div className={styles.acceleratorMeta} data-testid="accelerator-best-badge">
                    {acceleratorBest && acceleratorSymbol
                      ? t.menu.acceleratorBestCompact(
                          acceleratorBest.maxZ,
                          acceleratorSymbol,
                          acceleratorRooms
                        )
                      : t.menu.acceleratorNoRecord}
                  </div>
                </button>

                <button
                  type="button"
                  className={`${styles.pillarCard} ${styles.dailyCard}`}
                  onClick={handleDailyIsotope}
                  data-testid="daily-isotope-card"
                  style={{ animationDelay: '90ms' }}
                >
                  <span className={styles.dailyAccentBar} aria-hidden="true" />
                  <div className={styles.dailyCardInner}>
                    <div className={styles.dailyCardHeader}>
                      <span className={styles.dailyCardTitle}>
                        {t.menu.dailyIsotopeTitle(
                          dailyPreview.symbol,
                          getLocalizedElementName(dailyPreview.z, dailyPreview.atom, locale)
                        )}
                      </span>
                      {effectiveStreak > 0 && (
                        <span className={styles.dailyStreakBadge} data-testid="daily-streak-badge">
                          {t.menu.dailyStreak(effectiveStreak)}
                        </span>
                      )}
                    </div>
                    <div className={styles.dailyCardMeta}>
                      {todayDailyEntry ? (
                        <span
                          className={styles.dailyCompletedBadge}
                          data-testid="daily-completed-status"
                        >
                          {t.menu.dailyCompleted} ·{' '}
                          {t.menu.dailyBestTime(formatScore(todayDailyEntry.bestMs))}
                        </span>
                      ) : (
                        <span className={styles.dailyDifficultyTag}>
                          #{dailyPreview.z} · {t.menu.dailyDifficulty(dailyPreview.difficulty)}
                        </span>
                      )}
                      <DailyCountdownLabel locale={locale} />
                    </div>
                  </div>
                </button>
              </>
            )}

            {/* 3. Bottom Row: Periodic Table (+ Chrono & Anomalies when unlocked/expanded) */}
            <div
              className={styles.secondaryBar}
              data-testid="menu-secondary-bar"
              style={{
                animationDelay: '135ms',
                gridTemplateColumns: showSecondaryModes ? '1fr 1fr' : '1fr'
              }}
            >
              <button
                type="button"
                className={styles.secondaryBarButton}
                onClick={handleGoToLevels}
                data-testid="periodic-table-button"
              >
                <div className={styles.secondaryTopRow}>
                  <span className={styles.secondaryTitle}>{t.menu.periodicTable}</span>
                  <MiniPeriodicIcon />
                </div>
                <span className={styles.secondarySub}>
                  {locale === 'fr' ? '118 ÉLÉMENTS' : '118 ELEMENTS'}
                </span>
              </button>
              {showSecondaryModes && (
                <button
                  type="button"
                  className={styles.secondaryBarButton}
                  onClick={() => {
                    triggerTapFeedback('press');
                    soundManager.stopMenuAmbient();
                    navigate('/accelerator');
                  }}
                  data-testid="quantum-modes-button"
                >
                  <div className={styles.secondaryTopRow}>
                    <span className={styles.secondaryTitle}>
                      {locale === 'fr' ? 'CHRONO & ANOMALIES' : 'CHRONO & ANOMALIES'}
                    </span>
                    <MiniOrbitIcon />
                  </div>
                  <span className={styles.secondarySub}>
                    {locale === 'fr' ? 'ACCÉLÉRATEUR' : 'ACCELERATOR'}
                  </span>
                </button>
              )}
            </div>

            {!showSecondaryModes && (
              <button
                type="button"
                className={styles.disclosureButton}
                data-testid="toggle-all-modes"
                onClick={() => {
                  triggerTapFeedback('toggle');
                  setShowAllModes(true);
                }}
              >
                {locale === 'fr' ? 'Explorer tous les modes ▾' : 'Explore all modes ▾'}
              </button>
            )}
          </div>

          {/* Conditional Footer Actions */}
          <div className={styles.footerActions}>
            {hasProgress && (
              <button
                type="button"
                className={styles.footerActionButton}
                onClick={handleNewGameClick}
              >
                {t.menu.newGame}
              </button>
            )}
            {installPrompt && (
              <button
                type="button"
                className={styles.footerActionButton}
                onClick={handleInstallClick}
              >
                {t.menu.installApp}
              </button>
            )}
          </div>
        </div>
      </div>

      {showResetConfirm && (
        <div className={styles.modalBackdrop} role="presentation">
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-confirm-title"
          >
            <h2 id="reset-confirm-title" className={styles.modalTitle}>
              {t.menu.confirmResetTitle}
            </h2>
            <p className={styles.modalMessage}>{t.menu.confirmResetMessage}</p>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancelButton}
                onClick={() => setShowResetConfirm(false)}
              >
                {t.menu.cancel}
              </button>
              <button type="button" className={styles.modalConfirmButton} onClick={startFreshGame}>
                {t.menu.confirmResetAction}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
