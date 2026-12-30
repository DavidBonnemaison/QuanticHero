import type React from 'react';
import { useEffect } from 'react';
import { QUANTUM_ACTION_GLYPHS } from '../mechanics/contextualQuantumAction';
import { useHudStore } from '../store/hudBridge';
import styles from './GameHudOverlay.module.css';

export const GameHudOverlay: React.FC = () => {
  const active = useHudStore((s) => s.active);
  const hideTopBar = useHudStore((s) => s.hideTopBar);
  const levelIdentifier = useHudStore((s) => s.levelIdentifier);
  const timerText = useHudStore((s) => s.timerText);
  const timerDilated = useHudStore((s) => s.timerDilated);
  const objectives = useHudStore((s) => s.objectives);
  const spectralLines = useHudStore((s) => s.spectralLines);
  const pureSpectrum = useHudStore((s) => s.pureSpectrum);
  const coherencePct = useHudStore((s) => s.coherencePct);
  const coherenceTier = useHudStore((s) => s.coherenceTier);
  const contextualAction = useHudStore((s) => s.contextualAction);
  const secondaryAction = useHudStore((s) => s.secondaryAction);
  const timeLoopStatus = useHudStore((s) => s.timeLoopStatus);
  const phaseLabel = useHudStore((s) => s.phaseLabel);
  const duelBadge = useHudStore((s) => s.duelBadge);
  const clones = useHudStore((s) => s.clones);
  const isPaused = useHudStore((s) => s.isPaused);
  const victory = useHudStore((s) => s.victory);
  const toast = useHudStore((s) => s.toast);
  const checkpointSplit = useHudStore((s) => s.checkpointSplit);
  const clearCheckpointSplit = useHudStore((s) => s.clearCheckpointSplit);
  const levelBanner = useHudStore((s) => s.levelBanner);
  const callbacks = useHudStore((s) => s.callbacks);
  const clearToast = useHudStore((s) => s.clearToast);
  const clearLevelBanner = useHudStore((s) => s.clearLevelBanner);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => clearToast(toast.id), 2200);
    return () => window.clearTimeout(t);
  }, [toast, clearToast]);

  useEffect(() => {
    if (!checkpointSplit) return;
    const t = window.setTimeout(() => clearCheckpointSplit(checkpointSplit.id), 2200);
    return () => window.clearTimeout(t);
  }, [checkpointSplit, clearCheckpointSplit]);

  useEffect(() => {
    if (!levelBanner) return;
    const t = window.setTimeout(() => clearLevelBanner(levelBanner.id), 1900);
    return () => window.clearTimeout(t);
  }, [levelBanner, clearLevelBanner]);

  if (!active || victory) return null;

  const showPrimaryAction = contextualAction !== 'none';
  const showSecondaryAction = secondaryAction !== null && secondaryAction !== 'none';

  return (
    <div className={styles.overlayRoot} data-testid="game-hud-overlay">
      <div>
        {!hideTopBar && (
          <div className={styles.topBar}>
            <div className={styles.elementPill}>
              <span className={styles.eyebrow}>ELEMENT</span>
              <span className={styles.elementId}>{levelIdentifier}</span>
            </div>
            <div className={styles.centerCol}>
              <div className={styles.centerTopRow}>
                <span
                  className={`${styles.timer} ${timerDilated ? styles.timerDilated : ''}`}
                  data-testid="hud-timer"
                >
                  {timerText}
                </span>
                <div className={styles.objectives}>
                  <span className={styles.objChip} style={{ color: objectives.clear.color }}>
                    {objectives.clear.label}
                  </span>
                  <span className={styles.objChip} style={{ color: objectives.gold.color }}>
                    {objectives.gold.label}
                  </span>
                  <span className={styles.objChip} style={{ color: objectives.challenge.color }}>
                    {objectives.challenge.label}
                  </span>
                </div>
              </div>
              <div
                className={`${styles.spectralTrack} ${pureSpectrum ? styles.spectralTrackPure : ''}`}
                aria-hidden="true"
                data-testid="hud-spectral-track"
              >
                {spectralLines.map((line, idx) => (
                  <span
                    key={`${line.position}-${idx}`}
                    className={`${styles.spectralLine} ${line.lit ? styles.spectralLineLit : ''}`}
                    style={{
                      left: `${Math.max(2, Math.min(98, line.position * 100))}%`,
                      backgroundColor: line.color,
                      color: line.color
                    }}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              className={styles.pauseButton}
              onClick={() => callbacks.onPause?.()}
              aria-label="Pause"
              data-testid="hud-pause-btn"
            >
              II
            </button>
          </div>
        )}

        {(timeLoopStatus || phaseLabel || duelBadge) && (
          <div className={styles.statusStrip}>
            {duelBadge && <span className={styles.statusBadge}>{duelBadge}</span>}
            {phaseLabel && <span className={styles.statusBadge}>{phaseLabel}</span>}
            {timeLoopStatus && <span className={styles.statusBadge}>{timeLoopStatus}</span>}
          </div>
        )}

        {checkpointSplit && !isPaused && (
          <div
            key={checkpointSplit.id}
            className={`${styles.splitToast} ${checkpointSplit.ahead ? styles.splitAhead : styles.splitBehind}`}
            data-testid="hud-checkpoint-split"
          >
            CP{checkpointSplit.index + 1} {checkpointSplit.label}
          </div>
        )}

        {levelBanner && !isPaused && (
          <div key={levelBanner.id} className={styles.levelBanner}>
            {levelBanner.z ? `Z=${levelBanner.z} · ` : ''}
            {levelBanner.symbol} {levelBanner.atom}
          </div>
        )}

        {toast && (
          <div key={toast.id} className={styles.toast} role="status" aria-live="polite">
            {toast.text}
          </div>
        )}
      </div>

      {!hideTopBar && !isPaused && (
        <div className={styles.bottomDock}>
          <div className={styles.bottomButtons}>
            <button
              type="button"
              className={styles.dockButton}
              onClick={() => callbacks.onRestart?.()}
              aria-label="Restart"
              data-testid="hud-restart-btn"
            >
              ↻
            </button>
            {clones.length > 1 && (
              <div className={styles.cloneSwitchGroup} data-testid="hud-clone-switcher">
                {clones.map((c) => (
                  <button
                    key={c.index}
                    type="button"
                    className={`${styles.dockButton} ${styles.cloneChip} ${c.focused ? styles.cloneChipActive : ''}`}
                    onClick={() => callbacks.onSwitchClone?.(c.index)}
                    aria-pressed={c.focused}
                    aria-label={c.label}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
            <div className={styles.rightActions}>
              {showSecondaryAction && secondaryAction && (
                <button
                  type="button"
                  className={`${styles.dockButton} ${styles.secondaryActionButton}`}
                  onClick={() => callbacks.onSecondaryAction?.()}
                  aria-label={secondaryAction}
                  data-testid="hud-secondary-action-btn"
                >
                  {QUANTUM_ACTION_GLYPHS[secondaryAction]}
                </button>
              )}
              {showPrimaryAction && (
                <button
                  type="button"
                  className={`${styles.dockButton} ${styles.actionButton}`}
                  onClick={() => callbacks.onContextualAction?.()}
                  aria-label={contextualAction}
                  data-testid="hud-primary-action-btn"
                >
                  {QUANTUM_ACTION_GLYPHS[contextualAction]}
                </button>
              )}
            </div>
          </div>
          <div className={styles.coherenceTrack} aria-hidden="true">
            <div
              className={`${styles.coherenceFill} ${coherenceTier === 'HYPER' ? styles.coherenceHyper : ''}`}
              style={{ width: `${Math.max(0, Math.min(100, coherencePct))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default GameHudOverlay;
