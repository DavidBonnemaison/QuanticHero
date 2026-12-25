import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { soundManager } from '../audio/SoundManager';
import { getCachedLevel, getLevelMetadata, loadLevel } from '../data/levels';
import { getCalibratedSpectralLines, getElementSpectroscopy } from '../data/spectroscopy';
import { getStrings } from '../i18n/strings';
import { getQuantumChallengeLabel } from '../mechanics/quantumChallenges';
import { getMedalDisplayInfo } from '../services/MedalService';
import { shareReplayCard } from '../services/ReplayCardGenerator';
import { useGameStore } from '../store';
import { decompressTrajectory } from '../tools/GhostRecorder';
import { hapticFeedback } from '../tools/HapticFeedback';
import formatScore from '../tools/formatScore';
import {
  DEFAULT_CHALLENGER_NAME,
  buildDuelFromLastRun,
  encodeDuelToUrl,
  formatDuelSeconds
} from '../tools/levelCodec';
import { getNextLevelId } from '../tools/levelProgression';
import type { DuelChallenge, LevelData, ScoreItem } from '../types';
import styles from './LevelFinished.module.css';
import ShareModal from './ShareModal';

function TrajectoryPreview({
  level,
  ghostTrajectory,
  reducedEffects,
  caption
}: {
  level: LevelData | null | undefined;
  ghostTrajectory?: string;
  reducedEffects: boolean;
  caption: string;
}): React.ReactElement {
  const { pathD, startPt, endPt, rects } = useMemo(() => {
    const w = Math.max(1, level?.width || 800);
    const h = Math.max(1, level?.height || 600);
    const viewW = 320;
    const viewH = 128;
    const pad = 12;
    const scale = Math.min((viewW - pad * 2) / w, (viewH - pad * 2) / h);
    const ox = (viewW - w * scale) / 2;
    const oy = (viewH - h * scale) / 2;
    const mx = (wx: number) => ox + wx * scale;
    const my = (wy: number) => oy + wy * scale;

    const platRects = (level?.platforms ?? []).map((p, idx) => ({
      key: idx,
      x: mx(p.x),
      y: my(p.y),
      width: Math.max(4, p.width * scale),
      height: Math.max(2.5, p.height * scale),
      phase: p.phase
    }));

    let frames: Array<{ x: number; y: number }> = [];
    if (ghostTrajectory && ghostTrajectory.trim().length > 0) {
      try {
        frames = decompressTrajectory(ghostTrajectory);
      } catch {
        frames = [];
      }
    }

    const d =
      frames.length >= 2
        ? frames
            .map((f, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(f.x).toFixed(1)} ${my(f.y).toFixed(1)}`)
            .join(' ')
        : '';

    const sPt = level?.player?.position
      ? { x: mx(level.player.position.x), y: my(level.player.position.y) }
      : null;
    const ePt = level?.door ? { x: mx(level.door.x - 48), y: my(level.door.y - 64) } : null;
    return { pathD: d, startPt: sPt, endPt: ePt, rects: platRects };
  }, [level, ghostTrajectory]);

  return (
    <div className={styles.trajectoryTray} aria-label="Run trajectory preview">
      <svg viewBox="0 0 320 128" className={styles.trajectorySvg} aria-hidden="true">
        <circle cx="160" cy="64" r="46" fill="none" stroke="rgba(38,42,54,0.08)" strokeWidth="1" />
        <circle cx="160" cy="64" r="76" fill="none" stroke="rgba(38,42,54,0.06)" strokeWidth="1" />
        {rects.map((r) => (
          <rect
            key={r.key}
            x={r.x}
            y={r.y}
            width={r.width}
            height={r.height}
            rx="1"
            fill={r.phase === 'cyan' ? '#52C4D6' : r.phase === 'magenta' ? '#9A3D94' : '#F6F3EC'}
            stroke="rgba(38,42,54,0.22)"
            strokeWidth="0.7"
          />
        ))}
        {pathD && (
          <>
            <path
              d={pathD}
              fill="none"
              stroke="#2F3A4D"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={reducedEffects ? '' : styles.trajectoryDraw}
            />
            <path
              d={pathD}
              fill="none"
              stroke="#D9A13B"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={reducedEffects ? '' : styles.trajectoryDraw}
            />
          </>
        )}
        {startPt && <circle cx={startPt.x} cy={startPt.y} r="3.5" fill="#52C4D6" />}
        {endPt && (
          <>
            <circle
              cx={endPt.x}
              cy={endPt.y}
              r="7"
              fill="none"
              stroke="#2F3A4D"
              strokeWidth="1.8"
            />
            <circle
              cx={endPt.x}
              cy={endPt.y}
              r="3.8"
              fill="none"
              stroke="#52C4D6"
              strokeWidth="1.4"
            />
          </>
        )}
      </svg>
      <div className={styles.trajectoryCaption}>{caption}</div>
    </div>
  );
}

export default function LevelFinished(): React.ReactElement {
  const navigate = useNavigate();
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [isSharingCard, setIsSharingCard] = useState(false);
  const [duelShareState, setDuelShareState] = useState<{
    duel: DuelChallenge;
    isRevenge: boolean;
  } | null>(null);
  const [loadedShareLevel, setLoadedShareLevel] = useState<LevelData | null>(null);

  const currentLevel = useGameStore((state) => state.currentLevel);
  const scores = useGameStore((state) => state.scores);
  const dailyHistory = useGameStore((state) => state.dailyHistory ?? {});
  const updateCurrentLevel = useGameStore((state) => state.updateCurrentLevel);
  const sharedLevel = useGameStore((state) => state.sharedLevel);
  const setSharedLevel = useGameStore((state) => state.setSharedLevel);
  const activeDuel = useGameStore((state) => state.activeDuel);
  const setActiveDuel = useGameStore((state) => state.setActiveDuel);
  const lastRun = useGameStore((state) => state.lastRun);
  const locale = useGameStore((state) => state.locale ?? 'en');
  const reducedEffects = useGameStore((state) => state.reducedEffects);
  const t = getStrings(locale);

  const isShared = Boolean(sharedLevel);
  const dailyMatch = sharedLevel ? /^daily:(\d{4}-\d{2}-\d{2})$/.exec(sharedLevel.id) : null;
  const dailyDateKey = dailyMatch ? dailyMatch[1] : null;
  const dailyEntry = dailyDateKey ? dailyHistory[dailyDateKey] : undefined;

  const levelIndex = isShared ? 0 : currentLevel === 115 ? 109 : Math.max(1, currentLevel - 1);
  const nextLevelId = isShared ? null : getNextLevelId(levelIndex);
  const currentLevelScore: ScoreItem = dailyDateKey
    ? {
        best: dailyEntry?.bestMs ?? (lastRun?.kind === 'daily' ? lastRun.elapsedMs : 0),
        last:
          lastRun?.kind === 'daily' && lastRun.dateKey === dailyDateKey
            ? lastRun.elapsedMs
            : (lastRun?.elapsedMs ?? dailyEntry?.bestMs ?? 0),
        medal: dailyEntry?.medal,
        lastJumps:
          lastRun?.kind === 'daily' && lastRun.dateKey === dailyDateKey
            ? lastRun.jumps
            : dailyEntry?.bestJumps,
        ghostTrajectory:
          (lastRun?.kind === 'daily' && lastRun.dateKey === dailyDateKey
            ? lastRun.ghostTrajectory
            : undefined) || dailyEntry?.ghostTrajectory
      }
    : scores[levelIndex] || { best: 0, last: 0 };
  const { last, best, medal, lastJumps, coherentRun, bestStyleScore, lastStyleScore } =
    currentLevelScore;
  const medalInfo = getMedalDisplayInfo(medal ?? (best > 0 ? 'bronze' : 'none'), locale);
  const displayStyleScore = lastStyleScore ?? bestStyleScore;
  const isNewPB = best === last && best > 0;
  const isGoldMedal = medal === 'gold';
  const showCelebration = (isNewPB || isGoldMedal) && !reducedEffects;
  const shardColors = ['#2F3A4D', '#D9A13B', '#52C4D6'];

  const duelElapsedMs = lastRun?.elapsedMs ?? last;
  const duelDeltaMs = activeDuel ? duelElapsedMs - activeDuel.challengerTimeMs : 0;
  const isDuelVictory = activeDuel ? duelElapsedMs < activeDuel.challengerTimeMs : false;
  const duelDeltaStr = activeDuel
    ? `${duelDeltaMs < 0 ? '-' : '+'}${(Math.abs(duelDeltaMs) / 1000).toFixed(2)}s`
    : '';

  useEffect(() => {
    if (!isShared && levelIndex >= 1) {
      const cached = getCachedLevel(levelIndex);
      if (cached) {
        setLoadedShareLevel(cached);
      } else {
        void loadLevel(levelIndex).then((data) => {
          if (data) setLoadedShareLevel(data);
        });
      }
    }
  }, [isShared, levelIndex]);

  const currentLevelData =
    isShared && sharedLevel
      ? {
          id: sharedLevel.symbol || '★',
          hue: sharedLevel.hue || '#2F3A4D',
          antiHue: sharedLevel.antiHue || '#F6F3EC',
          symbol: sharedLevel.symbol || '?',
          atom: sharedLevel.atom || t.levelFinished.customLevelFallback
        }
      : getLevelMetadata(levelIndex) || {
          id: String(levelIndex),
          hue: '#2F3A4D',
          antiHue: '#F6F3EC',
          symbol: '?',
          atom: t.levelFinished.unknownFallback
        };

  const { id, hue, antiHue, symbol, atom } = currentLevelData;
  const specZ = Math.max(
    1,
    Math.min(118, getElementSpectroscopy(symbol || levelIndex || 1).z || levelIndex || 1)
  );
  const calibratedLines = useMemo(() => getCalibratedSpectralLines(specZ), [specZ]);

  const resolvedLevelForObjectives = isShared
    ? sharedLevel
    : loadedShareLevel || getCachedLevel(levelIndex);
  const challengeSpec = resolvedLevelForObjectives?.quantumChallenge;
  const parTimeFormatted =
    typeof resolvedLevelForObjectives?.parTimeMs === 'number' &&
    resolvedLevelForObjectives.parTimeMs > 0
      ? formatScore(resolvedLevelForObjectives.parTimeMs)
      : undefined;
  const isClearObjectiveDone = best > 0 || last > 0;
  const isGoldObjectiveDone = medal === 'gold';
  const isChallengeObjectiveDone = Boolean(currentLevelScore.challengeCleared);
  const totalObjectives = challengeSpec ? 3 : 2;
  const completedObjectives =
    (isClearObjectiveDone ? 1 : 0) +
    (isGoldObjectiveDone ? 1 : 0) +
    (challengeSpec && isChallengeObjectiveDone ? 1 : 0);
  const starCount = medal === 'gold' ? 3 : medal === 'silver' ? 2 : isClearObjectiveDone ? 1 : 0;

  const buildCurrentDuelChallenge = (): DuelChallenge => {
    if (lastRun) {
      return buildDuelFromLastRun(lastRun, DEFAULT_CHALLENGER_NAME);
    }
    const dailyM = sharedLevel ? /^daily:(\d{4}-\d{2}-\d{2})$/.exec(sharedLevel.id) : null;
    if (dailyM) {
      return buildDuelFromLastRun(
        {
          kind: 'daily',
          dateKey: dailyM[1],
          elapsedMs: last || best,
          jumps: lastJumps ?? 0,
          ghostTrajectory: currentLevelScore.ghostTrajectory ?? ''
        },
        DEFAULT_CHALLENGER_NAME
      );
    }
    if (isShared && sharedLevel) {
      return buildDuelFromLastRun(
        {
          kind: 'custom',
          level: sharedLevel,
          elapsedMs: last || best,
          jumps: lastJumps ?? 0,
          ghostTrajectory: currentLevelScore.ghostTrajectory ?? ''
        },
        DEFAULT_CHALLENGER_NAME
      );
    }
    return buildDuelFromLastRun(
      {
        kind: 'campaign',
        levelId: levelIndex,
        elapsedMs: last || best,
        jumps: lastJumps ?? 0,
        ghostTrajectory: currentLevelScore.ghostTrajectory ?? ''
      },
      DEFAULT_CHALLENGER_NAME
    );
  };

  useEffect(() => {
    if (medal === 'none') return;
    const timer = window.setTimeout(() => {
      hapticFeedback.triggerMedalStamp();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [medal]);

  const handleOpenDuelShare = (isRevenge: boolean) => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    setDuelShareState({
      duel: buildCurrentDuelChallenge(),
      isRevenge
    });
  };

  const handleNextLevel = () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    setActiveDuel(null);
    if (nextLevelId === null) {
      navigate('/levels');
      return;
    }
    updateCurrentLevel(nextLevelId);
    const nextLevelData = getLevelMetadata(nextLevelId);
    if (!nextLevelData) {
      navigate('/levels');
      return;
    }
    if (nextLevelData.explanations && nextLevelData.explanations.length > 0) {
      navigate('/explanation');
    } else {
      navigate('/game');
    }
  };

  const handleRetry = () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    if (!isShared) {
      updateCurrentLevel(levelIndex);
    }
    navigate('/game');
  };

  const handleGoToMenu = () => {
    soundManager.playUiClick('back');
    hapticFeedback.triggerUiTap();
    setActiveDuel(null);
    if (isShared) {
      setSharedLevel(null);
    }
    navigate('/');
  };

  const resolveCardLevel = async (): Promise<LevelData> => {
    if (isShared && sharedLevel) {
      return sharedLevel;
    }
    const direct = loadedShareLevel || getCachedLevel(levelIndex);
    if (direct) {
      return direct;
    }
    if (levelIndex >= 1) {
      const fetched = await loadLevel(levelIndex);
      if (fetched) return fetched;
    }
    return {
      id: String(id),
      hue,
      antiHue,
      symbol,
      atom,
      width: 800,
      height: 600,
      player: { position: { x: 100, y: 100 } },
      door: { x: 700, y: 500 },
      platforms: [],
      particles: [],
      spikes: []
    };
  };

  const handleShareCard = async () => {
    if (isSharingCard) return;
    setIsSharingCard(true);
    try {
      const cardLevel = await resolveCardLevel();
      const isDaily =
        lastRun?.kind === 'daily' ||
        Boolean(sharedLevel && /^daily:\d{4}-\d{2}-\d{2}$/.test(sharedLevel.id));
      const badge =
        activeDuel && isDuelVictory ? 'DUEL VICTORY' : isDaily ? 'DAILY ISOTOPE' : undefined;
      const duelChallenge = buildCurrentDuelChallenge();
      const shareUrl = encodeDuelToUrl(duelChallenge);
      const outcome = await shareReplayCard(
        {
          level: cardLevel,
          timeMs: lastRun?.elapsedMs ?? (last || best),
          jumps: lastRun?.jumps ?? lastJumps ?? 0,
          medal: medal ?? (best > 0 ? 'bronze' : 'none'),
          coherenceTier: coherentRun ? 'HYPER' : undefined,
          ghostTrajectory: lastRun?.ghostTrajectory || currentLevelScore.ghostTrajectory,
          badge,
          shareUrl,
          locale
        },
        { shareUrl }
      );
      setSaveMessage(
        outcome === 'shared'
          ? t.levelFinished.cardSharedToast
          : shareUrl
            ? t.levelFinished.cardDownloadedWithLinkToast
            : t.levelFinished.cardDownloadedToast
      );
      setTimeout(() => setSaveMessage(null), 3500);
    } catch {
      setSaveMessage(t.levelFinished.cardErrorToast);
      setTimeout(() => setSaveMessage(null), 3500);
    } finally {
      setIsSharingCard(false);
    }
  };

  return (
    <div className={styles.container}>
      {showCelebration && (
        <>
          <div
            data-testid="celebration-flash"
            className={styles.celebrationFlash}
            aria-hidden="true"
          />
          <div
            data-testid="spectral-particles"
            className={styles.spectralParticles}
            aria-hidden="true"
          >
            {Array.from({ length: 8 }, (_, idx) => {
              const angle = (Math.PI * 2 * idx) / 8;
              const radius = 105 + (idx % 2) * 38;
              const dx = `${Math.round(Math.cos(angle) * radius)}px`;
              const dy = `${Math.round(Math.sin(angle) * radius)}px`;
              const color = shardColors[idx % shardColors.length];
              return (
                <span
                  key={idx}
                  className={styles.spectralParticle}
                  style={
                    {
                      backgroundColor: color,
                      '--dx': dx,
                      '--dy': dy,
                      animationDelay: `${(idx % 4) * 40}ms`
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>
        </>
      )}

      <div className={styles.specimenPlate}>
        <div className={styles.plateEyebrow}>{t.levelFinished.plateEyebrow}</div>

        {activeDuel && (
          <div
            data-testid="duel-verdict"
            className={`${styles.duelVerdict} ${isDuelVictory ? styles.duelVictory : styles.duelDefeat}`}
          >
            <div className={styles.duelVerdictTitle}>
              {isDuelVictory ? t.duel.victoryBadge(duelDeltaStr) : t.duel.defeatBadge(duelDeltaStr)}
            </div>
            <div className={styles.duelVerdictSubtitle}>
              {isDuelVictory
                ? t.duel.youBeat(activeDuel.challengerName, duelDeltaStr)
                : t.duel.rivalTime(
                    activeDuel.challengerName,
                    formatDuelSeconds(activeDuel.challengerTimeMs)
                  )}
            </div>
          </div>
        )}

        {isShared && !activeDuel && (
          <div className={styles.customBadge}>
            {t.levelFinished.speedrunChallenge(
              atom,
              sharedLevel?.authorTime ? formatScore(sharedLevel.authorTime) : undefined
            )}
          </div>
        )}

        {/* V1.4b Raised Element Plaque */}
        <div className={styles.molecule}>
          <span className={styles.atomicId}>{id}</span>
          <div className={styles.elementInfo}>
            <span className={styles.elementSymbol}>{symbol}</span>
            <h1 className={styles.done}>{atom}</h1>
          </div>
        </div>

        {/* Calibrated Emission Spectrum Bar */}
        <div className={styles.spectrumRuler} aria-hidden="true">
          {calibratedLines.map((line) => (
            <span
              key={line.nm}
              className={styles.spectrumLine}
              style={{
                left: `${line.position * 100}%`,
                backgroundColor: line.color
              }}
            />
          ))}
        </div>

        {/* Recessed Trajectory Tray */}
        <TrajectoryPreview
          level={resolvedLevelForObjectives}
          ghostTrajectory={lastRun?.ghostTrajectory || currentLevelScore.ghostTrajectory}
          reducedEffects={reducedEffects}
          caption={t.levelFinished.trajectoryCaption}
        />

        {/* Telemetry & Brass Stars */}
        <div className={styles.scoresWrapper}>
          <div className={styles.scoreBox}>
            <span className={styles.scoreType}>{t.levelFinished.lastGame}</span>
            <span className={styles.scoreValue}>{formatScore(last)}</span>
            {best === last && best > 0 && (
              <div className={styles.bestBadge}>{t.levelFinished.newRecord}</div>
            )}
          </div>
          <div className={styles.starsCol} aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < starCount ? styles.starLit : styles.starDim}>
                ★
              </span>
            ))}
          </div>
          <div className={styles.scoreBox}>
            <span className={styles.scoreType}>{t.levelFinished.allTimeBest}</span>
            <span className={styles.scoreValue}>{formatScore(best)}</span>
          </div>
        </div>

        {medalInfo.medal !== 'none' && (
          <div className={styles.medalLine}>
            {medalInfo.symbol} {medalInfo.label}
            {lastJumps !== undefined ? ` • ${t.levelFinished.jumpsCount(lastJumps)}` : ''}
          </div>
        )}

        {coherentRun && (
          <div data-testid="coherent-run-badge" className={styles.coherentBadge}>
            {t.levelFinished.coherentRunBadge}
            {displayStyleScore !== undefined && displayStyleScore > 0
              ? ` • FLOW ${displayStyleScore}`
              : ''}
          </div>
        )}

        <div className={styles.objectivesCard} data-testid="objectives-panel">
          <div className={styles.objectivesHeader}>
            <span className={styles.objectivesTitle}>{t.levelFinished.objectivesTitle}</span>
            <span className={styles.objectivesCounter} data-testid="objectives-counter">
              {t.levelFinished.objectivesProgress(completedObjectives, totalObjectives)}
            </span>
          </div>
          <ul className={styles.objectivesList}>
            <li
              data-testid="objective-clear"
              data-achieved={isClearObjectiveDone ? 'true' : 'false'}
              className={`${styles.objectiveRow} ${isClearObjectiveDone ? styles.objectiveDone : ''}`}
            >
              <span className={styles.objectiveCheck} aria-hidden="true">
                {isClearObjectiveDone ? '✓' : '○'}
              </span>
              <span className={styles.objectiveGlyphClear} aria-hidden="true">
                ●
              </span>
              <span className={styles.objectiveText}>{t.levelFinished.objectiveClear}</span>
            </li>

            <li
              data-testid="objective-gold"
              data-achieved={isGoldObjectiveDone ? 'true' : 'false'}
              className={`${styles.objectiveRow} ${isGoldObjectiveDone ? styles.objectiveDoneGold : ''}`}
            >
              <span className={styles.objectiveCheck} aria-hidden="true">
                {isGoldObjectiveDone ? '✓' : '○'}
              </span>
              <span className={styles.objectiveGlyphGold} aria-hidden="true">
                ★
              </span>
              <span className={styles.objectiveText}>
                {t.levelFinished.objectiveGold(parTimeFormatted)}
              </span>
            </li>

            {challengeSpec && (
              <li
                data-testid="objective-challenge"
                data-achieved={isChallengeObjectiveDone ? 'true' : 'false'}
                className={`${styles.objectiveRow} ${
                  isChallengeObjectiveDone ? styles.objectiveDoneChallenge : ''
                }`}
              >
                <span className={styles.objectiveCheck} aria-hidden="true">
                  {isChallengeObjectiveDone ? '✓' : '○'}
                </span>
                <span className={styles.objectiveGlyphChallenge} aria-hidden="true">
                  ◆
                </span>
                <span className={styles.objectiveText}>
                  <strong className={styles.objectivePrefix}>
                    {t.levelFinished.objectiveChallengePrefix}
                  </strong>{' '}
                  {getQuantumChallengeLabel(challengeSpec, locale)}
                </span>
              </li>
            )}
          </ul>
        </div>

        <div className={styles.duelCtaRow}>
          {activeDuel && isDuelVictory ? (
            <button
              type="button"
              className={styles.buttonRevenge}
              onClick={() => handleOpenDuelShare(true)}
            >
              ⚔ {t.duel.sendRevengeLink}
            </button>
          ) : (
            <button
              type="button"
              className={styles.buttonChallenge}
              onClick={() => handleOpenDuelShare(false)}
            >
              ⚔ {t.duel.challengeFriend}
            </button>
          )}
          <button
            type="button"
            className={styles.buttonShareCard}
            onClick={() => {
              void handleShareCard();
            }}
            disabled={isSharingCard}
          >
            ↓ {t.levelFinished.shareCard}
          </button>
        </div>

        <div className={styles.primaryActionsRow}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonPrimarySecondary} ${styles.buttonRetry}`}
            onClick={handleRetry}
          >
            {activeDuel ? `${t.duel.rematch} ↻` : `${t.levelFinished.retry} ↻`}
          </button>
          {isShared ? (
            <button
              type="button"
              className={`${styles.button} ${styles.buttonPrimaryMain} ${styles.buttonNext}`}
              onClick={() => {
                setActiveDuel(null);
                setSharedLevel(null);
                navigate('/levels');
              }}
            >
              {t.levelFinished.levels} ▸
            </button>
          ) : (
            <button
              type="button"
              className={`${styles.button} ${styles.buttonPrimaryMain} ${styles.buttonNext}`}
              onClick={handleNextLevel}
            >
              {t.levelFinished.next} ▸
            </button>
          )}
        </div>

        <div className={styles.buttonContainer}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonMenu}`}
            onClick={handleGoToMenu}
          >
            {t.levelFinished.menu}
          </button>
        </div>
      </div>

      {saveMessage && <div className={styles.saveToast}>{saveMessage}</div>}

      {duelShareState && (
        <ShareModal
          isOpen={true}
          onClose={() => setDuelShareState(null)}
          duel={duelShareState.duel}
          isRevenge={duelShareState.isRevenge}
        />
      )}
    </div>
  );
}
